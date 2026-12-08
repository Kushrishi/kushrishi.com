import { expect, test } from "@playwright/test";

const studies = [
  { name: "capsule", path: "/research/capsule-review", section: "method" },
  { name: "truemargin", path: "/research/truemargin", section: "method" },
  { name: "prediction", path: "/research/prediction-diff", section: "method" },
  { name: "navigation", path: "/projects/navigation-replay", section: "native" },
];

for (const study of studies) {
  test(`${study.name} method steps keep their numbering inside the reading column`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(`${study.path}#${study.section}`);
    const section = page.locator(`#${study.section}`);
    await expect(section).toHaveJSProperty("open", true);
    await page.evaluate(() => document.fonts.ready);
    const steps = section.locator(".method-chain");
    await expect(steps.getByRole("listitem")).toHaveCount(3);

    for (const [width, fontSize] of [[320, 100], [390, 100], [1440, 100], [320, 200]]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(size => { document.documentElement.style.fontSize = `${size}%`; }, fontSize);
      await expect(section).toHaveJSProperty("open", true);
      await steps.scrollIntoViewIfNeeded();
      const layout = await steps.evaluate(list => {
        const column = list.closest(".study-section")!.getBoundingClientRect();
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d")!;
        return Array.from(list.children).map((item, index) => {
          const style = getComputedStyle(item);
          context.font = style.font;
          const markerWidth = context.measureText(`${index + 1}. `).width;
          const range = document.createRange();
          range.selectNodeContents(item);
          const lines = Array.from(range.getClientRects());
          const bounds = item.getBoundingClientRect();
          return {
            text: item.textContent,
            markerGutter: lines[0].left - column.left - markerWidth,
            wrapsAligned: lines.every(line => Math.abs(line.left - lines[0].left) < 1),
            textContained: lines.every(line => line.left >= column.left && line.right <= column.right + 1),
            top: bounds.top,
            bottom: bounds.bottom,
          };
        });
      });
      for (const [index, item] of layout.entries()) {
        const context = `${study.name}, ${width}px, ${fontSize}% text: ${item.text}`;
        expect(item.markerGutter, `No room for the number inside the column: ${context}`).toBeGreaterThanOrEqual(2);
        expect(item.wrapsAligned, `Wrapped lines lose their hanging indent: ${context}`).toBe(true);
        expect(item.textContained, `Step text escapes the column: ${context}`).toBe(true);
        // Firefox serializes adjacent fractional DOMRect edges about 0.00003px apart.
        if (index > 0) expect(item.top, context).toBeGreaterThanOrEqual(layout[index - 1].bottom - 0.01);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width === 320 || (study.name === "capsule" && width === 390)) {
        await testInfo.attach(`method-${study.name}-${width}-${fontSize}`, {
          body: await steps.screenshot(),
          contentType: "image/png",
        });
      }
    }
  });
}
