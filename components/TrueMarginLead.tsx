import Image from "next/image";
import lead from "@/data/figures/truemargin-lead.json";
import ct from "@/public/media/truemargin/case24-ct.webp";
import warning from "@/public/media/truemargin/case24-warning.webp";
import { LeadSteps } from "./LeadSteps";
import "./truemargin-lead.css";

// One real lung CT slice from TrueMargin's frozen figure case, written by
// scripts/figures/truemargin_lead.py. Three layers: the measured error at each
// landmark (dots), the warning (blue: where the nine alignments disagree) and
// the blind spots by the study's own rule (squares). With script, a visitor
// adds them one at a time; without it, or with reduced motion, all three show.
const W = lead.width, H = lead.height;
const largest = lead.marks.reduce((a, b) => (b.error > a.error ? b : a));
const NEAREST = Math.min(...lead.marks.map(m => Math.hypot((m.x - lead.warningPeak.x) * lead.width, (m.y - lead.warningPeak.y) * lead.height))) * 2 / 8;
const blinds = lead.marks.filter(m => m.blind).sort((a, b) => a.error - b.error);
const missed = lead.marks.filter(m => m.blind).reduce((a, b) => (b.error > a.error ? b : a));

// Where each label's leader line ends, as a fraction of the image. Labels sit
// in clear space (above the lungs' lower edge, below the diaphragm) and a line
// runs from the label to the mark it names.
const TAGS = {
  largest: { x: Math.min(largest.x, 0.97), y: largest.y - 0.12 },
  peak: { x: 0.97, y: lead.warningPeak.y - 0.16 },
  missed: { x: missed.x - 0.12, y: 0.85 },
};

// The three callouts. On a narrow image the labels show only their number and
// the text moves under the image (see the key).
const CALLOUTS = [
  <>Largest error, {largest.error.toFixed(1)} mm<span className="layer-warn">: warning high</span></>,
  "Highest warning, no landmark to check",
  `${blinds.length} missed (${blinds.map(m => m.error.toFixed(1)).join(" and ")} mm), warning low`,
];

function colour(error: number) {
  const t = Math.min(error / lead.errorCap, 1);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `rgb(${mix(255, 232)} ${mix(240, 96)} ${mix(222, 20)})`;
}

export const truemarginLeadAlt =
  `A coronal CT slice of both lungs. ${lead.landmarks} dots mark the measured error at landmarks near the slice, larger and more orange where the error is larger; blue shading marks where several alignments disagree; ${lead.blindSpots} squares mark where the error was large but the warning was low.`;

export const truemarginLeadKeys = () => keys;
export const truemarginLeadFacts = { landmarks: lead.landmarks, median: lead.medianError, blind: lead.blindSpots, largest: largest.error };

export function TrueMarginLead({ priority = false, labels = true, fixed = false }: { priority?: boolean; labels?: boolean; fixed?: boolean }) {
  const place = (m: { x: number; y: number }) => ({ left: `${m.x * 100}%`, top: `${m.y * 100}%` });
  return (
    <LeadSteps fixed={fixed} keys={labels ? keys : undefined}>
      <div className="ct-lead">
        <Image src={ct} alt={truemarginLeadAlt} sizes="(max-width: 760px) calc(100vw - 3rem), 41rem" quality={50} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="layer-warn" src={warning.src} alt="" width={warning.width} height={warning.height} loading={priority ? "eager" : "lazy"} />
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          <g className="layer-err">
            {lead.marks.map((m, i) => (
              <circle key={i} cx={m.x * W} cy={m.y * H} r={10 + 12 * Math.min(m.error / lead.errorCap, 1)} fill={colour(m.error)} stroke="rgb(255 255 255 / .9)" strokeWidth={3} />
            ))}
          </g>
          {/* 50 mm scale bar: 8 output pixels per 2 mm voxel. */}
          <g className="ct-scale">
            <rect x={24} y={H - 100} width={232} height={76} rx={10} />
            <line x1={40} x2={40 + 50 * 4} y1={H - 42} y2={H - 42} />
            <text x={40 + 25 * 4} y={H - 58} textAnchor="middle">50 mm</text>
          </g>
          <g className="layer-miss">
            {lead.marks.filter(m => m.blind).map((m, i) => (
              <g key={i}>
                <rect x={m.x * W - 34} y={m.y * H - 34} width={68} height={68} fill="none" stroke="rgb(0 0 0 / .7)" strokeWidth={10} />
                <rect x={m.x * W - 34} y={m.y * H - 34} width={68} height={68} fill="none" stroke="#fff" strokeWidth={5} />
              </g>
            ))}
          </g>
        </svg>
        {labels && <>
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false" className="ct-leaders">
            <line className="layer-err" x1={largest.x * W} y1={largest.y * H} x2={TAGS.largest.x * W} y2={TAGS.largest.y * H} />
            <line className="layer-warn peak" x1={lead.warningPeak.x * W} y1={lead.warningPeak.y * H} x2={TAGS.peak.x * W} y2={TAGS.peak.y * H} />
            <line className="layer-miss" x1={missed.x * W} y1={missed.y * H} x2={TAGS.missed.x * W} y2={TAGS.missed.y * H} />
          </svg>
          <p className="ct-label end-up" style={place(TAGS.largest)} aria-hidden="true"><b>1</b><span className="t">{CALLOUTS[0]}</span></p>
          <p className="ct-label end-up layer-warn peak" style={place(TAGS.peak)} aria-hidden="true"><b>2</b><span className="t">{CALLOUTS[1]}</span></p>
          <p className="ct-label start-down layer-miss" style={place(TAGS.missed)} aria-hidden="true"><b>3</b><span className="t">{CALLOUTS[2]}</span></p>
        </>}
      </div>
      {labels && <ol className="ct-callouts" aria-hidden="true">
        {CALLOUTS.map((c, i) => <li key={i} className={["", "layer-warn peak", "layer-miss"][i]}><b>{i + 1}</b><span>{c}</span></li>)}
      </ol>}
    </LeadSteps>
  );
}

const keys = [
  <><i className="k-err" />Dots: measured error at {lead.landmarks} landmarks, pale under 2 mm, dark orange 10 mm or more</>,
  <><i className="k-warn" />Blue: high warning, where the line-ups disagree most (the case&apos;s top quarter)</>,
  <><i className="k-miss" />Squares: large errors the warning missed</>,
];

export const truemarginLeadSource =
  "One slice of one case, picked by a set rule: the case with the middle result of the 29 (Lung-DIR-QA case 24, a TCGA-LUSC scan, CC BY 3.0).";

export const truemarginLeadMore =
  `Dots are the ${lead.landmarks} landmarks within 4 mm of this coronal slice (median error ${lead.medianError} mm). Blue covers the ${Math.round(lead.highShare * 100)}% of the lungs where the nine line-ups disagree by at least ${lead.warningHigh.toFixed(2)} mm, the top quarter of this case's landmarks. Squares follow the study's own rule: error in the case's top quarter while disagreement is in its bottom quarter. The strongest warning, at the lower right, has no landmark within ${Math.floor(NEAREST)} mm, so this slice can't show whether it was right. The rule, written into the study plan before this figure was made, takes the case whose disagreement tracked error by the median amount of the 29 (rank correlation ${lead.caseRho.toFixed(2)}), so it is neither the best nor the worst.`;
