import { test, expect } from "@playwright/test";

const path = "/notes/how-far-to-trust-an-alignment";

test("the explainer draws six figures from the real landmark data", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(path);
  await expect(page.locator("figure.ex-fig")).toHaveCount(6);
  for (let n = 1; n <= 6; n++) await expect(page.locator("figcaption", { hasText: `Figure ${n}.` })).toHaveCount(1);
  // The middle pair opens every data figure, with the study's published values.
  await expect(page.locator("figure.ex-fig select").first()).toHaveValue("case24");
  await expect(page.getByText("Pair 24, elastix: 1,419 points. Rank correlation between disagreement and error 0.61. Blind spots 10.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("choosing another lung pair loads it and updates every figure", async ({ page }) => {
  await page.goto(path);
  const load = page.waitForResponse(r => r.url().endsWith("/data/truemargin/case7.json") && r.status() === 200);
  await page.locator("figure.ex-fig select").first().selectOption("case7");
  await load;
  for (const select of await page.locator("figure.ex-fig select").all()) await expect(select).toHaveValue("case7");
  await expect(page.getByText(/Pair 7, elastix: 1,595 points\. Rank correlation between disagreement and error 0\.72\. Blind spots 1\./)).toBeVisible();
  await expect(page.getByText(/finds \d+% of the worst quarter in pair 7 with elastix/)).toBeVisible();
  await expect(page.getByText(/of 1,595 points \(\d+%\) are more than/)).toBeVisible();
});

test("controls change what the figures say", async ({ page }) => {
  await page.goto(path);
  const readout = page.getByText(/After registration, [\d,]+ of 1,419 points/);
  const before = await readout.innerText();
  await page.getByRole("slider", { name: "Too far off" }).fill("90");
  await expect(readout).not.toHaveText(before);
  const fig4 = page.locator("figure.ex-fig").nth(3);
  await fig4.getByRole("radio", { name: "Round trip" }).check();
  await expect(page.getByText(/Pair 24, elastix: .*round-trip error and error 0\.70\./)).toBeVisible();
  await fig4.getByRole("radio", { name: "uniGradICON" }).check();
  await expect(page.getByText(/Pair 24, uniGradICON: .*round-trip error and error 0\.57\. Blind spots 13\./)).toBeVisible();
  await fig4.getByRole("radio", { name: "First registration" }).check();
  await expect(fig4.getByRole("radio", { name: "Round trip" })).toBeDisabled();
  await expect(page.getByText(/Pair 24, first registration: 1,419 points\. Rank correlation between disagreement and error 0\.53\./)).toBeVisible();
  await page.getByRole("radio", { name: "Aim for 95%" }).check();
  await expect(page.getByText(/cannot promise 95% at any finite distance/)).toBeVisible();
  await page.getByRole("radio", { name: "Point A" }).check();
  await expect(page.getByText(/Point A\./)).toBeVisible();
});

test("motion waits for the reader and respects reduced motion", async ({ page }) => {
  await page.goto(path);
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.getByRole("button", { name: "Play" })).toHaveCount(0);
  await expect(page.getByRole("slider", { name: "Breath" })).toBeVisible();
});

test("the figures are drawn without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto((process.env.BASE_URL || "http://127.0.0.1:3012") + path);
  await expect(page.locator("path.ex-pt")).toHaveCount(1);
  expect((await page.locator("path.ex-pt").getAttribute("d"))?.length).toBeGreaterThan(10000);
  await context.close();
});

test.describe("on a touch phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("tapping the scatter shows a point's values", async ({ page }) => {
    await page.goto(path);
    const svg = page.locator("figure.ex-fig").nth(3).locator("svg").nth(1);
    await svg.scrollIntoViewIfNeeded();
    const dot = await page.locator("path.ex-pt").boundingBox();
    await svg.tap({ position: { x: (dot!.x - (await svg.boundingBox())!.x) + dot!.width / 2, y: (dot!.y - (await svg.boundingBox())!.y) + dot!.height / 2 } });
    await expect(page.getByText(/Point \d+ of 1,419: disagreement [\d.]+ mm, measured error [\d.]+ mm\./)).toBeVisible();
  });
});
