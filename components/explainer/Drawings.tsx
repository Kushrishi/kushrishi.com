"use client";

import { useEffect, useRef, useState } from "react";
import { BRANCHES, MARKERS, gridPath, lungPaths, vesselPath, warp } from "./lungs";
import type { Pt } from "./lungs";
import { useReducedMotion } from "./motion";

// The drawings crop to the lungs so they stay large on a phone.
const VIEW = { x: 120, y: 36, w: 560, h: 444 };
const viewBox = `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`;
// The note sits in the gap between the lungs, on two lines, so it never
// crosses an outline (it did in the bottom-right corner).
const NOTE = { x: 422, y: VIEW.y + VIEW.h - 36 };

function Arrow({ from, to, className }: { from: Pt; to: Pt; className: string }) {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  if (len < 3) return null;
  const ux = (to.x - from.x) / len, uy = (to.y - from.y) / len;
  const head = Math.min(9, len * 0.45);
  const bx = to.x - ux * head, by = to.y - uy * head;
  return (
    <g className={className}>
      <line x1={from.x} y1={from.y} x2={bx} y2={by} className="ex-arrow" />
      <path d={`M${to.x} ${to.y}L${bx - uy * head * 0.55} ${by + ux * head * 0.55}L${bx + uy * head * 0.55} ${by - ux * head * 0.55}Z`} className="ex-arrowhead" />
    </g>
  );
}

function Lungs({ t, ghost }: { t: number; ghost: boolean }) {
  const now = lungPaths(t);
  const before = lungPaths(0);
  return (
    <>
      <path d={gridPath(t)} className="ex-grid" />
      {ghost && before.map((d, i) => <path key={`g${i}`} d={d} className="ex-ghost" />)}
      {now.map((d, i) => <path key={i} d={d} className="ex-lung" />)}
      <path d={vesselPath(t, 0, 1)} className="ex-vessel ex-vessel-major" />
      <path d={vesselPath(t, 2)} className="ex-vessel" />
    </>
  );
}

/* Figure 1: breathing moves every point by a different amount. */
export function BreathingFigure() {
  const [t, setT] = useState(0.7);
  const [arrows, setArrows] = useState(true);
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const raf = useRef(0);

  useEffect(() => {
    if (!playing || reduced) return;
    const start = performance.now() - Math.acos(1 - 2 * t) / (Math.PI * 2 / 4200);
    const tick = (now: number) => {
      setT(0.5 - 0.5 * Math.cos(((now - start) / 4200) * Math.PI * 2));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // Start from wherever the slider was; t is read once on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, reduced]);

  const state = t < 0.15 ? "Breathed out" : t > 0.85 ? "Breathed in" : "Breathing in";
  return (
    <figure className="ex-fig ex-drawing" aria-labelledby="ex-f1-cap">
      <div className="ex-panel">
        <svg viewBox={viewBox} className="ex-svg" role="img"
          aria-label={`Drawing of two lungs on a square grid. ${state}. The grid bends with the tissue, most at the base of the lungs.${arrows ? " Arrows show how far marked branch points moved." : ""}`}>
          <rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} className="fig-bg" />
          <Lungs t={t} ghost={t > 0.02} />
          {arrows && MARKERS.map((p, i) => {
            const q = warp(p, t);
            return (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r="4" className="ex-start" />
                <Arrow from={p} to={q} className="ex-mark-arrow" />
                <circle cx={q.x} cy={q.y} r="4.5" className="ex-end" />
              </g>
            );
          })}
          <text x={NOTE.x} y={NOTE.y} textAnchor="middle" className="ex-svg-note ex-halo"><tspan x={NOTE.x}>A drawing,</tspan><tspan x={NOTE.x} dy="1.2em">not a scan</tspan></text>
        </svg>
      </div>
      <div className="ex-controls">
        <label className="ex-control ex-grow">
          <span>Breath</span>
          <input type="range" min={0} max={100} value={Math.round(t * 100)} aria-valuetext={`${Math.round(t * 100)}% breathed in`}
            onChange={e => { setPlaying(false); setT(Number(e.target.value) / 100); }} />
        </label>
        <span className="ex-state" aria-hidden="true">{state}</span>
        <label className="ex-check"><input type="checkbox" checked={arrows} onChange={e => setArrows(e.target.checked)} /> Arrows</label>
        {!reduced && (
          <button type="button" className="ex-button" aria-pressed={playing} onClick={() => setPlaying(p => !p)}>
            {playing ? "Pause" : "Play"}
          </button>
        )}
      </div>
      <figcaption id="ex-f1-cap" className="ex-caption">
        <strong>Figure 1.</strong> Drag to breathe in. The dashed outline is the first scan. Each arrow joins a vessel branch point in the first scan to the same point in the second. Registration has to recover arrows like these for every point, from the two images alone.
      </figcaption>
    </figure>
  );
}

/* Figure 2 (drawing): what disagreement and the round trip can and cannot see. */
type Probe = {
  key: "A" | "B" | "C";
  p: Pt;
  offset: Pt; // where the average answer lands, relative to the true spot
  scatter: number; // how far the nine answers spread
  back: Pt; // where the round trip lands, relative to the start
  spread: string;
  trip: string;
};

function nearestBranch(x: number, y: number) {
  return BRANCHES.reduce((best, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(best.x - x, best.y - y) ? b : best));
}

const PROBES: Probe[] = [
  {
    key: "A", p: nearestBranch(236, 300), offset: { x: 1, y: -1 }, scatter: 2.2, back: { x: 1.5, y: 1 },
    spread: "At a sharp vessel branch the nine answers land almost on top of each other, and on the right spot. Little disagreement, little error.",
    trip: "Out and back lands where it started. The round trip sees nothing wrong, and nothing is.",
  },
  {
    key: "B", p: { x: 612, y: 352 }, offset: { x: 14, y: 12 }, scatter: 14, back: { x: -13, y: -10 },
    spread: "In smooth tissue there is little for the registration to hold on to, so the nine answers scatter and their average misses. High disagreement, real error. The warning works.",
    trip: "The trip out and the trip back disagree, so the point lands well away from where it started. The warning works.",
  },
  {
    key: "C", p: nearestBranch(548, 290), offset: { x: -24, y: 20 }, scatter: 2.4, back: { x: 1.5, y: -1.5 },
    spread: "The nine answers agree closely, but on the wrong branch. Little disagreement, large error. This is a blind spot.",
    trip: "The trip out and the trip back make matching mistakes, so the point comes home. The round trip is fooled as well.",
  },
];

function nine(probe: Probe, truth: Pt) {
  // Fixed, evenly spread pattern so the drawing never changes between visits.
  return Array.from({ length: 9 }, (_, k) => {
    const a = k * 2.399963, r = probe.scatter * Math.sqrt((k + 0.5) / 9) * 1.6;
    return { x: truth.x + probe.offset.x + Math.cos(a) * r, y: truth.y + probe.offset.y + Math.sin(a) * r };
  });
}

export function NineAnswersFigure() {
  const [mode, setMode] = useState<"spread" | "trip">("spread");
  const [focus, setFocus] = useState<Probe["key"]>("C");
  const [truth, setTruth] = useState(true);
  const t = 1;
  const probe = PROBES.find(p => p.key === focus)!;
  return (
    <figure className="ex-fig ex-drawing" aria-labelledby="ex-f3-cap">
      <div className="ex-controls ex-controls-top">
        <div className="ex-seg" role="radiogroup" aria-label="Warning sign">
          {([["spread", "Nine runs"], ["trip", "Round trip"]] as const).map(([k, label]) => (
            <label key={k}><input type="radio" name="ex-f3-mode" checked={mode === k} onChange={() => setMode(k)} /><span>{label}</span></label>
          ))}
        </div>
        <div className="ex-seg" role="radiogroup" aria-label="Point">
          {PROBES.map(p => (
            <label key={p.key}><input type="radio" name="ex-f3-point" checked={focus === p.key} onChange={() => setFocus(p.key)} /><span>Point {p.key}</span></label>
          ))}
        </div>
        <label className="ex-check"><input type="checkbox" checked={truth} onChange={e => setTruth(e.target.checked)} /> Show the true spot</label>
      </div>
      <div className="ex-panel">
        <svg viewBox={viewBox} className="ex-svg" role="img"
          aria-label={`Drawing of two lungs with three marked points, A, B and C. Point ${focus} is selected. ${mode === "spread" ? probe.spread : probe.trip}`}>
          <rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} className="fig-bg" />
          <Lungs t={t} ghost />
          {PROBES.map(pr => {
            const T = warp(pr.p, t);
            const answers = nine(pr, T);
            const mean = { x: T.x + pr.offset.x, y: T.y + pr.offset.y };
            const back = { x: pr.p.x + pr.back.x, y: pr.p.y + pr.back.y };
            const on = pr.key === focus;
            return (
              <g key={pr.key} className={on ? "ex-probe ex-on" : "ex-probe"} onClick={() => setFocus(pr.key)}>
                <circle cx={pr.p.x} cy={pr.p.y} r="16" className="ex-hit" />
                {mode === "spread" ? (
                  <>
                    {answers.map((a, i) => <line key={i} x1={pr.p.x} y1={pr.p.y} x2={a.x} y2={a.y} className="ex-ray" />)}
                    {answers.map((a, i) => <circle key={`d${i}`} cx={a.x} cy={a.y} r="4.2" className="ex-answer" />)}
                  </>
                ) : (
                  <>
                    <Arrow from={pr.p} to={mean} className="ex-trip-out" />
                    <Arrow from={mean} to={back} className="ex-trip-back" />
                    <line x1={pr.p.x} y1={pr.p.y} x2={back.x} y2={back.y} className="ex-gap" />
                    <circle cx={back.x} cy={back.y} r="4" className="ex-land" />
                  </>
                )}
                <circle cx={pr.p.x} cy={pr.p.y} r="5" className="ex-start-strong" />
                {truth && <circle cx={T.x} cy={T.y} r="9" className="ex-truth" />}
                <text x={pr.p.x - 14} y={pr.p.y - 14} textAnchor="end" className="ex-probe-label ex-halo">{pr.key}</text>
              </g>
            );
          })}
          <text x={NOTE.x} y={NOTE.y} textAnchor="middle" className="ex-svg-note ex-halo"><tspan x={NOTE.x}>A drawing,</tspan><tspan x={NOTE.x} dy="1.2em">not a scan</tspan></text>
        </svg>
      </div>
      <p className="ex-readout" aria-live="polite"><strong>Point {focus}.</strong> {mode === "spread" ? probe.spread : probe.trip}</p>
      <figcaption id="ex-f3-cap" className="ex-caption">
        <strong>Figure 3.</strong> The three things a warning sign can meet. Each point starts in the first scan (solid dot). With nine runs, each line is one run’s answer for where that point went. With the round trip, the first arrow goes out to the second scan and the second comes back; the gap is the warning. The orange ring is where each point really went.
      </figcaption>
    </figure>
  );
}
