"use client";

import { GuideLinks } from "./GuideLinks";
import { useState } from "react";
import { correlation, initialDelay, length, peak, received, replica, scores } from "./code-correlation";
import { useLinkedDisclosure } from "./useLinkedDisclosure";
import styles from "./CodeAcquisition.module.css";

export function CodeAcquisition() {
  const disclosure = useLinkedDisclosure();
  const [delay, setDelay] = useState(initialDelay);
  const local = replica(delay);
  const score = correlation(delay);
  const matched = local.filter((chip, i) => chip === received[i]).length;
  const x = (i: number) => 44 + (i / (length - 1)) * 308;
  const y = (value: number) => 76 - value * 52;

  return (
    <details ref={disclosure} id="code-correlation" className="alignment-extra ob-container">
      <summary>How a receiver finds a signal</summary>
      <section className={styles.exhibit} aria-labelledby="acquisition-title">
        <div className={styles.intro}>
          <p className="ob-label">GNSS · Code correlation</p>
          <h2 id="acquisition-title">Find the <i>match.</i></h2>
          <p>GNSS receivers estimate the delay of a known ranging code by correlation. Shift the local replica until the two sequences agree.</p>
        </div>
        <figure className={styles.plate}>
          <div className={styles.chips} aria-hidden="true">
            <span>Received</span>
            <div>{received.map((chip, i) => <b key={i} data-sign={chip}>{chip === 1 ? "+" : "−"}</b>)}</div>
            <span>Local replica</span>
            <div>{local.map((chip, i) => <b key={i} data-sign={chip} data-match={chip === received[i]}>{chip === 1 ? "+" : "−"}</b>)}</div>
          </div>
          <svg className={styles.plot} viewBox="0 0 374 154" role="img" aria-label={`Normalized circular correlation over all ${length} code delays. Selected delay ${delay}, correlation ${score.toFixed(2)}. Peak at delay ${peak}.`}>
            <g className={styles.axes}>
              {[-1, 0, 1].map(value => <g key={value}><line x1="44" x2="352" y1={y(value)} y2={y(value)} /><text x="34" y={y(value) + 4} textAnchor="end">{value > 0 ? "+1" : value}</text></g>)}
              {[0, 5, 10, length - 1].map(i => <text key={i} x={x(i)} y="143" textAnchor="middle">{i}</text>)}
            </g>
            <line className={styles.selected} x1={x(delay)} x2={x(delay)} y1="16" y2="128" />
            {scores.map((value, i) => <g key={i} className={i === delay ? styles.active : styles.mark}>
              <line x1={x(i)} x2={x(i)} y1={y(0)} y2={y(value)} />
              <circle cx={x(i)} cy={y(value)} r={i === delay ? 4 : 2.5} />
            </g>)}
          </svg>
          <figcaption>Correlation versus trial delay (chips). Each chip is one element of the short synthetic code.</figcaption>
          <div className={styles.controls}>
            <div>
              <label htmlFor="code-delay">Trial delay <strong>{delay} chips</strong></label>
              <input id="code-delay" type="range" min={0} max={length - 1} step={1} value={delay} aria-valuetext={`${delay} chips`} onChange={event => setDelay(Number(event.currentTarget.value))} />
            </div>
            <button type="button" onClick={() => setDelay(peak)}>Find peak</button>
          </div>
          <p className={styles.readout} aria-live="polite" aria-atomic="true"><strong>{score.toFixed(2)}</strong><span>Normalized correlation · {matched}/{length} chips agree</span></p>
          <p className={styles.note}>This noise-free example uses a short teaching code, not a transmitted satellite code. Real acquisition also searches Doppler frequency; tracking then refines synchronization. <a href="https://gssc.esa.int/navipedia/index.php/Generic_Receiver_Description">Receiver principles</a>.</p>
        </figure>
      </section>
      <GuideLinks anchors={["code-correlation.overview", "code-correlation.peak"]} />
      <noscript><style>{`.${styles.controls}{display:none}`}</style></noscript>
    </details>
  );
}
