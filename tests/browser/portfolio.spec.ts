import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const routes = [
  "/",
  "/cv",
  "/research/capsule-review",
  "/research/truemargin",
  "/research/prediction-diff",
  "/projects/navigation-replay",
  "/research/breathlens",
  "/notes",
  "/notes/agreement-is-not-accuracy",
  "/notes/frames-are-not-findings",
];
test("unknown routes show a branded, noindex 404", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found." })).toBeVisible();
  await expect(page.getByRole("link", { name: /selected work/i })).toHaveAttribute("href", "/#work");
  const robots = await page.locator('meta[name="robots"]').evaluateAll(
    (tags) => tags.map((tag) => tag.getAttribute("content") || ""),
  );
  expect(robots.some((value) => value.includes("noindex"))).toBe(true);
});
for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
  test(`all pages remain readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      const overflow = await page.evaluate(() => ({
        width: innerWidth,
        scroll: document.documentElement.scrollWidth,
        elements: [...document.querySelectorAll("body *")]
          .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
          .map((e) => ({
            tag: e.tagName,
            class: e.className,
            right: e.getBoundingClientRect().right,
            visibility: getComputedStyle(e).visibility,
            display: getComputedStyle(e).display,
          })),
      }));
      expect(
        overflow.scroll,
        JSON.stringify({ route, ...overflow }),
      ).toBeLessThanOrEqual(width);
      if (route === "/") {
        const menu = page.getByRole("navigation", { name: "Primary navigation" });
        await expect(menu.getByRole("link", { name: "Work", exact: true })).toBeInViewport();
        await expect(menu.getByRole("link", { name: "Academic CV", exact: true })).toBeInViewport();
      }
      if (route === "/research/truemargin") {
        await page.getByText("Data and provenance", { exact: true }).click();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await expect(
          page.getByRole("link", { name: "Source CSV", exact: true }),
        ).toBeVisible();
      }
      expect(await page.locator("body").innerText()).not.toContain("\u2014");
      await expect(page.locator("main")).toBeVisible();
    }
  });
}
test("comparison selection changes the recorded values and remains keyboard accessible", async ({
  page,
}) => {
  await page.goto("/research/truemargin");
  const residual = page.getByRole("radio", { name: "Image residual", exact: true });
  await residual.check();
  await page.getByLabel("Inspect anatomy").selectOption("1");
  await expect(page.locator('#registration-exhibit [aria-live="polite"]')).toContainText("0.610");
  await expect(page.locator('#registration-exhibit [aria-live="polite"]')).toContainText("0.560");
  await residual.focus();
  await expect(residual).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Jacobian deviation", exact: true })).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(residual).toBeChecked();
  await page.getByText("Data and provenance", { exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Source CSV", exact: true }),
  ).toBeVisible();
  const rows = page.getByRole("region", { name: "Anatomy correlation values" }).getByRole("row");
  await expect(rows).toHaveCount(11);
});
for (const theme of ["light", "dark"] as const) {
  test(`WCAG automated checks on all routes in ${theme} theme`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const route of routes) {
      await page.goto(route);
      await page.getByRole("combobox", { name: "Colour theme" }).selectOption(theme);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      await testInfo.attach(`axe-${theme}-${route.replaceAll("/", "_") || "home"}`, {
        body: Buffer.from(JSON.stringify({ route, theme, violations: result.violations, incomplete: result.incomplete })),
        contentType: "application/json",
      });
      expect(result.violations, `${route} in ${theme} theme`).toEqual([]);
    }
  });
}
test("reduced motion removes graphical transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/research/truemargin");
  expect(
    await page
      .locator("circle")
      .first()
      .evaluate((e) => getComputedStyle(e).transitionDuration),
  ).toBe("0s");
});
test("recorded values and navigation are present without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto((process.env.BASE_URL || "http://127.0.0.1:3012") + "/");
  await expect(
    page.getByRole("heading", { name: /^Kush Rishi\.?$/i, level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Kush Rishi, home" })).toContainText("Kush Rishi");
  await expect(page.locator("#instrument svg")).toBeVisible();
  await expect(page.locator("#sample-rate")).toBeHidden();
  await page.goto(
    (process.env.BASE_URL || "http://127.0.0.1:3012") + "/research/truemargin",
  );
  await page.getByText("Data and provenance", { exact: true }).press("Enter");
  await expect(
    page.getByRole("link", { name: "Source CSV", exact: true }),
  ).toBeVisible();
  await context.close();
});

test("retired project and social media return 410 without indexing", async ({
  request,
}) => {
  for (const path of [
    "/projects/prairiereach",
    "/projects/prairiereach/opengraph-image",
  ]) {
    const response = await request.get(path);
    expect(response.status()).toBe(410);
    expect(response.headers()["x-robots-tag"]).toContain("noindex");
  }
});
test("hero is keyboard operable and distinguishes biomedical and supporting work", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  const firstProject = page.locator('#work a[href="/research/capsule-review"]').first();
  await firstProject.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/research\/capsule-review$/);
  await page.goBack();
  for (const id of ["capsule", "truemargin"]) {
    await expect(page.locator("#" + id).getByRole("link")).toBeVisible();
  }
  const supporting = page.locator("#supporting");
  await expect(supporting.getByRole("link", { name: /Prediction Diff/ })).toHaveAttribute("href", "/research/prediction-diff");
  await expect(supporting.getByRole("link", { name: /Navigation & Replay/ })).toHaveAttribute("href", "/projects/navigation-replay");

});

for (const width of [320, 390, 768, 1440]) {
  test(`visual evidence, image loading and console at ${width}px`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 1000 });
    for (const route of routes) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("main")).toBeVisible();
      // Some study illustrations are inside intentionally collapsed mobile sections.
      // Exercise those same disclosures a reader uses, then restore the opening for the capture.
      const closed = await page.locator("details.study-disclosure:not([open])").evaluateAll(elements => elements.map(el => el.id));
      for (const id of closed) await page.locator("details#" + id + " > summary").click();
      for (const img of await page.locator("img").all()) {
        await img.scrollIntoViewIfNeeded();
        await expect(img).toHaveJSProperty("complete", true);
        expect(
          await img.evaluate((i) => (i as HTMLImageElement).naturalWidth),
        ).toBeGreaterThan(0);
      }
      if (route === "/projects/navigation-replay") {
        await page.getByText("Inspect exact recorded timings", { exact: true }).click();
        await expect(page.locator(".exact-timings")).toBeVisible();
        await expect(page.locator(".exact-timings")).toContainText("3.9802216890020645");
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      }
      for (const id of closed) await page.locator("details#" + id + " > summary").click();
      if (route === "/") {
        await page.locator("#work [data-specimen]").scrollIntoViewIfNeeded();
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      const name = `${width}-${route.replaceAll("/", "-") || "home"}`;
      const path = testInfo.outputPath(`${name}.png`);
      await page.screenshot({ path, fullPage: true });
      await testInfo.attach(name, { path, contentType: "image/png" });
      const broken = await page
        .locator("img")
        .evaluateAll((images) =>
          images
            .filter(
              (i): i is HTMLImageElement =>
                i instanceof HTMLImageElement &&
                i.complete &&
                i.naturalWidth === 0,
            )
            .map((i) => i.src),
        );
      expect(broken).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}

// Each route gets an isolated document. Replacing a live Next.js page can
// interrupt its prefetches, which WebKit reports as access-control pageerrors.
for (const route of routes) {
  test(`${route} remains readable at 200 percent zoom`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1280, height: 900 });
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(1280);
    await expect(page.locator("h1")).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("Letter resume PDF and current icon metadata", async ({
  page,
  browserName,
}, testInfo) => {
  await page.goto("/cv");
  await expect(
    page.getByRole("button", { name: "Print CV" }),
  ).toHaveCount(0);
  const downloadLink = page.getByRole("link", { name: "Download CV (PDF)" });
  await expect(downloadLink).toBeVisible();
  await expect(downloadLink).toHaveAttribute("href", "/Kush-Rishi-Academic-CV.pdf");
  await expect(downloadLink).toHaveAttribute("download", "");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header")).toBeHidden();
  await expect(page.locator(".print-contact")).toBeVisible();
  if (browserName === "chromium") {
    const output = testInfo.outputPath("Kush-Rishi-Resume.pdf");
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({
      path: output,
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
      outline: true,
    });
    await testInfo.attach("resume", {
      path: output,
      contentType: "application/pdf",
    });
    const pageCount = (bytes: Buffer) => bytes.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;
    expect(pageCount(pdf), "Printable CV fits two pages").toBe(2);
    const manifest = JSON.parse(readFileSync("tests/cv-pdf.json", "utf8"));
    const download = await page.request.get("/Kush-Rishi-CV.pdf");
    expect(download.status()).toBe(200);
    expect(download.headers()["content-type"]).toContain("application/pdf");
    const bytes = await download.body();
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(manifest.pdf);
    expect(pageCount(bytes)).toBe(2);
    for (const [label, file, digest, pages] of [
      ["Download CV (PDF)", "Kush-Rishi-Academic-CV.pdf", manifest.academic, 2],
      ["Engineering résumé (PDF)", "Kush-Rishi-Engineering-Resume.pdf", manifest.engineering, 1],
    ] as const) {
      const href = await page.locator('a[download]').filter({ hasText: label }).getAttribute("href");
      expect(href).toBe("/" + file);
      const document = await page.request.get("/" + file);
      expect(document.status()).toBe(200);
      const content = await document.body();
      expect(createHash("sha256").update(content).digest("hex")).toBe(digest);
      expect(pageCount(content)).toBe(pages);
    }

  }
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "sizes",
    "180x180",
  );
  const href = await page
    .locator('link[rel="icon"][type="image/svg+xml"]')
    .getAttribute("href");
  expect(href).toBeTruthy();
  const icon = await page.request.get(href!);
  expect(icon.status()).toBe(200);
  expect(await icon.text()).toMatch(/<svg[^>]+viewBox=/);
});

test("Capsule project has a reachable overview, evidence and share metadata", async ({ page, request }) => {
  await page.goto("/");
  await page.locator('#capsule a[href="/research/capsule-review"]').click();
  await expect(page).toHaveURL(/\/research\/capsule-review$/);
  await expect(page.locator("h1")).toHaveText("Capsule Review");
  await expect(page.locator("main")).toContainText("49.35%");
  await expect(page.locator("main")).toContainText("50.62%");
  await expect(page.getByRole("link", { name: "Synthetic demo instructions" })).toHaveAttribute("href", /SUPERVISOR_DEMO.md$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://kushrishi.com/research/capsule-review");
  const imageUrl = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(imageUrl).toContain("/research/capsule-review/opengraph-image");
  const image = await request.get(new URL(imageUrl!).pathname);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/png");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const robots = await (await request.get("/robots.txt")).text();
  if (/^Disallow: \/$/m.test(robots)) {
    expect(sitemap).not.toContain("<loc>");
  } else {
    expect(sitemap).toContain("https://kushrishi.com/research/capsule-review");
  }
  for (const link of await page.locator('.launch-toc a').all()) {
    const target = await link.getAttribute("href");
    await expect(page.locator(target!)).toHaveCount(1);
  }
});

test("code correlation supports keyboard and direct peak selection", async ({ page }) => {
  await page.goto("/");
  await page.getByText("How a receiver finds a signal", { exact: true }).click();
  const exhibit = page.getByRole("region", { name: "Find the match." });
  const delay = exhibit.getByRole("slider", { name: /Trial delay/ });
  await expect(delay).toHaveValue("2");
  await expect(exhibit.locator('p[aria-live="polite"]')).toContainText("-0.07");
  await delay.press("Home");
  await expect(delay).toHaveValue("0");
  await exhibit.getByRole("button", { name: "Find peak" }).press("Enter");
  await expect(delay).toHaveValue("6");
  await expect(exhibit.locator('p[aria-live="polite"]')).toContainText("15/15 chips agree");
  await expect(exhibit.locator('p[aria-live="polite"] strong')).toHaveText("1.00");
  await expect(page.locator("#atlas-canvas")).toHaveCount(0);
});

test("optical views are keyboard-selectable without opening the harbor", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Imaging optics", {exact:true}).click();
  const views = page.getByRole("group", { name: "Optical assembly views" });
  await expect(views.getByRole("button", { name: "Assembly" })).toHaveAttribute("aria-pressed", "true");
  for (const [name, caption] of [["Iris", "Overlapping blades"], ["Glass", "Curved optical surfaces"], ["Sensor", "pixel array"], ["Assembly", "exploded view"]]) {
    await views.getByRole("button", { name }).press("Enter");
    await expect(views.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
    await expect(views.locator('button[aria-pressed="true"]')).toHaveCount(1);
    await expect(views.locator("..").locator("figcaption")).toContainText(caption);
  }
  await expect(page.locator("#atlas-canvas")).toHaveCount(0);
});

test("sampling experiment preserves exact aliases and both comparison states", async ({ page }) => {
  await page.goto("/#instrument");
  const bench = page.locator("#instrument");
  const sampling = bench.getByRole("slider", { name: /Sampling rate/ });
  const output = bench.locator('p[aria-live="polite"] strong');
  await expect(sampling).toHaveValue("5");
  await expect(output).toHaveText("1 Hz");
  await bench.getByRole("button", { name: "Compare at 12 samples/s" }).click();
  await expect(output).toHaveText("4 Hz");
  await bench.getByRole("button", { name: "Compare at 5 samples/s" }).click();
  await sampling.press("Home");
  for (let rate = 3; rate <= 16; rate++) {
    const frequency = Math.min(...[0, 1, 2].map(harmonic => Math.abs(4 - harmonic * rate)));
    await expect(sampling).toHaveValue(String(rate));
    await expect(output).toHaveText(`${frequency} Hz`);
    await sampling.press("ArrowRight");
  }
  await bench.locator("summary").press("Enter");
  await expect(bench.locator("details")).toHaveAttribute("open", "");
});

test("local guide and optional sound are available without leaving the page", async ({ page }) => {
  const audioRequests: string[] = [];
  page.on("request", request => {
    if (request.url().includes("/audio/") && request.url().endsWith(".m4a")) audioRequests.push(request.url());
  });
  await page.goto("/");
  const ask = page.getByRole("button", { name: "Ask Kush", exact: true });
  await ask.click();
  const dialog = page.getByRole("dialog");
  const prompt = dialog.getByRole("textbox");
  const transcript = dialog.getByRole("log");
  await prompt.fill("Where did Kush go to school?");
  await dialog.getByRole("button", {name:"Ask", exact:true}).click();
  await expect(transcript).toContainText("University of Calgary");
  await transcript.getByRole("button", {name:/Read source/}).first().click();
  await expect(transcript.locator('a[href^="/cv"]').first()).toBeVisible();
  await prompt.fill("nonsensical-unlisted-topic-123");
  await dialog.getByRole("button", {name:"Ask", exact:true}).click();
  const unsupported = transcript.locator("article").last();
  await expect(unsupported.locator("details")).toHaveCount(0);
  await expect(unsupported).toContainText("Choose a public project or a specific concept");
  await page.keyboard.press("Escape");
  await expect(ask).toBeFocused();

  const sound = page.getByRole("button", { name: "Sound", exact: true });
  await sound.click();
  await dialog.getByLabel("Recording").selectOption("1");
  await dialog.getByLabel("Volume").press("Home");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(sound).toBeFocused();
  await page.reload();
  await sound.click();
  await expect(dialog.getByLabel("Recording")).toHaveValue("1");
  await expect(dialog.getByLabel("Volume")).toHaveValue("0");
  await expect(page.locator("audio")).toHaveJSProperty("paused", true);
  expect(audioRequests).toEqual([]);
});

test("WebGL failure leaves optical plates and professional navigation usable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(target, receiver, args) {
        return String(args[0]).includes("webgl") ? null : Reflect.apply(target, receiver, args);
      },
    });
  });
  await page.goto("/");
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await page.getByText("Imaging optics", {exact:true}).click();
  const opener = page.getByRole("button", { name: "Rotate in 3D" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Inside the imaging assembly" });
  await expect(dialog.getByRole("status")).toContainText("3D view is unavailable");
  await expect(dialog.getByRole("slider")).toHaveCount(3);
  for (const slider of await dialog.getByRole("slider").all()) await expect(slider).toBeDisabled();
  await expect(dialog.getByRole("button", { name: "Reset view" })).toBeDisabled();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(opener).toBeFocused();
  await page.getByRole("button", { name: "Sensor", exact: true }).click();
  await expect(page.locator("figure figcaption").filter({ hasText: "pixel array" })).toBeVisible();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Academic CV" }).click();
  await expect(page).toHaveURL(/\/cv$/);
});

test("every route publishes one linked identity in structured data", async ({ request }) => {
  for (const route of routes) {
    const html = await (await request.get(route)).text();
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(match => JSON.parse(match[1]));
    expect(blocks.length, route).toBeGreaterThan(0);
    const nodes = blocks.flatMap(block => block["@graph"] ?? [block]);
    const person = nodes.find(node => node["@type"] === "Person");
    expect(person?.["@id"], route).toBe("https://kushrishi.com/#person");
    expect(person?.sameAs, route).toContain("https://orcid.org/0009-0005-5799-1268");
    if (route.startsWith("/research/") || route.startsWith("/projects/")) {
      const software = nodes.find(node => node["@type"] === "SoftwareSourceCode");
      expect(software?.codeRepository, route).toMatch(/^https:\/\/github\.com\/Kushrishi\//);
      expect(software?.author?.["@id"], route).toBe(person["@id"]);
    }
  }
  const llms = await request.get("/llms.txt");
  expect(llms.status()).toBe(200);
  expect(llms.headers()["content-type"]).toContain("text/plain");
  const text = await llms.text();
  for (const route of routes.slice(2)) expect(text).toContain(`https://kushrishi.com${route}`);
});

test("notes publish an RSS feed that lists every note", async ({ page, request }) => {
  const feed = await request.get("/notes/feed.xml");
  expect(feed.status()).toBe(200);
  expect(feed.headers()["content-type"]).toContain("application/rss+xml");
  const xml = await feed.text();
  await page.goto("/notes");
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute("href", /\/notes\/feed\.xml$/);
  const links = await page.locator("main li h2 a").evaluateAll(anchors => anchors.map(anchor => (anchor as HTMLAnchorElement).pathname));
  expect(links.length).toBeGreaterThan(0);
  for (const path of links) {
    expect(xml).toContain(`<link>https://kushrishi.com${path}</link>`);
    const note = await request.get(path);
    expect(note.status()).toBe(200);
  }
});
