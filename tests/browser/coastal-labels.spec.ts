import { test, expect } from "@playwright/test";

test("coastal station names and markers stay clear of surrounding text", async ({ page }, testInfo) => {
  await page.goto("/");
  const study = page.locator("#range-study");
  const observations: unknown[] = [];
  const collisions: string[] = [];
  const layouts = [[320, 100], [390, 100], [414, 100], [768, 100], [1440, 100], [320, 200], [390, 200], [414, 200]];

  for (const [width, textSize] of layouts) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}%`; }, textSize);
    await page.evaluate(() => document.fonts.ready);
    for (const geometry of ["Spread", "Clustered"]) {
      await study.getByRole("button", { name: geometry, exact: true }).click();
      const measurement = await study.evaluate(figure => {
        const chart = figure.querySelector<SVGSVGElement>('svg[role="img"]')!;
        const heading = figure.querySelector("h1")!;
        const title = document.createRange();
        title.selectNodeContents(heading);
        const bounds = (box: DOMRect) => ({ x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, height: box.height });
        const panels = [
          ...[...title.getClientRects()].map(box => ({ name: "name", box: bounds(box) })),
          ...[heading.nextElementSibling!, heading.parentElement!.querySelector("a")!,
            figure.querySelector("#range-caption")!, figure.querySelector('[class*="legend"]')!,
            figure.querySelector("output[aria-live]")!.parentElement!].map(element => ({
              name: element.textContent!.trim(), box: bounds(element.getBoundingClientRect()),
            })),
        ];
        const plot = bounds(chart.getBoundingClientRect());
        const stations = [...chart.querySelectorAll("text")].map(label => ({
          name: label.textContent!,
          label: bounds(label.getBoundingClientRect()),
          marker: bounds(label.parentElement!.querySelector("path")!.getBoundingClientRect()),
        }));
        const failures: string[] = [];
        for (const station of stations) {
          for (const key of ["label", "marker"] as const) {
            const box = station[key];
            if (box.x < plot.x - .5 || box.right > plot.right + .5 || box.y < plot.y - .5 || box.bottom > plot.bottom + .5) {
              failures.push(`Station ${station.name} ${key} is clipped by the plot`);
            }
            for (const panel of panels) {
              if (Math.min(box.right, panel.box.right) - Math.max(box.x, panel.box.x) > .5 &&
                  Math.min(box.bottom, panel.box.bottom) - Math.max(box.y, panel.box.y) > .5) {
                failures.push(`Station ${station.name} ${key} overlaps ${panel.name}`);
              }
            }
          }
        }
        return { plot, stations, panels, failures, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      observations.push({ width, textSize, geometry, ...measurement });
      collisions.push(...measurement.failures.map(message => `${width}px / ${textSize}% / ${geometry}: ${message}`));
      if (measurement.overflow > 1) collisions.push(`${width}px / ${textSize}% / ${geometry}: horizontal page overflow`);
      if ((width === 390 && textSize === 100 && geometry === "Clustered") ||
          (width === 320 && textSize === 200) || (width === 1440 && geometry === "Spread")) {
        await testInfo.attach(`coastal-${width}-${textSize}-${geometry.toLowerCase()}`, {
          body: await study.screenshot(), contentType: "image/png",
        });
      }
    }
  }
  await testInfo.attach("coastal-station-visibility", {
    body: Buffer.from(JSON.stringify(observations, null, 2)), contentType: "application/json",
  });
  expect(collisions).toEqual([]);
});
