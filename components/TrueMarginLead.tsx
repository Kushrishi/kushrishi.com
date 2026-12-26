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
const missed = lead.marks.filter(m => m.blind).reduce((a, b) => (b.error > a.error ? b : a));

function colour(error: number) {
  const t = Math.min(error / lead.errorCap, 1);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `rgb(${mix(255, 232)} ${mix(240, 96)} ${mix(222, 20)})`;
}

export const truemarginLeadAlt =
  `A coronal CT slice of both lungs. ${lead.landmarks} dots mark the measured error at landmarks near the slice, larger and more orange where the error is larger; blue shading marks where several alignments disagree; ${lead.blindSpots} squares mark where the error was large but the warning was low.`;

export function TrueMarginLead({ priority = false, labels = true, fixed = false }: { priority?: boolean; labels?: boolean; fixed?: boolean }) {
  const place = (m: { x: number; y: number }) => ({ left: `${m.x * 100}%`, top: `${m.y * 100}%` });
  return (
    <LeadSteps fixed={fixed} keys={labels ? keys : undefined}>
      <div className="ct-lead">
        <Image src={ct} alt={truemarginLeadAlt} sizes="(max-width: 760px) 100vw, 48rem" priority={priority} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="layer-warn" src={warning.src} alt="" width={warning.width} height={warning.height} decoding="async" />
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          <g className="layer-err">
            {lead.marks.map((m, i) => (
              <circle key={i} cx={m.x * W} cy={m.y * H} r={10 + 12 * Math.min(m.error / lead.errorCap, 1)} fill={colour(m.error)} stroke="rgb(255 255 255 / .9)" strokeWidth={3} />
            ))}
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
          <p className="ct-label right" style={place(largest)} aria-hidden="true">Largest error, {largest.error.toFixed(1)} mm<span className="layer-warn">: warning high</span></p>
          <p className="ct-label below layer-miss" style={place(missed)} aria-hidden="true">Missed: {missed.error.toFixed(1)} mm, warning low</p>
          <p className="ct-label above-left layer-warn" style={place(lead.warningPeak)} aria-hidden="true">Strongest warning: no landmark here to check it</p>
        </>}
      </div>
    </LeadSteps>
  );
}

const keys = [
  <><i className="k-err" />Dots: measured error at {lead.landmarks} landmarks, pale under 2 mm, dark orange 10 mm or more</>,
  <><i className="k-warn" />Blue: high warning, where the line-ups disagree most (the case&apos;s top quarter)</>,
  <><i className="k-miss" />Squares: large errors the warning missed</>,
];

export const truemarginLeadSource =
  "One slice of one case, chosen before the study as the middle of the 29 (Lung-DIR-QA case 24, a TCGA-LUSC scan, CC BY 3.0).";

export const truemarginLeadMore =
  `Dots are the ${lead.landmarks} landmarks within 4 mm of this coronal slice (median error ${lead.medianError} mm). Blue covers the ${Math.round(lead.highShare * 100)}% of the lungs where the nine line-ups disagree by at least ${lead.warningHigh.toFixed(2)} mm, the top quarter of this case's landmarks. Squares follow the study's own rule: error in the case's top quarter while disagreement is in its bottom quarter. The strongest warning, at the lower right, has no landmark within ${Math.floor(NEAREST)} mm, so this slice can't show whether it was right. The case was the one whose disagreement tracked error by the median amount (rank correlation ${lead.caseRho.toFixed(2)}), so it is neither the best nor the worst.`;
