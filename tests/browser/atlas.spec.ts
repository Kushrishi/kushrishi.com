import { test, expect, type Locator } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const stations = [
  ["Capsule Review", "/research/capsule-review"],
  ["TrueMargin", "/research/truemargin"],
  ["Prediction Diff", "/research/prediction-diff"],
  ["Navigation & Replay", "/projects/navigation-replay"],
] as const;

test("Atlas exercises have visible consequences and restore keyboard focus", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Open the spatial map"}).click();
  const nav = page.getByRole("navigation", { name: "Research stations" });
  const capsule = nav.getByRole("link", { name: /Capsule Review/ });
  await capsule.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("link", { name: "View project and evidence" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "View project and evidence" })).toHaveAttribute("href", stations[0][1]);
  await dialog.getByRole("button", { name: "Bookmark frame 1", exact: true }).click();
  await expect(dialog.getByRole("status")).toHaveText("1 bookmarked");
  await dialog.getByRole("slider", { name: "Generated sequence frame" }).press("ArrowRight");
  await expect(dialog.getByRole("button", { name: "Bookmark frame 2", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(capsule).toBeFocused();

  await nav.getByRole("link", { name: /TrueMargin/ }).click();
  await dialog.getByRole("button", { name: "Align contours" }).click();
  await expect(dialog.getByRole("slider", { name: "Horizontal shift" })).toHaveValue("0");
  await page.keyboard.press("Escape");

  await nav.getByRole("link", { name: /Prediction Diff/ }).click();
  await dialog.getByRole("button", { name: "Changed 4" }).click();
  await expect(dialog.getByRole("status")).toHaveText("4 shown");
  await expect(dialog.getByRole("listitem")).toHaveCount(4);
  await page.keyboard.press("Escape");

  await nav.getByRole("link", { name: /Navigation & Replay/ }).click();
  await dialog.getByRole("gridcell", { name: "Row 4, column 4", exact: true }).click();
  await expect(dialog.getByRole("status")).toHaveText("No route");
  await dialog.getByRole("button", { name: "Reset route" }).click();
  await expect(dialog.getByRole("status")).toHaveText("14 steps");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
});

test("Atlas starts paused for reduced motion and survives client navigation", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#harbor-title");
  await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
  await expect(page.getByRole("button", { name: "Resume motion" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#atlas-canvas")).toHaveCSS("transition-duration", "0s");
  await page.getByRole("button", { name: "Resume motion" }).click();
  await page.getByRole("button", { name: "Pause motion" }).click();
  await page.getByRole("navigation", { name: "Research stations" }).getByRole("link", { name: /Capsule Review/ }).click();
  await page.getByRole("dialog").getByRole("link", { name: "View project and evidence" }).click();
  await expect(page).toHaveURL(/\/research\/capsule-review$/);
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  await page.getByRole("link", { name: "Kush Rishi, home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#range-study")).toBeVisible();
  await page.goto("/#harbor-title");
  await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
  await page.getByRole("navigation", { name: "Research stations" }).getByRole("link", { name: /TrueMargin/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  expect(errors).toEqual([]);
});

test("a failed 3D module leaves the projects and examples reachable", async ({ page }) => {
  await page.route("**/atlas/world.js", route => route.abort());
  await page.goto("/#harbor-title");
  await expect(page.locator("#archived-world").getByRole("status")).toContainText("interactive view is unavailable");
  const nav = page.getByRole("navigation", { name: "Research stations" });
  for (const [name, href] of stations) await expect(nav.getByRole("link", { name: new RegExp(name) })).toHaveAttribute("href", href);
  await nav.getByRole("link", { name: /Capsule Review/ }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Bookmark frame 1", exact: true })).toBeVisible();
});

test("quick station changes cannot close the next project panel", async ({ page }) => {
  await page.goto("/#harbor-title");
  const nav = page.getByRole("navigation", { name: "Research stations" });
  for (let cycle = 0; cycle < 3; cycle++) {
    for (const [name, href] of stations) {
      await nav.getByRole("link", { name: new RegExp(name) }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.locator("[data-demo]")).toBeVisible();
      await expect(dialog.locator(`a[href="${href}"]`)).toBeVisible();
      await page.keyboard.press("Escape");
    }
  }
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
});

for (const input of ["pointer", "keyboard"] as const) {
  test(`a station stays in place for ${input} input while the world finishes loading`, async ({ page }) => {
    let releaseWorld!: () => void;
    const heldWorld = new Promise<void>(resolve => { releaseWorld = resolve; });
    await page.route("**/atlas/world.js", async route => { await heldWorld; await route.continue(); });
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto("/#harbor-title");
    const capsule = page.getByRole("navigation", { name: "Research stations" }).getByRole("link", { name: /Capsule Review/ });
    const documentBox = () => capsule.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      return { x: bounds.x + scrollX, y: bounds.y + scrollY, width: bounds.width, height: bounds.height };
    });
    if (input === "pointer") {
      await capsule.hover();
      await page.mouse.down();
    } else await capsule.focus();
    const before = await documentBox();
    releaseWorld();
    await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
    expect(await documentBox()).toEqual(before);
    if (input === "pointer") await page.mouse.up();
    else await capsule.press("Enter");
    await expect(page.getByRole("dialog").getByRole("button", { name: "Bookmark frame 1", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.mouse.move(0, 0);
    await capsule.blur();
    expect(await documentBox()).toEqual(before);
  });
}

for (const width of [320, 390]) {
  test(`Atlas project panels fit and pass automated accessibility at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/#harbor-title");
    const nav = page.getByRole("navigation", { name: "Research stations" });
    for (const [name] of stations) {
      await nav.getByRole("link", { name: new RegExp(name) }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.locator("[data-demo]")).toBeVisible();
      const dimensions = await dialog.evaluate(element => ({ scroll: element.scrollWidth, width: element.clientWidth }));
      expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width);
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(result.violations).toEqual([]);
      await page.keyboard.press("Escape");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("without JavaScript the portfolio keeps all four project destinations reachable", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(baseURL!);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const work = page.locator("#work");
  for (const [, href] of stations) await expect(work.locator(`a[href="${href}"]`).first()).toBeVisible();
  await work.locator('a[href="/research/capsule-review"]').first().click();
  await expect(page.locator("h1")).toHaveText("Capsule Review");
  await context.close();
});

test("saved Harbor links still open the requested experiment", async ({ page }) => {
  await page.goto("/#atlas-canvas");
  const canvas = page.locator("#atlas-canvas");
  await expect(canvas).toHaveAttribute("data-renderer", /canvas|webgl/);
  await expect(canvas).toBeInViewport();
  await expect(page.getByRole("button",{name:"Close the spatial map"})).toHaveAttribute("aria-expanded","true");
});

async function expectActionPair(first: Locator, second: Locator) {
  await expect(first).toBeVisible();
  await expect(second).toBeVisible();
  const a = (await first.boundingBox())!;
  const b = (await second.boundingBox())!;
  expect(a.height).toBeGreaterThanOrEqual(64);
  expect(b.height).toBeGreaterThanOrEqual(64);
  expect(Math.abs(a.width - b.width)).toBeLessThan(1);
  expect(b.y - (a.y + a.height)).toBeGreaterThanOrEqual(11.5);
}

for (const width of [320, 390, 768, 1440]) {
  test(`All map destinations and chart controls fit at ${width}px`, async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: width === 320 ? 640 : width === 390 ? 844 : width === 768 ? 1024 : 900 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/#harbor-title");
      await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
      const atlas = page.locator("#atlas");
      if (width <= 600) {
        const pins = await atlas.getByRole("link", { name: /^Chart:/ }).evaluateAll(elements =>
          elements.map(element => { const { x, y, width, height } = element.getBoundingClientRect(); return { x, y, width, height }; }),
        );
        expect(pins).toHaveLength(6);
        for (const [i, a] of pins.entries()) {
          expect(a.width).toBeGreaterThanOrEqual(36);
          expect(a.height).toBeGreaterThanOrEqual(36);
          for (const b of pins.slice(i + 1)) {
            expect(a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height).toBe(false);
          }
        }
      }
      const destination = atlas.getByRole("combobox", { name: "Destination", exact: true });
      await destination.selectOption("workshop");
      await testInfo.attach(`map-${width}-${colorScheme}`, { body: await atlas.screenshot(), contentType: "image/png" });
      const fast = atlas.getByRole("button", { name: "Fast travel", exact: true });
      const dialog = atlas.locator("dialog");
      await fast.press("Enter");
      await expect(dialog.getByRole("heading", { name: "Engineering Workshop" })).toBeVisible();
      const prediction = dialog.getByRole("button", { name: /^Prediction Diff/ });
      const navigation = dialog.getByRole("button", { name: /^Navigation & Replay/ });
      await expectActionPair(prediction, navigation);
      expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      const result = await new AxeBuilder({ page }).include("#atlas").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(result.violations).toEqual([]);
      await testInfo.attach(`workshop-${width}-${colorScheme}`, { body: await dialog.screenshot(), contentType: "image/png" });
      await prediction.click();
      await expect(dialog.getByRole("heading", { name: "Prediction Diff", exact: true })).toBeVisible();
      await expect(dialog.locator("[data-demo]")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(fast).toBeFocused();
      await fast.press("Enter");
      await dialog.getByRole("button", { name: /^Navigation & Replay/ }).press("Enter");
      await expect(dialog.getByRole("heading", { name: "Navigation & Replay", exact: true })).toBeVisible();
      await expect(dialog.locator("[data-demo]")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(fast).toBeFocused();
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      for (const [dock, title] of [["imaging", "Capsule Review"], ["observatory", "TrueMargin"]] as const) {
        await destination.selectOption(dock);
        await fast.press("Enter");
        await expect(dialog.getByRole("heading", { name: title, exact: true })).toBeVisible();
        await expect(dialog.locator("[data-demo]")).toBeVisible();
        expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
        await testInfo.attach(`${dock}-${width}-${colorScheme}`, { body: await dialog.screenshot(), contentType: "image/png" });
        await page.keyboard.press("Escape");
        await expect(fast).toBeFocused();
      }
      await destination.selectOption("pier");
      await fast.press("Enter");
      await expect(dialog.getByRole("heading", { name: "CV Pier", exact: true })).toBeVisible();
      const cv = dialog.getByRole("link", { name: /^Academic CV/ });
      const pdf = dialog.getByRole("link", { name: /^Download CV/ });
      await expectActionPair(cv, pdf);
      await expect(cv).toHaveAttribute("href", "/cv");
      await expect(pdf).toHaveAttribute("href", "/Kush-Rishi-Academic-CV.pdf");
      await expect(pdf).toHaveAttribute("download", "");
      expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      expect((await new AxeBuilder({ page }).include("#atlas").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
      await testInfo.attach(`pier-${width}-${colorScheme}`, { body: await dialog.screenshot(), contentType: "image/png" });
      await page.keyboard.press("Escape");
      await expect(fast).toBeFocused();
      await destination.selectOption("arcade");
      await fast.press("Enter");
      await expect(dialog.getByRole("heading", { name: "Arcade & Radio", exact: true })).toBeVisible();
      const sound = dialog.getByRole("button", { name: /^Open sound controls/ });
      const biography = dialog.getByRole("link", { name: /^Read biography/ });
      await expectActionPair(sound, biography);
      expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      expect((await new AxeBuilder({ page }).include("#atlas").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
      await testInfo.attach(`arcade-${width}-${colorScheme}`, { body: await dialog.screenshot(), contentType: "image/png" });
      await sound.click();
      const listening = page.getByRole("dialog", { name: "Listening room", exact: true });
      await expect(listening.getByRole("button", { name: "Play", exact: true })).toBeVisible();
      await expect(listening.getByRole("button", { name: "Close", exact: true })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(listening).not.toBeVisible();
      await expect(sound).toBeFocused();
      await biography.click();
      await expect(dialog).not.toBeVisible();
      await expect(page).toHaveURL(/#about$/);
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
      await page.goto("/#harbor-title");
      await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
      await atlas.getByRole("button", { name: "Ask about Kush →", exact: true }).click();
      await expect(dialog).toHaveAccessibleName("Ask Kush portfolio guide");
      await expect(dialog.getByRole("textbox")).toBeVisible();
      await dialog.getByRole("button", { name: "Browse sources", exact: true }).click();
      await dialog.getByRole("searchbox").fill("MRF");
      await expect(dialog.getByRole("link", { name: /Prediction Diff/ }).first()).toBeVisible();
      const searchA11y = await new AxeBuilder({ page }).include("#atlas").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(searchA11y.violations).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
      await expect(atlas.getByRole("button", { name: "Ask about Kush →", exact: true })).toBeFocused();
    }
    expect(errors).toEqual([]);
  });
}
