import { test, expect } from "@playwright/test";

type HarborSample = {
  opening: number;
  title: string;
  actionsReady: boolean;
  guideReady: boolean;
  modal: boolean;
  overflow: string;
  scrollY: number;
  height: number;
  y: number;
  portraitInside: boolean;
};

type HarborTrace = {
  openings: HarborSample[];
  frames: HarborSample[];
  closes: number;
  mapInterruptions: { fallback: boolean; visible: boolean; scrollY: number }[];
};

declare global {
  interface Window { harborTransitionTrace: HarborTrace }
}

test.use({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });

test("Arcade and Lighthouse open complete without collapsing the map or reopening an active modal", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const trace: HarborTrace = { openings: [], frames: [], closes: 0, mapInterruptions: [] };
    window.harborTransitionTrace = trace;
    const showModal = HTMLDialogElement.prototype.showModal;
    const close = HTMLDialogElement.prototype.close;
    HTMLDialogElement.prototype.showModal = function () {
      const tracked = this.closest("#atlas") !== null;
      const opening = trace.openings.length;
      const sample = (): HarborSample => {
        const bounds = this.getBoundingClientRect();
        return {
          opening,
          title: this.querySelector("h2")?.textContent ?? "",
          actionsReady: [...this.querySelectorAll("button")].some(button => button.textContent?.includes("Open sound controls")) &&
            [...this.querySelectorAll("a")].some(link => link.textContent?.includes("Read biography")),
          guideReady: this.querySelector('input[type="text"]') !== null &&
            [...this.querySelectorAll("button")].some(button => button.getAttribute("aria-label") === "Ask"),
          modal: this.matches(":modal"),
          overflow: document.body.style.overflow,
          scrollY,
          height: bounds.height,
          y: bounds.y,
          portraitInside: this.querySelector('img[src*="portrait"], img[srcset*="portrait"]') !== null,
        };
      };
      if (tracked) trace.openings.push(sample());
      showModal.call(this);
      if (tracked && ["Arcade & Radio", "Ask Kush."].includes(sample().title)) {
        let remaining = 6;
        const observe = () => {
          trace.frames.push(sample());
          if (--remaining > 0) requestAnimationFrame(observe);
        };
        requestAnimationFrame(observe);
      }
    };
    HTMLDialogElement.prototype.close = function (returnValue?: string) {
      if (this.open && this.closest("#atlas")) trace.closes++;
      close.call(this, returnValue);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Open the spatial map" }).click();
  await expect(page.locator("#atlas-canvas")).toHaveAttribute("data-renderer", /canvas|webgl/);
  const atlas = page.locator("#atlas");
  const destination = atlas.getByRole("combobox", { name: "Destination", exact: true });
  const fast = atlas.getByRole("button", { name: "Fast travel", exact: true });
  const dialog = atlas.locator("dialog");
  // Start only after the map's legitimate initial loading state has finished.
  // Capture transient fallback insertions as well as the state at each callback.
  await page.evaluate(() => {
    const container = document.getElementById("archived-world")!;
    const isFallback = (node: Node): boolean => node instanceof Element &&
      ((node.getAttribute("role") === "status" && node.textContent === "Opening the spatial map…") ||
        [...node.querySelectorAll('[role="status"]')].some(element => element.textContent === "Opening the spatial map…"));
    new MutationObserver(records => {
      const map = document.getElementById("atlas");
      const visible = Boolean(map && map.getBoundingClientRect().height > 0);
      const fallback = isFallback(container) || records.some(record => [...record.addedNodes].some(isFallback));
      if (fallback || !visible) window.harborTransitionTrace.mapInterruptions.push({ fallback, visible, scrollY });
    }).observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "hidden"] });
  });

  try {
    const openings = [
      { dock: "arcade", activation: "pointer", title: "Arcade & Radio", readiness: "actionsReady" },
      { dock: "arcade", activation: "keyboard", title: "Arcade & Radio", readiness: "actionsReady" },
      { dock: "light", activation: "pointer", title: "Ask Kush.", readiness: "guideReady" },
    ] as const;
    for (const opening of openings) {
      await destination.selectOption(opening.dock);
      await fast.scrollIntoViewIfNeeded();
      const before = await page.evaluate(() => ({ scrollY, opening: window.harborTransitionTrace.openings.length }));
      if (opening.activation === "pointer") await fast.click();
      else await fast.press("Enter");
      await expect(dialog.getByRole("heading", { name: opening.title, exact: true })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Close project", exact: true })).toBeFocused();
      await expect.poll(() => page.evaluate(index =>
        window.harborTransitionTrace.frames.filter(frame => frame.opening === index).length, before.opening)).toBe(6);
      const observations = await page.evaluate(index => ({
        opening: window.harborTransitionTrace.openings[index],
        frames: window.harborTransitionTrace.frames.filter(frame => frame.opening === index),
      }), before.opening);
      expect(observations.opening[opening.readiness], "Dock content exists when the native modal opens").toBe(true);
      expect(observations.opening.overflow, "The page is locked before the modal opens").toBe("hidden");
      expect(await page.evaluate(() => window.harborTransitionTrace.mapInterruptions),
        "The ready map never collapses back to its loading fallback").toEqual([]);
      for (const frame of observations.frames) {
        expect(frame.title).toBe(opening.title);
        expect(frame[opening.readiness]).toBe(true);
        expect(frame.modal).toBe(true);
        expect(frame.overflow).toBe("hidden");
        expect(frame.portraitInside).toBe(false);
        expect(Math.abs(frame.scrollY - before.scrollY)).toBeLessThanOrEqual(1);
        expect(Math.abs(frame.height - observations.frames[0].height)).toBeLessThanOrEqual(1);
        expect(Math.abs(frame.y - observations.frames[0].y)).toBeLessThanOrEqual(1);
      }
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(fast).toBeFocused();
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
      expect(Math.abs(await page.evaluate(() => scrollY) - before.scrollY)).toBeLessThanOrEqual(1);
    }

    await destination.selectOption("workshop");
    await fast.click();
    await expect(dialog.getByRole("heading", { name: "Engineering Workshop", exact: true })).toBeVisible();
    const beforeChange = await page.evaluate(() => ({
      openings: window.harborTransitionTrace.openings.length,
      closes: window.harborTransitionTrace.closes,
    }));
    await dialog.getByRole("button", { name: /^Prediction Diff/ }).click();
    await expect(dialog.getByRole("heading", { name: "Prediction Diff", exact: true })).toBeVisible();
    expect(await dialog.evaluate(element => element.matches(":modal"))).toBe(true);
    expect(await page.evaluate(() => ({
      openings: window.harborTransitionTrace.openings.length,
      closes: window.harborTransitionTrace.closes,
    }))).toEqual(beforeChange);
    await page.keyboard.press("Escape");
    await expect(fast).toBeFocused();
    expect(await page.evaluate(() => window.harborTransitionTrace.mapInterruptions)).toEqual([]);
  } finally {
    await testInfo.attach("harbor-transition-observations", {
      contentType: "application/json",
      body: Buffer.from(JSON.stringify({
        scope: "Native showModal calls and six following animation-frame DOM observations. This is not a screen recording or physical-iPhone proof.",
        ...await page.evaluate(() => window.harborTransitionTrace),
      }, null, 2)),
    });
  }
});
