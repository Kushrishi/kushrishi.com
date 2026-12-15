import { test, expect } from "@playwright/test";

// Pixel snapshots of the first two screens of every page on a phone and a
// laptop (what most visitors see; the rest is held by the layout checks), so an
// unintended visual change (spacing, colour, a figure moving) fails CI. Baselines are
// made on CI's Linux machines, because fonts render slightly differently
// elsewhere: push a branch named baselines/<anything> and the
// visual-baselines workflow commits fresh snapshots to it.

const routes = [
  "/", "/cv", "/trust", "/notes",
  "/research/truemargin", "/research/breathlens", "/research/capsule-review", "/research/prediction-diff", "/projects/navigation-replay",
  "/notes/how-far-to-trust-an-alignment", "/notes/agreement-is-not-accuracy", "/notes/frames-are-not-findings",
];

test.use({ reducedMotion: "reduce", deviceScaleFactor: 1 });

for (const [label, viewport] of [["phone", { width: 390, height: 844 }], ["laptop", { width: 1280, height: 800 }]] as const) {
  for (const route of routes) {
    test(`${route} on a ${label} looks as approved`, async ({ page }) => {
      await page.setViewportSize(viewport);
      // Load once so fonts are cached, then again so they are used at first paint.
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      await page.reload();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(async () => {
        for (const img of Array.from(document.images)) img.loading = "eager";
        await Promise.all(Array.from(document.images).map(img => (img.complete ? null : new Promise(r => { img.onload = img.onerror = r; }))));
      });
      const name = `${label}${route === "/" ? "-home" : route.replaceAll("/", "-")}.png`;
      await expect(page).toHaveScreenshot(name, {
        fullPage: true, clip: { x: 0, y: 0, width: viewport.width, height: viewport.height * 2 }, animations: "disabled", caret: "hide", maxDiffPixelRatio: 0.002,
        // Photos and screenshots are checked for size and position, not pixels:
        // their resampling varies run to run, and it keeps baselines small.
        mask: [page.locator("img")], maskColor: "#c9ccc4",
      });
    });
  }
}
