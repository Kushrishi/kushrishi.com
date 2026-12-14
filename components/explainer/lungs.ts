// Geometry for the two explainer drawings: a front view of two lungs, a few
// vessel trees, and a smooth "breathing" deformation. It is an illustration,
// not anatomy, and the page says so. Everything is deterministic so the server
// and the browser draw the same picture.

export const W = 800;
export const H = 500;

export type Pt = { x: number; y: number };

// Control points for the lung on the viewer's left, apex first, clockwise.
const LEFT: Pt[] = [
  { x: 262, y: 64 }, { x: 302, y: 84 }, { x: 334, y: 134 }, { x: 352, y: 212 }, { x: 362, y: 300 },
  { x: 370, y: 392 }, { x: 352, y: 424 }, { x: 314, y: 404 }, { x: 268, y: 396 }, { x: 220, y: 408 },
  { x: 178, y: 432 }, { x: 160, y: 404 }, { x: 156, y: 300 }, { x: 168, y: 206 }, { x: 192, y: 128 },
  { x: 224, y: 82 },
];
// The other lung is a mirror image with a notch where the heart sits.
const RIGHT: Pt[] = LEFT.map(p => ({ x: W - p.x, y: p.y })).map((p, i) =>
  i === 4 ? { x: 448, y: 296 } : i === 5 ? { x: 474, y: 350 } : i === 6 ? { x: 474, y: 408 } : i === 7 ? { x: 500, y: 404 } : p);

export const LUNGS = [LEFT, RIGHT];

// Breathing: the base moves down most, and the sides widen a little.
// t = 0 is breathed out, t = 1 breathed in.
export function warp(p: Pt, t: number): Pt {
  const s = Math.min(Math.max((p.y - 60) / 380, 0), 1);
  return {
    x: p.x + t * 18 * s * Math.sin((Math.PI * (p.x - W / 2)) / W),
    y: p.y + t * 40 * Math.pow(s, 1.6),
  };
}

// Closed Catmull-Rom spline through the points, as one SVG path.
export function smoothPath(points: Pt[]): string {
  const n = points.length;
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n], p1 = points[i], p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return `${d}Z`;
}

function inside(p: Pt, poly: Pt[]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export type Segment = { a: Pt; b: Pt; depth: number };

// Vessel trees grown from the hilum of each lung. Branch points become the
// "landmarks" of the drawing, like the vessel branch points in Lung-DIR-QA.
function grow(root: Pt, angle: number, poly: Pt[], seed: number) {
  const r = rng(seed);
  const segments: Segment[] = [];
  const branches: Pt[] = [];
  function step(a: Pt, ang: number, len: number, depth: number) {
    if (depth > 5 || len < 9) return;
    const b = { x: a.x + Math.cos(ang) * len, y: a.y + Math.sin(ang) * len };
    if (!inside(b, poly)) return;
    segments.push({ a, b, depth });
    if (depth >= 1) branches.push(b);
    const spread = 0.42 + r() * 0.25;
    step(b, ang - spread + (r() - 0.5) * 0.2, len * (0.7 + r() * 0.12), depth + 1);
    step(b, ang + spread + (r() - 0.5) * 0.2, len * (0.7 + r() * 0.12), depth + 1);
  }
  step(root, angle, 62, 0);
  return { segments, branches };
}

const trees = [
  grow({ x: 340, y: 214 }, (-150 * Math.PI) / 180, LEFT, 11),
  grow({ x: 340, y: 236 }, (150 * Math.PI) / 180, LEFT, 12),
  grow({ x: 334, y: 226 }, Math.PI, LEFT, 13),
  grow({ x: 460, y: 214 }, (-30 * Math.PI) / 180, RIGHT, 21),
  grow({ x: 460, y: 236 }, (30 * Math.PI) / 180, RIGHT, 22),
  grow({ x: 466, y: 226 }, 0, RIGHT, 23),
];

export const VESSELS: Segment[] = trees.flatMap(t => t.segments);
export const BRANCHES: Pt[] = trees.flatMap(t => t.branches);

// A handful of well-spread branch points for arrows.
export const MARKERS: Pt[] = (() => {
  const picked: Pt[] = [];
  for (const p of [...BRANCHES].sort((a, b) => a.y - b.y || a.x - b.x)) {
    if (picked.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 52)) picked.push(p);
  }
  return picked;
})();

export function vesselPath(t: number, minDepth = 0, maxDepth = 9) {
  return VESSELS.filter(s => s.depth >= minDepth && s.depth <= maxDepth).map(s => {
    const a = warp(s.a, t), b = warp(s.b, t);
    return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }).join("");
}

export function lungPaths(t: number) {
  return LUNGS.map(poly => smoothPath(poly.map(p => warp(p, t))));
}

// A square grid carried along by the deformation.
export function gridPath(t: number, step = 40) {
  let d = "";
  for (let x = 0; x <= W; x += step) {
    for (let y = 0; y <= H; y += 10) {
      const p = warp({ x, y }, t);
      d += `${y === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
  }
  for (let y = 0; y <= H; y += step) {
    for (let x = 0; x <= W; x += 10) {
      const p = warp({ x, y }, t);
      d += `${x === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
  }
  return d;
}
