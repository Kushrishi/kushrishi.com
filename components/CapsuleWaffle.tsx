import "./truemargin-lead.css";
import "./capsule-waffle.css";
import capsule from "@/data/figures/capsule.json";

/* Capsule home picture: one square per US exam in the held-out test (321),
   from the locked gut-position result. Filled orange = a large miss the
   warning flagged, orange outline = a large miss it did not, pale = no large
   miss. Real per-exam outcomes only; no exam frames are shown. */
const pos = capsule.position;
const COLS = 18, CELL = 20, GAP = 4;

const caught = pos.exams.filter(e => e.large_miss && e.warned);
const silent = pos.exams.filter(e => e.large_miss && !e.warned);
const fine = pos.exams.filter(e => !e.large_miss && !e.warned);
const alarm = pos.exams.filter(e => !e.large_miss && e.warned);
// Grouped so each outcome reads as one block: no warning needed, warning with
// no large error (its cost), large error caught, large error missed.
const order = [...fine.map(() => 0), ...alarm.map(() => 3), ...caught.map(() => 1), ...silent.map(() => 2)];
const rows = Math.ceil(order.length / COLS);
const W = COLS * (CELL + GAP) - GAP, H = rows * (CELL + GAP) - GAP;

function cells(kind: number) {
  let d = "";
  order.forEach((k, i) => {
    if (kind !== 4 && k !== kind && !(kind === 0 && k === 3)) return;
    const x = (i % COLS) * (CELL + GAP), y = Math.floor(i / COLS) * (CELL + GAP);
    if (kind === 4) { if (order[i] === 3) d += `M${x + CELL / 2 - 3} ${y + CELL / 2 - 3}h6v6h-6z`; return; }
    d += kind === 2 ? `M${x + 2} ${y + 2}h${CELL - 4}v${CELL - 4}h${4 - CELL}z` : `M${x} ${y}h${CELL}v${CELL}h${-CELL}z`;
  });
  return d;
}

export const capsuleWaffleFacts = { exams: order.length, large: caught.length + silent.length, caught: caught.length, silent: silent.length, alarms: alarm.length };

export const capsuleWaffleAlt =
  `${order.length} squares, one per held-out US capsule exam. ${fine.length + alarm.length} are pale: no large position error, and ${alarm.length} of those carry a dot because the warning flagged them anyway. ${caught.length} are filled orange: a large error the warning flagged. ${silent.length} are orange outlines: a large error with no warning.`;

export function CapsuleWaffle() {
  return (
    <svg className="cap-waffle" viewBox={`-12 -12 ${W + 24} ${H + 24}`} role="img" aria-label={capsuleWaffleAlt}>
      <rect x="-12" y="-12" width={W + 24} height={H + 24} rx="8" className="cap-bg" />
      <path d={cells(0)} className="cap-fine" />
      <path d={cells(1)} className="cap-caught" />
      <path d={cells(4)} className="cap-alarm" />
      <path d={cells(2)} className="cap-silent" />
    </svg>
  );
}

export function CapsuleKey() {
  const f = capsuleWaffleFacts;
  return (
    <ul className="ct-key cap-key" aria-label="How to read the image">
      <li><i className="k-caught" />Filled: a large miss the warning flagged ({f.caught})</li>
      <li><i className="k-silent" />Outline: a large miss with no warning ({f.silent})</li>
      <li><i className="k-alarm" />Dot: flagged, but no large miss ({f.alarms})</li>
      <li><i className="k-fine" />Plain: no large miss, no flag ({f.exams - f.large - f.alarms})</li>
    </ul>
  );
}

export const capsuleLeadSource =
  "Every exam in the locked test, one square each: 321 Rhode Island exams the model had never seen (CC BY 4.0), scored once with the frozen model. A large miss puts a gut-section boundary more than 5% of the recording away from the doctors' labels. No exam images are shown.";
