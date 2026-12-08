import { test, expect } from "@playwright/test";

const routes = [
  "/", "/cv", "/research/capsule-review", "/research/truemargin",
  "/research/model-regression-forensics", "/projects/autonomy-simulation-lab",
];

for (const width of [320, 1280]) {
  test(`all pages reflow with a doubled default font at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("body")).toHaveCSS("font-size", "32px");
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(width);
      await expect(page.locator("h1")).toBeVisible();
    }
  });
}

for (const width of [320, 768]) {
  test(`reading text spacing preserves all pages at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      // WCAG 1.4.12's user overrides, independent of the authored typography.
      await page.addStyleTag({ content: `
        * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }
        p { margin-bottom: 2em !important; }
      ` });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(width);
      await expect(page.locator("h1")).toBeVisible();
    }
  });
}

test("large-text evidence tables scroll with the keyboard without widening the page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/projects/autonomy-simulation-lab");
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const timings = page.getByRole("region", { name: "Recorded inference timings" });
  await timings.focus();
  await expect(timings).toBeFocused();
  const dimensions = await timings.evaluate(e => ({ scroll: e.scrollWidth, width: e.clientWidth }));
  expect(dimensions.scroll).toBeGreaterThan(dimensions.width);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => timings.evaluate(e => e.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("Atlas panels remain usable with a doubled default font on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/#harbor-title");
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const stations = page.getByRole("navigation", { name: "Research stations" });
  await page.locator("#atlas-canvas").scrollIntoViewIfNeeded();
  await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
  for (const name of ["Capsule Review", "Registration error", "Model comparison", "Spatial systems"]) {
    await stations.getByRole("link", { name: new RegExp(name) }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("[data-demo]")).toBeVisible();
    const dimensions = await dialog.evaluate(e => ({ scroll: e.scrollWidth, width: e.clientWidth }));
    expect(dimensions.scroll, name).toBeLessThanOrEqual(dimensions.width);
    await dialog.getByRole("button", { name: "Close project" }).click();
    await expect(dialog).not.toBeVisible();
  }
});
