import { defineConfig, devices } from "@playwright/test";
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
    { name: "chromium", testIgnore: "**/touch.spec.ts", use: { browserName: "chromium" } },
    { name: "firefox", testIgnore: "**/touch.spec.ts", use: { browserName: "firefox" } },
    { name: "webkit", testIgnore: "**/touch.spec.ts", use: { browserName: "webkit" } },
    { name: "touch-chromium", testMatch: "**/touch.spec.ts", use: { ...devices["Pixel 5"] } },
    { name: "touch-webkit", testMatch: "**/touch.spec.ts", use: { ...devices["iPhone 12"] } },
  ],
});
