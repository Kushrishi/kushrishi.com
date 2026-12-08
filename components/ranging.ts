// All coordinates and ranges are metres in a fictional, flat survey.
export type Point = { x: number; y: number };
export const reference: Point = { x: 54, y: 33 };
export const layouts = {
  spread: [
    { x: 23, y: 44 },
    { x: 61, y: 9 },
    { x: 83, y: 46 },
  ],
  clustered: [
    { x: 18, y: 23 },
    { x: 15, y: 34 },
    { x: 19, y: 44 },
  ],
} as const;
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);

export function locate(stations: readonly Point[], bias: number, known: Point = reference) {
  const ranges = stations.map(
    (s, i) => distance(s, known) + (i === 0 ? bias : 0),
  );
  const estimate = { x: 50, y: 30 };
  const loss = (point: Point) => stations.reduce((sum, s, i) => sum + (distance(s, point) - ranges[i]) ** 2, 0);
  for (let iteration = 0; iteration < 250; iteration++) {
    let xx = 0,
      xy = 0,
      yy = 0,
      bx = 0,
      by = 0;
    for (const [i, s] of stations.entries()) {
      const r = distance(s, estimate);
      if (r < 1e-8) continue;
      const ux = (estimate.x - s.x) / r,
        uy = (estimate.y - s.y) / r,
        residual = ranges[i] - r;
      xx += ux * ux;
      xy += ux * uy;
      yy += uy * uy;
      bx += ux * residual;
      by += uy * residual;
    }
    const det = xx * yy - xy * xy;
    if (Math.abs(det) < 1e-10) break;
    const dx = (yy * bx - xy * by) / det,
      dy = (xx * by - xy * bx) / det;
    const current = loss(estimate);
    let step = 1;
    while (step > 1e-8 && loss({ x: estimate.x + step * dx, y: estimate.y + step * dy }) > current) step *= .5;
    estimate.x += step * dx;
    estimate.y += step * dy;
    if (step * Math.hypot(dx, dy) < 1e-8) break;
  }
  return { ranges, estimate, error: distance(estimate, known) };
}

// Sample a synthetic traverse at equal horizontal intervals. Fix 13 is the original reference.
export const traverse = Array.from({ length: 25 }, (_, index) => {
  const t = (index - 12) / 12;
  return { x: reference.x + 24 * t, y: reference.y - 8 * t + 5 * Math.sin(t * Math.PI * 1.25) };
});
