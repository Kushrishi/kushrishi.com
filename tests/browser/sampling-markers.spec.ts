import { test, expect } from "@playwright/test";
import sharp from "sharp";

type Marker = { x: number; y: number; width: number; height: number; pixels: number };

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
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const index = queue[cursor], x = index % info.width, y = Math.floor(index / info.width);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y); pixels++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= info.width || ny < 0 || ny >= info.height) continue;
        const next = ny * info.width + nx;
        if (mask[next]) { mask[next] = 0; queue.push(next); }
      }
    }
    if (pixels >= 8 * scale * scale) markers.push({
      x: (left + right + 1) / 2 / scale, y: (top + bottom + 1) / 2 / scale,
      width: (right - left + 1) / scale, height: (bottom - top + 1) / scale, pixels,
    });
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
          const problems = () => {
            const failures: string[] = [];
            if (markers.length !== state.rate + 1) failures.push(`Painted ${markers.length} observations; expected ${state.rate + 1}`);
            markers.forEach((marker, index) => {
              if (Math.abs(marker.width - marker.height) > 1.5) failures.push(`Observation ${index} is elliptical`);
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
              return problems();
            }, { timeout: 6000, intervals: [100, 250, 500],
              message: `${scheme}, ${state.rate}/s, ${state.blind ? "samples alone" : "waves visible"}: screen-space circular observations` }).toEqual([]);
          } finally {
            const name = `sampling-${viewport.width}-${scheme}-${state.rate}-${state.blind ? "samples" : "waves"}`;
            if (screenshot.length) await testInfo.attach(name, { body: screenshot, contentType: "image/png" });
            await testInfo.attach(`${name}-geometry`, { body: Buffer.from(JSON.stringify({
              rate: state.rate, blind: state.blind, scheme, viewport,
              screenshotScale: "device", devicePixelRatio: deviceScale,
              color, markers, problems: problems(),
            }, null, 2)), contentType: "application/json" });
          }
        }
      }
    });
  });
}
