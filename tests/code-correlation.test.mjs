import test from "node:test";
import assert from "node:assert/strict";
import { code, length, received, receivedDelay, initialDelay, replica, correlation, scores, peak } from "../components/code-correlation.ts";

test("a balanced maximal-length 15-chip teaching code", () => {
  assert.equal(length, 15);
  assert.ok(code.every(chip => chip === 1 || chip === -1));
  assert.equal(new Set(code.map((_, i) => replica(i).join(","))).size, length);
  assert.equal(code.reduce((a, b) => a + b), 1);
});
test("every selectable correlation equals an independent sign-count calculation", () => {
  for (let delay = 0; delay < length; delay++) {
    const same = received.filter((chip, i) => chip === replica(delay)[i]).length;
    assert.equal(correlation(delay), (2 * same - length) / length);
    assert.equal(scores[delay], delay === receivedDelay ? 1 : -1 / length);
  }
});
test("peak recovers the known synthetic delay uniquely", () => {
  assert.equal(peak, receivedDelay);
  assert.equal(peak, 6);
  assert.equal(scores.filter(value => value === 1).length, 1);
  assert.notEqual(initialDelay, peak);
  assert.deepEqual(received, replica(peak));
});
