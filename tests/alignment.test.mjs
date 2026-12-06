import test from "node:test";
import assert from "node:assert/strict";
import {
  axis,
  project,
  displacement,
  ring,
  extent,
  initialOffset,
} from "../components/alignment.ts";
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9);
for (const delta of [-extent, -0.42, 0, initialOffset, extent])
  test("projected shape translates uniformly at " + delta, () => {
    for (const level of [0.12, 0.56, 1])
      for (let i = 0; i <= 120; i++) {
        const [x, y, z] = ring(level, (i * Math.PI) / 60),
          p = project(x, y, z),
          q = project(x + delta, y, z),
          v = displacement(delta);
        near(q[0] - p[0], v[0]);
        near(q[1] - p[1], v[1]);
        near(
          Math.hypot(q[0] - p[0], q[1] - p[1]),
          Math.abs(delta) * Math.hypot(...axis),
        );
      }
    near(displacement(delta)[0], delta * 130);
    near(displacement(delta)[1], delta * -28);
  });
