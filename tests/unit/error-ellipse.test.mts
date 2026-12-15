import { test } from "node:test";
import assert from "node:assert/strict";
import { azimuth, chiSquare2, covariance, eigen, errorEllipse, hotellingK2, inside, predictionK2, spreadEllipse } from "../../lib/error-ellipse.ts";

const close = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("sample covariance uses n - 1", () => {
  const c = covariance([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 2 }, { x: 2, y: 2 }]);
  close(c.mx, 1); close(c.my, 1);
  close(c.sxx, 4 / 3); close(c.syy, 4 / 3); close(c.sxy, 0);
});

test("eigenvalues and orientation of a known matrix", () => {
  // diag(4, 1) rotated by 30 degrees: R diag(4,1) R^T.
  const t = Math.PI / 6, c = Math.cos(t), s = Math.sin(t);
  const e = eigen(4 * c * c + s * s, 4 * s * s + c * c, 3 * c * s);
  close(e.l1, 4); close(e.l2, 1); close(e.theta, 30);
  // Axis-aligned cases and the 90 degree turn.
  close(eigen(4, 1, 0).theta, 0);
  close(eigen(1, 4, 0).theta, 90);
  close(eigen(2, 2, 1).theta, 45);
  close(eigen(2, 2, -1).theta, 135);
});

test("2x2 F quantiles match published tables", () => {
  // F(2, m; 0.95) from standard tables, via k^2 = 2(n-1)/(n-2) F.
  const table: [number, number][] = [[1, 199.5], [2, 19.0], [4, 6.944272], [10, 4.102821], [30, 3.315830], [120, 3.071779]];
  for (const [m, f] of table) close(hotellingK2(m + 2) * m / (2 * (m + 1)), f, 1e-4);
});

test("scale tends to chi-square with many readings", () => {
  close(chiSquare2(), 5.991465, 1e-6);
  close(chiSquare2(0.3935), 1.0, 1e-3); // the 39.4% standard ellipse has k = 1
  assert.ok(hotellingK2(6) > hotellingK2(48));
  close(hotellingK2(1e7), chiSquare2(), 1e-5);
  assert.equal(hotellingK2(2), Infinity);
});

test("ellipse for the mean of known readings", () => {
  // Four readings on the axes: sxx = 8/3, syy = 2/3, no correlation.
  const e = errorEllipse([{ x: 2, y: 0 }, { x: -2, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }])!;
  const k = Math.sqrt(3 * (Math.sqrt(400) - 1)); // n = 4: (n-1)(20^(2/2) - 1) = 57
  close(e.k, k);
  close(e.a, k * Math.sqrt(8 / 3 / 4)); close(e.b, k * Math.sqrt(2 / 3 / 4)); close(e.theta, 0);
  assert.equal(errorEllipse([{ x: 0, y: 0 }, { x: 1, y: 1 }]), null);
});

test("covers the true mean about 95% of the time", () => {
  // Monte Carlo check of the coverage claim, fixed seed.
  let s = 12345;
  const u = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const g = () => Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u());
  for (const n of [6, 20]) {
    let hit = 0;
    const runs = 4000;
    for (let i = 0; i < runs; i++) {
      const pts = Array.from({ length: n }, () => { const a = g() * 3, b = g(); return { x: a * 0.9 - b * 0.4, y: a * 0.4 + b * 0.9 }; });
      const e = errorEllipse(pts)!;
      const t = (e.theta * Math.PI) / 180, dx = -e.mx, dy = -e.my;
      const along = dx * Math.cos(t) + dy * Math.sin(t), across = -dx * Math.sin(t) + dy * Math.cos(t);
      if ((along / e.a) ** 2 + (across / e.b) ** 2 <= 1) hit++;
    }
    const rate = hit / runs;
    assert.ok(rate > 0.935 && rate < 0.965, `n=${n}: ${rate}`);
  }
});

test("azimuth is clockwise from north", () => {
  close(azimuth(0), 90); close(azimuth(90), 0); close(azimuth(24), 114);
});

test("prediction scale is (n + 1)/n times the mean's and tends to chi-square", () => {
  close(predictionK2(10), (11 / 10) * hotellingK2(10));
  close(predictionK2(100000), chiSquare2(), 1e-3);
  assert.equal(predictionK2(2), Infinity);
});

test("spread ellipse holds a new reading about 95% of the time", () => {
  // Monte Carlo: fit on n readings, then check whether one more reading lands inside.
  let s = 777;
  const u = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const g = () => Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u());
  const draw = () => { const a = g() * 3, b = g(); return { x: a * 0.9 - b * 0.4, y: a * 0.4 + b * 0.9 }; };
  for (const n of [6, 12, 40]) {
    let hit = 0;
    const runs = 6000;
    for (let i = 0; i < runs; i++) {
      const e = spreadEllipse(Array.from({ length: n }, draw))!;
      if (inside(e, draw())) hit++;
    }
    const rate = hit / runs;
    assert.ok(rate > 0.94 && rate < 0.96, `n=${n}: ${rate}`);
  }
});

test("spread ellipse holds most of the readings it was fitted to", () => {
  let s = 99;
  const u = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const g = () => Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u());
  const pts = Array.from({ length: 400 }, () => ({ x: g() * 2, y: g() * 0.7 }));
  const e = spreadEllipse(pts)!;
  const share = pts.filter(p => inside(e, p)).length / pts.length;
  assert.ok(share > 0.93 && share < 0.98, `${share}`);
  // The mean's ellipse is far smaller and holds few of them.
  const m = errorEllipse(pts)!;
  assert.ok(pts.filter(p => inside(m, p)).length / pts.length < 0.1);
});
