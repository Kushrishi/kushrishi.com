import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { lightTableCases, measureLightTablePaint } from "./light-table-pixels";

test("theme follows system, remembers explicit choice and keeps print light", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const theme = page.getByLabel("Colour theme");
  await expect(theme).toHaveValue("system");
  const background = () => page.locator("body").evaluate(el => getComputedStyle(el).backgroundColor);
  const dark = await background();
  await theme.selectOption("light");
  await expect.poll(background).not.toBe(dark);
  const light = await background();
  await page.reload();
  await expect(theme).toHaveValue("light");
  await theme.selectOption("dark");
  await page.goto("/cv");
  await expect(theme).toHaveValue("dark");
  await expect(page.locator("body")).toHaveCSS("background-color", dark);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(theme).toBeHidden();
  await page.emulateMedia({ media: "screen", colorScheme: "light" });
  await theme.selectOption("system");
  await expect(page.locator("body")).toHaveCSS("background-color", light);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("body")).toHaveCSS("background-color", dark);
});

test("dark pages remain accessible and fit mobile and desktop", async ({ browser, baseURL }, testInfo) => {
  test.setTimeout(480_000); // Forty-eight page scans and up to forty-two full-page captures.
  for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
    const context = await browser.newContext({ baseURL, colorScheme: "dark", viewport: { width, height: 900 } });
    const page = await context.newPage();
    try {
      for (const route of ["/", "/cv", "/research/capsule-review", "/research/truemargin", "/research/prediction-diff", "/projects/navigation-replay"]) {
        await page.goto(route);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
        expect(result.violations).toEqual([]);
        if (width !== 320) {
          await page.evaluate(() => document.fonts.ready);
          for (const image of await page.locator("img").all()) {
            if (!await image.isVisible()) continue;
            await image.scrollIntoViewIfNeeded();
            await expect(image).toHaveJSProperty("complete", true);
            await expect.poll(() => image.evaluate(element => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
            await image.evaluate(element => (element as HTMLImageElement).decode());
          }
          if (route === "/") {
            const capsule = lightTableCases.find(specimen => specimen.id === "capsule")!;
            const stage = page.locator('#work [data-specimen="capsule"]').getByRole("group", { name: /^Capsule Review magnifier/ });
            await stage.scrollIntoViewIfNeeded();
            await expect.poll(async () => {
              const pixels = await measureLightTablePaint(await stage.screenshot({ animations: "disabled" }), capsule, 0);
              return pixels.filter(probe => !probe.painted).map(probe => probe.label);
            }, {
              message: "The default Capsule source and loupe must be painted before the full-page capture",
              timeout: 12_000,
              intervals: [100, 250, 500, 1000],
            }).toEqual([]);
          }
          await page.evaluate(() => window.scrollTo(0, 0));
          const name = `dark-${width}-${route.replaceAll("/", "-")}`;
          const path = testInfo.outputPath(`${name}.png`);
          await page.screenshot({ path, fullPage: true });
          await testInfo.attach(name, { path, contentType: "image/png" });
        }
      }
    } finally {
      await context.close();
    }
  }
});

test("mobile overview introduces biomedical work and links to supporting projects", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Primary navigation" });
  const workLink = navigation.getByRole("link", { name: "Work", exact: true });
  await expect(workLink).toBeInViewport();
  await workLink.click();
  const work = page.locator("#work");
  await expect(work).toBeInViewport();
  for (const path of ["/research/capsule-review", "/research/truemargin", "/research/prediction-diff", "/projects/navigation-replay"]) {
    await expect(work.locator(`a[href="${path}"]`).first()).toBeVisible();
  }
});
