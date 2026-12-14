import { test, expect } from "@playwright/test";

// The browser tools are static pages copied from the project repositories, where
// their full Pyodide runs are tested. Here: they are served, linked and complete.
const tools = [
  { path: "/examples/prediction-diff", project: "/research/prediction-diff", files: ["model_regression_forensics-0.0.1-py3-none-any.whl", "example/policy.json", "example/predictions.csv", "example/metadata.csv", "example/search-outcomes.csv"] },
  { path: "/examples/breathlens", project: "/research/breathlens", files: ["breathlens_modulation-0.2.0rc1-py3-none-any.whl", "example-bidmc_01.csv", "example-reference.json"] },
];

for (const tool of tools) {
  test(`${tool.path} is served with its files and linked from its project page`, async ({ page }) => {
    const response = await page.goto(tool.path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("button", { name: /Try/ }).first()).toBeVisible();
    for (const file of tool.files) {
      const asset = await page.request.get(`${tool.path}/${file}`);
      expect(asset.ok(), file).toBe(true);
    }
    await page.goto(tool.project);
    await expect(page.getByRole("main").locator(`a[href="${tool.path}"]`).first()).toBeVisible();
  });
}
