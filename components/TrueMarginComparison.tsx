import { readFileSync } from "node:fs";
import { join } from "node:path";
import type retainedValues from "@/data/truemargin-publication.json";
import "./truemargin-comparison.css";

// Parse the retained decimal values directly for the exact-value table.
const values: typeof retainedValues = JSON.parse(readFileSync(join(process.cwd(), "data", "truemargin-publication.json"), "utf8"));

const ticks = [-1, -0.5, 0, 0.5, 1];
const position = (correlation: number) => `${(correlation + 1) * 50}%`;

function median(series: number[]) {
  const sorted = [...series].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return (sorted[middle - 1] + sorted[middle]) / 2;
}

export function TrueMarginComparison() {
  return (
    <figure className="tm-comparison" aria-labelledby="paired-heading">
      <header>
        <p className="tm-kicker">Controlled registration study</p>
        <h2 id="paired-heading">Which signal tracks known spatial error?</h2>
        <p>Each row pairs two measurements from the same anatomy.</p>
      </header>
      <div className="tm-keys">
        <div><span><i className="spread-mark" />Registration spread</span><b>{median(values.anatomy_spread).toFixed(4)}</b></div>
        <div><span><i className="ice-mark" />Inverse-consistency error</span><b>{median(values.anatomy_ice).toFixed(4)}</b></div>
      </div>
      <p className="tm-stat-label">Median anatomy-level Spearman correlation</p>
      <div className="tm-plot" role="img" aria-label="Ten paired anatomy medians on a correlation scale from minus one to one. Both methods show a range of associations. Exact paired values follow the figure.">
        <div className="tm-row tm-colnames"><span>Anatomy</span><span>Correlation with known error</span></div>
        {values.anatomy_ids.map((id, i) => {
          const spread = position(values.anatomy_spread[i]);
          const ice = position(values.anatomy_ice[i]);
          return <div key={id} className="tm-row"><span>{String(i+1).padStart(2,"0")}</span>
            <svg aria-hidden="true" focusable="false" data-anatomy={id}>
              {ticks.map(t => <line key={t} className={t === 0 ? "tm-zero" : "tm-grid"} x1={position(t)} x2={position(t)} y1="0" y2="100%" />)}
              <line className="tm-pair" x1={spread} x2={ice} y1="40%" y2="66%" />
              <circle className="spread-mark" cx={spread} cy="40%" r="3.8"/>
              <rect className="ice-mark" x={ice} y="66%" width="7" height="7" transform="translate(-3.5 -3.5)"/>
            </svg>
          </div>;
        })}
        <div className="tm-row"><span/><div className="tm-ticks">{ticks.map(t=><span key={t} style={{left:position(t)}}>{String(t).replace("-","−")}</span>)}</div></div>
      </div>
      <figcaption>Spearman correlation measures rank association. A value of +1 means two rankings agree perfectly. It does not measure percent accuracy.</figcaption>
      <p className="tm-limit">30 controlled cases across 10 anatomies. Valid-case counts vary. The paired difference interval (−0.0903 to +0.0736) includes zero. External landmark evaluation is unfinished.</p>
      <details><summary>Exact paired values and source</summary>
        <p>Rows follow the retained anatomy order. Each pair belongs to one anatomy.</p>
        <table><caption>Anatomy-level medians</caption><thead><tr><th>Anatomy</th><th>Spread</th><th>Inverse consistency</th></tr></thead>
        <tbody>{values.anatomy_ids.map((id,i)=><tr key={id}><th scope="row">{id}</th><td>{values.anatomy_spread[i]}</td><td>{values.anatomy_ice[i]}</td></tr>)}</tbody></table>
        <a href="https://github.com/Kushrishi/truemargin/blob/main/results/m5/m5_anatomy_comparator_table.csv">Source table and valid-case counts</a>
      </details>
    </figure>
  );
}
