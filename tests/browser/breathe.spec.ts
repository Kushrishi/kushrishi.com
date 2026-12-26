import { test, expect } from "@playwright/test";

// The phone-camera page is a static copy of the BreathLens repository's web/camera,
// where the camera and example runs are tested. Here: the short link, files and links.
const files = ["app.js", "capture.js", "core.js", "filters.js", "quality.js", "quality-model.json",
  "range-model.json", "evidence.json", "example-signal.json", "manifest.webmanifest", "sw.js", "icon-192.png"];

test("/breathe opens the phone-camera page with its files", async ({ page }) => {
  const response = await page.goto("/breathe");
  expect(response?.status()).toBe(200);
  expect(page.url()).toContain("/examples/breathlens/camera/index.html");
  await expect(page.locator("h1")).toHaveText("Breathing rate from your fingertip");
  await expect(page.locator("body[data-ready=true]")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Try a stored example" })).toBeVisible();
  for (const file of files) {
    const asset = await page.request.get(`/examples/breathlens/camera/${file}`);
    expect(asset.ok(), file).toBe(true);
  }
  await page.goto("/research/breathlens");
  await expect(page.getByRole("main").locator('a[href="/breathe"]').first()).toBeVisible();
});

test("stopping while the camera is still opening leaves no camera on", async ({ page }) => {
  await page.addInitScript(() => {
    const streams: MediaStream[] = [];
    Object.assign(window, { streams });
    const open = async () => {
      await new Promise(resolve => setTimeout(resolve, 400));
      const stream = document.createElement("canvas").captureStream();
      streams.push(stream);
      return stream;
    };
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: open, enumerateDevices: async () => [] } });
  });
  await page.goto("/breathe");
  await expect(page.locator("body[data-ready=true]")).toHaveCount(1);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.locator("#guide")).toContainText("Stopped before the first reading");
  await expect.poll(() => page.evaluate(() =>
    (window as unknown as { streams: MediaStream[] }).streams.map(s => s.getTracks().map(t => t.readyState).join()).join())).toBe("ended");
});
