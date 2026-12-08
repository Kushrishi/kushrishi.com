import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const stations = [
  ["Capsule Review", "/research/capsule-review"],
  ["Registration error", "/research/truemargin"],
  ["Model comparison", "/research/model-regression-forensics"],
  ["Spatial systems", "/projects/autonomy-simulation-lab"],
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

  await nav.getByRole("link", { name: /Registration error/ }).click();
  await dialog.getByRole("button", { name: "Align contours" }).click();
  await expect(dialog.getByRole("slider", { name: "Horizontal shift" })).toHaveValue("0");
  await page.keyboard.press("Escape");

  await nav.getByRole("link", { name: /Model comparison/ }).click();
  await dialog.getByRole("button", { name: "Changed 4" }).click();
  await expect(dialog.getByRole("status")).toHaveText("4 shown");
  await expect(dialog.getByRole("listitem")).toHaveCount(4);
  await page.keyboard.press("Escape");

  await nav.getByRole("link", { name: /Spatial systems/ }).click();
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
  await page.getByRole("navigation", { name: "Research stations" }).getByRole("link", { name: /Registration error/ }).click();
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
