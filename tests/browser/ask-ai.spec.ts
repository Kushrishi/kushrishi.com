import { expect, test, type Page, type Request } from "@playwright/test";

// /api/ask is mocked in every test: no OpenAI or Redis traffic.
const QUESTION = "Where did Kush go to school?";
const SOURCES = { sources: [
  { n: 1, id: "cv-p02", title: "Kush Rishi · CV", href: "/cv" },
  { n: 2, id: "cv-p01", title: "Kush Rishi · CV", href: "/cv" },
  { n: 3, id: "capsule-p01", title: "Capsule Review", href: "/research/capsule-review" },
] };
const ndjson = (...lines: unknown[]) => lines.map((line) => JSON.stringify(line)).join("\n") + "\n";
const AI_DISCLOSURE = "Answers are written by AI from this site's content. Your question is sent to OpenAI.";
const LOCAL_NOTE = "Answers come from this site. Your question stays in your browser.";

async function mockAsk(page: Page, { enabled = true, post }: { enabled?: boolean; post?: (request: Request) => { status: number; body: string; contentType?: string } } = {}) {
  const posts: Request[] = [];
  await page.route("**/api/ask", async (route) => {
    const request = route.request();
    if (request.method() === "GET") return route.fulfill({ json: { enabled } });
    posts.push(request);
    const reply = post?.(request) ?? { status: 200, body: ndjson(SOURCES, { d: "Kush studied Geomatics Engineering at the University of Calgary [1]." }, { done: true }) };
    return route.fulfill({ status: reply.status, body: reply.body, contentType: reply.contentType ?? (reply.status === 200 ? "application/x-ndjson" : "application/json") });
  });
  return posts;
}

async function openGuide(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Ask Kush", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Ask Kush research guide" });
  await expect(dialog.getByRole("textbox")).toBeVisible();
  return dialog;
}

async function ask(dialog: ReturnType<Page["getByRole"]>, question: string) {
  const box = dialog.getByRole("textbox");
  await box.fill(question);
  await box.press("Enter");
}

test("AI answers stream in progressively with citations and the disclosure", async ({ page }) => {
  // A fetch stand-in lets the test release the answer one line at a time.
  await page.addInitScript(() => {
    const encoder = new TextEncoder();
    let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
    const original = window.fetch.bind(window);
    const w = window as unknown as { __askPush: (line: string) => void; __askBodies: string[] };
    w.__askBodies = [];
    w.__askPush = (line) => controller?.enqueue(encoder.encode(line + "\n"));
    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith("/api/ask") && init?.method === "POST") {
        w.__askBodies.push(String(init.body));
        return new Response(new ReadableStream({ start(c) { controller = c; } }), { headers: { "Content-Type": "application/x-ndjson" } });
      }
      if (url.endsWith("/api/ask")) return Response.json({ enabled: true });
      return original(input, init);
    };
  });
  const dialog = await openGuide(page);
  await expect(dialog).toContainText(AI_DISCLOSURE);
  const log = dialog.getByRole("log");
  await ask(dialog, QUESTION);
  await expect(log).toContainText("Writing an answer from the site’s sources");
  await expect(log).toHaveAttribute("aria-live", "polite");
  const push = (line: unknown) => page.evaluate((value) => (window as unknown as { __askPush: (l: string) => void }).__askPush(value), JSON.stringify(line));
  await push(SOURCES);
  await push({ d: "Kush studied Geomatics Engineering " });
  await expect(log).toContainText("Kush studied Geomatics Engineering");
  await expect(log.locator("article[aria-busy=true]")).toHaveCount(1);
  await expect(dialog.getByRole("button", { name: "Stop", exact: true })).toBeVisible();
  await push({ d: "at the University of Calgary [1]. He works on GNSS [2]." });
  await expect(log).toContainText("University of Calgary");
  await push({ done: true });
  await expect(log.locator("article[aria-busy=true]")).toHaveCount(0);
  const answer = log.getByRole("article").last();
  await expect(answer).toContainText("AI answer · check the sources");
  await expect(answer).not.toContainText("[1]");
  await expect(answer.getByRole("button", { name: /Read source/ })).toHaveCount(2);
  await expect(answer.locator("details")).toHaveCount(2);
  await answer.getByRole("button", { name: "Read source 1: Kush Rishi · CV" }).click();
  await expect(answer.locator("details").first()).toHaveJSProperty("open", true);
  await expect(answer.locator("details").first()).toContainText("University of Calgary");
  await expect(answer.locator('a[href="/cv"]').first()).toBeVisible();

  // A follow-up carries the previous turn as history.
  await ask(dialog, "What does he do now?");
  await push(SOURCES);
  await push({ d: "He is a GNSS Analyst [2]." });
  await push({ done: true });
  await expect(log.getByRole("article")).toHaveCount(2);
  const bodies = await page.evaluate(() => (window as unknown as { __askBodies: string[] }).__askBodies.map((b) => JSON.parse(b)));
  expect(bodies[0]).toEqual({ question: QUESTION, history: [] });
  expect(bodies[1].question).toBe("What does he do now?");
  expect(bodies[1].history).toHaveLength(1);
  expect(bodies[1].history[0].question).toBe(QUESTION);
  expect(bodies[1].history[0].answer).toContain("University of Calgary [1]");
});

test("model text is rendered as text, and unknown sources or citations are dropped", async ({ page }) => {
  await mockAsk(page, { post: () => ({ status: 200, body: ndjson(
    { sources: [{ n: 1, id: "cv-p02", title: "Fake", href: "https://evil.example" }, { n: 2, id: "cv-p01", title: "Kush Rishi · CV", href: "/cv" }] },
    { d: "<img src=x onerror=\"window.__pwned=1\"> **Bold** claim [1][2][7]." }, { done: true }) }) });
  const dialog = await openGuide(page);
  await ask(dialog, QUESTION);
  const answer = dialog.getByRole("log").getByRole("article").last();
  await expect(answer).toContainText("<img src=x");
  await expect(answer).toContainText("Bold claim");
  await expect(answer.locator("img")).toHaveCount(0);
  await expect(answer.getByRole("button", { name: /Read source/ })).toHaveCount(1);
  await expect(answer.getByRole("button", { name: "Read source 2: Kush Rishi · CV" })).toBeVisible();
  await expect(answer.locator('a[href*="evil"]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
});

test("disabled AI answers locally and never posts the question", async ({ page }) => {
  const posts = await mockAsk(page, { enabled: false });
  const dialog = await openGuide(page);
  await expect(dialog).toContainText(LOCAL_NOTE);
  await expect(dialog).not.toContainText("OpenAI");
  await ask(dialog, QUESTION);
  await expect(dialog.getByRole("log")).toContainText("University of Calgary");
  await expect(dialog.getByRole("log")).not.toContainText("AI answer");
  expect(posts).toHaveLength(0);
});

test("a failed status check keeps the local guide and sends nothing", async ({ page }) => {
  const posts: string[] = [];
  await page.route("**/api/ask", (route) => {
    if (route.request().method() === "POST") posts.push(route.request().url());
    return route.fulfill({ status: 500, body: "" });
  });
  const dialog = await openGuide(page);
  await ask(dialog, QUESTION);
  await expect(dialog.getByRole("log")).toContainText("University of Calgary");
  await expect(dialog).toContainText(LOCAL_NOTE);
  expect(posts).toHaveLength(0);
});

for (const [name, reply, notice] of [
  ["usage limit", { status: 429, body: JSON.stringify({ fallback: true, reason: "limit" }) }, "usage limit"],
  ["server error", { status: 503, body: JSON.stringify({ fallback: true, reason: "unavailable" }) }, "AI answers are unavailable right now"],
  ["interrupted stream", { status: 200, body: ndjson(SOURCES, { d: "Partial" }, { error: "interrupted" }) }, "AI answers are unavailable right now"],
  ["stream without completion", { status: 200, body: ndjson(SOURCES, { d: "Partial" }) }, "AI answers are unavailable right now"],
] as const) {
  test(`falls back to the local answer on ${name}`, async ({ page }) => {
    const posts = await mockAsk(page, { post: () => reply });
    const dialog = await openGuide(page);
    await ask(dialog, QUESTION);
    const log = dialog.getByRole("log");
    await expect(log).toContainText("University of Calgary");
    await expect(log).not.toContainText("AI answer");
    await expect(log).not.toContainText("Partial");
    await expect(dialog.getByRole("status")).toContainText(notice);
    await expect(log.getByRole("button", { name: /Read source/ }).first()).toBeVisible();
    expect(posts).toHaveLength(1);
  });
}

test("Stop cancels a streaming answer and restores the question", async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith("/api/ask") && init?.method === "POST") {
        const signal = init.signal;
        return new Response(new ReadableStream({
          start(c) {
            c.enqueue(new TextEncoder().encode(JSON.stringify({ sources: [] }) + "\n" + JSON.stringify({ d: "Still writing" }) + "\n"));
            signal?.addEventListener("abort", () => c.error(signal.reason));
          },
        }));
      }
      if (url.endsWith("/api/ask")) return Response.json({ enabled: true });
      return original(input, init);
    };
  });
  const dialog = await openGuide(page);
  await ask(dialog, QUESTION);
  await expect(dialog.getByRole("log")).toContainText("Still writing");
  await dialog.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(dialog.getByRole("textbox")).toHaveValue(QUESTION);
  await expect(dialog.getByRole("log").getByRole("article")).toHaveCount(0);
  await expect(dialog.getByRole("status")).toContainText("Stopped");
});

test("New chat clears an AI conversation", async ({ page }) => {
  await mockAsk(page);
  const dialog = await openGuide(page);
  await ask(dialog, QUESTION);
  await expect(dialog.getByRole("log")).toContainText("AI answer");
  await dialog.getByRole("button", { name: "New chat", exact: true }).click();
  await expect(dialog.getByRole("log").getByRole("article")).toHaveCount(0);
  await expect(dialog.getByRole("status")).toContainText("Conversation cleared.");
});

test("AI answers fit a phone-width layout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockAsk(page, { post: () => ({ status: 200, body: ndjson(SOURCES,
    { d: "Kush studied Geomatics Engineering at the University of Calgary [1]. " + "He later joined Xona Space Systems as a GNSS Analyst [2]. ".repeat(4) }, { done: true }) }) });
  const dialog = await openGuide(page);
  await ask(dialog, QUESTION);
  const log = dialog.getByRole("log");
  await expect(log).toContainText("AI answer");
  await expect(dialog).toContainText(AI_DISCLOSURE);
  await expect(dialog.getByRole("button", { name: "New chat", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const overflow = await log.evaluate((node) => node.scrollWidth - node.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
