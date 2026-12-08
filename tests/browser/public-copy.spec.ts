import { test, expect } from "@playwright/test";

const routes = [
  "/",
  "/cv",
  "/research/capsule-review",
  "/research/truemargin",
  "/research/prediction-diff",
  "/projects/navigation-replay",
];

// Check rendered content: shared components can otherwise restore obsolete copy.
test("public pages describe current work without internal process notes", async ({ page }) => {
  for (const route of routes) {
    await page.goto(route);
    const text = await page.locator("main").innerText();
    const footer = page.locator("footer");
    await expect(footer).toContainText("© 2026 Kush Rishi. All rights reserved.");
    await expect(footer).toContainText("Third-party materials and open-source software retain their respective licences.");
    expect(text).not.toMatch(/Montréal|Montreal/i);
    expect(text).not.toMatch(/owner-side|independent first use remains unestablished|first-use release checks remain unfinished|unresolved artifact reconciliation|six-exam study complete|six-exam comparison|independent landmark validation is (?:next|the next test)|healthcare AI research interests|\bpreflight\b/i);
    if (route !== "/" && route !== "/cv") {
      await expect(page.locator(".case-authorship")).not.toBeEmpty();
      await expect(page.locator(".launch-summary p").last()).not.toBeEmpty();
    }
  }
  await page.goto("/projects/navigation-replay#limits");
  const nativeLimits = page.locator("#limits");
  await expect(nativeLimits).toContainText("reopening JSON reports");
  await expect(nativeLimits).toContainText("Setup by a new user and reopening saved graphical Rerun sessions remain untested");
  await expect(nativeLimits).toContainText("The cause is still unknown");
  await page.goto("/research/capsule-review#limits");
  await expect(page.locator("#limits")).toContainText("I have not tested the review workflow with new users");
  await page.goto("/research/prediction-diff");
  await expect(page.locator(".prediction-exhibit figcaption")).toContainText("three corrections offset three regressions");
  await expect(page.locator(".prediction-exhibit figcaption")).toContainText("Overall accuracy stayed the same");
  await page.goto("/");
  await page.getByText("How the fix works", { exact: true }).click();
  await expect(page.locator("#range-study")).not.toContainText("It uses no employer data.");
  const about = page.locator("#about");
  await expect(about).toContainText("I’m a GNSS Analyst at Xona Space Systems and a Geomatics Engineering graduate of the University of Calgary.");
  await expect(about).toContainText("I built my first PC at five. Over the years, that interest in technology has grown from computer hardware and software to positioning systems and imaging. My independent research draws on that background to explore medical image analysis and machine learning.");
  await expect(about).toContainText("Outside work, I follow the NBA (Lakers fan), play and collect video games, and work on personal projects. I swam competitively at the provincial level in high school and still enjoy staying active.");
  await expect(page.locator("#code-correlation > summary")).toHaveText("How a receiver finds a signal");
  await expect(page.locator("#imaging-optics > summary")).toHaveText("Imaging optics");
  await expect(page.locator("footer")).toContainText("Kush Rishi");
});
