"use client";

import { useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { CASES, CasePicker, INDEX, caseNumber, fmt, median, pct, quantile, useCase } from "./data";
import { svgPoint } from "@/lib/svg-point";

const log = Math.log10;
const int = (n: number) => n.toLocaleString("en-US");

function circles(points: [number, number][], r: number) {
  let d = "";
  for (const [x, y] of points) d += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  return d;
}

function Status() {
  const { data, failed } = useCase();
  if (failed) return <p className="ex-status" role="status">This pair could not be loaded. Check your connection and pick it again.</p>;
  if (!data) return <p className="ex-status" role="status">Loading…</p>;
  return null;
}

// Drag on a chart to move a control, without stealing vertical scrolling on phones.
function useDrag(onX: (fraction: number) => void) {
  const dragging = useRef(false);
  function at(e: PointerEvent<SVGSVGElement>) {
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (p) onX(p.x / e.currentTarget.viewBox.baseVal.width);
  }
  return {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e); },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => { if (dragging.current) at(e); },
    onPointerUp: () => { dragging.current = false; },
    onPointerCancel: () => { dragging.current = false; },
  };
}

/* Figure 2: how far each marked point is from its partner, before and after registration. */
const E_LO = -1, E_HI = 2; // 0.1 mm to 100 mm
const T_LO = log(0.5), T_HI = log(50);
export function ErrorFigure() {
  const { info, data } = useCase();
  const [s, setS] = useState(50); // slider position; 50 is 5 mm
  const T = 10 ** (T_LO + (s / 100) * (T_HI - T_LO));
  const x0 = 70, x1 = 770, VW = 800, VH = 400;
  const X = (v: number) => x0 + ((Math.min(Math.max(log(Math.max(v, 1e-3)), E_LO), E_HI) - E_LO) / (E_HI - E_LO)) * (x1 - x0);
  const rows = useMemo(() => {
    if (!data) return null;
    const bins = 56;
    const make = (values: number[]) => {
      const counts = new Array(bins).fill(0);
      for (const v of values) {
        const k = Math.floor(((Math.min(Math.max(log(Math.max(v, 1e-3)), E_LO), E_HI - 1e-9) - E_LO) / (E_HI - E_LO)) * bins);
        counts[k]++;
      }
      return { counts, median: median(values), values };
    };
    return { before: make(data.initial), after: make(data.elastix.error), bins };
  }, [data]);
  const drag = useDrag(f => {
    const v = E_LO + ((f * VW - x0) / (x1 - x0)) * (E_HI - E_LO);
    setS(Math.round(Math.min(Math.max((v - T_LO) / (T_HI - T_LO), 0), 1) * 100));
  });
  const over = (values: number[]) => values.filter(v => v > T).length;
  const n = info.landmarks;
  const tLabel = T < 2 ? fmt(T, 1) : fmt(T, 0);
  let summary = "";
  if (rows) {
    const a = over(rows.after.values), b = over(rows.before.values);
    summary = `After registration, ${int(a)} of ${int(n)} points (${pct(a / n)}) are more than ${tLabel} mm from their marked partner. Before, ${int(b)} were (${pct(b / n)}).`;
  }
  return (
    <figure className="ex-fig" aria-labelledby="ex-f2-cap">
      <div className="ex-controls ex-controls-top"><CasePicker /><Status /></div>
      <div className="ex-panel">
        <svg viewBox={`0 0 ${VW} ${VH}`} className="ex-svg ex-drag" role="img" {...drag}
          aria-label={`Two histograms of distance between matching points in lung pair ${caseNumber(info.id)}, before and after registration, on a scale from 0.1 to 100 millimetres. ${summary}`}>
          <rect width={VW} height={VH} className="fig-bg" />
          {[0.1, 1, 10, 100].map(v => (
            <g key={v}>
              <line x1={X(v)} x2={X(v)} y1={40} y2={340} className="fig-grid" />
              <text x={X(v)} y={372} textAnchor={v === 100 ? "end" : v === 0.1 ? "start" : "middle"} className="ex-tick">{v < 1 ? v : int(v)} mm</text>
            </g>
          ))}
          {rows && ([["before", 50, "Before registration", "ex-bar-quiet"], ["after", 200, "After registration", "ex-bar-accent"]] as const).map(([k, top, label, cls]) => {
            const row = rows[k];
            const max = Math.max(...rows.before.counts, ...rows.after.counts);
            const w = (x1 - x0) / rows.bins;
            let under = "", above = "";
            row.counts.forEach((c, i) => {
              if (!c) return;
              const h = (c / max) * 112, x = x0 + i * w, edge = 10 ** (E_LO + (i / rows.bins) * (E_HI - E_LO));
              const seg = `M${(x + 0.6).toFixed(1)} ${top + 120}h${(w - 1.2).toFixed(1)}v${(-h).toFixed(1)}h${(-(w - 1.2)).toFixed(1)}Z`;
              if (edge >= T) above += seg; else under += seg;
            });
            const m = X(row.median);
            return (
              <g key={k}>
                <text x={x0} y={top + 6} className="ex-row-label">{label}</text>
                <line x1={x0} x2={x1} y1={top + 120} y2={top + 120} className="fig-axis" />
                <path d={under} className={cls} />
                <path d={above} className="ex-bar-mark" />
                <line x1={m} x2={m} y1={top + 18} y2={top + 130} className="ex-median" />
              </g>
            );
          })}
          <line x1={X(T)} x2={X(T)} y1={30} y2={345} className="ex-threshold" />
          {/* Median labels sit under each baseline, clear of the bars, and over the threshold line. */}
          {rows && ([["before", 50], ["after", 200]] as const).map(([k, top]) => (
            <text key={k} x={X(rows[k].median) + 6} y={top + 144} className="ex-tick ex-ink ex-halo">median {fmt(rows[k].median, 1)} mm</text>
          ))}
          <text x={X(T) + (X(T) > 640 ? -8 : 8)} y={24} textAnchor={X(T) > 640 ? "end" : "start"} className="ex-tick ex-mark-text ex-halo">{tLabel} mm</text>
        </svg>
      </div>
      <div className="ex-controls">
        <label className="ex-control ex-grow">
          <span>Too far off</span>
          <input type="range" min={0} max={100} value={s} aria-valuetext={`${tLabel} millimetres`} onChange={e => setS(Number(e.target.value))} />
        </label>
      </div>
      <p className="ex-readout" aria-live="polite">{summary || " "}</p>
      <figcaption id="ex-f2-cap" className="ex-caption">
        <strong>Figure 2.</strong> Distance from each marked point to its partner in the other scan, in one lung pair, before and after registration with the elastix lung setup. Each bar counts points; the scale is logarithmic, so every step to the right is ten times further. Drag the line, or the slider, to choose how far off is too far.
      </figcaption>
    </figure>
  );
}

/* Figure 4: disagreement against measured error, every point in one pair. */
type Reg = "coarse" | "elastix" | "unigradicon";
type Warn = "spread" | "ice";
const REGS: { key: Reg; label: string }[] = [
  { key: "coarse", label: "First registration" },
  { key: "elastix", label: "elastix" },
  { key: "unigradicon", label: "uniGradICON" },
];
const AXIS: Record<Warn, string> = { spread: "Disagreement between nine runs (mm)", ice: "Round-trip error (mm)" };
// The first registration's round trip is undefined at some points, so only its disagreement is drawn.
const warnFor = (reg: Reg, warn: Warn): Warn => (reg === "coarse" ? "spread" : warn);
function published(c: (typeof CASES)[number], reg: Reg, warn: Warn) {
  if (reg === "coarse") return c.published.coarse.spread;
  return c.published[reg][warn];
}
// Medians over the 29 pairs drawn in the strip.
const stripMedian = (reg: Reg, warn: Warn) => median(CASES.map(c => published(c, reg, warn).rho));

export function ScatterFigure() {
  const { id, setId, info, data } = useCase();
  const [reg, setReg] = useState<Reg>("elastix");
  const [warnChoice, setWarn] = useState<Warn>("spread");
  const warn = warnFor(reg, warnChoice);
  const [hover, setHover] = useState<number | null>(null);
  const axis = AXIS[warn];
  const stripMid = stripMedian(reg, warn);
  const VW = 800, VH = 560, px0 = 92, px1 = 772, py0 = 24, py1 = 488;
  const LO = -2, HI = 2;
  const sx = (v: number) => px0 + ((Math.min(Math.max(log(Math.max(v, 1e-4)), LO), HI) - LO) / (HI - LO)) * (px1 - px0);
  const sy = (v: number) => py1 - ((Math.min(Math.max(log(Math.max(v, 1e-4)), LO), HI) - LO) / (HI - LO)) * (py1 - py0);

  const plot = useMemo(() => {
    if (!data) return null;
    const run = reg === "coarse" ? data.coarse : data[reg];
    const score = warn === "ice" && reg !== "coarse" ? data[reg].ice : run.spread;
    const error = run.error;
    const qs = quantile(score, 0.25), qe = quantile(error, 0.75);
    const normal: [number, number][] = [], blind: [number, number][] = [];
    const xy: [number, number][] = score.map((s, i) => [sx(s), sy(error[i])]);
    score.forEach((s, i) => (error[i] >= qe && s <= qs ? blind : normal).push(xy[i]));
    return { score, error, qs, qe, xy, normal: circles(normal, 3), blind: circles(blind, 3.6), blindCount: blind.length };
    // sx and sy are fixed functions of constants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, reg, warn]);

  function move(e: PointerEvent<SVGSVGElement>) {
    if (!plot) return;
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!p) return;
    const { x, y } = p;
    const reach = e.pointerType === "mouse" ? 22 : 44; // a finger needs a bigger target
    let best = -1, bd = reach * reach;
    plot.xy.forEach(([a, b], i) => { const d = (a - x) ** 2 + (b - y) ** 2; if (d < bd) { bd = d; best = i; } });
    setHover(best >= 0 ? best : null);
  }

  const rho = published(info, reg, warn);
  const short = warn === "ice" ? "round-trip error" : "disagreement";
  const regName = REGS.find(r => r.key === reg)!.label.replace("First registration", "first registration");
  const sentence = `Pair ${caseNumber(id)}, ${regName}: ${int(info.landmarks)} points. Rank correlation between ${short} and error ${fmt(rho.rho, 2)}. Blind spots ${rho.blind_spots}.`;
  const sorted = [...CASES].sort((a, b) => published(a, reg, warn).rho - published(b, reg, warn).rho);

  // Strip of all 29 pairs.
  const rx = (v: number) => 40 + ((v + 0.4) / 1.4) * 720;
  return (
    <figure className="ex-fig" aria-labelledby="ex-f4-cap">
      <div className="ex-controls ex-controls-top">
        <div className="ex-seg" role="radiogroup" aria-label="Registration">
          {REGS.map(r => (
            <label key={r.key}><input type="radio" name="ex-f4-reg" checked={reg === r.key} onChange={() => { setReg(r.key); setHover(null); }} /><span>{r.label}</span></label>
          ))}
        </div>
        <div className="ex-seg" role="radiogroup" aria-label="Warning sign">
          {(["spread", "ice"] as const).map(w => (
            <label key={w} aria-disabled={reg === "coarse" && w === "ice"}>
              <input type="radio" name="ex-f4-warn" checked={warn === w} disabled={reg === "coarse" && w === "ice"} onChange={() => { setWarn(w); setHover(null); }} />
              <span>{w === "spread" ? "Nine runs" : "Round trip"}</span>
            </label>
          ))}
        </div>
        <CasePicker />
        <Status />
      </div>
      <div className="ex-panel">
        <svg viewBox="0 0 800 132" className="ex-svg" role="img"
          aria-label={`All 29 lung pairs placed by rank correlation, from ${fmt(published(sorted[0], reg, warn).rho, 2)} to ${fmt(published(sorted[sorted.length - 1], reg, warn).rho, 2)}, median ${fmt(stripMid, 2)}. Pair ${caseNumber(id)} is selected.`}>
          <rect width="800" height="132" className="fig-bg" />
          <text x="40" y="30" className="ex-row-label">All 29 pairs. Pick one.</text>
          {[0, 0.5, 1].map(v => (
            <g key={v}>
              <line x1={rx(v)} x2={rx(v)} y1={46} y2={98} className={v === 0 ? "fig-axis" : "fig-grid"} />
              <text x={rx(v)} y={120} textAnchor="middle" className="ex-tick">{fmt(v, 1)}</text>
            </g>
          ))}
          <line x1={rx(stripMid)} x2={rx(stripMid)} y1={44} y2={100} className="ex-median" />
          <text x={rx(stripMid) + 6} y={46} className="ex-tick ex-ink ex-halo">median {fmt(stripMid, 2)}</text>
          {CASES.map((c, j) => {
            const on = c.id === id;
            const cy = 72 + (((j * 37) % 9) - 4) * 4.2;
            return (
              <g key={c.id} className="ex-pick" onClick={() => setId(c.id)}>
                <circle cx={rx(published(c, reg, warn).rho)} cy={cy} r="12" className="ex-hit" />
                <circle cx={rx(published(c, reg, warn).rho)} cy={cy} r={on ? 8 : 5.5} className={on ? "ex-pick-on" : "ex-pick-dot"} />
              </g>
            );
          })}
        </svg>
        <svg viewBox={`0 0 ${VW} ${VH}`} className="ex-svg" role="img" onPointerMove={move} onPointerDown={move} onPointerLeave={e => { if (e.pointerType === "mouse") setHover(null); }}
          aria-label={`Scatter plot of ${axis.toLowerCase()} against measured error for every point in lung pair ${caseNumber(id)}, both on logarithmic scales from 0.01 to 100 millimetres. The shaded corner holds blind spots: large error, little warning. ${sentence}`}>
          <rect width={VW} height={VH} className="fig-bg" />
          {[0.01, 0.1, 1, 10, 100].map(v => (
            <g key={v}>
              <line x1={sx(v)} x2={sx(v)} y1={py0} y2={py1} className="fig-grid" />
              <line x1={px0} x2={px1} y1={sy(v)} y2={sy(v)} className="fig-grid" />
              {v > 0.01 && <text x={sx(v)} y={py1 + 28} textAnchor="middle" className="ex-tick">{v}</text>}
              <text x={px0 - 10} y={sy(v) + 6} textAnchor="end" className="ex-tick">{v}</text>
            </g>
          ))}
          {plot && (
            <>
              <rect x={px0} y={py0} width={Math.max(sx(plot.qs) - px0, 0)} height={Math.max(sy(plot.qe) - py0, 0)} className="ex-blind-zone" />
              <path d={plot.normal} className="ex-pt" />
              <path d={plot.blind} className="ex-pt-blind" />
              <text x={px0 + 10} y={py0 + 24} className="ex-tick ex-mark-text">Blind spots</text>
              {hover !== null && (
                <circle cx={plot.xy[hover][0]} cy={plot.xy[hover][1]} r="8" className="ex-hover" />
              )}
            </>
          )}
          <text x={(px0 + px1) / 2} y={VH - 14} textAnchor="middle" className="ex-axis-title">{axis}</text>
          <text transform={`translate(22 ${(py0 + py1) / 2}) rotate(-90)`} textAnchor="middle" className="ex-axis-title">Measured error (mm)</text>
        </svg>
      </div>
      <p className="ex-readout" aria-live="polite">
        {hover !== null && plot
          ? `Point ${hover + 1} of ${int(info.landmarks)}: ${short} ${fmt(plot.score[hover], 2)} mm, measured error ${fmt(plot.error[hover], 2)} mm.`
          : sentence}
      </p>
      <figcaption id="ex-f4-cap" className="ex-caption">
        <strong>Figure 4.</strong> Each dot is one marked point, with the registration and warning chosen above. Further right means a louder warning; higher means a larger real error. A perfect warning would put the dots on a rising line. The shaded corner holds the points among the quarter with the largest error and the quarter with the quietest warning. Point at a dot for its values. Correlations and blind-spot counts are the study’s published values.
      </figcaption>
    </figure>
  );
}

/* Figure 5: check the most-flagged points first. */
function foundCurve(score: number[], error: number[]) {
  const qe = quantile(error, 0.75);
  const worst = error.map(e => e >= qe);
  const total = worst.filter(Boolean).length;
  const order = score.map((s, i) => i).sort((a, b) => score[b] - score[a]);
  const out = [0];
  let found = 0;
  for (let k = 1; k <= order.length; k++) {
    if (worst[order[k - 1]]) found++;
    out.push(found / total);
  }
  return { curve: out, total, share: total / error.length };
}

export function TriageFigure() {
  const { id, info, data } = useCase();
  const [c, setC] = useState(25);
  const [reg, setReg] = useState<"elastix" | "unigradicon">("elastix");
  const VW = 800, VH = 470, x0 = 84, x1 = 770, y0 = 30, y1 = 400;
  const X = (f: number) => x0 + f * (x1 - x0), Y = (f: number) => y1 - f * (y1 - y0);
  const res = useMemo(() => {
    if (!data) return null;
    const run = data[reg];
    return { spread: foundCurve(run.spread, run.error), ice: foundCurve(run.ice, run.error) };
  }, [data, reg]);
  const at = (curve: number[]) => curve[Math.round((c / 100) * (curve.length - 1))];
  const path = (curve: number[]) => {
    const n = curve.length - 1, step = Math.max(1, Math.floor(n / 200));
    let d = "";
    for (let k = 0; k <= n; k += step) d += `${k ? "L" : "M"}${X(k / n).toFixed(1)} ${Y(curve[k]).toFixed(1)}`;
    return d + `L${X(1)} ${Y(curve[n])}`;
  };
  const drag = useDrag(f => setC(Math.round(Math.min(Math.max((f * VW - x0) / (x1 - x0), 0), 1) * 100)));
  let sentence = "";
  if (res) {
    const share = res.spread.share;
    const perfect = Math.min(1, c / 100 / share);
    sentence = `Checking the ${c}% of points with the most disagreement finds ${pct(at(res.spread.curve))} of the worst quarter in pair ${caseNumber(id)} with ${reg === "elastix" ? "elastix" : "uniGradICON"}. Starting from the largest round-trip error finds ${pct(at(res.ice.curve))}. Picking at random finds about ${c}%, and a perfect warning would find ${pct(perfect)}.`;
  }
  return (
    <figure className="ex-fig" aria-labelledby="ex-f5-cap">
      <div className="ex-controls ex-controls-top">
        <div className="ex-seg" role="radiogroup" aria-label="Registration">
          {(["elastix", "unigradicon"] as const).map(r => (
            <label key={r}><input type="radio" name="ex-f5-reg" checked={reg === r} onChange={() => setReg(r)} /><span>{r === "elastix" ? "elastix" : "uniGradICON"}</span></label>
          ))}
        </div>
        <CasePicker /><Status />
      </div>
      <div className="ex-panel">
        <svg viewBox={`0 0 ${VW} ${VH}`} className="ex-svg ex-drag" role="img" {...drag}
          aria-label={`Line chart for lung pair ${caseNumber(id)}: share of the worst quarter of points found against share of points checked, for disagreement, round trip, random and perfect ordering. ${sentence}`}>
          <rect width={VW} height={VH} className="fig-bg" />
          {[0, 0.25, 0.5, 0.75, 1].map(v => (
            <g key={v}>
              <line x1={X(v)} x2={X(v)} y1={y0} y2={y1} className="fig-grid" />
              <line x1={x0} x2={x1} y1={Y(v)} y2={Y(v)} className="fig-grid" />
              <text x={X(v)} y={y1 + 26} textAnchor="middle" className="ex-tick">{pct(v)}</text>
              <text x={x0 - 10} y={Y(v) + 6} textAnchor="end" className="ex-tick">{pct(v)}</text>
            </g>
          ))}
          <path d={`M${X(0)} ${Y(0)}L${X(1)} ${Y(1)}`} className="ex-line-chance" />
          {res && (
            <>
              <path d={`M${X(0)} ${Y(0)}L${X(res.spread.share)} ${Y(1)}L${X(1)} ${Y(1)}`} className="ex-line-perfect" />
              <path d={path(res.ice.curve)} className="ex-line-ice" />
              <path d={path(res.spread.curve)} className="ex-line-spread" />
              <line x1={X(c / 100)} x2={X(c / 100)} y1={y0} y2={y1} className="ex-threshold" />
              <circle cx={X(c / 100)} cy={Y(at(res.ice.curve))} r="6" className="ex-dot-ice" />
              <circle cx={X(c / 100)} cy={Y(at(res.spread.curve))} r="6" className="ex-dot-spread" />
              <text x={X(0.62)} y={Y(0.44)} className="ex-tick ex-quiet-text">at random</text>
              <text x={X(res.spread.share) + 10} y={Y(1) + 22} className="ex-tick ex-quiet-text">perfect</text>
            </>
          )}
          <text x={(x0 + x1) / 2} y={VH - 12} textAnchor="middle" className="ex-axis-title">Points checked, most flagged first</text>
          <text transform={`translate(22 ${(y0 + y1) / 2}) rotate(-90)`} textAnchor="middle" className="ex-axis-title">Worst quarter found</text>
        </svg>
      </div>
      <div className="ex-controls">
        <label className="ex-control ex-grow">
          <span>Points checked</span>
          <input type="range" min={0} max={100} value={c} aria-valuetext={`${c}%`} onChange={e => setC(Number(e.target.value))} />
        </label>
        <span className="ex-key"><i className="ex-key-spread" />Nine runs</span>
        <span className="ex-key"><i className="ex-key-ice" />Round trip</span>
      </div>
      <p className="ex-readout" aria-live="polite">{sentence || " "}</p>
      <figcaption id="ex-f5-cap" className="ex-caption">
        <strong>Figure 5.</strong> Sort the points of one pair by their warning, loudest first, and check them in that order. The curve shows how much of the worst quarter (the points with the largest real error) you have found so far. Switch the registration to see the round trip fall behind with uniGradICON.
      </figcaption>
    </figure>
  );
}

/* Figure 6: turning a warning into a margin, at two targets. */
export function MarginFigure() {
  const [target, setTarget] = useState<"90" | "95">("90");
  const cal = INDEX.calibration_spread;
  const r90 = cal["90"].median_of_case_median_radius_mm!;
  const typical = median(CASES.map(c => c.mean_error_mm.after));
  const VW = 800, VH = 300, cx = 400, cy = 150, k = 11; // 11 px per mm
  return (
    <figure className="ex-fig ex-narrow" aria-labelledby="ex-f6-cap">
      <div className="ex-controls ex-controls-top">
        <div className="ex-seg" role="radiogroup" aria-label="Coverage target">
          {(["90", "95"] as const).map(v => (
            <label key={v}><input type="radio" name="ex-f6" checked={target === v} onChange={() => setTarget(v)} /><span>Aim for {v}%</span></label>
          ))}
        </div>
      </div>
      <div className="ex-panel">
        <svg viewBox={`0 0 ${VW} ${VH}`} className="ex-svg" role="img"
          aria-label={target === "90"
            ? `A point with two circles drawn to scale: the typical error of ${fmt(typical, 1)} mm, and the median 90% margin of ${fmt(r90, 1)} mm.`
            : "At a 95% target the margin has no finite size, so the whole panel is shaded."}>
          <rect width={VW} height={VH} className="fig-bg" />
          {target === "95" && <rect width={VW} height={VH} className="ex-margin-all" />}
          {target === "90" && <circle cx={cx} cy={cy} r={r90 * k} className="ex-margin" />}
          <circle cx={cx} cy={cy} r={typical * k} className="ex-typical" />
          <circle cx={cx} cy={cy} r="5" className="ex-start-strong" />
          {target === "90" ? (
            <>
              <text x={cx + r90 * k + 12} y={cy - 8} className="ex-tick ex-accent-text">90% margin</text>
              <text x={cx + r90 * k + 12} y={cy + 16} className="ex-tick ex-accent-text">median {fmt(r90, 1)} mm</text>
            </>
          ) : (
            <text x={cx + 120} y={cy - 70} className="ex-tick ex-accent-text">No finite margin</text>
          )}
          <line x1={cx - typical * k} x2={cx - r90 * k - 10} y1={cy} y2={cy} className="ex-leader" />
          <text x={cx - r90 * k - 16} y={cy + 6} textAnchor="end" className="ex-tick ex-ink">typical error {fmt(typical, 1)} mm</text>
          <line x1={40} x2={40 + 10 * k} y1={VH - 30} y2={VH - 30} className="ex-scale" />
          <text x={40} y={VH - 40} className="ex-tick">10 mm</text>
        </svg>
      </div>
      <p className="ex-readout" aria-live="polite">
        {target === "90"
          ? `On the ${cal.evaluation_cases} test pairs the margin covered ${(cal["90"].mean_case_coverage * 100).toFixed(1)}% of points on average and ${(cal["90"].min_case_coverage * 100).toFixed(1)}% in the worst pair. Covering more than the 90% asked for means the margin is wider than it needs to be.`
          : `With ${cal.calibration_cases} calibration pairs, the method keeps a 1 in ${cal.calibration_cases + 1} allowance for an unbounded miss, so it cannot promise 95% at any finite distance.`}
      </p>
      <figcaption id="ex-f6-cap" className="ex-caption">
        <strong>Figure 6.</strong> Drawn to scale around one point. The small dashed circle is the typical error after registration (median over the 29 pairs of each pair’s mean). The shaded circle is the median margin that disagreement gives at a 90% target, calibrated on {cal.calibration_cases} pairs and tested on {cal.evaluation_cases} others.
      </figcaption>
    </figure>
  );
}
