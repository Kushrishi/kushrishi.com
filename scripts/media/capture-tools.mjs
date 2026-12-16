// Re-capture the product screenshots shown on project pages from the tools as they are served now.
// Usage: node scripts/media/capture-tools.mjs SITE_BASE NAV_SIM_BASE OUT_DIR
//   SITE_BASE    a server for this repo's public/ folder (e.g. python3 -m http.server -d public 8790)
//   NAV_SIM_BASE a server for navigation-replay's built simulator (npm run build; serve dist/)
// Run it whenever a tool changes; the media check in the 3-hour loop compares tool commit
// dates with these files. Capsule Review's viewer needs its Python server: see README there.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [site, nav, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(process.env.PORTFOLIO_CHROMIUM ? { executablePath: process.env.PORTFOLIO_CHROMIUM } : {});
async function page(w, h) { return browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); }

// BreathLens modulation lab on bidmc_01 (first minute), 780x646 CSS px.
{ const p = await page(780, 646);
  await p.goto(`${site}/examples/breathlens/modulation-lab.html`, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  const crumb = await p.$(".crumb"); if (crumb) await crumb.evaluate((e) => e.remove());
  await p.screenshot({ path: `${out}/breathlens-bidmc01.png` }); await p.close(); }

// Prediction Diff worked report: the "Inspect cases" table filtered to changed predictions.
{ const p = await page(1440, 900);
  await p.goto(`${site}/examples/mrf/report.html`, { waitUntil: "networkidle" });
  const sec = p.locator("section", { has: p.getByRole("heading", { name: "Inspect cases" }) }).first();
  const sel = sec.locator("select").first();
  const opts = await sel.locator("option").allTextContents();
  const changed = opts.find((o) => /changed/i.test(o)); if (changed) await sel.selectOption({ label: changed });
  await p.waitForTimeout(300);
  const box = await sec.boundingBox();
  await p.screenshot({ path: `${out}/prediction-diff-cases.png`, clip: { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, 640) }, fullPage: true });
  await p.close(); }

// Navigation simulator with the weighted terrain demo and an A* route planned.
{ const p = await page(1000, 813);
  await p.goto(nav, { waitUntil: "networkidle" });
  await p.getByLabel("Scenario", { exact: true }).selectOption({ label: "Weighted Terrain Demo" });
  await p.getByLabel("Path planner", { exact: true }).selectOption({ label: "A*" });
  await p.getByRole("button", { name: /plan path/i }).first().click();
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/navigation-simulator.png` }); await p.close(); }

await browser.close();
