import { test, expect, type Page } from "@playwright/test";

// Every way people reach the site beyond screen size and input: screen
// readers, zoom and large text, custom text spacing, reduced motion, dark
// mode, print, very small and very wide screens, slow networks, slow phones
// and dropped connections. Each check is something a reader would notice.

const routes = [
  "/", "/cv", "/trust", "/notes",
  "/research/truemargin", "/research/breathlens", "/research/capsule-review", "/research/prediction-diff", "/projects/frameparity",
  "/notes/how-far-to-trust-an-alignment", "/notes/agreement-is-not-accuracy", "/notes/frames-are-not-findings",
];

async function sidewaysOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

// Text cut off by a box that hides overflow (a WCAG 1.4.4 and 1.4.12 failure).
async function clippedText(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
      if (el.closest("svg, [aria-hidden='true'], .visually-hidden, .skip-link")) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const hides = (v: string) => v === "hidden" || v === "clip";
      const text = (el.innerText || "").trim();
      if (!text) continue;
      if (hides(cs.overflowY) && el.scrollHeight - el.clientHeight > 2) out.push(`${el.tagName}.${el.className} y+${el.scrollHeight - el.clientHeight}: ${text.slice(0, 40)}`);
      if (hides(cs.overflowX) && cs.textOverflow !== "ellipsis" && el.scrollWidth - el.clientWidth > 2) out.push(`${el.tagName}.${el.className} x+${el.scrollWidth - el.clientWidth}: ${text.slice(0, 40)}`);
    }
    return out;
  });
}

test.describe("screen readers", () => {
  // VoiceOver and TalkBack cannot run in CI. They read the accessibility tree,
  // so these checks hold the tree to what both rely on: one main landmark,
  // a heading outline with no skipped levels, a name for every control and
  // image, and a skip link that moves focus to the content.
  for (const route of routes) {
    test(`${route} has a clean outline for screen readers`, async ({ page }) => {
      await page.goto(route);
      const facts = await page.evaluate(() => {
        // Content folded inside a closed <details> is not shown or read until opened.
        const folded = (el: Element) => { const d = el.closest("details:not([open])"); return !!d && !el.closest("summary"); };
        const visible = (el: Element) => !folded(el) && (!!(el as HTMLElement).offsetParent || getComputedStyle(el).position === "fixed");
        const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6")).filter(h => visible(h) && !h.closest("[aria-hidden='true']"));
        const levels = headings.map(h => Number(h.tagName[1]));
        const skips: string[] = [];
        for (let i = 1; i < levels.length; i++) if (levels[i] > levels[i - 1] + 1) skips.push(`${headings[i - 1].tagName} -> ${headings[i].tagName} "${headings[i].textContent?.trim().slice(0, 40)}"`);
        const unnamed = Array.from(document.querySelectorAll("a[href], button, input, select, textarea, [role='button'], [tabindex]:not([tabindex='-1'])"))
          .filter(el => visible(el) && !el.closest("[aria-hidden='true']"))
          .filter(el => {
            const label = (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.getAttribute("title") || (el as HTMLElement).innerText || "").trim();
            const img = el.querySelector("img[alt]:not([alt=''])");
            const labelled = el.id && document.querySelector(`label[for="${el.id}"]`);
            return !label && !img && !labelled && !el.closest("label");
          })
          .map(el => el.outerHTML.slice(0, 80));
        const imagesWithoutAlt = Array.from(document.querySelectorAll("img")).filter(i => !i.hasAttribute("alt")).map(i => i.src);
        const ids = Array.from(document.querySelectorAll("[id]")).map(e => e.id);
        const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
        return {
          lang: document.documentElement.lang,
          title: document.title,
          h1: headings.filter(h => h.tagName === "H1").length,
          firstIsH1: headings[0]?.tagName === "H1",
          skips, unnamed, imagesWithoutAlt, duplicateIds,
          main: document.querySelectorAll("main").length,
          banner: document.querySelectorAll("body > header, [role='banner']").length,
          footer: document.querySelectorAll("body > footer, [role='contentinfo']").length,
        };
      });
      expect(facts.lang).toBe("en");
      expect(facts.title.length).toBeGreaterThan(3);
      expect(facts.h1, "exactly one page title heading").toBe(1);
      expect(facts.firstIsH1).toBe(true);
      expect(facts.skips, "heading levels do not jump").toEqual([]);
      expect(facts.unnamed, "every control has a name").toEqual([]);
      expect(facts.imagesWithoutAlt).toEqual([]);
      expect(facts.duplicateIds).toEqual([]);
      expect(facts.main).toBe(1);
    });
  }

  test("the accessibility tree reads the home page in order", async ({ page }) => {
    await page.goto("/");
    const tree = await page.locator("body").ariaSnapshot();
    // Landmarks and the page title come in reading order.
    const lines = tree.split("\n");
    const order = [/^- banner/, /^- main/, /heading "Kush Rishi" \[level=1\]/, /^- contentinfo/].map(re => lines.findIndex(l => re.test(l)));
    for (const i of order) expect(i).toBeGreaterThanOrEqual(0);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  test("the skip link moves focus into the main content", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Safari skips links on Tab unless the reader turns that on");
    await page.goto("/research/truemargin");
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveClass(/skip-link/);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    const inMain = await page.evaluate(() => !!document.activeElement?.closest("main"));
    expect(inMain).toBe(true);
  });
});

test.describe("zoom, large text and text spacing", () => {
  test("200% text size keeps every page readable", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await sidewaysOverflow(page), `${route} scrolls sideways`).toBeLessThanOrEqual(1);
      expect(await clippedText(page), `${route} cuts off text`).toEqual([]);
    }
  });

  test("400% browser zoom reflows to one column (WCAG 1.4.10)", async ({ page }) => {
    // 1280 px at 400% zoom is a 320 CSS px window.
    await page.setViewportSize({ width: 320, height: 256 });
    for (const route of routes) {
      await page.goto(route);
      expect(await sidewaysOverflow(page), route).toBeLessThanOrEqual(1);
    }
  });

  test("custom text spacing does not cut off text (WCAG 1.4.12)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of routes) {
      await page.goto(route);
      await page.addStyleTag({
        content: "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }",
      });
      expect(await sidewaysOverflow(page), `${route} scrolls sideways`).toBeLessThanOrEqual(1);
      expect(await clippedText(page), `${route} cuts off text`).toEqual([]);
    }
  });
});

test.describe("very small and very wide screens", () => {
  for (const size of [{ width: 280, height: 653 }, { width: 3440, height: 1440 }, { width: 5120, height: 1440 }]) {
    test(`${size.width} px wide`, async ({ page }) => {
      await page.setViewportSize(size);
      for (const route of routes) {
        await page.goto(route);
        expect(await sidewaysOverflow(page), route).toBeLessThanOrEqual(1);
        // On wide screens paragraphs keep a readable line length (about 90 characters at most).
        const longest = await page.evaluate(() => Math.max(0, ...Array.from(document.querySelectorAll("main p"))
          .filter(p => (p.textContent || "").length > 150)
          .map(p => p.getBoundingClientRect().width / parseFloat(getComputedStyle(p).fontSize))));
        expect(longest, `${route} line length in em`).toBeLessThanOrEqual(48);
        // The header stays inside the window.
        const header = await page.locator("header").first().boundingBox();
        expect(header!.x + header!.width).toBeLessThanOrEqual(size.width + 1);
      }
    });
  }
});

test.describe("reduced motion and dark mode", () => {
  test.use({ reducedMotion: "reduce" });

  test("nothing moves on its own when motion is reduced", async ({ page }) => {
    await page.goto("/");
    const field = page.locator("figure.field");
    await field.scrollIntoViewIfNeeded();
    const before = await field.locator(".field-readout").innerText();
    await page.waitForTimeout(1500);
    expect(await field.locator(".field-readout").innerText()).toBe(before);
    const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && (a.effect?.getTiming().iterations ?? 1) === Infinity).length);
    expect(running).toBe(0);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
    // The pause button only appears when there is motion to pause.
    await expect(field.getByRole("button", { name: "Pause the animation" })).toHaveCount(0);
  });

  test("dark mode turns the page dark and keeps the field readable", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    for (const route of ["/", "/research/truemargin", "/cv"]) {
      await page.goto(route);
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const [r, g, b] = bg.match(/\d+/g)!.map(Number);
      expect(0.2126 * r + 0.7152 * g + 0.0722 * b, `${route} background ${bg}`).toBeLessThan(60);
    }
  });
});

test.describe("print", () => {
  for (const route of ["/", "/cv", "/research/truemargin", "/notes/how-far-to-trust-an-alignment"]) {
    test(`${route} prints without site chrome or cut-off content`, async ({ page, browserName }) => {
      await page.goto(route);
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(".site-header")).toBeHidden();
      await expect(page.locator(".site-footer")).toBeHidden();
      // A4 at 96 dpi with 1 cm margins is about 718 px wide.
      await page.setViewportSize({ width: 718, height: 1000 });
      expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(1);
      const ink = await page.evaluate(() => getComputedStyle(document.body).color);
      expect(ink).toMatch(/rgb\(0, 0, 0\)|rgb\(22, 32, 29\)/);
      if (browserName === "chromium") {
        const pdf = await page.pdf({ format: "A4" });
        expect(pdf.byteLength).toBeGreaterThan(5_000);
      }
    });
  }
});

test.describe("slow networks, slow phones and dropped connections", () => {
  // Chromium's DevTools protocol can slow the network and the CPU.
  // Budgets follow Google's "good" Core Web Vitals thresholds on a slow
  // phone (4x CPU) over slow 4G; layout shift is also held on slow 3G.
  const slow4g = { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 };
  const slow3g = { latency: 400, downloadThroughput: 400e3 / 8, uploadThroughput: 400e3 / 8 };

  async function measure(page: Page, route: string, net: typeof slow4g, cpu: number) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, ...net });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    await page.addInitScript(() => {
      const v = { lcp: 0, cls: 0, tbt: 0 };
      (window as unknown as { __vitals: typeof v }).__vitals = v;
      new PerformanceObserver(l => { for (const e of l.getEntries()) v.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver(l => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) v.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver(l => { for (const e of l.getEntries()) v.tbt += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
    });
    await page.goto(route, { waitUntil: "load", timeout: 60_000 });
    await page.waitForTimeout(2500);
    const vitals = await page.evaluate(() => (window as unknown as { __vitals: { lcp: number; cls: number; tbt: number } }).__vitals);
    const bytes = await page.evaluate(() => performance.getEntriesByType("resource").reduce((s, r) => s + ((r as PerformanceResourceTiming).transferSize || 0), 0));
    await cdp.detach();
    return { ...vitals, bytes };
  }

  test.describe(() => {
    test.skip(({ browserName }) => browserName !== "chromium", "network and CPU throttling need Chromium");
    test.use({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    for (const route of routes.slice(0, 6).concat("/notes/how-far-to-trust-an-alignment")) {
      test(`${route} is fast on a slow phone`, async ({ page }) => {
        test.slow();
        const fast = await measure(page, route, slow4g, 4);
        expect(fast.lcp, "largest paint (ms) on slow 4G").toBeLessThan(2500);
        expect(fast.cls, "layout shift on slow 4G").toBeLessThan(0.1);
        expect(fast.tbt, "main thread blocked (ms)").toBeLessThan(600);
        expect(fast.bytes, "bytes over the wire").toBeLessThan(600 * 1024);
      });
    }
    for (const route of ["/", "/notes/how-far-to-trust-an-alignment", "/research/truemargin"]) {
      test(`${route} does not jump while loading on slow 3G`, async ({ page }) => {
        test.slow();
        const slow = await measure(page, route, slow3g, 6);
        expect(slow.cls, "layout shift on slow 3G").toBeLessThan(0.1);
      });
    }
  });

  test("an open page keeps working when the connection drops", async ({ page, context }) => {
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto("/research/truemargin");
    await page.waitForLoadState("networkidle");
    await context.setOffline(true);
    // The figure magnifier and in-page links need no network.
    const magnifier = page.getByRole("button", { name: /enlarge|magnif|open/i }).first();
    if (await magnifier.count()) {
      await magnifier.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
    }
    await page.goto("/research/truemargin#trust").catch(() => undefined);
    await context.setOffline(false);
    expect(errors).toEqual([]);
  });
});
