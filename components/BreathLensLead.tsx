import lead from "@/data/figures/breathlens-lead.json";
import "./breathlens-lead.css";

// One real fingertip recording, minute by minute, written by
// scripts/figures/breathlens_lead.py: the pulse signal itself, then for each
// minute the shipped estimate with its 90% range and the reference rate from
// two people counting breaths on a chest signal.
const W = 1000, H = 640;
const PPG = { top: 24, bottom: 184 };
const RATE = { top: 250, bottom: 600, max: 30 };
const n = lead.minutes.length;
const LEFT = 56;
const x = (s: number) => LEFT + (s / lead.seconds) * (W - LEFT);
const y = (r: number) => RATE.bottom - (Math.min(r, RATE.max) / RATE.max) * (RATE.bottom - RATE.top);
const lo = Math.min(...lead.band.map(b => b[0])), hi = Math.max(...lead.band.map(b => b[1]));
const py = (v: number) => PPG.bottom - ((v - lo) / (hi - lo)) * (PPG.bottom - PPG.top);
const step = (W - LEFT) / lead.band.length;
const band = `M${lead.band.map((b, i) => `${(LEFT + i * step).toFixed(1)},${py(b[1]).toFixed(1)}`).join("L")}` +
  `L${lead.band.map((b, i) => [i, b] as const).reverse().map(([i, b]) => `${(LEFT + i * step).toFixed(1)},${py(b[0]).toFixed(1)}`).join("L")}Z`;
const miss = lead.minutes.findIndex(m => m.held === false);
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export const breathlensLeadAlt =
  `Eight minutes of a real fingertip pulse recording, then for each minute the breathing rate BreathLens gave with its 90% range and the reference rate counted by two people. The reference was inside the range in ${lead.minutes.filter(m => m.held).length} of ${n} minutes; in minute ${miss + 1} the estimate was ${lead.minutes[miss]?.estimate.toFixed(0)} breaths per minute against a reference of ${lead.minutes[miss]?.reference?.toFixed(0)}, outside the range.`;

export function BreathLensLead() {
  const m = lead.minutes[miss];
  return (
    <div className="bl-lead" role="img" aria-label={breathlensLeadAlt}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        {lead.minutes.map((mm, i) => i > 0 && <line key={i} className="bl-grid" x1={x(mm.start)} x2={x(mm.start)} y1={PPG.top - 10} y2={RATE.bottom} />)}
        <path className="bl-ppg" d={band} />
        {[10, 20, 30].map(r => <line key={r} className="bl-tick" x1={0} x2={W} y1={y(r)} y2={y(r)} />)}
        {lead.minutes.map((mm, i) => {
          const cx = x((mm.start + mm.end) / 2);
          return (
            <g key={i} className={mm.held === false ? "bl-min missed" : "bl-min"}>
              <rect x={cx - 30} y={y(mm.high)} width={60} height={y(mm.low) - y(mm.high)} rx={8} />
              <circle cx={cx} cy={y(mm.estimate)} r={9} />
              {mm.reference !== null && <line className="bl-ref" x1={cx - 44} x2={cx + 44} y1={y(mm.reference)} y2={y(mm.reference)} />}
            </g>
          );
        })}
      </svg>
      <p className="bl-label" style={{ left: "1%", top: pct(PPG.top - 22, H) }} aria-hidden="true">Fingertip pulse, 8 minutes</p>
      <p className="bl-label" style={{ left: "1%", top: pct(RATE.top - 52, H) }} aria-hidden="true">Breaths per minute, each minute</p>
      {[10, 20].map(r => <p key={r} className="bl-axis" style={{ left: "1.2%", top: pct(y(r), H) }} aria-hidden="true">{r}</p>)}
      {m && <p className="bl-label miss" style={{ left: pct(x(m.end) + 8, W), top: pct(y(m.low) - 10, H) }} aria-hidden="true">
        Minute {miss + 1}: reference {m.reference?.toFixed(0)}, range {m.low.toFixed(0)} to {m.high.toFixed(0)}. Missed.</p>}
    </div>
  );
}

export function BreathLensKey() {
  return (
    <ul className="ct-key bl-key" aria-label="How to read the image">
      <li><i className="k-range" />Bar: the 90% range BreathLens gave for that minute, dot: its estimate</li>
      <li><i className="k-ref" />Line: the reference, two people counting breaths on a chest signal</li>
    </ul>
  );
}

export const breathlensLeadSource =
  "The first recording of the BIDMC dataset (PhysioNet, ODC-BY 1.0), run through the range the package ships. BIDMC was used while building the method, so this shows how to read it, not a test.";
