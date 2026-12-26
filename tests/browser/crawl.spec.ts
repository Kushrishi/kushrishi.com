import { test, expect } from "@playwright/test";

// Follows every link on the site from the home page, the way a reader
// clicking around would, and checks that each page and file exists, that
// every #anchor points at something on its page, and that every image
// loads. Outside links are checked weekly against the live site
// (.github/workflows/links.yml), since other sites change on their own.

test("every link, anchor and image on the site works", async ({ page, request, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "one engine is enough for a link crawl");
  test.setTimeout(240_000);
  const origin = new URL(baseURL!).origin;
  const seen = new Set<string>();
  const queue = ["/", "/cv", "/notes", "/trust", "/llms.txt", "/notes/feed.xml"];
  const anchors: { from: string; to: string }[] = [];
  const problems: string[] = [];
  const files = new Set<string>();

  while (queue.length) {
    const path = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    const response = await page.goto(path);
    const status = response?.status() ?? 0;
    if (status !== 200) { problems.push(`${path} returned ${status}`); continue; }
    if (!(response?.headers()["content-type"] ?? "").includes("text/html")) continue;
    await page.waitForLoadState("load");

    const broken = await page.evaluate(async () => {
      const imgs = Array.from(document.images);
      for (const img of imgs) { img.loading = "eager"; }
      await Promise.all(imgs.map(img => (img.complete ? null : new Promise(r => { img.onload = img.onerror = r; }))));
      return imgs.filter(img => img.naturalWidth === 0).map(img => img.currentSrc || img.src);
    });
    for (const src of broken) problems.push(`${path}: image does not load ${src}`);

    const links = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLAnchorElement | HTMLLinkElement>("a[href], link[rel='alternate'][href], link[rel='icon'][href], link[rel='apple-touch-icon'][href]")).map(a => a.href),
    );
    for (const href of links) {
      const url = new URL(href, origin + path);
      if (url.origin !== origin) continue;
      const target = url.pathname + url.search;
      if (url.hash.length > 1) anchors.push({ from: path, to: target + url.hash });
      if (/\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.endsWith(".html")) files.add(target);
      else if (!seen.has(target)) queue.push(target);
    }
  }

  for (const file of files) {
    const r = await request.get(file);
    if (r.status() !== 200) problems.push(`${file} returned ${r.status()}`);
  }

  for (const { from, to } of anchors) {
    const [target, id] = to.split("#");
    await page.goto(target);
    const found = await page.evaluate(id => !!document.getElementById(decodeURIComponent(id)) || !!document.getElementsByName(decodeURIComponent(id)).length, id);
    if (!found) problems.push(`${from} links to ${to}, but that anchor does not exist`);
  }

  expect(problems).toEqual([]);
  // A floor, so a crawl that silently stops early cannot pass.
  expect(seen.size).toBeGreaterThan(15);
});

test("addresses people guess lead to the right page", async ({ page }) => {
  const guesses = {
    "/projects/truemargin": "/research/truemargin",
    "/breathlens": "/research/breathlens",
    "/work/capsule-review": "/research/capsule-review",
    "/research/frameparity": "/projects/frameparity",
    "/research/navigation-replay": "/projects/frameparity",
    "/research": "/#work",
    "/projects": "/#work",
    "/about": "/#about",
    "/resume": "/cv",
  };
  for (const [guess, target] of Object.entries(guesses)) {
    const response = await page.goto(guess);
    // A page already visited can come back from the browser cache as 304.
    expect([200, 304], guess).toContain(response?.status());
    const url = new URL(page.url());
    expect(url.pathname + url.hash, guess).toBe(target);
  }
  // The real pages under the same folders still open.
  for (const path of ["/research/truemargin", "/projects/frameparity"]) {
    await page.goto(path);
    expect(new URL(page.url()).pathname).toBe(path);
  }
});
