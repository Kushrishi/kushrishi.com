"use client";

import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";

// The site's signature: noisy readings arrive, the estimate settles and its
// 95% confidence ellipse shrinks. Click to add a reading and watch one bad
// measurement pull the estimate. It is the question behind every project here.

const W = 1200, H = 340, TRUE = { x: 860, y: 175 };
const MAX = 48;
const CHI2_95 = 5.991; // chi-square, 2 degrees of freedom

type P = { x: number; y: number; own?: boolean };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function gauss(r: () => number) {
  const u = Math.max(r(), 1e-9), v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
// Readings are spread more along one axis, as satellite positions usually are.
function reading(r: () => number): P {
  const a = 0.42, along = gauss(r) * 62, across = gauss(r) * 20;
  return { x: TRUE.x + along * Math.cos(a) - across * Math.sin(a), y: TRUE.y + along * Math.sin(a) + across * Math.cos(a) };
}

function estimate(points: P[]) {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n, my = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const p of points) { sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; sxy += (p.x - mx) * (p.y - my); }
  const d = Math.max(n - 1, 1);
  sxx /= d; syy /= d; sxy /= d;
  const tr = (sxx + syy) / 2, det = Math.sqrt(((sxx - syy) / 2) ** 2 + sxy ** 2);
  const l1 = tr + det, l2 = Math.max(tr - det, 1e-6);
  const angle = (Math.atan2(l1 - sxx, sxy || 1e-9) * 180) / Math.PI;
  // Ellipse for the mean: covariance / n.
  const k = Math.sqrt(CHI2_95 / n);
  return { mx, my, rx: Math.sqrt(l1) * k, ry: Math.sqrt(l2) * k, angle, n };
}

function initial() {
  const r = rng(7);
  return Array.from({ length: 6 }, () => reading(r));
}

export function MeasurementField() {
  const [points, setPoints] = useState<P[]>(initial);
  const [running, setRunning] = useState(true);
  const [reduced, setReduced] = useState(false);
  const random = useRef(rng(2026));
  const root = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  // Only animate while the field is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduced || !running || !visible) return;
    const id = window.setInterval(() => {
      setPoints(ps => (ps.length >= MAX ? initial() : [...ps, reading(random.current)]));
    }, 420);
    return () => window.clearInterval(id);
  }, [reduced, running, visible]);

  function addAt(event: MouseEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * W, y = ((event.clientY - box.top) / box.height) * H;
    setPoints(ps => [...ps.slice(-(MAX - 1)), { x, y, own: true }]);
  }

  const e = estimate(points);
  const own = points.filter(p => p.own).length;
  return (
    <figure ref={root} className="field" aria-labelledby="field-caption">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMid slice" onClick={addAt} aria-hidden="true">
        <defs>
          <pattern id="field-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" className="field-grid" />
          </pattern>
        </defs>
        <rect width={W} height={H} className="field-bg" />
        <rect width={W} height={H} fill="url(#field-grid)" />
        {[260, 190, 130, 80].map(r => <ellipse key={r} cx={TRUE.x} cy={TRUE.y} rx={r * 1.9} ry={r} className="field-contour" transform={`rotate(24 ${TRUE.x} ${TRUE.y})`} />)}
        {points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.own ? 6 : 3.6} className={p.own ? "field-own" : "field-dot"} style={{ opacity: 0.35 + 0.65 * ((i + 1) / points.length) }} />)}
        <ellipse cx={e.mx} cy={e.my} rx={e.rx} ry={e.ry} transform={`rotate(${e.angle} ${e.mx} ${e.my})`} className="field-ellipse" />
        <path d={`M${e.mx - 12} ${e.my}h24M${e.mx} ${e.my - 12}v24`} className="field-cross" />
      </svg>
      <div className="field-readout" aria-live="off">
        <span>{e.n} readings{own ? `, ${own} yours` : ""}</span>
        <span>95% ellipse {(e.rx / 40).toFixed(2)} × {(e.ry / 40).toFixed(2)} m</span>
      </div>
      <figcaption id="field-caption" className="field-caption">
        <span>Each dot is a noisy position reading. The ring shows how sure the estimate is, and it tightens as evidence arrives. Tap or click the field to add a reading of your own.</span>
        {!reduced && (
          <button type="button" className="field-toggle" onClick={() => setRunning(r => !r)} aria-pressed={!running} aria-label="Pause the animation">
            {running ? "Pause" : "Resume"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
