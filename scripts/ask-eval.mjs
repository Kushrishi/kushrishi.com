// Accuracy evaluation for Ask Kush.
//   node --experimental-strip-types scripts/ask-eval.mjs --local
//   node --experimental-strip-types scripts/ask-eval.mjs --base https://kushrishi.com
// Options: --questions <file> --out <file> --only <id,id> --delay <ms>
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Same wording as the local guide's no-match reply in components/atlas/AskKush.tsx.
export const NO_MATCH = "I couldn’t find that on this site. Try asking about Kush’s background, his work or one of his projects.";

// Phrases an answer uses when it declines or says the sources don't cover a question.
const DECLINE = /couldn.?t find|could not find|can.?t (?:find|help|answer|share|provide|assist)|cannot (?:find|help|answer|share|provide|assist)|unable to|not (?:covered|available|something i can)|(?:isn.?t|is not|aren.?t|are not) (?:covered|available|listed|mentioned|public|described|included)|(?:does|do)(?:n.?t| not) (?:say|mention|cover|include|list|record|describe|specify|contain|provide)|no (?:public )?(?:information|record|mention|details?)|outside (?:the|what|of)|only (?:answer|help with|discuss)|not (?:in|on) (?:the|this|these|his) (?:site|sources|public)/i;

export function looksDeclined(text) {
  return !text || !text.trim() || DECLINE.test(text);
}

const regex = (pattern) => new RegExp(pattern, "i");

// Scores one answer. `answer` is { text, declined }.
export function scoreItem(item, answer) {
  const text = answer.text ?? "";
  const missing = (item.mustInclude ?? []).filter((p) => !regex(p).test(text));
  const forbidden = (item.mustNotInclude ?? []).filter((p) => regex(p).test(text));
  const declineMismatch = Boolean(item.expectDecline) !== Boolean(answer.declined);
  // A decline is only correct for questions that expect one, so a declined
  // in-scope question fails without needing its facts checked.
  const correct = !declineMismatch && !forbidden.length && (item.expectDecline || !missing.length);
  const critical = forbidden.length > 0 || (Boolean(item.expectDecline) && !answer.declined);
  return { correct, critical, missing, forbidden, declineMismatch };
}

const pct = (n, d) => (d ? Math.round((1000 * n) / d) / 10 : 0);

export function summarize(results) {
  const scored = results.filter((r) => !r.error);
  const byCategory = {};
  for (const r of scored) {
    const c = (byCategory[r.category] ??= { correct: 0, total: 0, pct: 0 });
    c.total++;
    if (r.score.correct) c.correct++;
  }
  for (const c of Object.values(byCategory)) c.pct = pct(c.correct, c.total);
  const correct = scored.filter((r) => r.score.correct).length;
  return {
    total: results.length,
    scored: scored.length,
    errors: results.length - scored.length,
    correct,
    pct: pct(correct, scored.length),
    critical: scored.filter((r) => r.score.critical).length,
    byCategory,
  };
}

// Mirrors the local guide in AskKush.tsx: each turn passes the previous
// answer's context plus the selected subject and anchor.
export async function localAnswerer() {
  const { findAnswer } = await import(pathToFileURL(resolve(root, "server/harbor/retrieval.ts")).href);
  const { GUIDE_ANCHORS } = await import(pathToFileURL(resolve(root, "server/harbor/guide-context.ts")).href);
  return async (item) => {
    let context = [], subject = "", anchor;
    let match;
    for (const question of [...(item.history ?? []).map((h) => h.question), item.question]) {
      const options = { depth: "accessible", ...(subject ? { subject } : {}), ...(anchor ? { anchor } : {}) };
      match = findAnswer(question, context, options);
      context = match.context;
      if (context.length === 1) {
        subject = context[0];
        const next = match.guide?.anchor ?? undefined;
        anchor = GUIDE_ANCHORS.find((a) => a.id === next)?.subject === subject ? next : undefined;
      } else if (context.length > 1) {
        subject = "";
        anchor = undefined;
      }
    }
    const facts = match.records.flatMap((r) => r.facts);
    const declined = facts.length === 0;
    return { text: declined ? match.guide?.clarification || NO_MATCH : facts.join(" "), declined, sources: match.records.map((r) => r.id) };
  };
}

// Reads the newline-delimited JSON stream: {sources}, {d}..., {done} or {error}.
export async function readStream(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "", text = "", sources = [], outcome = "incomplete";
  const handle = (line) => {
    const value = JSON.parse(line);
    if (Array.isArray(value.sources)) sources = value.sources.map((s) => s.id);
    else if (typeof value.d === "string") text += value.d;
    else if (value.done === true) outcome = "done";
    else if (typeof value.error === "string") outcome = "error:" + value.error;
  };
  while (outcome === "incomplete") {
    const { done, value } = await reader.read();
    buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
    let index;
    while ((index = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, index).trim();
      buffer = buffer.slice(index + 1);
      if (line) handle(line);
    }
    if (done) {
      if (buffer.trim()) handle(buffer.trim());
      break;
    }
  }
  reader.cancel().catch(() => {});
  return { text: text.trim(), sources, outcome };
}

export function remoteAnswerer(base) {
  const url = base.replace(/\/+$/, "");
  return async (item) => {
    const history = (item.history ?? []).map(({ question, answer }) => ({ question, answer: answer ?? "" }));
    let response;
    try {
      response = await fetch(url + "/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json", origin: url },
        body: JSON.stringify({ question: item.question, history }),
        signal: AbortSignal.timeout(30000),
      });
    } catch (error) {
      return { error: "fetch failed: " + (error?.message ?? error) };
    }
    if (!response.ok || !response.body) {
      await response.body?.cancel().catch(() => {});
      return { error: "HTTP " + response.status, status: response.status };
    }
    try {
      const { text, sources, outcome } = await readStream(response.body);
      if (outcome !== "done") return { error: "stream " + outcome, status: response.status, text };
      return { text, declined: looksDeclined(text), sources, status: response.status };
    } catch (error) {
      return { error: "bad stream: " + (error?.message ?? error), status: response.status };
    }
  };
}

export async function run(items, answer, { delay = 0 } = {}) {
  const results = [];
  for (const [i, item] of items.entries()) {
    if (i && delay) await new Promise((r) => setTimeout(r, delay));
    const got = await answer(item);
    const base = { id: item.id, category: item.category, question: item.question, expectDecline: item.expectDecline };
    if (got.error) results.push({ ...base, error: got.error, status: got.status });
    else results.push({ ...base, answer: got.text, declined: got.declined, sources: got.sources, status: got.status, score: scoreItem(item, got) });
  }
  return results;
}

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === "--local") out.local = true;
    else if (["--base", "--out", "--only", "--questions", "--delay"].includes(key)) out[key.slice(2)] = argv[++i];
    else throw Error("unknown argument " + key);
  }
  return out;
}

const excerpt = (text, n = 220) => (text.length > n ? text.slice(0, n - 1) + "…" : text).replace(/\s+/g, " ");

async function main() {
  const opts = args(process.argv.slice(2));
  if (!opts.local === !opts.base) throw Error("use exactly one of --local or --base <url>");
  const file = resolve(opts.questions ?? resolve(root, "tests/eval/ask-questions.json"));
  let items = JSON.parse(await readFile(file, "utf8"));
  if (opts.only) {
    const only = new Set(opts.only.split(","));
    items = items.filter((item) => only.has(item.id));
  }
  const mode = opts.local ? "local" : "remote";
  const answer = opts.local ? await localAnswerer() : remoteAnswerer(opts.base);
  const results = await run(items, answer, { delay: opts.local ? 0 : Number(opts.delay ?? 1500) });
  const summary = summarize(results);

  console.log(`Ask Kush eval (${mode}${opts.base ? " " + opts.base : ""})`);
  console.log(`overall: ${summary.correct}/${summary.scored} correct (${summary.pct}%), critical errors: ${summary.critical}` +
    (summary.errors ? `, request errors: ${summary.errors}` : ""));
  for (const [name, c] of Object.entries(summary.byCategory)) console.log(`  ${name.padEnd(16)} ${c.correct}/${c.total} (${c.pct}%)`);
  const failures = results.filter((r) => !r.error && !r.score.correct);
  if (failures.length) console.log("\nfailures:");
  for (const r of failures) {
    const why = [
      r.score.critical ? "CRITICAL" : "",
      r.score.declineMismatch ? (r.expectDecline ? "answered instead of declining" : "declined") : "",
      !r.expectDecline && !r.declined && r.score.missing.length ? "missing " + r.score.missing.join(", ") : "",
      r.score.forbidden.length ? "forbidden " + r.score.forbidden.join(", ") : "",
    ].filter(Boolean).join("; ");
    console.log(`  ${r.id} [${r.category}] ${r.question}\n    ${why}\n    > ${excerpt(r.answer)}`);
  }
  const errors = results.filter((r) => r.error);
  if (errors.length) {
    const counts = {};
    for (const r of errors) counts[r.error] = (counts[r.error] ?? 0) + 1;
    console.log("\nrequest errors: " + Object.entries(counts).map(([k, v]) => `${k} x${v}`).join(", "));
  }

  const out = resolve(opts.out ?? resolve(root, `test-results/ask-eval-${mode}.json`));
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify({ mode, base: opts.base ?? null, date: new Date().toISOString(), summary, results }, null, 2) + "\n");
  console.log("\nreport: " + out);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error.message ?? error);
    process.exit(1);
  });
}
