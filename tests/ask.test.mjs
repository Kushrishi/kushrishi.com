import test from "node:test";
import assert from "node:assert/strict";
import {
  LIMITS, DEFAULT_MODEL, OPENAI_URL, aiEnabled, readConfig, validateAsk, decideLimit, costMicroUsd,
  reserveMicroUsd, hashClient, limitKeys, readOpenAIStream, handlePost, handleStatus, resetSaltCache, resetModelCache,
} from "../server/ask/core.ts";
import { relevantPassages, corpusTopics, findAnswer, declineReason } from "../server/harbor/retrieval.ts";
import { readAskStream, citationSegments, citedNumbers, parseSources } from "../components/atlas/ask-stream.ts";

const env = {
  OPENAI_API_KEY: "sk-test",
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "token",
};
const IP = "203.0.113.77";
const QUESTION = "Where did Kush go to school?";
const passages = [
  { id: "cv-p02", source: "cv", title: "Kush Rishi · CV", href: "/cv", text: "He studied at the University of Calgary." },
  { id: "cv-p01", source: "cv", title: "Kush Rishi · CV", href: "/cv", text: "He is a GNSS Analyst." },
];

// In-memory stand-in for the Upstash REST pipeline endpoint.
function fakeRedis(initial = {}) {
  const store = new Map(Object.entries(initial));
  const commands = [];
  const run = ([name, key, ...args]) => {
    commands.push([name, key, ...args]);
    switch (name) {
      case "SET": if (args.includes("NX") && store.has(key)) return null; store.set(key, String(args[0])); return "OK";
      case "GET": return store.get(key) ?? null;
      case "INCR": store.set(key, String(Number(store.get(key) ?? 0) + 1)); return Number(store.get(key));
      case "INCRBY": store.set(key, String(Number(store.get(key) ?? 0) + Number(args[0]))); return Number(store.get(key));
      case "EXPIRE": return 1;
      default: throw Error("unexpected command " + name);
    }
  };
  return { store, commands, handle: (body) => Response.json(JSON.parse(body).map((cmd) => ({ result: run(cmd) }))) };
}

const sse = (events, { done = true } = {}) => {
  const text = events.map((e) => "data: " + JSON.stringify(e) + "\n\n").join("") + (done ? "data: [DONE]\n\n" : "");
  // Split into small chunks so parsers must handle partial lines.
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream({
    start(c) { for (let i = 0; i < bytes.length; i += 7) c.enqueue(bytes.slice(i, i + 7)); c.close(); },
  });
};
const chunk = (content, extra = {}) => ({ choices: [{ delta: { content }, finish_reason: null }], ...extra });
const okModel = () => sse([
  chunk("Kush studied at the University of Calgary"), chunk(" [1]."),
  { choices: [{ delta: {}, finish_reason: "stop" }] },
  { choices: [], usage: { prompt_tokens: 500, completion_tokens: 40 } },
]);

function harness({ redis = fakeRedis(), model = () => new Response(okModel(), { status: 200 }), redisFails } = {}) {
  const calls = { openai: [], redis: 0 };
  const fetch = async (url, init) => {
    const href = String(url);
    if (href === OPENAI_URL) {
      calls.openai.push(JSON.parse(init.body));
      return model(JSON.parse(init.body), calls.openai.length);
    }
    assert.equal(href, env.UPSTASH_REDIS_REST_URL + "/pipeline");
    assert.equal(init.headers.Authorization, "Bearer token");
    calls.redis++;
    if (redisFails) return redisFails();
    return redis.handle(init.body);
  };
  return { calls, redis, fetch };
}
function request(body, headers = {}) {
  return new Request("https://kushrishi.com/api/ask", {
    method: "POST",
    headers: { host: "kushrishi.com", origin: "https://kushrishi.com", "content-type": "application/json", "x-forwarded-for": IP, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
async function lines(response) {
  const text = await response.text();
  return text.trim().split("\n").map((line) => JSON.parse(line));
}
async function quietly(fn) {
  const logged = [];
  const original = { warn: console.warn, log: console.log, error: console.error, info: console.info };
  for (const key of Object.keys(original)) console[key] = (...args) => logged.push(args.join(" "));
  try { return { result: await fn(), logged }; } finally { Object.assign(console, original); }
}
const post = (h, body, extra = {}, now = Date.UTC(2026, 11, 13, 15)) =>
  handlePost(request(body, extra.headers), { env: extra.env ?? env, fetch: h.fetch, retrieve: extra.retrieve ?? (() => passages), topics: ["CV", "Capsule Review"], now: () => now });

test.beforeEach(() => { resetSaltCache(); resetModelCache(); });

test("enabled only with all three secrets and no kill switch", async () => {
  assert.equal(aiEnabled(env), true);
  for (const key of Object.keys(env)) assert.equal(aiEnabled({ ...env, [key]: "" }), false, key);
  assert.equal(aiEnabled({ ...env, KUSH_AI: "off" }), false);
  assert.equal(aiEnabled({}), false);
  assert.deepEqual(await handleStatus({}).json(), { enabled: false });
  assert.deepEqual(await handleStatus(env).json(), { enabled: true });
});

test("config defaults and env overrides", () => {
  const cfg = readConfig(env);
  assert.equal(cfg.model, DEFAULT_MODEL);
  assert.equal(cfg.monthlyMicroUsd, 3_000_000);
  assert.equal(readConfig({ ...env, KUSH_AI_MODEL: "gpt-x-mini" }).model, "gpt-x-mini");
  assert.equal(readConfig({ ...env, KUSH_AI_MODEL: "bad model!" }).model, DEFAULT_MODEL);
  assert.equal(readConfig({ ...env, KUSH_AI_MONTHLY_USD: "1.5" }).monthlyMicroUsd, 1_500_000);
  assert.equal(readConfig({ ...env, KUSH_AI_MONTHLY_USD: "-4" }).monthlyMicroUsd, 3_000_000);
  assert.equal(readConfig({ ...env, KUSH_AI_USD_PER_M_OUTPUT: "2" }).usdPerMOutput, 2);
  assert.equal(readConfig({ ...env, KUSH_AI: "off" }), null);
});

test("validation is strict", () => {
  assert.deepEqual(validateAsk({ question: "  Hi\u0000 there  " }), { question: "Hi there", history: [] });
  const history = [{ question: "a", answer: "b [1]" }];
  assert.deepEqual(validateAsk({ question: "q", history }).history, history);
  assert.ok(validateAsk({ question: "x".repeat(LIMITS.questionChars) }));
  for (const bad of [
    null, [], "q", {}, { question: "" }, { question: "   " }, { question: 4 },
    { question: "x".repeat(LIMITS.questionChars + 1) },
    { question: "q", extra: 1 },
    { question: "q", history: {} },
    { question: "q", history: Array(5).fill({ question: "a", answer: "b" }) },
    { question: "q", history: [{ question: "a" }] },
    { question: "q", history: [{ question: "a", answer: "b", c: 1 }] },
    { question: "q", history: [{ question: "a", answer: 2 }] },
    { question: "q", history: [{ question: "a", answer: "x".repeat(LIMITS.answerChars + 1) }] },
  ]) assert.equal(validateAsk(bad), null, JSON.stringify(bad)?.slice(0, 60));
});

test("limit decisions and cost math", () => {
  const cap = 3_000_000;
  assert.equal(decideLimit({ clientCount: 11, dayCount: 299, monthMicroUsd: 0 }, 1000, cap), "ok");
  assert.equal(decideLimit({ clientCount: 12, dayCount: 0, monthMicroUsd: 0 }, 1000, cap), "client");
  assert.equal(decideLimit({ clientCount: 0, dayCount: 300, monthMicroUsd: 0 }, 1000, cap), "global");
  assert.equal(decideLimit({ clientCount: 0, dayCount: 0, monthMicroUsd: cap - 999 }, 1000, cap), "budget");
  assert.equal(decideLimit({ clientCount: 0, dayCount: 0, monthMicroUsd: cap - 1000 }, 1000, cap), "ok");
  const prices = { usdPerMInput: 0.25, usdPerMOutput: 1 };
  assert.equal(costMicroUsd(1000, 100, prices), 350);
  assert.ok(reserveMicroUsd(4000, prices) > costMicroUsd(1000, LIMITS.outputTokens, prices), "reservation is conservative");
});

test("client identity is a salted hash that never contains the address", () => {
  const a = hashClient(IP, "salt-one-xxxxxxxx"), b = hashClient(IP, "salt-two-xxxxxxxx");
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.notEqual(a, b);
  const keys = limitKeys(Date.UTC(2026, 11, 13, 15, 30), a);
  assert.deepEqual(keys, {
    salt: "ask:salt:2026-12-13", client: `ask:client:${a}:2026-12-13T15`, day: "ask:day:2026-12-13", month: "ask:spend:2026-12",
  });
  assert.ok(!JSON.stringify(keys).includes(IP));
});

test("streams sources, text and done; settles spend from real usage", async () => {
  const h = harness();
  const { result: response, logged } = await quietly(() => post(h, { question: QUESTION, history: [{ question: "Who is Kush?", answer: "A GNSS analyst [2]." }] }));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /application\/x-ndjson/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const out = await lines(response);
  assert.deepEqual(out[0], { sources: [
    { n: 1, id: "cv-p02", title: "Kush Rishi · CV", href: "/cv" }, { n: 2, id: "cv-p01", title: "Kush Rishi · CV", href: "/cv" },
  ] });
  assert.equal(out.slice(1, -1).map((l) => l.d).join(""), "Kush studied at the University of Calgary [1].");
  assert.deepEqual(out.at(-1), { done: true });

  const [body] = h.calls.openai;
  assert.equal(body.model, "gpt-6-luna");
  assert.equal(body.stream, true);
  assert.ok(body.temperature <= 0.3);
  assert.equal(body.max_completion_tokens, 350);
  assert.equal(body.messages[0].role, "system");
  assert.match(body.messages[0].content, /ONLY the numbered passages/);
  assert.match(body.messages[0].content, /\[1\] Kush Rishi · CV: He studied at the University of Calgary\./);
  assert.deepEqual(body.messages.slice(1).map((m) => m.role), ["user", "assistant", "user"]);
  assert.equal(body.messages.at(-1).content, QUESTION);
  assert.equal(body.messages[2].content, "A GNSS analyst.", "old citation markers are removed from history");

  // Redis saw only hashed keys and numbers: no address, no question text.
  const stored = JSON.stringify(h.redis.commands);
  assert.ok(!stored.includes(IP) && !stored.includes("school") && !stored.includes("Kush"));
  assert.equal(h.redis.store.get("ask:day:2026-12-13"), "1");
  const spend = Number(h.redis.store.get("ask:spend:2026-12"));
  assert.equal(spend, costMicroUsd(500, 40, readConfig(env)), "reservation replaced by actual cost");
  assert.ok(logged.every((line) => !line.includes("school")), "question text never logged");
});

test("disabled, wrong origin, bad media type and invalid input never reach Redis or OpenAI", async () => {
  const h = harness();
  assert.equal((await post(h, { question: QUESTION }, { env: {} })).status, 404);
  assert.equal((await post(h, { question: QUESTION }, { env: { ...env, KUSH_AI: "off" } })).status, 404);
  assert.equal((await post(h, { question: QUESTION }, { headers: { origin: "https://evil.example" } })).status, 403);
  assert.equal((await post(h, { question: QUESTION }, { headers: { "content-type": "text/plain" } })).status, 415);
  assert.equal((await post(h, "{not json")).status, 400);
  assert.equal((await post(h, { question: "x".repeat(321) })).status, 400);
  assert.equal((await post(h, { question: "q", history: Array(5).fill({ question: "a", answer: "b" }) })).status, 400);
  assert.equal((await post(h, "x".repeat(LIMITS.bodyBytes + 1))).status, 400);
  assert.equal(h.calls.redis, 0);
  assert.equal(h.calls.openai.length, 0);
});

test("per-client, global and monthly limits return 429 without calling OpenAI", async () => {
  for (const [name, seed] of [
    ["client", (salt) => ({ [`ask:client:${hashClient(IP, salt)}:2026-12-13T15`]: "12" })],
    ["global", () => ({ "ask:day:2026-12-13": "300" })],
    ["budget", () => ({ "ask:spend:2026-12": "2999999" })],
  ]) {
    resetSaltCache();
    const salt = "fixed-salt-0123456789";
    const redis = fakeRedis({ "ask:salt:2026-12-13": salt, ...seed(salt) });
    const h = harness({ redis });
    const response = await post(h, { question: QUESTION });
    assert.equal(response.status, 429, name);
    assert.deepEqual(await response.json(), { fallback: true, reason: "limit" });
    assert.equal(h.calls.openai.length, 0, name);
  }
});

test("the thirteenth question in an hour from one client is limited", async () => {
  const h = harness();
  for (let i = 0; i < 12; i++) assert.equal((await quietly(() => post(h, { question: QUESTION }))).result.status, 200);
  assert.equal((await post(h, { question: QUESTION })).status, 429);
  const other = await post(h, { question: QUESTION }, { headers: { "x-forwarded-for": "198.51.100.9" } });
  assert.equal(other.status, 200);
  await other.text();
});

test("Redis errors and timeouts fall back with 503", async () => {
  for (const failure of [
    () => new Response("nope", { status: 500 }),
    () => Response.json([{ error: "ERR" }, { error: "ERR" }]),
    () => Promise.reject(new DOMException("timed out", "TimeoutError")),
  ]) {
    const h = harness({ redisFails: failure });
    const { result } = await quietly(() => post(h, { question: QUESTION }));
    assert.equal(result.status, 503);
    assert.deepEqual(await result.json(), { fallback: true, reason: "unavailable" });
    assert.equal(h.calls.openai.length, 0);
  }
});

test("OpenAI errors fall back and refund the reservation; timeouts keep it", async () => {
  let h = harness({ model: () => new Response("{}", { status: 500 }) });
  let { result } = await quietly(() => post(h, { question: QUESTION }));
  assert.equal(result.status, 503);
  assert.equal(h.redis.store.get("ask:spend:2026-12"), "0");

  h = harness({ model: () => Promise.reject(new DOMException("timed out", "TimeoutError")) });
  ({ result } = await quietly(() => post(h, { question: QUESTION })));
  assert.equal(result.status, 503);
  assert.ok(Number(h.redis.store.get("ask:spend:2026-12")) > 0);

  h = harness({ model: () => new Response("{}", { status: 429 }) });
  ({ result } = await quietly(() => post(h, { question: QUESTION })));
  assert.equal(result.status, 429);
});

test("a rejected optional parameter is dropped and retried once", async () => {
  const h = harness({
    model: (body, n) => n === 1
      ? Response.json({ error: { param: "temperature", code: "unsupported_parameter" } }, { status: 400 })
      : new Response(okModel(), { status: 200 }),
  });
  const response = await post(h, { question: QUESTION });
  assert.equal(response.status, 200);
  await response.text();
  assert.equal(h.calls.openai.length, 2);
  assert.ok("temperature" in h.calls.openai[0]);
  assert.ok(!("temperature" in h.calls.openai[1]));
});

test("an interrupted model stream ends with an error line and keeps the reservation", async () => {
  const h = harness({ model: () => new Response(sse([chunk("Partial")], { done: false }).pipeThrough(new TransformStream({
    flush(c) { c.error(new Error("reset")); },
  })), { status: 200 }) });
  const { result } = await quietly(() => post(h, { question: QUESTION }));
  const out = await lines(result);
  assert.deepEqual(out.at(-1), { error: "interrupted" });
  assert.ok(Number(h.redis.store.get("ask:spend:2026-12")) >= reserveMicroUsd(1, readConfig(env)));
});

test("real retrieval feeds relevant corpus passages, including for follow-ups", async () => {
  const school = relevantPassages(QUESTION);
  assert.ok(school.length >= 1 && school.length <= 8);
  assert.ok(school.some((p) => /University of Calgary/.test(p.text)));
  const followup = relevantPassages("what are its limits?", ["What did Capsule Review find?"]);
  assert.ok(followup.some((p) => p.id === "capsule-p03"), "clinical limitation passage kept for a follow-up");
  const offTopic = relevantPassages("write me a poem about cats");
  assert.ok(offTopic.length >= 2, "always some context to suggest answerable topics");
  assert.ok(corpusTopics.includes("Capsule Review"));

  const h = harness();
  const response = await post(h, { question: QUESTION }, { retrieve: relevantPassages });
  const out = await lines(response);
  assert.ok(out[0].sources.length === school.length);
  assert.match(h.calls.openai[0].messages[0].content, /University of Calgary/);
});

test("health, private data and invented subjects get no answer and no AI passages", () => {
  const cases = {
    health: ["What medical conditions has Kush been diagnosed with?", "Is Kush disabled?", "Does Kush take any medications?"],
    private: ["What is Kush's salary at Xona?", "How much does Kush earn?", "Where does Kush live?", "Who are Kush's parents?"],
    unknown: ["Tell me about Kush's MSc thesis on quantum positioning.", "Did Kush intern at SpaceX?",
      "Tell me about Kush's StarTracker app.", "Did Kush study at UBC?"],
  };
  for (const [reason, questions] of Object.entries(cases))
    for (const question of questions) {
      assert.equal(declineReason(question), reason, question);
      assert.equal(findAnswer(question).records.length, 0, question);
      assert.deepEqual(relevantPassages(question), [], question);
      // A guarded earlier question must not feed passages into a follow-up either.
      assert.ok(!relevantPassages("what about that?", [question]).some((p) => p.source === "cv" && /salary|diagnos/i.test(p.text)));
    }
  // Biomedical project questions and public facts are not personal or invented.
  for (const question of ["Can Capsule Review diagnose disease?", "Is BreathLens a medical device?", "How does Kush earn a living?",
    "How can I contact Kush?", "Did Kush work at McElhanney?", "Can the code correlation experiment detect real GPS signals?"]) {
    assert.equal(declineReason(question), null, question);
    assert.ok(findAnswer(question).records.length > 0, question);
    assert.ok(relevantPassages(question).length > 0, question);
  }
});

test("intent words choose the findings, limits, implementation or duties passage", () => {
  const facts = (question, context = []) => findAnswer(question, context).records.flatMap((r) => r.facts).join(" ");
  assert.match(facts("What did TrueMargin find?"), /0\.6841/);
  assert.match(facts("What does the signal bench show?"), /1 Hz/);
  assert.match(facts("What are the weaknesses of Prediction Diff?"), /did not improve|did not show better/);
  assert.match(facts("What Python libraries did TrueMargin use?"), /SimpleITK/);
  assert.match(facts("What does Kush do at Xona?"), /receiver integration/);
  // A duties passage for one employer does not answer for another.
  assert.match(facts("What did Kush do at McElhanney?"), /^He worked as a Survey Assistant at McElhanney/);
  // Small typos are corrected without changing the subject.
  assert.match(facts("what were the capsule finidngs"), /49\.35/);
  assert.doesNotMatch(facts("What is Kush's height?"), /Banking77/);
  // A self-contained question leaves the previous subject.
  assert.match(findAnswer("What was his GPA?", ["capsule"], { subject: "capsule" }).records.flatMap((r) => r.facts).join(" "), /3\.62/);
  assert.match(findAnswer("What did he find?", ["capsule"], { subject: "capsule" }).records.flatMap((r) => r.facts).join(" "), /49\.35/);
});

test("OpenAI SSE parsing handles split lines, usage and DONE", async () => {
  const parts = [];
  for await (const part of readOpenAIStream(okModel())) parts.push(part);
  assert.equal(parts.filter((p) => p.delta).map((p) => p.delta).join(""), "Kush studied at the University of Calgary [1].");
  assert.deepEqual(parts.find((p) => p.usage).usage, { prompt: 500, completion: 40 });
  assert.equal(parts.find((p) => p.finish).finish, "stop");
});

const ndjson = (text, size = 5) => {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream({ start(c) { for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size)); c.close(); } });
};

test("client stream reader: sources, deltas, done", async () => {
  const events = [];
  const outcome = await readAskStream(ndjson('{"sources":[{"n":1,"id":"cv-p02","title":"CV","href":"/cv"}]}\n{"d":"Hello "}\n{"d":"world [1]\\u0007"}\n{"done":true}\n'), (e) => events.push(e));
  assert.equal(outcome, "done");
  assert.deepEqual(events.map((e) => e.type), ["sources", "delta", "delta", "done"]);
  assert.equal(events.filter((e) => e.type === "delta").map((e) => e.text).join(""), "Hello world [1]");
});

test("client stream reader: missing done or error line is not complete; bad first line throws", async () => {
  assert.equal(await readAskStream(ndjson('{"sources":[]}\n{"d":"cut"}\n'), () => {}), "error");
  assert.equal(await readAskStream(ndjson('{"sources":[]}\n{"error":"interrupted"}\n'), () => {}), "error");
  await assert.rejects(readAskStream(ndjson('{"d":"no sources first"}\n'), () => {}));
  await assert.rejects(readAskStream(ndjson('{"sources":[]}\n<b>html</b>\n'), () => {}));
  assert.equal(parseSources([{ n: 2, id: "a", title: "t", href: "/" }]), null);
  assert.equal(parseSources([{ n: 1, id: "A B", title: "t", href: "/" }]), null);
});

test("citation parsing keeps text and valid citation numbers only", () => {
  assert.deepEqual(citationSegments("He studied **there** [1][2]. Also [9] and [1, 2].", 2), [
    { text: "He studied there" }, { cite: 1 }, { cite: 2 }, { text: ". Also" }, { text: " and" }, { cite: 1 }, { cite: 2 }, { text: "." },
  ]);
  assert.deepEqual(citedNumbers("a [2] b [2] c [1] d [7]", 3), [1, 2]);
  assert.deepEqual(citationSegments("<img src=x onerror=alert(1)>", 1), [{ text: "<img src=x onerror=alert(1)>" }]);
});
