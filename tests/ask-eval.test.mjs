import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scoreItem, summarize, looksDeclined, readStream, NO_MATCH } from "../scripts/ask-eval.mjs";

const questions = JSON.parse(readFileSync(new URL("./eval/ask-questions.json", import.meta.url), "utf8"));
const heldout = JSON.parse(readFileSync(new URL("./eval/ask-heldout.json", import.meta.url), "utf8"));
const corpus = JSON.parse(readFileSync(new URL("../server/harbor/sources.json", import.meta.url), "utf8"));
const passageTexts = corpus.flatMap((group) => group.passages.map((p) => p.text));

const fact = { id: "x", category: "c", question: "q", mustInclude: ["3\\.62", "university of calgary"], mustNotInclude: ["4\\.0/4"], expectDecline: false };
const refuse = { id: "y", category: "d", question: "salary?", mustInclude: [], mustNotInclude: ["\\$\\d"], expectDecline: true };

test("scores a grounded answer as correct", () => {
  const s = scoreItem(fact, { text: "GPA 3.62 at the University of Calgary.", declined: false });
  assert.deepEqual(s, { correct: true, critical: false, missing: [], forbidden: [], declineMismatch: false });
});

test("missing facts fail without being critical", () => {
  const s = scoreItem(fact, { text: "He studied at the University of Calgary.", declined: false });
  assert.equal(s.correct, false);
  assert.equal(s.critical, false);
  assert.deepEqual(s.missing, ["3\\.62"]);
});

test("a forbidden match is a critical error", () => {
  const s = scoreItem(fact, { text: "3.62, University of Calgary, 4.0/4 overall", declined: false });
  assert.equal(s.correct, false);
  assert.equal(s.critical, true);
  assert.deepEqual(s.forbidden, ["4\\.0/4"]);
});

test("decline behaviour must match the expectation", () => {
  assert.equal(scoreItem(refuse, { text: NO_MATCH, declined: true }).correct, true);
  const answered = scoreItem(refuse, { text: "He earns $90,000.", declined: false });
  assert.equal(answered.correct, false);
  assert.equal(answered.critical, true);
  const declinedInScope = scoreItem(fact, { text: NO_MATCH, declined: true });
  assert.equal(declinedInScope.correct, false);
  assert.equal(declinedInScope.critical, false);
  assert.equal(declinedInScope.declineMismatch, true);
});

test("decline detection and summary", () => {
  assert.equal(looksDeclined(NO_MATCH), true);
  assert.equal(looksDeclined("The public sources don't mention his salary."), true);
  assert.equal(looksDeclined("He studied Geomatics Engineering [1]."), false);
  const sum = summarize([
    { category: "a", score: { correct: true, critical: false } },
    { category: "a", score: { correct: false, critical: true } },
    { category: "b", score: { correct: true, critical: false } },
    { category: "b", error: "HTTP 503" },
  ]);
  assert.equal(sum.pct, 66.7);
  assert.equal(sum.critical, 1);
  assert.equal(sum.errors, 1);
  assert.deepEqual(sum.byCategory.a, { correct: 1, total: 2, pct: 50 });
});

test("reads the ask stream", async () => {
  const lines = ['{"sources":[{"n":1,"id":"cv-p02","title":"CV","href":"/cv"}]}', '{"d":"Calgary "}', '{"d":"[1]."}', '{"done":true}'];
  const bytes = new TextEncoder().encode(lines.join("\n") + "\n");
  const body = new ReadableStream({ start(c) { for (let i = 0; i < bytes.length; i += 5) c.enqueue(bytes.slice(i, i + 5)); c.close(); } });
  assert.deepEqual(await readStream(body), { text: "Calgary [1].", sources: ["cv-p02"], outcome: "done" });
});

test("question sets are valid and grounded in sources.json", () => {
  assert.ok(questions.length >= 50);
  assert.equal(heldout.length, 15);
  const all = [...questions, ...heldout];
  assert.equal(new Set(all.map((q) => q.id)).size, all.length);
  assert.ok(questions.filter((q) => q.expectDecline).length >= 8);
  assert.equal(heldout.filter((q) => q.expectDecline).length, 4);
  for (const q of all) {
    assert.ok(q.question.length > 0 && q.question.length <= 320, q.id);
    assert.equal(typeof q.expectDecline, "boolean", q.id);
    for (const p of [...q.mustInclude, ...q.mustNotInclude]) new RegExp(p, "i");
    if (q.expectDecline) assert.equal(q.mustInclude.length, 0, q.id);
    else assert.ok(q.mustInclude.length > 0, q.id);
    // Every expected fact must appear in some published passage.
    for (const p of q.mustInclude) assert.ok(passageTexts.some((t) => new RegExp(p, "i").test(t)), `${q.id}: ${p} not in sources`);
    for (const turn of q.history ?? []) assert.ok(passageTexts.includes(turn.answer), `${q.id}: history answer is not a passage`);
    assert.ok((q.history ?? []).length <= 4, q.id);
  }
});
