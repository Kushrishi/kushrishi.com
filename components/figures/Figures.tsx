// The five project figures. They share one frame, one type scale and one
// palette so every project reads as part of the same body of work. Data comes
// from data/figures/*.json, produced by scripts/figures/extract.py from the
// project repositories. Colours are CSS classes, so the figures follow the
// site theme; see app/globals.css (.fig-*) and docs/style-kit.md.

import type { ReactNode } from "react";
import capsule from "@/data/figures/capsule.json";
import truemargin from "@/data/figures/truemargin.json";
import breathlens from "@/data/figures/breathlens.json";
import predictionDiff from "@/data/figures/prediction-diff.json";
import navigation from "@/data/figures/navigation.json";
import type { WorkId } from "@/lib/work";

export const FIG_W = 800;
export const FIG_H = 500;

const fmt = (v: number, d = 1) => v.toFixed(d).replace("-", "−");
const pct = (v: number) => `${Math.round(v * 100)}%`;

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg className="fig" viewBox={`0 0 ${FIG_W} ${FIG_H}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <rect className="fig-bg" width={FIG_W} height={FIG_H} />
      {children}
    </svg>
  );
}

/* Capsule Review: paired dots per examination, one panel per test. */
type CapsuleExam = { exam: number; runs: number; uniform: number; model: number };

function CapsulePanel({ exams, left, right, title, y }: { exams: CapsuleExam[]; left: number; right: number; title: string; y: (v: number) => number }) {
  const mean = (k: "uniform" | "model") => exams.reduce((s, e) => s + e[k], 0) / exams.length;
  return (
    <g>
      <text className="fig-text fig-small" x={(left + right) / 2} y={140} textAnchor="middle">{title}</text>
      {exams.map(e => {
        const cls = e.model > e.uniform + 1e-9 ? "fig-accent" : e.model < e.uniform - 1e-9 ? "fig-mark" : "fig-quiet";
        return (
          <g key={e.exam} className={cls} data-tip={`Examination ${e.exam}: ${e.runs} bleeding runs. Evenly spaced reached ${pct(e.uniform)}, by model score ${pct(e.model)}.`}>
            <line className="fig-hit" x1={left} x2={right} y1={y(e.uniform)} y2={y(e.model)} />
            <line className="fig-line" x1={left} x2={right} y1={y(e.uniform)} y2={y(e.model)} />
            <circle className="fig-dot" cx={left} cy={y(e.uniform)} r="9" />
            <circle className="fig-dot" cx={right} cy={y(e.model)} r="9" />
          </g>
        );
      })}
      <g className="fig-ink">
        <line className="fig-mean" x1={left - 30} x2={left + 30} y1={y(mean("uniform"))} y2={y(mean("uniform"))} />
        <line className="fig-mean" x1={right - 30} x2={right + 30} y1={y(mean("model"))} y2={y(mean("model"))} />
      </g>
      <text className="fig-text fig-small fig-muted" x={right + 40} y={y(mean("model")) + 7}>mean</text>
      <text className="fig-text fig-small" x={left} y={466} textAnchor="middle">Evenly spaced</text>
      <text className="fig-text fig-small" x={right} y={466} textAnchor="middle">By model</text>
    </g>
  );
}

function CapsuleFigure({ label }: { label: string }) {
  const top = 168, bottom = 420;
  const y = (v: number) => bottom - v * (bottom - top);
  return (
    <Frame label={label}>
      <text className="fig-text fig-title" x="40" y="52">Bleeding runs reached with 10% of images</text>
      <g className="fig-text fig-small">
        <circle className="fig-accent fig-dot" cx="48" cy="90" r="8" /><text x="64" y="97">model higher</text>
        <circle className="fig-mark fig-dot" cx="238" cy="90" r="8" /><text x="254" y="97">model lower</text>
        <circle className="fig-quiet fig-dot" cx="418" cy="90" r="8" /><text x="434" y="97">tied</text>
      </g>
      {[0, 0.25, 0.5, 0.75, 1].map(v => (
        <g key={v}>
          <line className="fig-grid" x1={110} x2={760} y1={y(v)} y2={y(v)} />
          <text className="fig-text fig-small fig-muted" x={98} y={y(v) + 7} textAnchor="end">{v * 100}%</text>
        </g>
      ))}
      <CapsulePanel exams={capsule.exams} left={165} right={325} title="First test, exams 11–20" y={y} />
      <CapsulePanel exams={capsule.locked.exams} left={500} right={660} title="Locked test, exams 61–80" y={y} />
    </Frame>
  );
}

/* TrueMargin: per-case correlation with real lung CT landmark error, on
   Lung-DIR-QA (registration-assisted landmarks) and on DIR-Lab (expert
   landmarks from another centre, plan fixed before the landmarks were read). */
function TrueMarginFigure({ label }: { label: string }) {
  const x0 = 290, x1 = 760, lo = -0.4, hi = 1;
  const x = (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
  const ldq = truemargin.cases, dl = truemargin.dirlab.cases;
  const rows = [
    { key: "coarse", name: "Disagreement", sub: "first registration", cls: "fig-quiet", median: truemargin.median.coarse, cases: ldq, set: "Lung-DIR-QA" },
    { key: "spread", name: "Disagreement", sub: "stronger registration", cls: "fig-accent", median: truemargin.median.spread, cases: ldq, set: "Lung-DIR-QA" },
    { key: "ice", name: "Round-trip check", sub: "stronger registration", cls: "fig-ink", median: truemargin.median.ice, cases: ldq, set: "Lung-DIR-QA" },
    { key: "spread", name: "Disagreement", sub: "DIR-Lab, 9 cases", cls: "fig-accent", median: truemargin.dirlab.median.spread, cases: dl, set: "DIR-Lab" },
    { key: "ice", name: "Round-trip check", sub: "DIR-Lab, 9 cases", cls: "fig-ink", median: truemargin.dirlab.median.ice, cases: dl, set: "DIR-Lab" },
  ] as const;
  const rowsY = [112, 184, 256, 348, 412];
  return (
    <Frame label={label}>
      <text className="fig-text fig-title" x="40" y="52">How well each warning ranks lung CT error</text>
      <text className="fig-text fig-small fig-muted" x="40" y={470}>rank correlation</text>
      {[-0.4, 0, 0.5, 1].map(v => (
        <g key={v}>
          <line className={v === 0 ? "fig-axis" : "fig-grid"} x1={x(v)} x2={x(v)} y1={84} y2={450} />
          <text className="fig-text fig-small fig-muted" x={x(v)} y={470} textAnchor="middle">{fmt(v)}</text>
        </g>
      ))}
      <line className="fig-grid" x1={40} x2={x1} y1={302} y2={302} />
      {rows.map((row, i) => {
        const cy = rowsY[i];
        return (
          <g key={`${row.set}-${row.key}-${i}`}>
            <text className="fig-text fig-label" x="40" y={cy - 4}>{row.name}</text>
            <text className="fig-text fig-small fig-muted" x="40" y={cy + 20}>{row.sub}</text>
            {row.cases.map((c, j) => {
              const v = (c as Record<string, number | string>)[row.key] as number;
              const err = "error_mm" in c ? c.error_mm : row.key === "coarse" ? c.error_before_mm : c.error_after_mm;
              return (
                <circle key={c.id} className={`${row.cls} fig-dot fig-soft`} cx={x(v)} cy={cy + (((j * 37) % 11) - 5) * 3} r="7"
                  data-tip={`${row.set} case ${c.id.replace("case", "")}: ${row.name.toLowerCase()} ${fmt(v, 2)}. Mean landmark error ${err} mm.`} />
              );
            })}
            <line className="fig-ink fig-mean" x1={x(row.median)} x2={x(row.median)} y1={cy - 26} y2={cy + 26} />
            <text className="fig-text fig-small" x={x(row.median) + 8} y={cy - 18}>{fmt(row.median, 2)}</text>
          </g>
        );
      })}
    </Frame>
  );
}

/* BreathLens: how often the learned 90% range held the true rate, on every
   pre-set held-out test, against a fixed-width range of the same nominal level. */
function BreathLensFigure({ label }: { label: string }) {
  const x0 = 360, x1 = 760, lo = 0.6, hi = 1;
  const x = (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
  const { tests, target } = breathlens.range;
  // Each row also states both widths: the learned range trades some coverage
  // for a much narrower range, and coverage alone would make it look worse.
  const rowsY = [128, 206, 284, 362];
  return (
    <Frame label={label}>
      <text className="fig-text fig-title" x="40" y="52">How often the 90% range held the true rate</text>
      {[0.6, 0.7, 0.8, 0.9, 1].map(v => (
        <g key={v}>
          <line className="fig-grid" x1={x(v)} x2={x(v)} y1={92} y2={420} />
          <text className="fig-text fig-small fig-muted" x={x(v)} y={470} textAnchor="middle">{Math.round(v * 100)}%</text>
        </g>
      ))}
      <line className="fig-axis" x1={x(target)} x2={x(target)} y1={78} y2={420} strokeDasharray="6 6" />
      <text className="fig-text fig-small fig-muted" x={x(target) - 8} y={84} textAnchor="end">target {Math.round(target * 100)}%</text>
      {tests.map((t, i) => {
        const cy = rowsY[i];
        const pass = t.learned >= target;
        const cls = pass ? "fig-accent" : "fig-mark";
        return (
          <g key={t.group}>
            <text className="fig-text fig-label" x="40" y={cy - 4}>{t.test}</text>
            <text className="fig-text fig-small fig-muted" x="40" y={cy + 20}>{t.records} {t.group}</text>
            <text className="fig-text fig-small fig-muted" x="40" y={cy + 42}>range ±{fmt(t.learned_half_width)}/min (fixed ±{fmt(t.fixed_half_width)})</text>
            <g className="fig-quiet" data-tip={`${t.test}, ${t.records} patients (${t.group}): a fixed-width range of ±${fmt(t.fixed_half_width)} breaths/min held ${pct(t.fixed)}.`}>
              <circle className="fig-hit" cx={x(t.fixed)} cy={cy} r="18" />
              <circle className="fig-ring" cx={x(t.fixed)} cy={cy} r="9" />
            </g>
            <g className={cls} data-tip={`${t.test}, ${t.records} patients (${t.group}): the learned range, ±${fmt(t.learned_half_width)} breaths/min on average, held ${fmt(t.learned * 100)}% (95% interval ${fmt(t.learned_95[0] * 100)} to ${fmt(t.learned_95[1] * 100)}). ${pass ? "Met" : "Missed"} the pre-set ${Math.round(target * 100)}% target.`}>
              <line className="fig-hit" x1={x(t.learned_95[0])} x2={x(t.learned_95[1])} y1={cy} y2={cy} />
              <line className="fig-line" x1={x(t.learned_95[0])} x2={x(t.learned_95[1])} y1={cy} y2={cy} />
              <circle className="fig-dot" cx={x(t.learned)} cy={cy} r="11" />
            </g>
            <text className="fig-text fig-small" x={x(t.learned)} y={cy - 22} textAnchor="middle">{fmt(t.learned * 100)}%</text>
          </g>
        );
      })}
      <g className="fig-text fig-small">
        <line className="fig-accent fig-line" x1="44" x2="84" y1="448" y2="448" /><circle className="fig-accent fig-dot" cx="64" cy="448" r="9" />
        <text x="98" y="455">learned range</text>
        <g className="fig-quiet"><circle className="fig-ring" cx="64" cy="482" r="8" /></g><text x="98" y="489">fixed width</text>
      </g>
    </Frame>
  );
}

/* Prediction Diff: one square per test case. */
function PredictionDiffFigure({ label }: { label: string }) {
  const cols = 16, cell = 41;
  const codes = predictionDiff.codes;
  const ox = (FIG_W - cols * cell) / 2, oy = 76;
  const cls: Record<string, string> = { f: "fig-accent", b: "fig-mark", w: "fig-ink" };
  const changed: { x: number; y: number; c: string; i: number }[] = [];
  const detail = Object.fromEntries(predictionDiff.changed.map(c => [c.index, c]));
  const kind: Record<string, string> = { f: "Became right", b: "Became wrong", w: "Wrong to wrong" };
  // Unchanged melanomas are two paths of squares, filled where both versions were right.
  let right = "", wrong = "";
  [...codes].forEach((c, i) => {
    const cx = ox + (i % cols) * cell, cy = oy + Math.floor(i / cols) * cell;
    const square = `M${(cx + 3).toFixed(1)} ${(cy + 3).toFixed(1)}h${cell - 6}v${cell - 6}h-${cell - 6}z`;
    if (c === "r") right += square;
    else if (c === "s") wrong += square;
    else changed.push({ x: cx + cell / 2, y: cy + cell / 2, c, i });
  });
  const { right: nRight, same, fixed, broke, switched } = predictionDiff.counts;
  return (
    <Frame label={label}>
      <text className="fig-text fig-title" x="40" y="52">{codes.length} test melanomas, same accuracy</text>
      {changed.map((p, i) => (
        <g key={i} className={cls[p.c]} data-tip={`${kind[p.c]}. Melanoma. Version 1: ${detail[p.i].before}. Version 2: ${detail[p.i].after}.`}>
          <circle className="fig-hit" cx={p.x} cy={p.y} r="21" />
          <circle className="fig-ring" cx={p.x} cy={p.y} r="16" />
          <rect className="fig-dot" x={p.x - 7} y={p.y - 7} width="14" height="14" />
        </g>
      ))}
      <path className="fig-quiet2" d={right} data-tip={`Right in both versions: ${nRight}`} />
      <path className="fig-cell" d={wrong} data-tip={`Wrong in both versions, same answer: ${same}`} />
      <g className="fig-text fig-small">
        <rect className="fig-quiet2 fig-dot" x="90" y="420" width="13" height="13" /><text x="112" y="433">{nRight} right in both versions</text>
        <rect className="fig-cell fig-dot" x="420" y="420" width="13" height="13" /><text x="442" y="433">{same} wrong in both, same answer</text>
        <rect className="fig-accent fig-dot" x="90" y="448" width="13" height="13" /><text x="112" y="461">{fixed} became right</text>
        <rect className="fig-mark fig-dot" x="420" y="448" width="13" height="13" /><text x="442" y="461">{broke} became wrong</text>
        <rect className="fig-ink fig-dot" x="90" y="476" width="13" height="13" /><text x="112" y="489">{switched} moved between wrong answers</text>
      </g>
    </Frame>
  );
}

/* Navigation & Replay: stage time per frame, original against new code. */
function NavigationFigure({ label }: { label: string }) {
  const x0 = 220, x1 = 680;
  const base = navigation.ms_per_frame.baseline, cand = navigation.ms_per_frame.candidate;
  const total = base.decode + base.preprocess + base.inference;
  const candTotal = cand.decode + cand.preprocess + cand.inference;
  const x = (v: number) => x0 + (v / total) * (x1 - x0);
  const stages = [
    { key: "decode", name: "decode", cls: "fig-quiet" },
    { key: "preprocess", name: "prepare", cls: "fig-mark" },
    { key: "inference", name: "model", cls: "fig-quiet2" },
  ] as const;
  const bar = (vals: typeof base, y: number, label: string) => {
    let at = 0;
    return stages.map(s => {
      const w = vals[s.key];
      const r = <rect key={s.key} className={`${s.cls} fig-bar`} x={x(at)} y={y} width={x(at + w) - x(at) - 3} height="78"
        data-tip={`${label}: ${s.name} ${fmt(w, 1)} ms per frame`} />;
      at += w;
      return r;
    });
  };
  const red = navigation.preprocess_reduction;
  return (
    <Frame label={label}>
      <text className="fig-text fig-title" x="40" y="52">Milliseconds per frame, by stage</text>
      <text className="fig-text fig-label" x="40" y="157">Original</text>
      <text className="fig-text fig-label" x="40" y="297">New</text>
      {bar(base, 110, "Original")}
      {bar(cand, 250, "New")}
      {/* Prepare-step times sit just above their orange segment, clear of the axis. */}
      <text className="fig-text fig-small fig-ink-text" x={x(base.decode)} y="100">prepare {fmt(base.preprocess)} ms</text>
      <text className="fig-text fig-small fig-ink-text" x={x(cand.decode)} y="240">prepare {fmt(cand.preprocess)} ms</text>
      {/* Totals, so the prepare-step labels are not read as the whole frame time. */}
      <text className="fig-text fig-small fig-muted" x={x(total) + 8} y="157">{fmt(total)} ms</text>
      <text className="fig-text fig-small fig-muted" x={x(candTotal) + 8} y="297">{fmt(candTotal)} ms</text>
      {[0, 10, 20, 30, 40].filter(v => v <= total).map(v => (
        <g key={v}>
          <line className="fig-axis" x1={x(v)} x2={x(v)} y1={336} y2={344} />
          <text className="fig-text fig-small fig-muted" x={x(v)} y={392} textAnchor="middle">{v === 0 ? "0 ms" : v}</text>
        </g>
      ))}
      <g className="fig-text fig-small">
        <rect className="fig-quiet fig-dot" x="40" y="425" width="13" height="13" /><text x="62" y="438">decode</text>
        <rect className="fig-mark fig-dot" x="170" y="425" width="13" height="13" /><text x="192" y="438">prepare image</text>
        <rect className="fig-quiet2 fig-dot" x="365" y="425" width="13" height="13" /><text x="387" y="438">run model</text>
      </g>
      <text className="fig-text fig-small fig-muted" x="40" y="482">{fmt(red.median_reduction_percent, 1)}% less preparation time · identical outputs in all {navigation.pairs * 2} runs</text>
    </Frame>
  );
}

const figures: Record<WorkId, (p: { label: string }) => ReactNode> = {
  capsule: CapsuleFigure,
  truemargin: TrueMarginFigure,
  breathlens: BreathLensFigure,
  mrf: PredictionDiffFigure,
  navigation: NavigationFigure,
};

export function ProjectFigure({ id, label }: { id: WorkId; label: string }) {
  const F = figures[id];
  return <F label={label} />;
}
