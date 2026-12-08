"use client";

import { useState } from "react";
import type records from "@/data/registration.json";

const names = { ice: "Inverse-consistency error", residual: "Image residual", jacobian: "Jacobian deviation" };
type Comparator = keyof typeof names;
const x = (rho: number) => 22 + ((rho + 1) / 2) * 656;
const ticks = [-1, -.5, 0, .5, 1];

export function EvidenceExplorer({ rows }: { rows: typeof records }) {
  const [comparator, setComparator] = useState<Comparator>("ice");
  const [selected, setSelected] = useState(5);
  const row = rows[selected];
  const top = 28, bottom = 180;
  function path(spread: number, other: number) {
    return `M ${x(spread)} ${top} C ${x(spread)} 105, ${x(other)} 103, ${x(other)} ${bottom}`;
  }

  return (
    <figure className="registration-exhibit" id="registration-exhibit" aria-labelledby="registration-question">
      <div className="registration-intro">
        <p className="figure-kicker">Measured associations · 10 anatomies</p>
        <h2 id="registration-question">When does agreement <br /><i>hide error?</i></h2>
        <label>Inspect anatomy
          <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
            {rows.map((item, index) => <option value={index} key={item.id}>{item.id}</option>)}
          </select>
        </label>
        <fieldset className="registration-comparators">
          <legend>Compare ensemble spread with</legend>
          {Object.entries(names).map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="registration-comparator"
                value={value}
                checked={comparator === value}
                onChange={() => setComparator(value as Comparator)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="registration-graph">
        <p>Ensemble spread</p>
        <div className="rho-axis" aria-hidden="true">{ticks.map(t => <span key={t} style={{ left: `${x(t) / 700 * 100}%` }}>{String(t).replace("-", "−")}</span>)}</div>
        <div className="rho-plot">
          <svg viewBox="0 0 700 205" preserveAspectRatio="none" role="img"
            aria-label={'Each line joins measurements for one anatomy. For ' + row.id + ', spread is ' + row.spread.toFixed(4) + ' and ' + names[comparator] + ' is ' + row[comparator].toFixed(4) + '.'}>
            {ticks.map(tick => <line key={tick} x1={x(tick)} x2={x(tick)} y1={top} y2={bottom} className="rho-grid" />)}
            <line x1="22" x2="678" y1={top} y2={top} className="rho-rail" />
            <line x1="22" x2="678" y1={bottom} y2={bottom} className="rho-rail" />
            {rows.map(r => <path className="rho-other" key={r.id} d={path(r.spread, r[comparator])} />)}
            <path className="rho-active" d={path(row.spread, row[comparator])} />
          </svg>
          <div className="rho-markers" aria-hidden="true">
            <span className="rho-dot" style={{ left: `${x(row.spread) / 700 * 100}%`, top: `${top / 205 * 100}%` }} />
            <span className="rho-square" style={{ left: `${x(row[comparator]) / 700 * 100}%`, top: `${bottom / 205 * 100}%` }} />
          </div>
        </div>
        <div className="rho-axis" aria-hidden="true">{ticks.map(t => <span key={t} style={{ left: `${x(t) / 700 * 100}%` }}>{String(t).replace("-", "−")}</span>)}</div>
        <p>{names[comparator]}</p>
        <div className="rho-reading" aria-live="polite">
          <span><b>{row.spread.toFixed(3)}</b> Spread</span><span className="rho-arrow" aria-hidden="true">↔</span>
          <span><b>{row[comparator].toFixed(3)}</b> {names[comparator]}</span>
          <p>{Math.max(Math.abs(row.spread), Math.abs(row[comparator])) < .2
            ? "For this anatomy, both signals have little rank association with known error."
            : "Each value measures how well the signal ranks locations by known error within this anatomy."}</p>
        </div>
      </div>
      <figcaption>Each line connects two measurements on the same anatomy. The upper and lower scales both run from −1 to +1. Values near +1 indicate stronger agreement in rank with known error. <a href="https://github.com/Kushrishi/truemargin/blob/main/results/m5/m5_anatomy_comparator_table.csv">Source CSV</a></figcaption>
      <details className="registration-source"><summary>Data and provenance</summary>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Anatomy correlation values"><table>
          <caption>Retained anatomy-level median Spearman correlations</caption>
          <thead><tr><th scope="col">Anatomy</th><th scope="col">Spread</th><th scope="col">Inverse consistency</th><th scope="col">Residual</th><th scope="col">Jacobian</th></tr></thead>
          <tbody>{rows.map(item => <tr key={item.id}><th scope="row">{item.id}</th>
            {[item.spread, item.ice, item.residual, item.jacobian].map((v,i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
        </table></div>
        <p>Valid-case counts vary by comparator. The source records the counts and failures.</p>
      </details>
    </figure>
  );
}
