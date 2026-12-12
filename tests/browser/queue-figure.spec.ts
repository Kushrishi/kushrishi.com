import { expect, test } from "@playwright/test";

test("generated queue figure preserves all six recorded policies and their measures", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/research/capsule-review#queue-heading");
  const figure = page.getByRole("figure", { name: "How many images in a row did each queue skip?" });
  await expect(figure).toBeVisible();
  const disclosure = figure.locator("summary");
  await disclosure.focus();
  await page.keyboard.press("Enter");
  const table = figure.getByRole("table");
  const expected = [
    ["Highest model scores", "11", "5.15", "11"],
    ["Score + ordinal separation", "3", "3.24", "6"],
    ["Top score per chronology bin", "3", "3.24", "6"],
    ["Uniform baseline", "2", "2.14", "3"],
    ["Experimental: uniform-gap guarded scores", "3", "2.4", "3"],
    ["Joint gap-guarded (experimental)", "3", "3.12", "3"],
  ];
  await expect(table.locator("tbody tr")).toHaveCount(expected.length);
  for (const [index, row] of expected.entries()) {
    await expect(table.locator("tbody tr").nth(index).locator("th, td")).toHaveText(row);
    await expect(figure.getByRole("listitem").nth(index).locator("strong")).toHaveText(row[3]);
  }
  await page.keyboard.press("Tab");
  const scroll = figure.getByRole("region");
  await expect(scroll).toBeFocused();
  const policy = table.locator("tbody th").first();
  const originalLeft = await policy.evaluate(el => el.getBoundingClientRect().left);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => scroll.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  expect(Math.abs(await policy.evaluate(el => el.getBoundingClientRect().left) - originalLeft)).toBeLessThan(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(figure.getByRole("link", { name: "Original software capture" }))
    .toHaveAttribute("href", "/images/capsule-review/synthetic-policy-comparison.png");
});
