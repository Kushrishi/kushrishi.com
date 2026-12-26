import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const projects = [
  { title: "TrueMargin", path: "/research/truemargin" },
  { title: "BreathLens", path: "/research/breathlens" },
  { title: "Capsule Review", path: "/research/capsule-review" },
  { title: "Prediction Diff", path: "/research/prediction-diff" },
  { title: "FrameParity", path: "/projects/frameparity" },
];
const routes = ["/", "/cv", ...projects.map(p => p.path), "/notes", "/notes/how-far-to-trust-an-alignment", "/notes/agreement-is-not-accuracy", "/notes/frames-are-not-findings", "/trust"];

test("every page loads without errors or broken images", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  for (const route of routes) {
    // Let link prefetches finish before moving on: WebKit logs a prefetch that
    // the next navigation cancels as a console error, which is not a page fault.
    const response = await page.goto(route, { waitUntil: "networkidle" });
    expect(response?.status(), route).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    const broken = await page.locator("main img").evaluateAll(imgs =>
      (imgs as HTMLImageElement[]).filter(i => i.complete && i.naturalWidth === 0 && i.loading !== "lazy").map(i => i.src));
    expect(broken, route).toEqual([]);
  }
  expect(errors).toEqual([]);
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`no horizontal scrolling at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scroll, route).toBeLessThanOrEqual(width);
    }
  });
}

for (const scheme of ["light", "dark"] as const) {
  test(`WCAG 2.2 AA automated checks, ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const route of routes) {
      await page.goto(route);
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(result.violations, `${route} (${scheme})`).toEqual([]);
    }
  });
}

test("every project card has the same parts, in the same order", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator("#work .work-item");
  await expect(cards).toHaveCount(projects.length);
  for (const [i, p] of projects.entries()) {
    const card = cards.nth(i);
    await expect(card.getByRole("heading", { level: 3 })).toHaveText(p.title);
    // The three medical studies carry one real picture with a note saying what
    // it is; the full charts live on the project pages. The two engineering
    // tools get a compact row without one (fresh-eyes review, 25 Dec 2026, item 10).
    if (i < 3) {
      // TrueMargin leads as the full-width band with its labelled CT.
      await expect(card.locator(".tile-pic .frame, .feature-img")).toHaveCount(1);
      if (i > 0) await expect(card.locator(".tile-pic .tile-note")).not.toBeEmpty();
    } else {
      await expect(card.locator(".tile-pic, svg.fig")).toHaveCount(0);
    }
    await expect(card.locator(".question")).not.toBeEmpty();
    // The result reads as a plain sentence: no bold run-in label.
    await expect(card.locator(".finding")).not.toBeEmpty();
    await expect(card.locator(".finding strong")).toHaveCount(0);
    await expect(card.getByRole("link", { name: "Project page" })).toHaveAttribute("href", p.path);
    await expect(card.getByRole("link", { name: "Code" })).toHaveAttribute("href", /^https:\/\/github\.com\/Kushrishi\//);
  }
});

// Length caps, set from the strongest comparable sites (Barron, Shankar, Olah:
// 10-30 words per entry, a bio of about 60). Kush, 16 Dec 2026: nothing long.
test("the home page stays short", async ({ page }) => {
  await page.goto("/");
  const words = async (sel: string) => (await page.locator(sel).allInnerTexts()).map(t => t.trim().split(/\s+/).length);
  for (const n of await words("#work .work-item .finding")) expect(n).toBeLessThanOrEqual(25);
  for (const n of await words("#work .work-item .question")) expect(n).toBeLessThanOrEqual(15);
  const news = await words(".news");
  expect(news.length).toBeLessThanOrEqual(3);
  for (const n of news) expect(n).toBeLessThanOrEqual(25);
  for (const n of await words(".sub")) expect(n).toBeLessThanOrEqual(40);
  expect((await words("#about .prose")).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(70);
});

test("the magnifier opens each figure full size and closes from the keyboard", async ({ page }) => {
  for (const p of projects.slice(0, 3)) {
    await page.goto(p.path);
    const button = page.getByRole("button", { name: `Enlarge the ${p.title} figure` });
    await button.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: p.title });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("svg.fig")).toBeVisible();
    await expect(dialog.locator("figcaption")).not.toBeEmpty();
    await expect(dialog.getByRole("link", { name: "Source data" })).toHaveAttribute("href", /data\/figures\/.+\.json$/);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  }
});

test("project pages share one layout and link to each other", async ({ page }) => {
  for (const [i, p] of projects.entries()) {
    await page.goto(p.path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.title);
    for (const section of ["The problem", "What I built", "What I found", "What it does not show", "Each result and its evidence", "Cite"]) {
      await expect(page.getByRole("heading", { level: 2, name: section, exact: true }), `${p.path}: ${section}`).toBeVisible();
    }
    await expect(page.getByRole("button", { name: `Enlarge the ${p.title} figure` })).toBeVisible();
    const next = projects[(i + 1) % projects.length];
    await expect(page.getByRole("navigation", { name: "More work" }).getByRole("link", { name: new RegExp(next.title) })).toHaveAttribute("href", next.path);
  }
});

test("content and navigation work without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto((process.env.BASE_URL || "http://127.0.0.1:3012") + "/");
  await expect(page.getByRole("heading", { level: 1, name: "Kush Rishi" })).toBeVisible();
  await expect(page.locator("#work .tile-pic .frame, #work .feature-img")).toHaveCount(3);
  // Without script the TrueMargin lead image shows every layer at once.
  await page.goto((process.env.BASE_URL || "http://127.0.0.1:3012") + "/research/truemargin");
  await expect(page.locator(".lead-figure .ct-steps")).not.toHaveAttribute("data-step", /./);
  await expect(page.locator(".lead-figure img.layer-warn")).toHaveCSS("opacity", "1");
  await expect(page.locator(".lead-figure g.layer-miss")).toHaveCSS("opacity", "1");
  await page.goto((process.env.BASE_URL || "http://127.0.0.1:3012") + "/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "CV" }).click();
  await expect(page).toHaveURL(/\/cv$/);
  await context.close();
});

test("copy stays plain: no em dashes or stock phrases", async ({ page }) => {
  for (const route of routes) {
    await page.goto(route);
    const text = await page.locator("main").innerText();
    expect(text, route).not.toMatch(/—/);
    expect(text, route).not.toMatch(/\b(delve|leverag|cutting-edge|seamless|robust solution|state-of-the-art|passionate|unlock|empower|game-chang|showcas|harness(?! the)|tapestry|pivotal|crucial|furthermore|moreover|additionally|it'?s worth noting|holistic|synerg|paradigm|meticulous|testament|in conclusion|in summary|deep dive|world-class|best-in-class|effortless|actionable|embark|honest(ly)?)\b/i);
    // Canadian spelling: -our, -re and -ize (colour, centre, randomized).
    expect(text, route).not.toMatch(/\b(randomis|summaris|generalis|organis|optimis|normalis|synchronis|recognis|minimis|maximis|visualis)\w*/i);
    expect(text, route).not.toMatch(/\b(color|colors|favor|favored|behavior|neighbor)\b/i);
  }
});

test("every project leads with a question", async () => {
  const src = readFileSync(join(process.cwd(), "lib/work.ts"), "utf8");
  const questions = [...src.matchAll(/question: "([^"]+)"/g)].map(m => m[1]);
  expect(questions).toHaveLength(projects.length);
  for (const q of questions) expect(q, q).toMatch(/\?$/);
});

test("share images exist for every page type", async ({ page, request }) => {
  for (const route of ["/", ...projects.map(p => p.path)]) {
    await page.goto(route);
    const og = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    expect(og, route).toBeTruthy();
    const res = await request.get(new URL(og!).pathname + new URL(og!).search);
    expect(res.status(), route).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
    await expect(page.locator('meta[property="og:image:width"]').first()).toHaveAttribute("content", "1200");
  }
});

test("each project's share image is the render its other copies came from", () => {
  // scripts/presence/media_copies.py write records every copy (README hero,
  // profile card, share image) of one render; re-rendering one without the
  // others fails here, and the daily status run checks the copies on GitHub.
  const record = JSON.parse(readFileSync(join(process.cwd(), "data/figures/media-copies.json"), "utf8"));
  for (const [slug, row] of Object.entries(record.projects) as [string, { site_share: { path: string; sha256: string } }][]) {
    const got = createHash("sha256").update(readFileSync(join(process.cwd(), row.site_share.path))).digest("hex");
    expect(got, `${slug}: re-run media_copies.py write after render-media.mjs`).toBe(row.site_share.sha256);
  }
});

test("unknown routes return a noindex 404", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  const robots = await page.locator('meta[name="robots"]').evaluateAll(tags => tags.map(t => t.getAttribute("content") || ""));
  expect(robots.some(v => v.includes("noindex"))).toBe(true);
});

test("retired project returns 410 without indexing", async ({ request }) => {
  for (const path of ["/projects/prairiereach", "/projects/prairiereach/opengraph-image"]) {
    const response = await request.get(path);
    expect(response.status()).toBe(410);
    expect(response.headers()["x-robots-tag"]).toContain("noindex");
  }
});

test("the old CV link opens the current CV", async ({ request }) => {
  const response = await request.get("/Kush-Rishi-CV.pdf", { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(response.headers()["location"]).toBe("/Kush-Rishi-Academic-CV.pdf");
});

test("every route publishes one linked identity in structured data", async ({ request }) => {
  for (const route of routes) {
    const html = await (await request.get(route)).text();
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1]));
    const nodes = blocks.flatMap(b => b["@graph"] ?? [b]);
    const person = nodes.find(n => n["@type"] === "Person");
    expect(person?.["@id"], route).toBe("https://kushrishi.com/#person");
    expect(person?.sameAs, route).toContain("https://orcid.org/0009-0005-5799-1268");
    expect(person?.sameAs, route).toContain("https://huggingface.co/Kushrishi");
    if (projects.some(p => p.path === route)) {
      const software = nodes.find(n => n["@type"] === "SoftwareSourceCode");
      expect(software?.codeRepository, route).toMatch(/^https:\/\/github\.com\/Kushrishi\//);
    }
  }
  const llms = await (await request.get("/llms.txt")).text();
  for (const p of projects) expect(llms).toContain(`https://kushrishi.com${p.path}`);
});

test("notes publish an RSS feed that lists every note", async ({ page, request }) => {
  const feed = await request.get("/notes/feed.xml");
  expect(feed.status()).toBe(200);
  const xml = await feed.text();
  await page.goto("/notes");
  // Feed readers find the feed from the page; no visible link sends people to raw XML
  // (Chrome 158 removed XSLT, so a styled feed is not an option).
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute("href", /\/notes\/feed\.xml$/);
  await expect(page.locator('a[href$="feed.xml"]')).toHaveCount(0);
  const links = await page.locator("main li h2 a").evaluateAll(as => as.map(a => (a as HTMLAnchorElement).pathname));
  expect(links.length).toBeGreaterThan(0);
  for (const path of links) expect(xml).toContain(`<link>https://kushrishi.com${path}</link>`);
});

test("CV PDFs were rendered from the current CV data", async ({ page }) => {
  // scripts/cv/render-pdf.mjs records a hash of the text each PDF was printed from.
  // If this fails, a fact in lib/cv.ts or lib/work.ts changed: run `npm run cv` and commit the PDFs.
  const rendered = JSON.parse(readFileSync(join(__dirname, "../../data/cv/rendered.json"), "utf8")) as Record<string, { route: string; sha256: string }>;
  for (const { route, sha256 } of Object.values(rendered)) {
    await page.goto(route);
    const text = await page.evaluate(() => {
      const main = document.querySelector("main.sheet") as HTMLElement;
      return `${main.dataset.footer}\n${(main.textContent ?? "").replace(/\s+/g, " ").trim()}`;
    });
    expect(createHash("sha256").update(text).digest("hex"), `${route}: run npm run cv`).toBe(sha256);
  }
});

test("CV downloads are served as PDFs", async ({ request }) => {
  for (const [path, saved] of [["/Kush-Rishi-Academic-CV.pdf", "Kush_Rishi_CV.pdf"], ["/Kush-Rishi-Engineering-Resume.pdf", "Kush_Rishi_Resume.pdf"]]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"]).toContain("application/pdf");
    // A saved copy should be named for the person, not the site's file path.
    expect(res.headers()["content-disposition"], path).toBe(`inline; filename="${saved}"`);
  }
});

test("figure marks explain themselves on hover", async ({ page }) => {
  await page.goto("/research/truemargin");
  const mark = page.locator("#result .thumb [data-tip]").first();
  await mark.scrollIntoViewIfNeeded();
  // Smooth scrolling can still be moving the figure when the pointer arrives,
  // so the first hover may land beside the mark. A person just moves again.
  await expect(async () => {
    await mark.hover({ force: true });
    await expect(page.locator("#result .tip")).not.toBeEmpty({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
});

test.describe("on a touch phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("tapping a figure mark shows its value", async ({ page }) => {
    await page.goto("/research/prediction-diff");
    const mark = page.locator(".project-lead .tips [data-tip], .tips [data-tip]").first();
    await mark.scrollIntoViewIfNeeded();
    await mark.tap({ force: true, position: { x: 4, y: 4 } });
    await expect(page.locator(".tip").first()).toContainText(/in both versions|became|answers/);
  });
});

test("every project reports its results in the shared trust format", async ({ page }) => {
  for (const p of projects) {
    await page.goto(p.path);
    const section = page.locator("#trust");
    // The evidence is folded on the project page, one tap away.
    await section.locator("> summary").click();
    const cards = section.locator("article");
    expect(await cards.count(), p.path).toBeGreaterThan(0);
    for (const card of await cards.all()) {
      await expect(card.locator("h3")).not.toBeEmpty();
      await card.locator("summary").click();
      for (const row of ["Number", "Uncertainty", "Checked on", "Does not show"]) await expect(card.getByText(row, { exact: true })).toBeVisible();
      await expect(card.getByRole("img", { name: /^Evidence level [1-5] of 5$/ })).toBeVisible();
    }
    await expect(section.getByRole("link", { name: "About this format" })).toHaveAttribute("href", "/trust");
  }
  await page.goto("/trust");
  await expect(page.getByRole("img", { name: "Every result by evidence level" })).toBeVisible();
});
