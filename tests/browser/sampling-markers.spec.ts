import { test, expect, type Locator, type TestInfo } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import sharp from "sharp";

type Marker = { x: number; y: number; width: number; height: number; pixels: number; momentAxisRatio: number };
type DOMMarker = {
  x: number; y: number; width: number; height: number;
  cssWidth: number; cssHeight: number; borderRadius: string; transform: string;
};
const maximumMomentAxisRatio = 1.30;
// WebKit DOMRect widths differed by up to 0.00000763 CSS px. Only measured
// rectangles use this bound; computed dimensions and border radius stay exact.
const maximumDOMRectError = 0.0001;
const pointSelector = "svg[role='img'] + div[aria-hidden='true'] > span";
const isElliptical = (marker: Marker) => marker.momentAxisRatio > maximumMomentAxisRatio;

async function attachDiagnosticFile(testInfo: TestInfo, name: string, body: Buffer, contentType: "image/png" | "application/json") {
  const extension = contentType === "image/png" ? "png" : "json";
  const path = testInfo.outputPath(`${name}.${extension}`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, body);
  await testInfo.attach(name, { path, contentType });
}

function logMarkerFailure(context: Record<string, unknown>, problems: string[], markers: Marker[], domMarkers: DOMMarker[]) {
  const limit = 20;
  console.error("SAMPLING_MARKER_DIAGNOSTIC " + JSON.stringify({
    context, maximumMomentAxisRatio, maximumDOMRectError,
    problems: problems.slice(0, limit),
    paintedCount: markers.length, domCount: domMarkers.length,
    painted: markers.slice(0, limit).map((marker, index) => ({ index, ...marker })),
    dom: domMarkers.slice(0, limit).map((marker, index) => ({ index, ...marker })),
    omitted: {
      problems: Math.max(0, problems.length - limit),
      painted: Math.max(0, markers.length - limit),
      dom: Math.max(0, domMarkers.length - limit),
    },
  }));
}

async function renderedMarkerGeometry(points: Locator): Promise<DOMMarker[]> {
  return points.evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      x: box.x + box.width / 2, y: box.y + box.height / 2,
      width: box.width, height: box.height,
      cssWidth: parseFloat(style.width), cssHeight: parseFloat(style.height),
      borderRadius: style.borderRadius, transform: style.transform,
    };
  }));
}

async function paintedMarkers(png: Buffer, color: number[], deviceScale: number) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // Raster clipping rounds image dimensions; it does not change the device scale.
  const scale = deviceScale;
  const mask = new Uint8Array(info.width * info.height);
  for (let index = 0; index < mask.length; index++) {
    const offset = index * info.channels;
    mask[index] = color.every((value, channel) => Math.abs(data[offset + channel] - value) < 24) ? 1 : 0;
  }
  const markers: Marker[] = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start]) continue;
    mask[start] = 0;
    const queue = [start];
    let left = info.width, right = 0, top = info.height, bottom = 0, pixels = 0;
    let sumX = 0, sumY = 0, sumXX = 0, sumYY = 0, sumXY = 0;
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const index = queue[cursor], x = index % info.width, y = Math.floor(index / info.width);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y); pixels++;
      sumX += x; sumY += y; sumXX += x * x; sumYY += y * y; sumXY += x * y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= info.width || ny < 0 || ny >= info.height) continue;
        const next = ny * info.width + nx;
        if (mask[next]) { mask[next] = 0; queue.push(next); }
      }
    }
    if (pixels >= 8 * scale * scale) {
      // One antialiased fringe pixel can extend a colour-mask bounding box.
      // Measure shape from the entire component's principal second moments,
      // including each raster pixel's 1/12 unit-square area variance.
      const varianceX = sumXX / pixels - (sumX / pixels) ** 2 + 1 / 12;
      const varianceY = sumYY / pixels - (sumY / pixels) ** 2 + 1 / 12;
      const covariance = sumXY / pixels - sumX * sumY / pixels ** 2;
      const total = varianceX + varianceY;
      const difference = Math.hypot(varianceX - varianceY, 2 * covariance);
      markers.push({
        x: (left + right + 1) / 2 / scale, y: (top + bottom + 1) / 2 / scale,
        width: (right - left + 1) / scale, height: (bottom - top + 1) / scale, pixels,
        momentAxisRatio: Math.sqrt((total + difference) / (total - difference)),
      });
    }
  }
  return markers.sort((a, b) => a.x - b.x);
}

const viewports = [
  { width: 320, height: 900, density: 1 },
  { width: 430, height: 932, density: 3 },
  { width: 1440, height: 1000, density: 1 },
];

for (const viewport of viewports) {
  test.describe(`sampling markers at ${viewport.width}px`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: viewport.density });
    test("paint separate circular observations in both display modes", async ({ page }, testInfo) => {
      test.setTimeout(90_000);
      await page.goto("/");
      const deviceScale = await page.evaluate(() => window.devicePixelRatio);
      const bench = page.locator("#instrument");
      const slider = bench.getByRole("slider", { name: /Sampling rate/ });
      const plot = bench.locator("figure > div").filter({ has: page.locator("svg[role='img']") });
      const points = bench.locator(pointSelector);
      const legendDot = bench.locator("figure span").filter({ hasText: /^Samples$/ }).locator("i");
      const states = [
        { rate: 5, blind: false }, { rate: 11, blind: false }, { rate: 16, blind: false },
        { rate: 16, blind: true }, { rate: 8, blind: true }, { rate: 3, blind: true },
      ];
      for (const scheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: scheme });
        for (const state of states) {
          const toggle = bench.getByRole("button", { name: /Show samples alone|Reveal the waves/ });
          if ((await toggle.getAttribute("aria-pressed")) !== String(state.blind)) await toggle.click();
          await slider.focus();
          await slider.press("Home");
          for (let step = 3; step < state.rate; step++) await slider.press("ArrowRight");
          await expect(slider).toHaveValue(String(state.rate));
          await expect(toggle).toHaveAttribute("aria-pressed", String(state.blind));
          await plot.scrollIntoViewIfNeeded();
          const box = await plot.boundingBox();
          const svgBox = await bench.getByRole("img").boundingBox();
          if (!box || !svgBox) throw new Error("Sampling plot is not visible");
          const color = await legendDot.evaluate(element =>
            (getComputedStyle(element).backgroundColor.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number));
          expect(color).toHaveLength(3);
          let screenshot: Buffer = Buffer.alloc(0);
          let markers: Marker[] = [];
          let domMarkers: DOMMarker[] = [];
          const problems = () => {
            const failures: string[] = [];
            if (markers.length !== state.rate + 1) failures.push(`Painted ${markers.length} observations; expected ${state.rate + 1}`);
            if (domMarkers.length !== state.rate + 1) failures.push(`Rendered ${domMarkers.length} marker elements; expected ${state.rate + 1}`);
            const expectedDiameter = state.blind ? 10 : 7.5;
            domMarkers.forEach((marker, index) => {
              if (Math.abs(marker.width - expectedDiameter) > maximumDOMRectError ||
                Math.abs(marker.height - expectedDiameter) > maximumDOMRectError ||
                marker.cssWidth !== expectedDiameter || marker.cssHeight !== expectedDiameter)
                failures.push(`Observation ${index} does not have ${expectedDiameter}px square DOM geometry within ${maximumDOMRectError}px and exact computed dimensions`);
              if (marker.borderRadius !== "50%") failures.push(`Observation ${index} does not have a 50% border radius`);
            });
            markers.forEach((marker, index) => {
              if (isElliptical(marker)) failures.push(`Observation ${index} is elliptical`);
              if (Math.min(marker.width, marker.height) < 6 || Math.max(marker.width, marker.height) > 11)
                failures.push(`Observation ${index} has an unexpected screen size`);
              const expectedX = svgBox.x - box.x + index / state.rate * svgBox.width;
              if (Math.abs(marker.x - expectedX) > 1.5) failures.push(`Observation ${index} is displaced horizontally`);
              const expectedY = svgBox.y - box.y + (.5 - .39 * Math.cos(2 * Math.PI * 4 * index / state.rate)) * svgBox.height;
              if (Math.abs(marker.y - expectedY) > 1.5) failures.push(`Observation ${index} is displaced vertically`);
              const previous = markers[index - 1];
              if (previous && Math.hypot(marker.x - previous.x, marker.y - previous.y) <=
                (Math.max(marker.width, marker.height) + Math.max(previous.width, previous.height)) / 2 + 1)
                failures.push(`Observations ${index - 1} and ${index} touch`);
            });
            return failures;
          };
          try {
            await expect.poll(async () => {
              screenshot = await plot.screenshot({ animations: "disabled", scale: "device" });
              markers = await paintedMarkers(screenshot, color, deviceScale);
              domMarkers = await renderedMarkerGeometry(points);
              return problems();
            }, { timeout: 6000, intervals: [100, 250, 500],
              message: `${scheme}, ${state.rate}/s, ${state.blind ? "samples alone" : "waves visible"}: screen-space circular observations` }).toEqual([]);
          } catch (error) {
            const failures = problems();
            if (failures.length) logMarkerFailure({
              project: testInfo.project.name, retry: testInfo.retry,
              viewport, scheme, ...state, devicePixelRatio: deviceScale,
            }, failures, markers, domMarkers);
            throw error;
          } finally {
            const name = `sampling-${viewport.width}-${scheme}-${state.rate}-${state.blind ? "samples" : "waves"}`;
            if (screenshot.length) await attachDiagnosticFile(testInfo, name, screenshot, "image/png");
            await attachDiagnosticFile(testInfo, `${name}-geometry`, Buffer.from(JSON.stringify({
              rate: state.rate, blind: state.blind, scheme, viewport,
              screenshotScale: "device", devicePixelRatio: deviceScale,
              maximumMomentAxisRatio, maximumDOMRectError, color, markers, domMarkers, problems: problems(),
            }, null, 2)), "application/json");
          }
        }
      }
    });
  });
}

test.describe("painted marker shape calibration", () => {
  test.use({ viewport: { width: 320, height: 900 }, deviceScaleFactor: 1 });
  test("the paint oracle accepts circles and rejects uniformly stretched plots in both axes", async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const bench = page.locator("#instrument");
    const plot = bench.locator("figure > div").filter({ has: page.locator("svg[role='img']") });
    const points = bench.locator(pointSelector);
    await expect(bench.getByRole("slider", { name: /Sampling rate/ })).toHaveValue("5");
    await expect(bench.getByRole("button", { name: "Show samples alone" })).toHaveAttribute("aria-pressed", "false");
    await expect(points).toHaveCount(6);
    await plot.scrollIntoViewIfNeeded();
    const deviceScale = await page.evaluate(() => window.devicePixelRatio);
    const color = await bench.locator("figure span").filter({ hasText: /^Samples$/ }).locator("i").evaluate(element =>
      (getComputedStyle(element).backgroundColor.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number));
    expect(color).toHaveLength(3);
    const originalTransforms = await points.evaluateAll(elements => elements.map(element => (element as HTMLElement).style.transform));
    try {
      for (const control of [
        { name: "circle", transform: "translate(-50%, -50%)", elliptical: false },
        { name: "stretch-x", transform: "translate(-50%, -50%) scaleX(1.5)", elliptical: true },
        { name: "stretch-y", transform: "translate(-50%, -50%) scaleY(1.5)", elliptical: true },
      ]) {
        await points.evaluateAll((elements, transform) => {
          elements.forEach(element => { (element as HTMLElement).style.transform = transform; });
        }, control.transform);
        const screenshot = await plot.screenshot({ animations: "disabled", scale: "device" });
        const markers = await paintedMarkers(screenshot, color, deviceScale);
        const domMarkers = await renderedMarkerGeometry(points);
        // Match the normal rendered-plot test: any elliptical painted marker
        // fails that plot. A finite-resolution mask need not flag every individual
        // 1.5x stretch; preserve those escapes explicitly in the evidence.
        const rejectedMarkerIndices = markers.flatMap((marker, index) => isElliptical(marker) ? [index] : []);
        const escapedStretchMarkerIndices = control.elliptical
          ? markers.flatMap((marker, index) => isElliptical(marker) ? [] : [index]) : [];
        const paintRejected = rejectedMarkerIndices.length > 0;
        const failures: string[] = [];
        if (markers.length !== 6) failures.push(`${control.name}: painted ${markers.length} observations; expected 6`);
        if (paintRejected !== control.elliptical)
          failures.push(`${control.name}: whole-plot painted shape rejected=${paintRejected}; expected ${control.elliptical}`);
        if (failures.length) logMarkerFailure({
          project: testInfo.project.name, retry: testInfo.retry, control,
          rate: 5, blind: false, scheme: "light", devicePixelRatio: deviceScale,
          paintRejected, rejectedMarkerIndices, escapedStretchMarkerIndices,
        }, failures, markers, domMarkers);
        await attachDiagnosticFile(testInfo, `marker-oracle-${control.name}`, screenshot, "image/png");
        await attachDiagnosticFile(testInfo, `marker-oracle-${control.name}-geometry`, Buffer.from(JSON.stringify({
          control, rate: 5, blind: false, scheme: "light", devicePixelRatio: deviceScale,
          screenshotScale: "device", maximumMomentAxisRatio, color, markers, domMarkers,
          paintRejected, rejectedMarkerIndices, escapedStretchMarkerIndices,
          scope: "Known uniform test-only transform of the actual plot. Circle controls require no elliptical painted markers; stretched plots require at least one, matching the normal rendered-plot test's rejection rule. This pixel decision is independent of DOM checks and does not claim detection of every individual mild raster ellipse.",
        }, null, 2)), "application/json");
        // Soft assertions still fail the test, but retain both axes' evidence
        // even when an earlier control exposes a problem.
        expect.soft(markers, `${control.name}: all six painted observations remain present`).toHaveLength(6);
        expect.soft(paintRejected, `${control.name}: whole-plot painted shape rejection; marker indices ${JSON.stringify(rejectedMarkerIndices)}`)
          .toBe(control.elliptical);
      }
    } finally {
      await points.evaluateAll((elements, transforms) => {
        elements.forEach((element, index) => { (element as HTMLElement).style.transform = transforms[index]; });
      }, originalTransforms);
    }
  });
});
