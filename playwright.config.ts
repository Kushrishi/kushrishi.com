import { defineConfig, devices } from "@playwright/test";
// Local qualification can use installed headless engines. CI uses Playwright's pinned defaults.
const chromiumLaunch = { executablePath: process.env.PORTFOLIO_CHROMIUM };
const webkitLaunch = { executablePath: process.env.PORTFOLIO_WEBKIT };

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.BASE_URL || "http://127.0.0.1:3012",
    trace: "retain-on-failure",
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "npm run start -- --hostname 127.0.0.1 --port 3012",
        url: "http://127.0.0.1:3012",
        reuseExistingServer: !process.env.CI,
      },
  projects: [
    { name: "chromium", testIgnore: "**/touch.spec.ts", use: { browserName: "chromium", launchOptions: chromiumLaunch } },
    // Real-model startup uses Chromium's software WebGL. All engines retain the
    // optical plates and unavailable-WebGL recovery checks in portfolio.spec.ts.
    { name: "firefox", testIgnore: ["**/touch.spec.ts", "**/optics-loading.spec.ts"], use: { browserName: "firefox" } },
    { name: "webkit", testIgnore: ["**/touch.spec.ts", "**/optics-loading.spec.ts"], use: { browserName: "webkit", launchOptions: webkitLaunch } },
    { name: "touch-chromium", testMatch: "**/touch.spec.ts", use: { ...devices["Pixel 5"], launchOptions: chromiumLaunch } },
    { name: "touch-webkit", testMatch: "**/touch.spec.ts", use: { ...devices["iPhone 12"], launchOptions: webkitLaunch } },
  ],
});
