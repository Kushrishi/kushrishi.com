import { test, expect } from "@playwright/test";
import { lightTableRenderingTests } from "./light-table-rendering";

lightTableRenderingTests(false);

test("the light table inspects the selected project, responds to keys and preserves its destination", async ({ page }) => {
  await page.goto("/#work");
  const work = page.locator("#work");
  const inspect = work.getByRole("button", { name: "Inspect TrueMargin on the light table" });
  await inspect.press("Enter");
  await expect(inspect).toHaveAttribute("aria-pressed", "true");
  const exception = work.getByRole("button", { name: "Exception", exact: true });
  await exception.click();
  await expect(work.locator("figcaption")).toContainText("aaa0069");
  const magnifier = work.getByRole("group", { name: /^TrueMargin magnifier/ });
  await magnifier.press("ArrowRight");
  await expect(exception).toHaveAttribute("aria-pressed", "false");
  await magnifier.press("Home");
  await expect(exception).toHaveAttribute("aria-pressed", "true");
  await expect(work.getByRole("link", { name: /^Read TrueMargin/ })).toHaveAttribute("href", "/research/truemargin");
});

test("the four research openings expose the released workflow and measured examples", async ({ page }) => {
  await page.goto("/research/capsule-review");
  const chapters = page.getByRole("group", { name: "Walkthrough chapters" });
  await chapters.getByRole("button", { name: /Verify/ }).click();
  const film = page.locator("#workflow-film");
  await expect(film).toContainText("Frame 8");
  await expect(film.getByRole("link", { name: "Play the review walkthrough" })).toHaveAttribute("href", /capsule-workflow\.mp4#t=13/);
  await page.goto("/research/truemargin");
  await page.getByLabel("Inspect anatomy").selectOption("1");
  await page.getByRole("radio", { name: "Image residual", exact: true }).check();
  await expect(page.locator(".rho-reading")).toContainText("0.610");
  await page.goto("/research/prediction-diff");
  await page.getByRole("button", { name: "New error", exact:true }).click();
  await expect(page.locator(".prediction-text")).toContainText("Do you charge extra for duplicate cards?");
  await expect(page.locator(".prediction-outputs")).toContainText("order_physical_card");
  await page.goto("/projects/navigation-replay");
  await page.getByLabel("Position source").selectOption({label:"Range estimate"});
  await expect(page.locator(".fix-reading")).toContainText("8.10, 13.96");
});

test("phone disclosures keep limitations visible and expand the linked evidence section", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/research/truemargin");
  const method = page.locator("details#method");
  await expect(method).toHaveJSProperty("open",false);
  await expect(page.locator("details#limits")).toHaveJSProperty("open",true);
  const disclosure = method.locator(":scope > summary");
  await disclosure.click();
  await expect(method).toHaveJSProperty("open",true);
  await disclosure.click();
  await expect(method).toHaveJSProperty("open",false);
  await page.goto("/research/truemargin#method");
  await expect(method).toHaveJSProperty("open",true);
  await expect(method.locator(".study-section")).toBeInViewport();
});

test("TrueMargin comparator choices remain legible on narrow screens", async ({ page }, testInfo) => {
  await page.goto("/research/truemargin");
  await page.evaluate(() => document.fonts.ready);
  const comparison = page.getByRole("group", { name: "Compare ensemble spread with" });
  for (const [width, fontSize] of [[320, 100], [390, 100], [430, 100], [600, 100], [320, 200]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}%`; }, fontSize);
    await comparison.scrollIntoViewIfNeeded();
    for (const name of ["Inverse-consistency error", "Image residual", "Jacobian deviation"]) {
      const choice = comparison.getByRole("radio", { name, exact: true });
      await choice.check();
      await expect(choice).toBeChecked();
      await expect(page.locator(".registration-graph > p").last()).toHaveText(name);
    }
    const labels = await comparison.locator("label").evaluateAll(elements => elements.map(element => {
      const bounds = element.getBoundingClientRect();
      const text = element.querySelector("span")!;
      const textBounds = text.getBoundingClientRect();
      return {
        height: bounds.height,
        contained: textBounds.left >= bounds.left && textBounds.right <= bounds.right + .5 &&
          textBounds.top >= bounds.top && textBounds.bottom <= bounds.bottom + .5 &&
          text.scrollWidth <= text.clientWidth,
      };
    }));
    for (const label of labels) {
      expect(label.height).toBeGreaterThanOrEqual(44);
      expect(label.contained, `Comparator label clipped at ${width}px / ${fontSize}% text`).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390 || fontSize === 200) {
      await testInfo.attach(`registration-controls-${width}-${fontSize}`, {
        body: await comparison.screenshot(),
        contentType: "image/png",
      });
    }
  }
});

test("the conversational guide cancels an in-flight request and falls back to the public corpus offline", async ({page}) => {
  await page.goto("/?guide=local");
  await page.getByRole("button",{name:"Search portfolio",exact:true}).click();
  const dialog = page.getByRole("dialog",{name:"Search portfolio"});
  const question = dialog.getByRole("textbox",{name:"Ask a question"});
  let release!:()=>void;
  const delay = new Promise<void>(resolve=>{release=resolve});
  await page.route("**/api/harbor/ask", async route=>{
    await delay;
    try { await route.abort("internetdisconnected"); } catch { /* Browser cancelled in flight. */ }
  });
  try {
    await question.fill("Where did Kush go to school?");
    await question.press("Enter");
    await expect(dialog.getByRole("log")).toContainText("Reading the public sources");
    await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
    await expect(question).toBeFocused();
    await expect(question).toHaveValue("Where did Kush go to school?");
    await expect(dialog).toContainText("Question cancelled.");
    await expect(dialog.getByRole("log").getByRole("article")).toHaveCount(0);
    release();
    await question.press("Enter");
    await expect(dialog.getByRole("log")).toContainText("University of Calgary");
    await expect(dialog.getByRole("log").locator('a[href^="/cv"]').first()).toBeVisible();
    await dialog.getByRole("button",{name:"Clear",exact:true}).click();
    await expect(dialog.getByRole("log").getByRole("article")).toHaveCount(0);
  } finally { release(); }
});

test("range offset and geometry change the fix, including keyboard recovery of truth", async ({page}) => {
  await page.goto("/");
  const study=page.locator("#range-study");
  const error=study.locator("output[aria-live]");
  await expect(error).toHaveText("2.3 m");
  await study.getByRole("button",{name:"Clustered"}).click();
  await expect(error).not.toHaveText("2.3 m");
  await study.getByRole("slider",{name:/Station A range offset/}).press("Home");
  for(let n=0;n<6;n++) await study.getByRole("slider",{name:/Station A range offset/}).press("ArrowRight");
  await expect(error).toHaveText("0.0 m");
  await study.getByRole("slider",{name:/Track position/}).press("End");
  await expect(study.locator("svg[role=img]")).toHaveAccessibleName(/fix 25/);
  await expect(error).toHaveText("0.0 m");
  await study.getByText("How the fix works").press("Enter");
  await expect(study.locator("details")).toHaveJSProperty("open",true);
});

test("public word search links directly to source and sends no question",async({page})=>{
  const calls:string[]=[];
  page.on("request",r=>{if(r.url().includes("/api/harbor/ask"))calls.push(r.url())});
  await page.goto("/");
  await page.getByRole("button",{name:"Search portfolio"}).click();
  const dialog=page.getByRole("dialog");
  await dialog.getByRole("searchbox").fill("Calgary");
  await expect(dialog).toContainText("1 matching source");
  await expect(dialog).toContainText("University of Calgary");
  for (const [query, name] of [["MRF", "Prediction Diff"], ["ASL", "Navigation & Replay"], ["resume", "Kush Rishi · CV"]]) {
    await dialog.getByRole("searchbox").fill(query);
    await expect(dialog.getByRole("link", { name })).toBeVisible();
  }
  await dialog.getByRole("searchbox").fill("xxxxxxxx");
  await expect(dialog).toContainText("No matching sources");
  await dialog.getByRole("searchbox").fill("Calgary");
  await dialog.getByRole("link",{name:/CV/}).click();
  await expect(page).toHaveURL(/\/cv$/);
  expect(calls).toEqual([]);
});


test("source links reveal the cited exhibit from search and a direct URL", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search portfolio" }).click();
  await page.getByRole("searchbox").fill("code correlation");
  await page.getByRole("link", { name: "Code correlation" }).click();
  await expect(page.locator("#code-correlation")).toHaveJSProperty("open", true);
  await expect(page.locator("#code-delay")).toBeVisible();
  await page.goto("/#imaging-optics");
  await expect(page.getByRole("heading", { name: "Inside the imaging assembly" })).toBeVisible();
});
