import { expect, test } from "@playwright/test";

type MapBounds = { x: number; width: number; height: number };
type DesktopSample = {
  map: MapBounds | null;
  bodyX: number;
  bodyWidth: number;
  innerWidth: number;
  rootClientWidth: number;
  rootGutter: string;
  reservedInlineSpace: number;
  overflow: string;
  scrollY: number;
  modal: boolean;
  fallback: boolean;
  portraitInside: boolean;
};
type DesktopTrace = {
  before: DesktopSample | null;
  opening: DesktopSample | null;
  frames: DesktopSample[];
  after: DesktopSample | null;
};

declare global {
  interface Window {
    harborDesktopLayout: DesktopTrace;
    sampleHarborDesktop: () => DesktopSample;
  }
}

test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

test("desktop Arcade keeps the background chart dimensions when page scrolling is locked", async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    const trace: DesktopTrace = { before: null, opening: null, frames: [], after: null };
    window.harborDesktopLayout = trace;
    const sample = (): DesktopSample => {
      const chart = document.querySelector('#atlas > [role="group"]');
      const bounds = chart?.getBoundingClientRect();
      const body = document.body.getBoundingClientRect();
      const dialog = document.querySelector<HTMLDialogElement>("#atlas dialog");
      return {
        map: bounds ? { x: bounds.x, width: bounds.width, height: bounds.height } : null,
        bodyX: body.x,
        bodyWidth: body.width,
        innerWidth,
        rootClientWidth: document.documentElement.clientWidth,
        rootGutter: getComputedStyle(document.documentElement).scrollbarGutter,
        reservedInlineSpace: innerWidth - body.width,
        overflow: document.body.style.overflow,
        scrollY,
        modal: dialog?.matches(":modal") ?? false,
        fallback: [...document.querySelectorAll('#archived-world [role="status"]')]
          .some(element => element.textContent === "Opening the spatial map…"),
        portraitInside: Boolean(dialog?.querySelector('img[src*="portrait"], img[srcset*="portrait"]')),
      };
    };
    window.sampleHarborDesktop = sample;
    const showModal = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () {
      showModal.call(this);
      if (!this.closest("#atlas") || this.querySelector("h2")?.textContent !== "Arcade & Radio") return;
      trace.opening = sample();
      let remaining = 6;
      const observe = () => {
        trace.frames.push(sample());
        if (--remaining > 0) requestAnimationFrame(observe);
      };
      requestAnimationFrame(observe);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Open the spatial map", exact: true }).click();
  await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
  await page.evaluate(() => document.fonts.ready);
  const atlas = page.locator("#atlas");
  const fast = atlas.getByRole("button", { name: "Fast travel", exact: true });
  const dialog = atlas.locator("dialog");
  await atlas.getByRole("combobox", { name: "Destination", exact: true }).selectOption("arcade");
  // Complete locator scrolling before the baseline; compare size, not scroll position.
  await fast.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => {
    const value = window.sampleHarborDesktop();
    window.harborDesktopLayout.before = value;
    return value;
  });

  const expectStable = (value: DesktopSample, phase: string) => {
    expect(value.map, `${phase}: chart stays mounted`).not.toBeNull();
    expect(value.fallback, `${phase}: no map loading fallback`).toBe(false);
    expect(value.portraitInside, `${phase}: no portrait substituted into the dialog`).toBe(false);
    for (const key of ["x", "width", "height"] as const) {
      expect(Math.abs(value.map![key] - before.map![key]), `${phase}: chart ${key}`).toBeLessThanOrEqual(0.01);
    }
    expect(Math.abs(value.bodyX - before.bodyX), `${phase}: body x`).toBeLessThanOrEqual(0.01);
    expect(Math.abs(value.bodyWidth - before.bodyWidth), `${phase}: body width`).toBeLessThanOrEqual(0.01);
  };
  try {
    expect(before.map).not.toBeNull();
    expect(before.map!.width).toBeGreaterThan(0);
    expect(before.rootGutter).toBe("stable");
    expect(before.modal).toBe(false);
    await fast.click();
    await expect(dialog.getByRole("heading", { name: "Arcade & Radio", exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close project", exact: true })).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.harborDesktopLayout.frames.length)).toBe(6);
    const observations = await page.evaluate(() => window.harborDesktopLayout);
    expect(observations.opening).not.toBeNull();
    for (const [index, value] of [observations.opening!, ...observations.frames].entries()) {
      expect(value.modal).toBe(true);
      expect(value.overflow).toBe("hidden");
      expectStable(value, index === 0 ? "modal opening" : `frame ${index}`);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(fast).toBeFocused();
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    const after = await page.evaluate(() => new Promise<DesktopSample>(resolve => {
      requestAnimationFrame(() => {
        const value = window.sampleHarborDesktop();
        window.harborDesktopLayout.after = value;
        resolve(value);
      });
    }));
    expect(after.modal).toBe(false);
    expectStable(after, "after closing");
  } finally {
    await testInfo.attach("harbor-desktop-layout-observations", {
      contentType: "application/json",
      body: Buffer.from(JSON.stringify({
        scope: "1440px desktop, ordinary browser scrollbars. Explicitly scroll the trigger before baseline; observe chart/body geometry at showModal, six animation frames and after close. reservedInlineSpace records whether this engine reserves classic scrollbar space. No pixel recording or physical-device claim.",
        ...await page.evaluate(() => window.harborDesktopLayout),
      }, null, 2)),
    });
  }
});
