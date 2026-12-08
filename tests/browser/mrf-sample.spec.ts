import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { test, expect, type Page } from "@playwright/test";

// Independently counted from the pinned public policy/CSV, not the rendered DOM.
const regressedCaseIds = [
  "23a0cff9d69cd1e92f5c06c57cd8a9dbc0651b9bbf0d44e0cce89c9af8bdd9fc",
  "35c2c0b01f68928ef41239451ac6e86076363725a9a3b3633523d02466eca253",
  "18336f14baf8683bd249a78f26edfb10cd00529ca9c0159f85fc96832dcc0930",
];
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

async function inspectRegressions(page: Page) {
  await expect(page.getByRole("heading", { name: "Model release investigation", exact: true })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Snapshot scope" })).toContainText("Public saved-prediction snapshot");
  await expect(page.locator("#decision-overview")).toContainText("Candidate policy result: Pass");
  await expect(page.locator("#decision-overview")).toContainText("8 changed predictions");
  await expect(page.locator("#decision-overview")).toContainText("3 new errors");
  await expect(page.getByRole("status")).toHaveText("8 of 1969 cases");

  const outcome = page.getByLabel("Candidate outcome");
  await outcome.focus();
  await expect(outcome).toBeFocused();
  await outcome.selectOption("regressed");
  await expect(page.getByRole("status")).toHaveText("3 of 1969 cases");
  await expect(page.locator("#cases tbody tr:visible")).toHaveCount(3);
  await expect(page.locator("#cases tbody tr:visible").first()).toContainText("Do you charge extra for duplicate cards?");
  const visibleIds = await page.locator("#cases tbody tr:visible .case-id").allTextContents();
  expect(visibleIds.map((value) => JSON.parse(value))).toEqual(regressedCaseIds);

  const exportPending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export visible case IDs" }).click();
  const exported = await exportPending;
  expect(exported.suggestedFilename()).toBe("case-ids.json");
  const exportedPath = await exported.path();
  expect(exportedPath).not.toBeNull();
  expect(JSON.parse(readFileSync(exportedPath!, "utf8"))).toEqual(regressedCaseIds);

  const search = page.getByRole("searchbox", { name: "Search cases or labels" });
  await search.fill(regressedCaseIds[0]);
  await expect(page.getByRole("status")).toHaveText("1 of 1969 cases");
  await expect(page.locator("#cases tbody tr:visible")).toHaveCount(1);
  await search.fill("no-matching-case-in-this-fixture");
  await expect(page.getByRole("status")).toHaveText("0 of 1969 cases");
  await search.clear();
  await outcome.selectOption("all");
  await expect(page.getByRole("status")).toHaveText("1969 of 1969 cases");
  await outcome.selectOption("different");
  await expect(page.getByRole("status")).toHaveText("8 of 1969 cases");
}

test("MRF sample supports real case inspection and an offline downloaded workflow", async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000); // Includes a second 1,969-row report inspection and offline file export.
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/research/model-regression-forensics");
  await expect(page.locator(".launch-metadata")).toContainText("Maintenance");
  await expect(page.getByRole("link", { name: "Reproduce from source", exact: true })).toHaveAttribute("href", /8d72cc3afd07e93d5e3fb6906900c5b1b26078de/);

  const downloadPending = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download report (HTML)", exact: true }).click();
  const downloaded = await downloadPending;
  expect(downloaded.suggestedFilename()).toBe("mrf-release-comparison.html");
  const localReport = testInfo.outputPath("mrf-release-comparison.html");
  await downloaded.saveAs(localReport);
  const provenanceResponse = await page.request.get("/examples/mrf/provenance.json");
  expect(provenanceResponse.ok()).toBe(true);
  const provenance = await provenanceResponse.json();
  expect(sha256(readFileSync(localReport))).toBe(provenance.generator.published_report_sha256);

  await page.getByRole("link", { name: /^Open sample report/ }).first().click();
  await expect(page).toHaveURL(/\/examples\/mrf\/report\.html$/);
  await inspectRegressions(page);

  // This WebKit runtime rejects even a tiny file:// control when offline at
  // context creation. Block all HTTP(S) and service workers before opening the
  // downloaded file, require zero network attempts, then enable offline
  // emulation before exercising the unchanged real inspection/export workflow.
  const offline = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
  const networkAttempts: string[] = [];
  offline.on("request", (request) => {
    if (/^https?:\/\//.test(request.url())) networkAttempts.push(request.url());
  });
  await offline.route(/^https?:\/\//, (route) => route.abort("internetdisconnected"));
  try {
    const localPage = await offline.newPage();
    localPage.on("pageerror", (error) => errors.push(error.message));
    await localPage.goto(pathToFileURL(localReport).href);
    expect(new URL(localPage.url()).protocol).toBe("file:");
    expect(networkAttempts, "The standalone report must start without HTTP(S)").toEqual([]);
    await offline.setOffline(true);
    expect(await localPage.evaluate(() => navigator.onLine)).toBe(false);
    await inspectRegressions(localPage);
    expect(networkAttempts, "Inspection and export must make no HTTP(S) requests").toEqual([]);
    expect(await localPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expect(localPage.getByRole("heading", { name: "Input attribution" })).toBeVisible();
    await expect(localPage.locator("body")).toContainText("CC BY 4.0");
  } finally {
    await offline.close();
  }
  expect(errors).toEqual([]);
});
