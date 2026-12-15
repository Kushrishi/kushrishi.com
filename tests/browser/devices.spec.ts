import { test, expect, type Page } from "@playwright/test";

// Runs on the desktop engines and on every phone, tablet and desktop profile
// in playwright.config.ts. Each test uses touch where the profile has touch,
// and the mouse and keyboard where it does not.

const routes = ["/", "/cv", "/research/truemargin", "/research/breathlens", "/research/capsule-review", "/research/prediction-diff", "/projects/navigation-replay", "/notes", "/notes/how-far-to-trust-an-alignment", "/notes/agreement-is-not-accuracy", "/notes/frames-are-not-findings", "/trust"];

async function press(page: Page, x: number, y: number, touch: boolean) {
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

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

async function fieldBox(page: Page) {
  // Wait for the page script to start, as a person would see the dots moving.
  await page.locator("figure.field[data-ready]").waitFor();
  const svg = page.getByTestId("field");
  await svg.scrollIntoViewIfNeeded();
  const pause = page.getByRole("button", { name: "Pause the animation" });
  if (await pause.isVisible()) await pause.click();
  await svg.scrollIntoViewIfNeeded();
  await settle(page);
  const box = await svg.boundingBox();
  if (!box) throw new Error("field has no box");
  return { svg, box };
}

test("a reading lands exactly where you tap or click on the field", async ({ page, hasTouch }) => {
  await page.goto("/");
  const { box } = await fieldBox(page);
  const own = page.locator("figure.field circle.field-own");
  const spots = [[0.08, 0.15], [0.5, 0.5], [0.92, 0.85], [0.25, 0.8], [0.75, 0.2]];
  for (const [i, [fx, fy]] of spots.entries()) {
    const x = box.x + box.width * fx, y = box.y + box.height * fy;
    await press(page, x, y, hasTouch);
    await expect(own).toHaveCount(i + 1);
    const dot = await own.nth(i).boundingBox();
    expect(dot, `spot ${fx},${fy}`).not.toBeNull();
    const cx = dot!.x + dot!.width / 2, cy = dot!.y + dot!.height / 2;
    expect(Math.abs(cx - x), `x at ${fx},${fy}`).toBeLessThan(2);
    expect(Math.abs(cy - y), `y at ${fx},${fy}`).toBeLessThan(2);
  }
  await expect(page.locator("figure.field .field-readout")).toContainText(`${spots.length} yours`);
});

test("a reading still lands under the pointer after the page scrolls", async ({ page, hasTouch }) => {
  await page.goto("/");
  await fieldBox(page);
  await page.evaluate(() => window.scrollBy({ top: 40, behavior: "instant" }));
  await settle(page);
  const box = (await page.getByTestId("field").boundingBox())!;
  const x = box.x + box.width * 0.6, y = box.y + box.height * 0.4;
  await press(page, x, y, hasTouch);
  const dot = (await page.locator("figure.field circle.field-own").first().boundingBox())!;
  expect(Math.abs(dot.x + dot.width / 2 - x)).toBeLessThan(2);
  expect(Math.abs(dot.y + dot.height / 2 - y)).toBeLessThan(2);
});

test("quick taps or clicks each add a reading", async ({ page, hasTouch }) => {
  await page.goto("/");
  const { box } = await fieldBox(page);
  for (let i = 0; i < 6; i++) await press(page, box.x + box.width * (0.15 + i * 0.13), box.y + box.height * 0.5, hasTouch);
  await expect(page.locator("figure.field circle.field-own")).toHaveCount(6);
});

test("your readings survive when the field starts over", async ({ page, hasTouch }) => {
  test.skip(!!process.env.BASE_URL, "uses a fake clock");
  await page.clock.install();
  await page.goto("/");
  await page.locator("figure.field[data-ready]").waitFor();
  const svg = page.getByTestId("field");
  await svg.scrollIntoViewIfNeeded();
  await settle(page);
  const box = (await svg.boundingBox())!;
  await press(page, box.x + box.width * 0.7, box.y + box.height * 0.3, hasTouch);
  await press(page, box.x + box.width * 0.8, box.y + box.height * 0.7, hasTouch);
  // The field holds 40 readings, starts with 10 and adds one every 600 ms, so 30 s covers a restart.
  await page.clock.runFor(30_000);
  await expect(page.locator("figure.field circle.field-own")).toHaveCount(2);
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
