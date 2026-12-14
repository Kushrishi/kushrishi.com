import { defineConfig } from "@playwright/test";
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
    { name: "chromium", use: { browserName: "chromium", launchOptions: chromiumLaunch } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit", launchOptions: webkitLaunch } },
  ],
});
