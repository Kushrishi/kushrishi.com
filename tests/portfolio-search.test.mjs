import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { searchPortfolio } from "../components/atlas/portfolio-search.ts";

const sources = JSON.parse(readFileSync(new URL("../server/harbor/sources.json", import.meta.url), "utf8"));
const ids = query => searchPortfolio(sources, query).map(source => source.id);

test("current and former project names resolve to their canonical source", () => {
  for (const query of ["MRF", "Model Regression Forensics", "Prediction Diff"]) assert.deepEqual(ids(query), ["predictions"], query);
  for (const query of ["ASL", "Autonomy Simulation Lab", "Navigation & Replay", "Navigation and Replay"]) assert.deepEqual(ids(query), ["navigation"], query);
});

test("ordinary search handles accents and hyphenated terms", () => {
  for (const query of ["resume", "résumé", "Calgary"]) assert.deepEqual(ids(query), ["cv"], query);
  assert.deepEqual(ids("capsule endoscopy"), ["capsule"]);
  assert.deepEqual(ids("code correlation"), ["code-correlation"]);
  assert.deepEqual(ids("imaging optics"), ["imaging-optics"]);
});

test("browse remains available, unsupported queries do not match an alias", () => {
  assert.equal(ids(" ").length, sources.length);
  for (const query of ["xxxxxxxx", "MRF salary", "ASL patients", "MRFunknown"]) assert.deepEqual(ids(query), [], query);
  for (const source of searchPortfolio(sources, "MRF")) assert.ok(source.passages.some(p => p.text === source.passage));
});
