import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { waterNetwork } from "../../public/harbor/navigation.mjs";
const chart = JSON.parse(
  readFileSync(new URL("../../public/harbor/chart.json", import.meta.url)),
);
const n = waterNetwork(chart);
for (const d of Object.values(chart))
  for (const id of Object.keys(chart)) {
    const path = n.route(d.dock, id);
    assert.ok(Number.isFinite(path.distance));
    assert.ok(
      Math.abs(
        path.distance -
          path.points.reduce(
            (sum, p, i, a) => sum + (i ? n.distance(p, a[i - 1]) : 0),
            0,
          ),
      ) < 1e-6,
    );
    assert.deepEqual(path.points.at(-1), chart[id].dock);
  }
assert.equal(n.route(chart.pier.dock, "land"), null);
assert.equal(n.route([NaN, 0], "pier"), null);
for (const [a, b] of n.edges)
  for (let i = 0; i <= 100; i++) {
    const q = n.nodes[a].map((v, k) => v + ((n.nodes[b][k] - v) * i) / 100);
    for (const [
      id,
      {
        island: [x, y, w, h],
      },
    ] of Object.entries(chart)) {
      const clearance =
        ((q[0] - x) / (w + 10)) ** 2 + ((q[1] - y) / (h + 10)) ** 2;
      assert.ok(clearance >= 1, `${a} → ${b} enters ${id} at ${i}`);
    }
  }
console.log(
  "36 dock pairs, all corridor samples, invalid and nonfinite goals passed.",
);
