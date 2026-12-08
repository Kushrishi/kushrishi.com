"use client";

import { useState } from "react";

// Selected rows of the retained Banking77 report. The labels are saved predictions.
const cases = [
  { type: "Correction", text: "Will this card work at any ATM?", expected: "atm_support", baseline: "card_acceptance", candidate: "atm_support" },
  { type: "New error", text: "Do you charge extra for duplicate cards?", expected: "getting_spare_card", baseline: "getting_spare_card", candidate: "order_physical_card" },
] as const;

export function PredictionExhibit() {
  const [index, setIndex] = useState(0);
  const row = cases[index];
  return (
    <figure className="prediction-exhibit" aria-label="Inspect changed predictions">
      <div className="prediction-copy">
        <div className="prediction-tools" role="group" aria-label="Choose saved case">
          {cases.map((entry, i) => <button type="button" key={entry.type} aria-pressed={i === index} onClick={() => setIndex(i)}>{entry.type}</button>)}
        </div>
        <div className="prediction-text" aria-live="polite">
          <blockquote>“{row.text}”</blockquote>
          <p>Expected intent <strong>{row.expected}</strong></p>
        </div>
      </div>
      <div className="prediction-outputs">
        <p className="figure-kicker">Saved classifier outputs</p>
        <dl>{(["baseline", "candidate"] as const).map(release =>
          <div key={release}><dt>{release === "baseline" ? "Baseline" : "Candidate"}</dt>
            <dd><strong>{row[release]}</strong><span>{row[release] === row.expected ? "Matches expected intent" : "Different from expected intent"}</span></dd>
          </div>
        )}</dl>
      </div>
      <figcaption>Switch between a correction and a new error. Across 1,969 cases, three corrections offset three regressions, and two other predictions moved between wrong labels. Overall accuracy stayed the same. <a href="/examples/mrf/report.html">Inspect the full report</a> · Banking77 text by PolyAI, Casanueva et al. <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</figcaption>
    </figure>
  );
}
