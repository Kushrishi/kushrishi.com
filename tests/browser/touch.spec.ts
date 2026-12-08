import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { lightTableRenderingTests } from "./light-table-rendering";

lightTableRenderingTests(true);

for (const orientation of ["portrait", "landscape"] as const) {
  test(`touch Atlas panels and examples work in ${orientation}`, async ({ page, viewport }) => {
    // Four complete panel interactions and accessibility scans share this test.
    test.setTimeout(60_000);
    const width = orientation === "portrait" ? viewport!.width : viewport!.height;
    const height = orientation === "portrait" ? viewport!.height : viewport!.width;
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/#harbor-title");
    await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
    const nav = page.getByRole("navigation", { name: "Research stations" });
    const dialog = page.getByRole("dialog");

    for (const station of ["Capsule Review", "TrueMargin", "Prediction Diff", "Navigation & Replay"]) {
      await nav.getByRole("link", { name: new RegExp(station) }).tap();
      await expect(dialog.locator("[data-demo]")).toBeVisible();
      const dimensions = await dialog.evaluate(element => ({ scroll: element.scrollWidth, width: element.clientWidth }));
      expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width);

      if (station === "Capsule Review") {
        await dialog.getByRole("button", { name: "Bookmark frame 1", exact: true }).tap();
        await expect(dialog.getByRole("status")).toHaveText("1 bookmarked");
      } else if (station === "TrueMargin") {
        await dialog.getByRole("button", { name: "Align contours" }).tap();
        await expect(dialog.getByRole("slider", { name: "Horizontal shift" })).toHaveValue("0");
      } else if (station === "Prediction Diff") {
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
    await page.goto("/#harbor-title");
    await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
    const nav = page.getByRole("navigation", { name: "Research stations" });
    const dialog = page.getByRole("dialog");

    await nav.getByRole("link", { name: /Capsule Review/ }).tap();
    await dialog.getByRole("link", { name: "View project and evidence" }).tap();
    await expect(page.locator("h1")).toHaveText("Capsule Review");
    await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Academic CV", exact: true }).tap();
    await expect(page).toHaveURL(/\/cv$/);
    const download = page.getByRole("link", { name: "Download CV (PDF)" });
    await expect(download).toBeVisible();
    const response = await page.request.get((await download.getAttribute("href"))!);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    await page.getByRole("link", { name: "Kush Rishi, home", exact: true }).tap();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("h1")).toHaveAccessibleName(/^Kush Rishi\.?$/i);
    await expect(page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Work" })).toBeInViewport();
    await page.getByText("How a receiver finds a signal", { exact:true }).tap();
    await page.getByRole("button", { name: "Find peak", exact: true }).tap();
    await expect(page.getByRole("slider", { name: /Trial delay/ })).toHaveValue("6");
    await page.getByText("How a receiver finds a signal", { exact:true }).tap();
    await page.getByText("Imaging optics", { exact:true }).tap();
    await page.getByRole("button", { name: "Glass", exact: true }).tap();
    await expect(page.getByRole("button", { name: "Glass", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await testInfo.attach(`home-${orientation}`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
    expect(errors).toEqual([]);
  });
}

test("the light table offers touch controls for a saved navigation measurement", async ({page}) => {
  await page.goto("/#work");
  const work = page.locator("#work");
  await work.getByRole("button",{name:"Inspect Navigation & Replay on the light table"}).tap();
  const position = work.getByRole("button",{name:"Position",exact:true});
  await position.tap();
  await expect(position).toHaveAttribute("aria-pressed","true");
  await expect(work.locator("figcaption")).toContainText("(8.31, 13.87)");
  await expect(work.getByRole("link",{name:/Open Navigation & Replay/})).toHaveAttribute("href","/projects/navigation-replay");
});

test("Map choices are separated and selectable by touch", async ({ page }) => {
  await page.goto("/#harbor-title");
  const atlas = page.locator("#atlas");
  await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
  const destination = atlas.getByRole("combobox", { name: "Destination", exact: true });
  await destination.selectOption("workshop");
  const fast = atlas.getByRole("button", { name: "Fast travel", exact: true });
  await fast.tap();
  const dialog = page.getByRole("dialog");
  const prediction = dialog.getByRole("button", { name: /^Prediction Diff/ });
  const navigation = dialog.getByRole("button", { name: /^Navigation & Replay/ });
  const a = (await prediction.boundingBox())!;
  const b = (await navigation.boundingBox())!;
  expect(b.y - (a.y + a.height)).toBeGreaterThanOrEqual(11.5);
  await prediction.tap();
  await expect(dialog.locator("[data-demo]")).toBeVisible();
  await dialog.getByRole("button", { name: "Close project" }).tap();
  await fast.tap();
  await navigation.tap();
  await expect(dialog.getByRole("heading", { name: "Navigation & Replay", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Close project" }).tap();
  await expect(dialog).not.toBeVisible();
  await destination.selectOption("arcade");
  await fast.tap();
  await dialog.getByRole("link", { name: /^Read biography/ }).tap();
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/#about$/);
  await page.goto("/#harbor-title");
  await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
  await destination.selectOption("pier");
  await fast.tap();
  await dialog.getByRole("link", { name: /^Academic CV/ }).tap();
  await expect(page).toHaveURL(/\/cv$/);
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
});
