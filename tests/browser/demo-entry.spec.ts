import { expect, test } from "@playwright/test";

const simulator = "https://kushrishi.github.io/autonomy-simulation-lab/";

for (const viewport of [
  { name: "phone", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
]) {
  test(`the simulator preview opens its destination by image and keyboard on ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    // Verify the portfolio's link without depending on the external application's network or UI.
    await page.route(simulator, route => route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><html lang='en'><title>Simulator destination</title><h1>Simulator destination</h1></html>",
    }));

    for (const activation of ["image", "keyboard"] as const) {
      await page.goto("/projects/navigation-replay#demo");
      const section = page.locator("#demo");
      await expect(section).toHaveJSProperty("open", true);
      const launch = section.locator(".simulator-plate .simulator-launch");
      await expect(launch).toHaveAttribute("href", simulator);
      await expect(launch.getByText("Open the live simulator")).toBeVisible();

      if (activation === "image") {
        await launch.getByRole("img").click();
      } else {
        await section.locator("summary").focus();
        await page.keyboard.press("Tab");
        await expect(launch).toBeFocused();
        await expect(launch).toBeInViewport();
        const focusIsVisible = await launch.evaluate(element => {
          const style = getComputedStyle(element);
          return element.matches(":focus-visible") &&
            style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0 &&
            style.outlineColor !== "transparent" && style.outlineColor !== "rgba(0, 0, 0, 0)";
        });
        expect(focusIsVisible, "The preview link needs a visible keyboard focus indicator").toBe(true);
        await page.keyboard.press("Enter");
      }

      await expect(page).toHaveURL(simulator);
      await expect(page.getByRole("heading", { name: "Simulator destination" })).toBeVisible();
    }
  });
}
