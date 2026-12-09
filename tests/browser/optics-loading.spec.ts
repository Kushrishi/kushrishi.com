import { test, expect, type Page } from "@playwright/test";

// These four cases share the runner's software GPU. Run them in order so
// simultaneous shader compilation does not distort the startup checks.
// Each case still has its own context, retry and unchanged readiness limit.
test.describe.configure({ mode: "default" });

type OpticsFrame = {
  state: string;
  dialog: number[];
  viewport: number[];
  close: number[];
  scrollY: number;
};

declare global {
  interface Window { opticsFrames: OpticsFrame[]; opticsContextRequests: number }
}

async function waitForModelRequest(page: Page, requested: Promise<void>) {
  await Promise.race([
    requested,
    page.locator('dialog [data-state="failed"]').waitFor({ state: "visible" }).then(() => {
      throw new Error("The real-model test requires WebGL; the viewer failed before requesting the model.");
    }),
  ]);
}

for (const size of [
  { name: "desktop", width: 1440, height: 1000, enlarged: false },
  { name: "phone", width: 390, height: 844, enlarged: false },
  { name: "compact enlarged text", width: 320, height: 640, enlarged: true },
]) {
  test(`the optical model opens without a layout jump on ${size.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.emulateMedia({ reducedMotion: size.enlarged ? "reduce" : "no-preference" });
    await page.addInitScript(() => {
      window.opticsFrames = [];
      const showModal = HTMLDialogElement.prototype.showModal;
      HTMLDialogElement.prototype.showModal = function () {
        showModal.call(this);
        if (this.getAttribute("aria-labelledby") !== "optics-title") return;
        const rect = (element: Element) => {
          const r = element.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        };
        const observe = () => {
          if (!this.open) return;
          const viewport = this.querySelector("canvas")!.parentElement!;
          window.opticsFrames.push({
            state: viewport.dataset.state!,
            dialog: rect(this),
            viewport: rect(viewport),
            close: rect(this.querySelector("button")!),
            scrollY,
          });
          requestAnimationFrame(observe);
        };
        requestAnimationFrame(observe);
      };
    });
    let releaseModel!: () => void;
    const held = new Promise<void>(resolve => { releaseModel = resolve; });
    let modelRequested!: () => void;
    const requested = new Promise<void>(resolve => { modelRequested = resolve; });
    await page.route("**/optics/observatory-optics.glb", async route => {
      modelRequested();
      await held;
      await route.continue();
    });
    await page.goto("/");
    if (size.enlarged) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await page.getByText("Imaging optics", { exact: true }).click();
    const opener = page.getByRole("button", { name: "Rotate in 3D" });
    await opener.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => scrollY);
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Inside the imaging assembly" });
    const canvas = dialog.locator("canvas");
    const viewport = canvas.locator("..");
    try {
      await waitForModelRequest(page, requested);
      await expect(viewport).toHaveAttribute("data-state", "loading");
      await expect(canvas).toHaveCSS("visibility", "hidden");
      await expect(viewport).toHaveCSS("background-image", "none");
      await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeFocused();
      if (size.enlarged) {
        const headerLayout = await dialog.locator("header").evaluate(el => {
          const title = el.querySelector("h2")!.getBoundingClientRect();
          const close = el.querySelector("button")!.getBoundingClientRect();
          return { titleWidth: title.width, titleBottom: title.bottom, closeTop: close.top, closeBottom: close.bottom, viewportHeight: innerHeight };
        });
        expect(headerLayout.titleWidth).toBeGreaterThan(220);
        expect(headerLayout.closeTop).toBeGreaterThanOrEqual(headerLayout.titleBottom);
        expect(headerLayout.closeBottom).toBeLessThanOrEqual(headerLayout.viewportHeight);
      }
      for (const slider of await dialog.getByRole("slider").all()) await expect(slider).toBeDisabled();
      await expect(dialog.getByRole("button", { name: "Reset view" })).toBeDisabled();
      await testInfo.attach("optics-loading", { body: await page.screenshot(), contentType: "image/png" });
      releaseModel();
      await expect(viewport).toHaveAttribute("data-state", "ready");
      await expect(canvas).toHaveCSS("visibility", "visible");
      await expect.poll(() => page.evaluate(() => window.opticsFrames.filter(f => f.state === "ready").length)).toBeGreaterThanOrEqual(6);
      const frames = await page.evaluate(() => window.opticsFrames);
      expect(frames.some(f => f.state === "loading")).toBe(true);
      for (const frame of frames) {
        for (const key of ["dialog", "viewport", "close"] as const) {
          for (let i = 0; i < 4; i++) expect(Math.abs(frame[key][i] - frames[0][key][i]), `${key} dimension ${i} remains stable`).toBeLessThanOrEqual(1);
        }
        expect(Math.abs(frame.scrollY - scrollBefore)).toBeLessThanOrEqual(1);
      }
      await testInfo.attach("optics-transition-frames", { body: Buffer.from(JSON.stringify(frames, null, 2)), contentType: "application/json" });
      await testInfo.attach("optics-ready", { body: await page.screenshot(), contentType: "image/png" });
      expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      const initialView = await canvas.screenshot();
      if (size.enlarged) await testInfo.attach("optics-ready-enlarged-scrolled", { body: await page.screenshot(), contentType: "image/png" });
      const rotation = dialog.getByRole("slider", { name: "Rotation", exact: true });
      await rotation.press("ArrowRight");
      await expect(rotation).toHaveValue("-29");
      expect(await canvas.screenshot(), "Rotation redraws the actual model").not.toEqual(initialView);
      await dialog.getByRole("button", { name: "Reset view" }).click();
      await expect(rotation).toHaveValue("-30");
      await page.keyboard.press("Escape");
      await expect(opener).toBeFocused();
      expect(Math.abs(await page.evaluate(() => scrollY) - scrollBefore)).toBeLessThanOrEqual(1);

      // A repeated opening stays stable with the renderer module already loaded.
      await page.evaluate(() => { window.opticsFrames = []; });
      await opener.press("Enter");
      await expect(viewport).toHaveAttribute("data-state", "ready");
      await expect.poll(() => page.evaluate(() => window.opticsFrames.filter(f => f.state === "ready").length)).toBeGreaterThanOrEqual(6);
      const warm = await page.evaluate(() => window.opticsFrames);
      for (const frame of warm) {
        for (const key of ["dialog", "viewport", "close"] as const) {
          for (let i = 0; i < 4; i++) expect(Math.abs(frame[key][i] - warm[0][key][i])).toBeLessThanOrEqual(1);
        }
      }
      const originalWidth = await canvas.evaluate(el => (el as HTMLCanvasElement).width);
      // Cross the desktop dialog's 850px cap; enlarge the smaller viewports.
      await page.setViewportSize({ width: size.name === "desktop" ? 760 : size.width + 40, height: size.height });
      await expect.poll(() => canvas.evaluate(el => (el as HTMLCanvasElement).width)).not.toBe(originalWidth);
      await dialog.getByRole("button", { name: "Close", exact: true }).click();
      await expect(opener).toBeFocused();
    } finally {
      releaseModel();
    }
  });
}

test("closing an optical model that is still loading cancels it without reopening", async ({ page }) => {
  await page.addInitScript(() => {
    window.opticsContextRequests = 0;
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
      if (args[0].startsWith("webgl") && this.getAttribute("aria-label") === "Interactive model of a conceptual imaging assembly") window.opticsContextRequests++;
      return getContext.apply(this, args);
    } as typeof getContext;
  });
  let releaseModel!: () => void;
  const held = new Promise<void>(resolve => { releaseModel = resolve; });
  let modelRequested!: () => void;
  const requested = new Promise<void>(resolve => { modelRequested = resolve; });
  await page.route("**/optics/observatory-optics.glb", async route => {
    modelRequested();
    await held;
    await route.continue();
  });
  await page.goto("/");
  await page.getByText("Imaging optics", { exact: true }).click();
  const opener = page.getByRole("button", { name: "Rotate in 3D" });
  await opener.click();
  try {
    await waitForModelRequest(page, requested);
    const dialog = page.getByRole("dialog", { name: "Inside the imaging assembly" });
    await expect(dialog.getByRole("status")).toContainText("Loading");
    expect(await page.evaluate(() => window.opticsContextRequests), "A pending download does not allocate graphics resources").toBe(0);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
    releaseModel();
    await opener.press("Enter");
    await expect(dialog.locator("canvas").locator("..")).toHaveAttribute("data-state", "ready");
    expect(await page.evaluate(() => window.opticsContextRequests)).toBeGreaterThan(0);
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect(opener).toBeFocused();
  } finally {
    releaseModel();
  }
});
