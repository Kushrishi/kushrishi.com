import { defineConfig, devices } from "@playwright/test";
// Local qualification can use installed headless engines. CI uses Playwright's pinned defaults.
const chromiumLaunch = { executablePath: process.env.PORTFOLIO_CHROMIUM };
const webkitLaunch = { executablePath: process.env.PORTFOLIO_WEBKIT };

const deviceMatrix: [string, (typeof devices)[string]][] = [
  ["iPhone SE", devices["iPhone SE"]],
  ["iPhone 15", devices["iPhone 15"]],
  ["iPhone 15 landscape", devices["iPhone 15 landscape"]],
  ["iPhone 15 Pro Max", devices["iPhone 15 Pro Max"]],
  ["Pixel 7", devices["Pixel 7"]],
  ["Galaxy S9+", devices["Galaxy S9+"]],
  ["Galaxy Tab S9", devices["Galaxy Tab S9"]],
  ["iPad Mini", devices["iPad Mini"]],
  ["iPad (gen 11) landscape", devices["iPad (gen 11) landscape"]],
  ["iPad Pro 11", devices["iPad Pro 11"]],
  ["MacBook Safari", { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }],
  ["Laptop Chrome", { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 768 } }],
  ["Desktop Edge 1080p", { ...devices["Desktop Edge"], viewport: { width: 1920, height: 1080 } }],
  ["Desktop Firefox 1440p", { ...devices["Desktop Firefox"], viewport: { width: 2560, height: 1440 } }],
];

// Locally, PORTFOLIO_DEVICE_ENGINE=chromium runs every profile in the installed
// Chromium when WebKit or Firefox cannot be downloaded. CI uses the real engines.
function forEngine(device: (typeof devices)[string]) {
  const forced = process.env.PORTFOLIO_DEVICE_ENGINE as "chromium" | undefined;
  const engine = forced ?? device.defaultBrowserType;
  const launchOptions = engine === "chromium" ? chromiumLaunch : engine === "webkit" ? webkitLaunch : {};
  const use = { ...device, browserName: engine, launchOptions };
  // Firefox has no mobile emulation; none of the Firefox profiles above are mobile.
  if (engine === "firefox") delete (use as { isMobile?: boolean }).isMobile;
  if (forced) delete (use as { channel?: string }).channel;
  return use;
}

export default defineConfig({
  testDir: "./tests/browser",
  // Visual baselines live next to the tests; see tests/browser/visual.spec.ts.
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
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
    { name: "chromium", testIgnore: /visual\.spec\.ts/, use: { browserName: "chromium", launchOptions: chromiumLaunch } },
    { name: "firefox", testIgnore: /visual\.spec\.ts/, use: { browserName: "firefox" } },
    { name: "webkit", testIgnore: /visual\.spec\.ts/, use: { browserName: "webkit", launchOptions: webkitLaunch } },
    // Pixel snapshots run in one engine on Linux (see visual.spec.ts).
    { name: "visual", testMatch: /visual\.spec\.ts/, use: { browserName: "chromium", launchOptions: chromiumLaunch } },
    // Real device profiles (screen size, pixel ratio, touch, user agent) for the
    // touch, layout and navigation checks in devices.spec.ts. iPhone and iPad run
    // in WebKit, the Safari engine; Android in Chromium.
    ...deviceMatrix.map(([name, device]) => ({
      name,
      testMatch: /devices\.spec\.ts/,
      use: forEngine(device),
    })),
  ],
});
