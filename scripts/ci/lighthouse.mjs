// Lighthouse on a phone profile (Moto G Power class, slow 4G, 4x CPU) for the
// main pages, with budgets. Fails CI if a page drops below them.
// Usage: node scripts/ci/lighthouse.mjs [base URL]   (needs a running server)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";

const base = process.argv[2] ?? "http://127.0.0.1:3012";
const routes = ["/", "/research/truemargin", "/research/breathlens", "/notes/how-far-to-trust-an-alignment", "/cv", "/trust"];
const scores = { performance: 0.9, accessibility: 1, "best-practices": 1 };
// LCP here is Lighthouse's simulation, which runs about 1 s above a real throttled
// load (tests/browser/reach.spec.ts measures that one against 2.5 s).
const metrics = { "largest-contentful-paint": 3000, "cumulative-layout-shift": 0.1, "total-blocking-time": 300 };
const out = "lighthouse";
mkdirSync(out, { recursive: true });
const failures = [];
for (const route of routes) {
  const name = route === "/" ? "home" : route.slice(1).replaceAll("/", "-");
  // Best of two runs: one slow run on a shared CI machine should not fail the build.
  let best = null;
  for (let run = 0; run < 2; run++) {
    execFileSync("npx", ["--yes", "lighthouse@13.0.1", base + route, "--quiet", "--chrome-flags=--headless=new --no-sandbox",
      "--only-categories=performance,accessibility,best-practices", "--output=json", "--output=html", `--output-path=${out}/${name}`], { stdio: "inherit" });
    const r = JSON.parse(readFileSync(`${out}/${name}.report.json`, "utf8"));
    if (!best || r.categories.performance.score > best.categories.performance.score) best = r;
  }
  const line = [route];
  for (const [k, min] of Object.entries(scores)) {
    const s = best.categories[k].score;
    line.push(`${k} ${Math.round(s * 100)}`);
    if (s < min) failures.push(`${route}: ${k} ${Math.round(s * 100)} < ${min * 100}`);
  }
  for (const [k, max] of Object.entries(metrics)) {
    const v = best.audits[k].numericValue;
    line.push(`${k} ${k.includes("shift") ? v.toFixed(3) : Math.round(v)}`);
    if (v > max) failures.push(`${route}: ${k} ${v} > ${max}`);
  }
  console.log(line.join(" | "));
}
if (failures.length) { console.error("Over budget:\n" + failures.join("\n")); process.exit(1); }
console.log("All pages within budget.");
