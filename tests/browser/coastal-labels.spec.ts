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
        for (const output of figure.querySelectorAll("label output")) {
          const value = document.createRange();
          value.selectNodeContents(output);
          const rows = [...value.getClientRects()].map(box => box.y);
          if (Math.max(...rows) - Math.min(...rows) > .5) {
            failures.push(`Control value ${output.textContent} wraps across lines`);
          }
        }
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

  // Match the two reported phone states using the native range controls.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "100%"; });
  await page.evaluate(() => document.fonts.ready);
  await study.getByRole("button", { name: "Clustered", exact: true }).click();
  const position = study.locator("#range-position");
  await position.press("End");
  for (let step = 0; step < 3; step++) await position.press("ArrowLeft");
  await expect(position).toHaveValue("21");
  const bias = study.locator("#range-bias");
  await bias.press("End");
  await bias.press("ArrowLeft");
  for (const [offset, error] of [[5, "13.6 m"], [6, "16.5 m"]] as const) {
    await expect(bias).toHaveValue(String(offset));
    await expect(study.locator("output[aria-live]")).toHaveText(error);
    await testInfo.attach(`coastal-390-100-clustered-fix22-offset${offset}`, {
      body: await study.screenshot(), contentType: "image/png",
    });
    if (offset === 5) await bias.press("ArrowRight");
  }
});
