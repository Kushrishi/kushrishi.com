import { test, expect, type Page, type TestInfo } from "@playwright/test";

const routes = [
  "/", "/cv", "/research/capsule-review", "/research/truemargin",
  "/research/prediction-diff", "/projects/navigation-replay",
  "/notes", "/notes/agreement-is-not-accuracy",
];

async function documentScrollObservations(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const scroller = document.scrollingElement!;
    const dimensions = (element: Element) => {
      const bounds = element.getBoundingClientRect();
      return {
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
        rectX: bounds.x,
        rectWidth: bounds.width,
        rectRight: bounds.right,
        overflowX: getComputedStyle(element).overflowX,
      };
    };
    const sample = () => ({
      innerWidth,
      scrollX,
      scrollY,
      scrollLeft: scroller.scrollLeft,
      root: dimensions(root),
      body: dimensions(document.body),
      scrollbarGutter: getComputedStyle(root).scrollbarGutter,
    });
    const before = sample();
    // A reserved gutter can reduce content width without creating page overflow.
    // Probe the actual root scroll range instead of assuming scrollWidth === viewport.
    const requestedLeft = Math.max(innerWidth, scroller.scrollWidth);
    let atMaximum;
    try {
      window.scrollTo({ left: requestedLeft, top: before.scrollY, behavior: "instant" });
      atMaximum = sample();
    } finally {
      window.scrollTo({ left: before.scrollX, top: before.scrollY, behavior: "instant" });
    }
    return { before, requestedLeft, atMaximum, restored: sample() };
  });
}

async function checkHeaderReflow(page: Page, testInfo: TestInfo, name: string, capture = false) {
  const header = page.locator(".ob-header");
  const layout = await header.evaluate(element => {
    const bounds = (target: Element) => {
      const { left, right, top, bottom, width, height } = target.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    };
    const controls = Array.from(element.querySelectorAll("a, button, select")).map(control => {
      const textLines = [];
      if (control.tagName !== "SELECT") {
        const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const rect of range.getClientRects()) textLines.push({ left: rect.left, right: rect.right });
        }
      }
      return {
        label: control.getAttribute("aria-label") || control.textContent?.replace(/\s+/g, " ").trim(),
        bounds: bounds(control),
        textLines,
      };
    });
    const select = element.querySelector("select")!;
    // Let the browser measure its own native arrow and all option labels.
    const intrinsicSelect = select.cloneNode(true) as HTMLSelectElement;
    Object.assign(intrinsicSelect.style, {
      position: "absolute", visibility: "hidden", width: "max-content", minWidth: "0", maxWidth: "none",
    });
    intrinsicSelect.tabIndex = -1;
    intrinsicSelect.setAttribute("aria-hidden", "true");
    select.parentElement!.append(intrinsicSelect);
    let intrinsicSelectWidth;
    try { intrinsicSelectWidth = intrinsicSelect.getBoundingClientRect().width; }
    finally { intrinsicSelect.remove(); }
    return {
      viewport: innerWidth,
      body: bounds(document.body),
      header: bounds(element),
      brand: bounds(element.querySelector(".ob-sign")!),
      tools: bounds(element.querySelector(".ob-tools")!),
      nav: bounds(element.querySelector("nav")!),
      selectWidth: select.getBoundingClientRect().width,
      intrinsicSelectWidth,
      controls,
    };
  });
  const documentScroll = await documentScrollObservations(page);
  type Bounds = typeof layout.header;
  const contained = (inner: Bounds, outer: Bounds) => inner.left >= outer.left - .01 &&
    inner.right <= outer.right + .01 && inner.top >= outer.top - .01 && inner.bottom <= outer.bottom + .01;
  const overlaps = (first: Bounds, second: Bounds) =>
    Math.min(first.right, second.right) - Math.max(first.left, second.left) > .01 &&
    Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) > .01;
  const failures: string[] = [];
  if (!contained(layout.header, layout.body)) failures.push("Header escapes the document body");
  if (!contained(layout.brand, layout.header)) failures.push("Brand escapes the header");
  if (!contained(layout.tools, layout.header)) failures.push("Tools escape the header");
  if (overlaps(layout.brand, layout.tools)) failures.push("Brand and tools overlap");
  if (layout.selectWidth < layout.intrinsicSelectWidth - .01) failures.push("Native theme label or arrow is constrained");
  // The integrated guide adds a distinct Ask Kush control while retaining Search.
  // Assert every accessible label so a missing, duplicated or renamed control fails.
  const expectedControls = [
    "Kush Rishi, home", "Work", "About", "Notes", "Academic CV", "Contact",
    "Colour theme", "Sound", "Search portfolio", "Ask Kush",
  ];
  if (JSON.stringify(layout.controls.map(control => control.label)) !== JSON.stringify(expectedControls))
    failures.push("Header controls do not match the ten expected accessible labels");
  layout.controls.forEach((control, index) => {
    if (!contained(control.bounds, layout.header)) failures.push(`${control.label} escapes the header`);
    if (control.textLines.some(line => line.left < control.bounds.left - .01 || line.right > control.bounds.right + .01))
      failures.push(`${control.label} text escapes its control`);
    for (const other of layout.controls.slice(index + 1)) {
      if (overlaps(control.bounds, other.bounds)) failures.push(`${control.label} overlaps ${other.label}`);
    }
  });
  if (layout.viewport <= 630) {
    if (Math.abs(layout.nav.width - layout.header.width) > .01) failures.push("Mobile navigation is not full width");
    if (layout.nav.top < Math.max(layout.brand.bottom, layout.tools.bottom) - .01)
      failures.push("Mobile navigation overlaps the brand/tools rows");
  }
  if (documentScroll.before.root.scrollWidth > documentScroll.before.innerWidth) failures.push("Page exceeds the viewport");
  if (documentScroll.before.scrollX !== 0 || documentScroll.before.scrollLeft !== 0 ||
    documentScroll.atMaximum!.scrollX !== 0 || documentScroll.atMaximum!.scrollLeft !== 0)
    failures.push("Document has a horizontal scroll range");
  if (documentScroll.restored.scrollX !== documentScroll.before.scrollX ||
    documentScroll.restored.scrollLeft !== documentScroll.before.scrollLeft)
    failures.push("Document scroll probe did not restore the viewport");
  await testInfo.attach(`${name}-geometry`, {
    body: Buffer.from(JSON.stringify({ layout, documentScroll, failures }, null, 2)), contentType: "application/json",
  });
  if (capture || failures.length) await testInfo.attach(name, {
    body: await header.screenshot({ animations: "disabled" }), contentType: "image/png",
  });
  expect(failures, name).toEqual([]);
}

for (const width of [320, 1280]) {
  test(`all pages reflow with a doubled default font at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("body")).toHaveCSS("font-size", "32px");
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(width);
      await expect(page.locator("h1")).toBeVisible();
      const name = `header-${width}-200-${route.replace(/\//g, "-") || "home"}`;
      await checkHeaderReflow(page, testInfo, name, route === "/projects/navigation-replay");
    }
    if (width === 320) {
      for (const normalWidth of [430, 1440]) {
        await page.setViewportSize({ width: normalWidth, height: 900 });
        await page.evaluate(() => { document.documentElement.style.fontSize = "100%"; });
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator("body")).toHaveCSS("font-size", "16px");
        await checkHeaderReflow(page, testInfo, `header-${normalWidth}-100-navigation`, true);
      }
    }
  });
}

for (const width of [320, 768]) {
  test(`reading text spacing preserves all pages at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      // WCAG 1.4.12's user overrides, independent of the authored typography.
      await page.addStyleTag({ content: `
        * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }
        p { margin-bottom: 2em !important; }
      ` });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(width);
      await expect(page.locator("h1")).toBeVisible();
    }
  });
}

test("large-text evidence tables scroll with the keyboard without widening the page", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/projects/navigation-replay");
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const timings = page.getByRole("region", { name: "Recorded inference timings" });
  await timings.focus();
  await expect(timings).toBeFocused();
  const dimensions = await timings.evaluate(e => ({ scroll: e.scrollWidth, width: e.clientWidth }));
  expect(dimensions.scroll).toBeGreaterThan(dimensions.width);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => timings.evaluate(e => e.scrollLeft)).toBeGreaterThan(0);
  const pageGeometry = await documentScrollObservations(page);
  await testInfo.attach("large-text-document-scroll-observations", {
    contentType: "application/json",
    body: Buffer.from(JSON.stringify(pageGeometry, null, 2)),
  });
  expect(pageGeometry.before.root.scrollWidth).toBeLessThanOrEqual(pageGeometry.before.innerWidth);
  expect(pageGeometry.before.scrollX, "Table keyboard scrolling must not move the document").toBe(0);
  expect(pageGeometry.atMaximum!.scrollX, "The document has no horizontal scroll range").toBe(0);
  expect(pageGeometry.atMaximum!.scrollLeft, "The root scrolling element has no horizontal scroll range").toBe(0);
  expect(pageGeometry.restored.scrollX).toBe(pageGeometry.before.scrollX);
  expect(pageGeometry.restored.scrollLeft).toBe(pageGeometry.before.scrollLeft);
});

test("Atlas panels remain usable with a doubled default font on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/#harbor-title");
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const stations = page.getByRole("navigation", { name: "Research stations" });
  await page.locator("#atlas-canvas").scrollIntoViewIfNeeded();
  await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
  for (const name of ["Capsule Review", "TrueMargin", "Prediction Diff", "Navigation & Replay"]) {
    await stations.getByRole("link", { name: new RegExp(name) }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("[data-demo]")).toBeVisible();
    const dimensions = await dialog.evaluate(e => ({ scroll: e.scrollWidth, width: e.clientWidth }));
    expect(dimensions.scroll, name).toBeLessThanOrEqual(dimensions.width);
    await dialog.getByRole("button", { name: "Close project" }).click();
    await expect(dialog).not.toBeVisible();
  }
});

test("expanded scientific controls and dates reflow with combined reading preferences", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  for (const route of ["/", "/research/capsule-review", "/cv", "/research/prediction-diff", "/projects/navigation-replay"]) {
    if (route === "/research/prediction-diff") await page.route(/\.woff2?($|\?)/, request => request.abort());
    await page.goto(route);
    await page.addStyleTag({ content: `
      html { font-size: 200%; }
      * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }
      p { margin-bottom: 2em !important; }
    ` });
    await page.evaluate(() => document.fonts.ready);
    if (route === "/") {
      await page.getByText("Explore spatial alignment", { exact: true }).click();
      const figure = page.getByRole("figure", { name: "Spatial alignment" });
      const box = await figure.boundingBox();
      expect(box).not.toBeNull();
      for (const control of await figure.locator("input, button").all()) {
        const bounds = await control.boundingBox();
        expect(bounds).not.toBeNull();
        expect(bounds!.x).toBeGreaterThanOrEqual(box!.x);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(box!.x + box!.width);
      }
      await figure.getByRole("button", { name: "Align", exact: true }).click();
      await expect(figure.getByRole("slider")).toHaveValue("0");
    }
    expect((await documentScrollObservations(page)).atMaximum!.scrollX, route).toBe(0);
  }
});
