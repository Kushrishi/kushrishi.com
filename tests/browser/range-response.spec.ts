import { test, expect } from "@playwright/test";
import type { Locator } from "@playwright/test";

async function expectImmediateGeometry(chart: Locator) {
  const timing = await chart.locator("circle").evaluateAll(elements => elements.map(element => {
    const style = getComputedStyle(element);
    return { duration: style.transitionDuration, delay: style.transitionDelay };
  }));
  expect(timing.length).toBeGreaterThan(0);
  for (const item of timing) {
    expect(item.duration.split(",").every(value => parseFloat(value) === 0)).toBe(true);
    expect(item.delay.split(",").every(value => parseFloat(value) === 0)).toBe(true);
  }
  expect(await chart.evaluate(element => element.getAnimations({ subtree: true }).length)).toBe(0);
}

type RangeFrame = {
  control: string;
  handlerToAnimationFrameMs: number;
  positionInput: number;
  positionLabel: number;
  offsetInput: number;
  offsetLabel: string;
  activeAnimations: number;
  maximumRadiusDifference: number;
};

test("range sliders keep their drawing and readouts in the same state without easing", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const study = page.locator("#range-study");
  const chart = study.locator('svg[role="img"]');
  const position = study.getByRole("slider", { name: /Track position/ });
  const offset = study.getByRole("slider", { name: /Station A range offset/ });
  const frames: RangeFrame[] = [];
  await page.exposeFunction("recordRangeResponseFrame", (frame: RangeFrame) => frames.push(frame));
  await page.evaluate(() => {
    for (const id of ["range-position", "range-bias"]) {
      document.getElementById(id)!.addEventListener("input", () => {
        const start = performance.now();
        requestAnimationFrame(() => {
          const elapsed = performance.now() - start;
          const chart = document.querySelector<SVGSVGElement>("#range-study svg")!;
          const radii = [...chart.querySelectorAll("circle")].map(circle =>
            Math.abs(parseFloat(getComputedStyle(circle).getPropertyValue("r")) - Number(circle.getAttribute("r"))),
          );
          const frame: RangeFrame = {
            control: id,
            handlerToAnimationFrameMs: elapsed,
            positionInput: Number((document.getElementById("range-position") as HTMLInputElement).value),
            positionLabel: Number(chart.getAttribute("aria-label")!.match(/at fix (\d+)/)![1]),
            offsetInput: Number((document.getElementById("range-bias") as HTMLInputElement).value),
            offsetLabel: document.querySelector('output[for="range-bias"]')!.textContent!,
            activeAnimations: chart.getAnimations({ subtree: true }).length,
            maximumRadiusDifference: Math.max(...radii),
          };
          (window as unknown as { recordRangeResponseFrame: (frame: RangeFrame) => void }).recordRangeResponseFrame(frame);
        });
      });
    }
  });

  await expectImmediateGeometry(chart);
  const estimatedTrack = await chart.locator("polyline").nth(1).getAttribute("points");
  await position.press("Home");
  await position.press("End");
  await expect(position).toHaveValue("24");
  await expect(chart).toHaveAccessibleName(/at fix 25\./);
  await expect(chart.locator("polyline").nth(1)).toHaveAttribute("points", estimatedTrack!);
  await offset.press("Home");
  await offset.press("End");
  await expect(offset).toHaveValue("6");
  await offset.press("Home");
  for (let i = 0; i < 6; i++) await offset.press("ArrowRight");
  await expect(offset).toHaveValue("0");
  await expect(study.locator("output[aria-live]")).toHaveText("0.0 m");
  for (const geometry of ["Clustered", "Spread"]) {
    await study.getByRole("button", { name: geometry, exact: true }).click();
    const tracks = await chart.locator("polyline").evaluateAll(elements => elements.map(element => element.getAttribute("points")));
    expect(tracks[1]).toBe(tracks[0]);
    const endpoints = await chart.locator("line").evaluate(line => {
      const value = (name: string) => Number(line.getAttribute(name));
      return Math.hypot(value("x2") - value("x1"), value("y2") - value("y1"));
    });
    expect(endpoints).toBeLessThan(.000001);
    await expectImmediateGeometry(chart);
  }
  await expect.poll(() => [...new Set(frames.map(frame => frame.control))].sort())
    .toEqual(["range-bias", "range-position"]);
  for (const frame of frames) {
    expect(frame.positionLabel).toBe(frame.positionInput + 1);
    expect(frame.offsetLabel).toBe(`${frame.offsetInput > 0 ? "+" : ""}${frame.offsetInput} m`);
    expect(frame.activeAnimations).toBe(0);
    expect(frame.maximumRadiusDifference).toBeLessThan(.005);
  }
  await testInfo.attach("range-input-frame-observations", {
    contentType: "application/json",
    body: Buffer.from(JSON.stringify({
      scope: "Lab observation from a native input listener to the following requestAnimationFrame callback. This is not end-to-end input-to-display latency or a physical-device measurement. No millisecond timing threshold is used.",
      frames,
    }, null, 2)),
  });
});

test("scientific chart markers update with their associated geometry", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#code-correlation");
  const correlation = page.locator("#code-correlation");
  await correlation.getByRole("slider", { name: /Trial delay/ }).press("End");
  await correlation.getByRole("button", { name: "Find peak" }).click();
  const correlationChart = correlation.locator('svg[role="img"]');
  await expectImmediateGeometry(correlationChart);
  await expect(correlationChart.locator('circle[r="4"]')).toHaveCount(1);

  await page.goto("/research/truemargin");
  await page.getByLabel("Inspect anatomy").selectOption("1");
  const registration = page.locator("#registration-exhibit");
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const geometry = await registration.evaluate(figure => {
      const path = figure.querySelector<SVGPathElement>(".rho-active")!;
      const matrix = path.getScreenCTM()!;
      const endpoints = [0, path.getTotalLength()].map(distance => {
        const point = path.getPointAtLength(distance);
        return new DOMPoint(point.x, point.y).matrixTransform(matrix);
      });
      const markers = [".rho-dot", ".rho-square"].map((selector, index) => {
        const marker = figure.querySelector<HTMLElement>(selector)!;
        const box = marker.getBoundingClientRect();
        const style = getComputedStyle(marker);
        const radius = style.borderTopLeftRadius;
        return {
          width: box.width,
          height: box.height,
          radius: parseFloat(radius) * (radius.endsWith("%") ? box.width / 100 : 1),
          gap: Math.hypot(box.x + box.width / 2 - endpoints[index].x,
            box.y + box.height / 2 - endpoints[index].y),
          durations: style.transitionDuration,
        };
      });
      const grid = [...figure.querySelectorAll<SVGLineElement>(".rho-grid")].map(line =>
        new DOMPoint(line.x1.baseVal.value, line.y1.baseVal.value).matrixTransform(line.getScreenCTM()!).x);
      const axisGaps = [...figure.querySelectorAll<HTMLElement>(".rho-axis span")].map((label, index) => {
        const box = label.getBoundingClientRect();
        return Math.abs(box.x + box.width / 2 - grid[index % grid.length]);
      });
      return { markers, axisGaps, animations: figure.getAnimations({ subtree: true }).length };
    });
    expect(geometry.animations).toBe(0);
    expect(geometry.axisGaps).toHaveLength(10);
    for (const gap of geometry.axisGaps) expect(gap).toBeLessThan(.75);
    geometry.markers.forEach((marker, index) => {
      const size = index === 0 ? 14 : 12;
      expect(marker.width).toBeCloseTo(size, 1);
      expect(marker.height).toBeCloseTo(size, 1);
      expect(marker.radius).toBeCloseTo(index === 0 ? size / 2 : 0, 1);
      expect(marker.gap).toBeLessThan(.75);
      expect(marker.durations.split(",").every(value => parseFloat(value) === 0)).toBe(true);
    });
  }

  await page.goto("/projects/navigation-replay");
  await page.getByLabel("Position source").selectOption({ label: "Kalman estimate" });
  const position = page.locator(".position-inspector svg");
  await expectImmediateGeometry(position);
  const positionGap = await position.evaluate(svg => {
    const point = svg.querySelector<SVGCircleElement>(".fix-measured")!;
    const vector = svg.querySelector<SVGLineElement>(".fix-vector")!;
    const bounds = point.getBBox();
    return Math.hypot(bounds.x + bounds.width / 2 - vector.x2.baseVal.value,
      bounds.y + bounds.height / 2 - vector.y2.baseVal.value);
  });
  expect(positionGap).toBeLessThan(.005);
});
