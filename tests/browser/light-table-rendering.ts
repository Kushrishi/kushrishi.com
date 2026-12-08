import { test, expect } from "@playwright/test";
import type { Locator } from "@playwright/test";
import { lightTableCases, measureLightTablePaint } from "./light-table-pixels";

export function lightTableRenderingTests(touch: boolean) {
  for (const specimen of lightTableCases) {
    test(`light table paints ${specimen.name} and both magnified details from a cold page`, async ({ page }, testInfo) => {
      test.setTimeout(60_000);
      const activate = (control: Locator) => touch ? control.tap() : control.click();
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");
      await activate(page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Work", exact: true }));
      const work = page.locator("#work");
      await activate(work.getByRole("button", { name: `Inspect ${specimen.name} on the light table`, exact: true }));
      const figure = work.locator(`[data-specimen="${specimen.id}"]`);
      const stage = figure.getByRole("group", { name: new RegExp(`^${specimen.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} magnifier`) });
      await expect(figure).toBeVisible();

      // Each project gets Playwright's fresh context. Only normal navigation,
      // project selection and detail controls cause image loading: no request
      // priming, hidden Image objects, decode calls or DOM changes.
      for (const scheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: scheme });
        for (const [index, detail] of specimen.details.entries()) {
          const choice = figure.getByRole("button", { name: detail.name, exact: true });
          await activate(choice);
          await expect(choice).toHaveAttribute("aria-pressed", "true");
          await expect(figure.locator("figcaption")).toContainText(detail.caption);
          let screenshot: Buffer = Buffer.alloc(0);
          let measurements: Awaited<ReturnType<typeof measureLightTablePaint>> = [];
          try {
            await expect.poll(async () => {
              screenshot = await stage.screenshot({ animations: "disabled" });
              measurements = await measureLightTablePaint(screenshot, specimen, index);
              return measurements.filter(probe => !probe.painted).map(probe => probe.label);
            }, {
              message: `${specimen.name}, ${detail.name}, ${scheme}: source content must be painted in the plate and loupe`,
              timeout: 12_000,
              intervals: [100, 250, 500, 1000],
            }).toEqual([]);
          } finally {
            const label = `light-table-${specimen.id}-${scheme}-${index}`;
            if (screenshot.length) await testInfo.attach(label, { body: screenshot, contentType: "image/png" });
            await testInfo.attach(`${label}-pixels`, {
              body: Buffer.from(JSON.stringify(measurements, null, 2)), contentType: "application/json",
            });
          }
        }
      }
      expect(errors).toEqual([]);
    });
  }
}
