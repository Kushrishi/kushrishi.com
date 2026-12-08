import { test, expect } from "@playwright/test";

const routes = [
  "/",
  "/cv",
  "/research/capsule-review",
  "/research/truemargin",
  "/research/model-regression-forensics",
  "/projects/autonomy-simulation-lab",
];

// Check rendered content: shared components can otherwise restore obsolete copy.
test("public pages describe current work without internal process notes", async ({ page }) => {
  for (const route of routes) {
    await page.goto(route);
    const text = await page.locator("main").innerText();
    expect(text).not.toMatch(/Montréal|Montreal/i);
    expect(text).not.toMatch(/owner-side|independent first use remains unestablished|independent landmark validation is (?:next|the next test)|healthcare AI research interests|\bpreflight\b/i);
    if (route !== "/" && route !== "/cv") {
      await expect(page.locator(".case-authorship")).not.toBeEmpty();
      await expect(page.locator(".launch-summary p").last()).not.toBeEmpty();
    }
  }
  await page.goto("/");
  const about = page.locator("#about");
  await expect(about).toContainText("I studied Geomatics Engineering at the University of Calgary and now work as a GNSS Analyst at Xona. My independent projects explore signals, images, spatial data and machine learning.");
  await expect(about).toContainText("I’m interested in how hardware and software shape computing, from GPUs and smartphones to machine learning.");
  await expect(about).toContainText("Outside work, I’m a Lakers fan, enjoy playing and collecting retro games, and stay active. I competed in swimming at the provincial level in high school.");
  await expect(page.locator("footer")).toContainText("Kush Rishi");
});
