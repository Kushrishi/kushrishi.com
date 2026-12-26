// Render share images, figure PNGs and profile cards from the /kit page.
// Usage: npm run build && npm run start, then
//   node scripts/figures/render-media.mjs [BASE_URL] [EXTRA_OUT_DIR]
// Writes Open Graph and Twitter images next to each route, full-resolution
// figures to public/media/figures/, and, if EXTRA_OUT_DIR is given, the whole
// set (with 2x share images and GitHub cards) there too.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { join } from "node:path";

const base = process.argv[2] || "http://127.0.0.1:3012";
const extra = process.argv[3];
const root = new URL("../..", import.meta.url).pathname;
const routes = {
  capsule: ["research/capsule-review", "capsule-review"],
  truemargin: ["research/truemargin", "truemargin"],
  breathlens: ["research/breathlens", "breathlens"],
  mrf: ["research/prediction-diff", "prediction-diff"],
  navigation: ["projects/frameparity", "frameparity"],
};

const browser = await chromium.launch();
async function shoot(scale, jobs) {
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: scale, colorScheme: "light" });
  await page.goto(`${base}/kit`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  for (const [id, path] of jobs) {
    mkdirSync(join(path, ".."), { recursive: true });
    // Clip to whole CSS pixels so a 1200x630 card is exactly 1200x630.
    const el = page.locator(`#${id}`);
    await el.scrollIntoViewIfNeeded();
    // Layered images (the TrueMargin CT) need a moment to paint once in view.
    await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(300);
    const b = await el.boundingBox();
    await page.screenshot({ path, clip: { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) } });
  }
  await page.close();
}

const share = [["social-home", join(root, "app/opengraph-image.png")]];
for (const [id, [route]] of Object.entries(routes)) share.push([`social-${id}`, join(root, "app", route, "opengraph-image.png")]);
await shoot(1, share);
for (const [, path] of share) {
  copyFileSync(path, path.replace("opengraph-image.png", "twitter-image.png"));
}
const figures = Object.entries(routes).map(([id, [, slug]]) => [`figure-${id}`, join(root, "public/media/figures", `${slug}.png`)]);
await shoot(3, figures);

if (extra) {
  const jobs2x = [["social-home", join(extra, "share", "home.png")], ["github-home", join(extra, "github", "home.png")]];
  for (const [id, [, slug]] of Object.entries(routes)) {
    jobs2x.push([`social-${id}`, join(extra, "share", `${slug}.png`)]);
    jobs2x.push([`github-${id}`, join(extra, "github", `${slug}.png`)]);
  }
  // README heroes at 1600x1000 (800x500 at 2x), the size every repository's docs/assets/overview.png uses.
  await shoot(2, Object.entries(routes).map(([id, [, slug]]) => [`hero-${id}`, join(extra, "hero", `${slug}.png`)]));
  await shoot(2, jobs2x);
  mkdirSync(join(extra, "figures"), { recursive: true });
  for (const [, path] of figures) copyFileSync(path, join(extra, "figures", path.split("/").pop()));
}
await browser.close();
writeFileSync(join(root, "public/media/figures/README.txt"),
  "Project figures at 2400x1500, rendered from /kit by scripts/figures/render-media.mjs.\nData: data/figures/*.json, extracted by scripts/figures/extract.py from each project repository.\n");
console.log("rendered", share.length, "share images and", figures.length, "figures");
