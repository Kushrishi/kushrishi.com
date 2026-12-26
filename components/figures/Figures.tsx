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

/* Capsule Review: gut-position certainty for each of 321 unseen US exams,
   split by whether the model badly misplaced a section boundary. Exams left
   of the cutoff were warned. */
type WarnExam = { exam: string; certainty: number; large_miss: boolean; warned: boolean };

function swarm(exams: WarnExam[], x: (v: number) => number, cy: number, r: number, half: number) {
  // Each dot takes the free vertical slot nearest the row's centre; if the row is
  // full at that certainty, the slot with the most room.
  const placed: { cx: number; cy: number; e: WarnExam }[] = [];
  const steps = Math.floor(half / (r * 2));
  for (const e of [...exams].sort((a, b) => a.certainty - b.certainty)) {
    const cx = x(e.certainty);
    let best = cy, room = -1;
    for (let k = 0; k <= steps * 2; k++) {
      const y = cy + Math.ceil(k / 2) * r * 2 * (k % 2 ? 1 : -1);
      const gap = Math.min(Infinity, ...placed.map(p => Math.hypot(p.cx - cx, p.cy - y)));
      if (gap >= r * 2) { best = y; room = gap; break; }
      if (gap > room) { best = y; room = gap; }
    }
    placed.push({ cx, cy: best, e });
  }
  return placed;
}

function CapsuleFigure({ label }: { label: string }) {
  const pos = capsule.position;
  const x0 = 250, x1 = 760, hi = 4;
  const x = (v: number) => x0 + (v / hi) * (x1 - x0);
  const misses = pos.exams.filter(e => e.large_miss), others = pos.exams.filter(e => !e.large_miss);
  const rows = [
    { name: "Large miss", sub: `${pos.caught} of ${pos.large_misses} warned`, cls: "fig-mark", dots: swarm(misses, x, 196, 7, 40), r: 7, y: 192, tips: true },
    { name: "Other exams", sub: `${pos.false_warnings} of ${pos.others} warned`, cls: "fig-quiet", dots: swarm(others, x, 330, 4.5, 72), r: 4.5, y: 326, tips: false },
  ];
  return (
    <Frame label={label}>
      <text className="fig-text fig-title" x="40" y="52">Which exams the gut-position warning flagged</text>
      <text className="fig-text fig-small fig-muted" x="40" y="88">{pos.exams.length} unseen US exams · mean {fmt(pos.mean_agreement * 100)}% of images in the right section</text>
      <rect className="fig-cell" x={x0} y={118} width={x(pos.cutoff) - x0} height={290} opacity={0.45} />
      <text className="fig-text fig-small fig-muted" x={x0 + 10} y={142}>warned</text>
      <line className="fig-axis" x1={x(pos.cutoff)} x2={x(pos.cutoff)} y1={118} y2={408} />
      {rows.map(row => (
        <g key={row.name}>
          <text className="fig-text fig-label" x="40" y={row.y}>{row.name}</text>
          <text className="fig-text fig-small fig-muted" x="40" y={row.y + 28}>{row.sub}</text>
          {row.tips ? row.dots.map(d => (
            <circle key={d.e.exam} className={`${row.cls} fig-dot`} cx={d.cx} cy={d.cy} r={row.r}
              data-tip={`Exam ${d.e.exam}: certainty ${fmt(d.e.certainty, 2)}, ${d.e.warned ? "warned" : "no warning"}, large miss.`} />
          )) : (
            // 286 dots drawn as one path keeps the page light; the group carries one tooltip.
            <path className={`${row.cls} fig-dot`} data-tip={`${pos.others} other exams: ${pos.false_warnings} warned, ${pos.others - pos.false_warnings} not.`}
              d={row.dots.map(d => `M${(d.cx - row.r).toFixed(1)} ${d.cy.toFixed(1)}a${row.r} ${row.r} 0 1 0 ${row.r * 2} 0a${row.r} ${row.r} 0 1 0 ${-row.r * 2} 0`).join("")} />
          )}
        </g>
      ))}
      <line className="fig-axis" x1={x0} x2={x1} y1={420} y2={420} />
      {[0, 1, 2, 3, 4].map(v => (
        <text key={v} className="fig-text fig-small fig-muted" x={x(v)} y={448} textAnchor="middle">{v}</text>
      ))}
      <text className="fig-text fig-small fig-muted" x={x0} y={482}>model certainty (lower means less sure)</text>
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
  // The first row starts low enough that its dots stay clear of the magnifier.
  const rowsY = [146, 205, 264, 350, 412];
  return (
    <Frame label={label}>
      <text className="fig-text fig-title" x="40" y="52">How well each warning ranks lung CT error</text>
      <text className="fig-text fig-small fig-muted" x="40" y="84">Ringed: case 24, shown above (0.61), and the weakest, case 29 (0.33)</text>
      <text className="fig-text fig-small fig-muted" x="40" y={470}>rank correlation</text>
      {[-0.4, 0, 0.5, 1].map(v => (
        <g key={v}>
          <line className={v === 0 ? "fig-axis" : "fig-grid"} x1={x(v)} x2={x(v)} y1={100} y2={450} />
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
            {i === 1 && ldq.map((c, j) => {
              // Ring the case the lead image shows and the weakest case (named in the caption).
              if (c.id !== "case24" && c.id !== "case29") return null;
              return <circle key={`r-${c.id}`} className="fig-ring fig-case-ring" cx={x(c.spread)} cy={cy + (((j * 37) % 11) - 5) * 3} r="12" />;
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
  // x1 stops short of the right edge so the top value labels stay clear of the magnifier.
  const x0 = 360, x1 = 720, lo = 0.6, hi = 1;
  const x = (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
  const { tests, target } = breathlens.range;
  // Each value also states the learned range's mean half-width (the fixed one is in
  // its tooltip and the caption): coverage alone would hide how narrow the range is.
  const rowsY = [150, 204, 258, 312, 366];
  return (
    <Frame label={label}>
      <text className="fig-text fig-title" x="40" y="52">How often the 90% range held the true rate</text>
      {[0.6, 0.7, 0.8, 0.9, 1].map(v => (
        <g key={v}>
          <line className="fig-grid" x1={x(v)} x2={x(v)} y1={92} y2={420} />
          <text className="fig-text fig-small fig-muted" x={x(v)} y={470} textAnchor="middle">{Math.round(v * 100)}%</text>
        </g>
      ))}
      <line className="fig-axis" x1={x(target)} x2={x(target)} y1={64} y2={420} strokeDasharray="6 6" />
      <text className="fig-text fig-small fig-muted" x={x(target) - 8} y={76} textAnchor="end">target {Math.round(target * 100)}%</text>
      {tests.map((t, i) => {
        const cy = rowsY[i];
        const pass = t.learned >= target;
        const cls = pass ? "fig-accent" : "fig-mark";
        return (
          <g key={t.group}>
            <text className="fig-text fig-label" x="40" y={cy - 4}>{t.test}</text>
            <text className="fig-text fig-small fig-muted" x="40" y={cy + 20}>{t.records} {t.group}</text>
            {t.fixed != null && t.fixed_half_width != null && (
              <g className="fig-quiet" data-tip={`${t.test}, ${t.records} recordings (${t.group}): a fixed-width range of ±${fmt(t.fixed_half_width)} breaths/min held ${pct(t.fixed)}.`}>
                <circle className="fig-hit" cx={x(t.fixed)} cy={cy} r="18" />
                <circle className="fig-ring" cx={x(t.fixed)} cy={cy} r="9" />
              </g>
            )}
            <g className={cls} data-tip={`${t.test}, ${t.records} recordings (${t.group}): the learned range, ±${fmt(t.learned_half_width)} breaths/min on average, held ${fmt(t.learned * 100)}% (95% interval ${fmt(t.learned_95[0] * 100)} to ${fmt(t.learned_95[1] * 100)}). ${pass ? "Met" : "Missed"} the pre-set ${Math.round(target * 100)}% target.`}>
              <line className="fig-hit" x1={x(t.learned_95[0])} x2={x(t.learned_95[1])} y1={cy} y2={cy} />
              <line className="fig-line" x1={x(t.learned_95[0])} x2={x(t.learned_95[1])} y1={cy} y2={cy} />
              <circle className="fig-dot" cx={x(t.learned)} cy={cy} r="11" />
            </g>
            <text className="fig-text fig-small" x={x(t.learned)} y={cy - 22} textAnchor="middle">{fmt(t.learned * 100)}% · ±{fmt(t.learned_half_width)}</text>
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

/* Prediction Diff: one square per exam question, grouped by what the update did. */
function PredictionDiffFigure({ label }: { label: string }) {
  const cols = 50, cell = 14;
  const codes = predictionDiff.codes;
  const ox = (FIG_W - cols * cell) / 2, oy = 84;
  const { right: nRight, same, fixed, broke, switched } = predictionDiff.counts;
  const paths: Record<string, string> = { r: "", s: "", f: "", b: "", w: "" };
  [...codes].forEach((c, i) => {
    const cx = ox + (i % cols) * cell, cy = oy + Math.floor(i / cols) * cell;
    paths[c] += `M${(cx + 1.5).toFixed(1)} ${(cy + 1.5).toFixed(1)}h${cell - 3}v${cell - 3}h-${cell - 3}z`;
  });
  return (
    <Frame label={label}>
      <text className="fig-text fig-title" x="40" y="52">{predictionDiff.changed} of {predictionDiff.cases.toLocaleString("en-CA")} exam answers changed</text>
      <path className="fig-quiet2" d={paths.r} data-tip={`Right in both versions: ${nRight}`} />
      <path className="fig-accent" d={paths.f} data-tip={`Became right: ${fixed}`} />
      <path className="fig-mark" d={paths.b} data-tip={`Became wrong: ${broke}`} />
      <path className="fig-ink" d={paths.w} data-tip={`Moved between wrong answers: ${switched}`} />
      <path className="fig-cell" d={paths.s} data-tip={`Wrong in both versions, same answer: ${same}`} />
      <g className="fig-text fig-small">
        <rect className="fig-quiet2 fig-dot" x="90" y="400" width="13" height="13" /><text x="112" y="413">{nRight} right in both versions</text>
        <rect className="fig-cell fig-dot" x="420" y="400" width="13" height="13" /><text x="442" y="413">{same} wrong in both, same answer</text>
        <rect className="fig-accent fig-dot" x="90" y="428" width="13" height="13" /><text x="112" y="441">{fixed} became right</text>
        <rect className="fig-mark fig-dot" x="420" y="428" width="13" height="13" /><text x="442" y="441">{broke} became wrong</text>
        <rect className="fig-ink fig-dot" x="90" y="456" width="13" height="13" /><text x="112" y="469">{switched} moved between wrong answers</text>
      </g>
    </Frame>
  );
}

/* FrameParity (formerly Navigation & Replay): stage time per frame, original against new code. */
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
