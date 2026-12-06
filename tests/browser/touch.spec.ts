import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const orientation of ["portrait", "landscape"] as const) {
  test(`touch Atlas panels and examples work in ${orientation}`, async ({ page, viewport }) => {
    // Four complete panel interactions and accessibility scans share this test.
    test.setTimeout(60_000);
    const width = orientation === "portrait" ? viewport!.width : viewport!.height;
    const height = orientation === "portrait" ? viewport!.height : viewport!.width;
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/");
    await page.getByRole("link", { name: "Explore the atlas", exact: true }).tap();
    await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
    const nav = page.getByRole("navigation", { name: "Research stations" });
    const dialog = page.getByRole("dialog");

    for (const station of ["Capsule Review", "Registration error", "Model comparison", "Spatial systems"]) {
      await nav.getByRole("link", { name: new RegExp(station) }).tap();
      await expect(dialog.locator("[data-demo]")).toBeVisible();
      const dimensions = await dialog.evaluate(element => ({ scroll: element.scrollWidth, width: element.clientWidth }));
      expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width);

      if (station === "Capsule Review") {
        await dialog.getByRole("button", { name: "Bookmark frame 1", exact: true }).tap();
        await expect(dialog.getByRole("status")).toHaveText("1 bookmarked");
      } else if (station === "Registration error") {
        await dialog.getByRole("button", { name: "Align contours" }).tap();
        await expect(dialog.getByRole("slider", { name: "Horizontal shift" })).toHaveValue("0");
      } else if (station === "Model comparison") {
        await dialog.getByRole("button", { name: "Changed 4" }).tap();
        await expect(dialog.getByRole("status")).toHaveText("4 shown");
      } else {
        await dialog.getByRole("gridcell", { name: "Row 4, column 4", exact: true }).tap();
        await expect(dialog.getByRole("status")).toHaveText("No route");
        await dialog.getByRole("button", { name: "Reset route" }).tap();
        await expect(dialog.getByRole("status")).toHaveText("14 steps");
      }
      const accessibility = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(accessibility.violations).toEqual([]);
      await dialog.getByRole("button", { name: "Close project" }).tap();
      await expect(dialog).not.toBeVisible();
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    }
    expect(errors).toEqual([]);
  });

  test(`touch project navigation and CV work in ${orientation}`, async ({ page, viewport }, testInfo) => {
    // Keep navigation and evidence capture independent of the four-panel exercise.
    test.setTimeout(60_000);
    const width = orientation === "portrait" ? viewport!.width : viewport!.height;
    const height = orientation === "portrait" ? viewport!.height : viewport!.width;
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/");
    await page.getByRole("link", { name: "Explore the atlas", exact: true }).tap();
    await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
    const nav = page.getByRole("navigation", { name: "Research stations" });
    const dialog = page.getByRole("dialog");

    await nav.getByRole("link", { name: /Capsule Review/ }).tap();
    await dialog.getByRole("link", { name: "View project and evidence" }).tap();
    await expect(page.locator("h1")).toHaveText("Capsule Review");
    await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "CV", exact: true }).tap();
    await expect(page).toHaveURL(/\/cv$/);
    const download = page.getByRole("link", { name: "Download CV (PDF)" });
    await expect(download).toBeVisible();
    const response = await page.request.get((await download.getAttribute("href"))!);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    await page.getByRole("link", { name: "Portfolio", exact: true }).tap();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("navigation", { name: "Principal projects" })).toBeVisible();
    await expect(page.locator("h1")).toHaveText("Making sense of signals, images and space.");
    await expect(page.getByRole("link", { name: "KR · Kush Rishi, home" })).toContainText("Kush Rishi");
    const heading = await page.locator("h1").boundingBox();
    const projectLinks = await page.getByRole("navigation", { name: "Principal projects" }).boundingBox();
    if (width <= 760) expect(projectLinks!.y).toBeGreaterThanOrEqual(heading!.y + heading!.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await testInfo.attach(`home-${orientation}`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
    expect(errors).toEqual([]);
  });
}
