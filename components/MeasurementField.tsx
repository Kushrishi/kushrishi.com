"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { svgPoint } from "@/lib/svg-point";
import { errorEllipse } from "@/lib/error-ellipse";

// The site's signature, drawn on a stylized axial slice of a chest CT. Each dot
// is where one alignment of two lung scans puts the same landmark (a vessel
// branch point). As alignments arrive, the estimate settles and its 95%
// confidence ellipse shrinks; tap to add a bad alignment and watch it pull the
// estimate. This is TrueMargin's question, and the one behind every project.
// Readings are simulated. The ellipse is computed as in a survey network
// adjustment: see lib/error-ellipse.ts.

const W = 1200, H = 340, TRUE = { x: 1040, y: 185 };
const MAX = 48;
const MAX_OWN = 12; // your readings kept when the field starts over
const MM = 40; // one grid square is one millimetre

type P = { x: number; y: number; own?: boolean };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function gauss(r: () => number) {
  const u = Math.max(r(), 1e-9), v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
// Alignment errors are usually larger along one direction (here, along the
// vessel), so readings spread more along one axis.
function reading(r: () => number): P {
  const a = 0.42, along = gauss(r) * 50, across = gauss(r) * 17;
  return { x: TRUE.x + along * Math.cos(a) - across * Math.sin(a), y: TRUE.y + along * Math.sin(a) + across * Math.cos(a) };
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
  // Marks the field as live once the script runs (tests wait for it).
  useEffect(() => { root.current?.setAttribute("data-ready", ""); }, []);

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
      // When the field fills up it starts over, but readings you added stay.
      setPoints(ps => (ps.length >= MAX ? [...initial(), ...ps.filter(p => p.own).slice(-MAX_OWN)] : [...ps, reading(random.current)]));
    }, 420);
    return () => window.clearInterval(id);
  }, [reduced, running, visible]);

  // The SVG is cropped to fit its box (preserveAspectRatio slice), so a plain
  // ratio of the box size puts the point in the wrong place. The screen
  // transform maps the pointer exactly, whatever the crop, zoom or scroll.
  function addAt(svg: SVGSVGElement, clientX: number, clientY: number) {
    const pt = svgPoint(svg, clientX, clientY);
    if (!pt) return;
    const x = Math.min(Math.max(pt.x, 0), W), y = Math.min(Math.max(pt.y, 0), H);
    setPoints(ps => {
      const next = [...ps, { x, y, own: true }];
      if (next.length <= MAX) return next;
      // Drop the oldest generated reading first, so your own stay on screen.
      const i = next.findIndex(p => !p.own);
      return i === -1 ? next.slice(1) : [...next.slice(0, i), ...next.slice(i + 1)];
    });
  }

  // Pointer events, not click: phone browsers move a tap's click toward the
  // nearest tappable thing, which put readings beside the finger. A press that
  // turns into a scroll is cancelled by the browser and adds nothing.
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  function onPointerDown(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
  function onPointerUp(event: PointerEvent<SVGSVGElement>) {
    const start = press.current;
    press.current = null;
    if (!start || start.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) return;
    addAt(event.currentTarget, start.x, start.y);
  }

  const e = errorEllipse(points)!; // always 6 or more readings
  const own = points.filter(p => p.own).length;
  return (
    <figure ref={root} className="field" aria-labelledby="field-caption">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMid slice" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (press.current = null)} aria-hidden="true" data-testid="field">
        <defs>
          <pattern id="field-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" className="field-grid" />
          </pattern>
        </defs>
        <rect width={W} height={H} className="field-bg" />
        <rect width={W} height={H} fill="url(#field-grid)" />
        <g className="field-anatomy">
          <ellipse cx="860" cy="185" rx="430" ry="210" />
          <path d="M650 25C570 45 525 140 532 230C540 300 600 330 690 318C740 312 760 290 752 262C745 238 775 225 782 190C792 130 775 55 725 28C703 15 672 16 650 25Z" className="field-lung" />
          <path d="M1070 25C1150 45 1195 140 1188 230C1180 300 1120 330 1030 318C980 312 960 290 968 262C975 238 945 225 938 190C928 130 945 55 995 28C1017 15 1048 16 1070 25Z" className="field-lung" />
          <ellipse cx="872" cy="232" rx="74" ry="58" />
          <circle cx="905" cy="300" r="15" />
          <circle cx="860" cy="318" r="26" />
          <path d="M955 203L1040 185L1100 133M1040 185L1115 221M995 195L1012 287M1100 133L1125 95M1115 221L1150 262" className="field-vessel" />
        </g>
        {points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.own ? 7 : 3.6} className={p.own ? "field-own" : "field-dot"} style={{ opacity: p.own ? 1 : 0.35 + 0.65 * ((i + 1) / points.length) }} />)}
        <ellipse cx={e.mx} cy={e.my} rx={e.a} ry={e.b} transform={`rotate(${e.theta} ${e.mx} ${e.my})`} className="field-ellipse" />
        <path d={`M${e.mx - 12} ${e.my}h24M${e.mx} ${e.my - 12}v24`} className="field-cross" />
      </svg>
      <div className="field-readout" aria-live="off">
        <span>{e.n} alignments{own ? `, ${own} yours` : ""}</span>
        <span>95% ellipse <var>a</var> {(e.a / MM).toFixed(2)} mm, <var>b</var> {(e.b / MM).toFixed(2)} mm</span>
        <span>Simulated readings</span>
      </div>
      <figcaption id="field-caption" className="field-caption">
        <span>A slice of a chest scan. Each dot is where one alignment of two scans puts the same landmark, a branch in a lung vessel. The ring shows how far to trust its position, and it tightens as alignments agree. Tap or click to add one of your own.</span>
        {!reduced && (
          <button type="button" className="field-toggle" onClick={() => setRunning(r => !r)} aria-pressed={!running} aria-label="Pause the animation">
            {running ? "Pause" : "Resume"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
