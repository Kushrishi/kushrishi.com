import { test, expect, type Page } from "@playwright/test";

// Runs on the desktop engines and on every phone, tablet and desktop profile
// in playwright.config.ts. Each test uses touch where the profile has touch,
// and the mouse and keyboard where it does not.

const routes = ["/", "/cv", "/research/truemargin", "/research/breathlens", "/research/capsule-review", "/research/prediction-diff", "/projects/frameparity", "/notes", "/notes/how-far-to-trust-an-alignment", "/notes/agreement-is-not-accuracy", "/notes/frames-are-not-findings", "/trust"];

// Smooth scrolling keeps moving the page for a moment after a scroll starts.
async function settle(page: Page) {
  let last = -1;
  for (let i = 0; i < 40; i++) {
    const y = await page.evaluate(() => window.scrollY);
    if (y === last) return;
    last = y;
    await page.waitForTimeout(100);
  }
}

// The TrueMargin lead image adds its layers one tap at a time: first the
// measured error, then the warning, then what the warning missed.
test("the lead image adds its layers one tap or click at a time", async ({ page, hasTouch }) => {
  await page.goto("/research/truemargin");
  const steps = page.locator(".lead-figure .ct-steps");
  await expect(steps).toHaveAttribute("data-step", "1");
  const warn = steps.locator("img.layer-warn");
  const miss = steps.locator("g.layer-miss");
  await expect(warn).toHaveCSS("opacity", "0");
  const button = page.getByRole("button", { name: "Show the warning" });
  await button.scrollIntoViewIfNeeded();
  await settle(page);
  if (hasTouch) await button.tap(); else await button.click();
  await expect(steps).toHaveAttribute("data-step", "2");
  await expect(warn).toHaveCSS("opacity", "1");
  await expect(miss).toHaveCSS("opacity", "0");
  const next = page.getByRole("button", { name: "Show what it missed" });
  if (hasTouch) await next.tap(); else await next.click();
  await expect(steps).toHaveAttribute("data-step", "3");
  await expect(miss).toHaveCSS("opacity", "1");
  await expect(page.getByRole("status").filter({ hasText: "what it missed" })).toHaveCount(1);
});

test("links to another page open at the top of that page", async ({ page }) => {
  await page.goto("/");
  await page.locator(".intro .lead a").click();
  await expect(page).toHaveURL(/\/trust$/);
  await expect(page.locator("h1")).toHaveText("How far to trust a number");
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(4);

  // From the very bottom of a page, through the footer.
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.locator("footer").getByRole("link", { name: "How far to trust a number" }).click();
  await expect(page).toHaveURL(/\/trust$/);
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(4);

  // From halfway down the home page to a project page.
  await page.goto("/");
  const projectLink = page.locator("#breathlens").getByRole("link", { name: "Project page" });
  await projectLink.scrollIntoViewIfNeeded();
  await projectLink.click();
  await expect(page).toHaveURL(/\/research\/breathlens$/);
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(4);
});

test("links to a section land on that section", async ({ page }) => {
  await page.goto("/trust");
  const link = page.locator('a[href="/research/breathlens#trust"]');
  await link.scrollIntoViewIfNeeded();
  await link.click();
  await expect(page).toHaveURL(/\/research\/breathlens#trust$/);
  await page.waitForTimeout(1200);
  const top = await page.locator("#trust").evaluate(el => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(top).toBeLessThan(200);

  await page.goto("/notes");
  await page.locator("header").getByRole("link", { name: "Work" }).click();
  await expect(page).toHaveURL(/\/#work$/);
  await page.waitForTimeout(1200);
  const work = await page.locator("#work").evaluate(el => el.getBoundingClientRect().top);
  expect(work).toBeGreaterThanOrEqual(-2);
  expect(work).toBeLessThan(200);
});

test("pages fit the screen with no sideways scrolling and no errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  const width = page.viewportSize()!.width;
  for (const route of routes) {
    await page.goto(route, { waitUntil: "networkidle" });
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scroll, route).toBeLessThanOrEqual(width);
  }
  expect(errors).toEqual([]);
});

test("header links are easy to hit", async ({ page }) => {
  await page.goto("/");
  for (const link of await page.locator(".site-header a").all()) {
    const box = (await link.boundingBox())!;
    expect(box.height, await link.innerText()).toBeGreaterThanOrEqual(24);
    expect(box.width, await link.innerText()).toBeGreaterThanOrEqual(24);
  }
});

test("the keyboard reaches the content first and every focus is visible", async ({ page, hasTouch }) => {
  test.skip(hasTouch, "keyboard check runs on desktop profiles");
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.locator(".skip-link");
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const s = getComputedStyle(el);
      return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 || s.boxShadow !== "none";
    });
    expect(outline, `focus ${i + 1}`).toBe(true);
  }
});
