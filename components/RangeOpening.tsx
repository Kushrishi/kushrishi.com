"use client";

import { useMemo, useState, type ReactNode, type PointerEvent } from "react";
import { layouts, locate, traverse, type Point } from "./ranging";
import styles from "./RangeOpening.module.css";

function coord(point: Point) {
  return `${(point.x * 10).toFixed(2)},${(point.y * 10).toFixed(2)}`;
}
const knownTrack = traverse.map(coord).join(" ");

export function RangeOpening({ children }: { children: ReactNode }) {
  const [configuration, setConfiguration] = useState<keyof typeof layouts>("spread");
  const [bias, setBias] = useState(4);
  const [sample, setSample] = useState(12);
  const stations = layouts[configuration];
  const fixes = useMemo(() => traverse.map(point => locate(stations, bias, point)), [stations, bias]);
  const { estimate, error, ranges } = fixes[sample];
  const estimatedTrack = fixes.map(fix => coord(fix.estimate)).join(" ");
  const known = traverse[sample];
  function selectOnMap(event: PointerEvent<SVGSVGElement>) {
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    setSample(Math.max(0, Math.min(traverse.length - 1, Math.round((point.x / 10 - traverse[0].x) / 2))));
  }

  return (
    <section className={styles.opening} aria-labelledby="home-title">
      <figure id="range-study" className={styles.instrument}>
        <div className={styles.plate}>
          {children}
          <header className={styles.identity}>
            <h1 id="home-title">Kush <i>Rishi</i></h1>
            <p>GNSS Analyst at Xona Space Systems</p>
            <a className={styles.research} href="#work">Independent research &amp; software <span aria-hidden="true">↓</span></a>
          </header>
          <svg className={styles.chart} viewBox="0 0 1000 608" role="img"
            aria-label={`Three range circles at fix ${sample + 1}. Estimated position is ${error.toFixed(1)} metres from the known point.`}
            aria-describedby="range-caption"
            onPointerDown={event => { if (event.button === 0) { event.currentTarget.setPointerCapture(event.pointerId); selectOnMap(event); } }}
            onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) selectOnMap(event); }}>
            <g className={styles.lines}>
              {stations.map((station, i) => (
                <circle key={i} cx={station.x * 10} cy={station.y * 10}
                  className={i === 0 ? styles.activeRing : styles.ring} r={ranges[i] * 10} />
              ))}
              <polyline points={knownTrack} className={styles.referenceLine} />
              <polyline points={estimatedTrack} className={styles.estimateLine} />
              {traverse.map((p,i) => i % 3 === 0 && <circle key={i} cx={p.x*10} cy={p.y*10} r="2.9" fill="#f9f5dd" />)}
              <line x1={known.x*10} y1={known.y*10} x2={estimate.x*10} y2={estimate.y*10} stroke="#ffd285" strokeWidth="3"/>
              <g transform={`translate(${coord(known)})`}><path d="M-10 0H10M0 -10V10" className={styles.cross}/></g>
              <g transform={`translate(${coord(estimate)})`}><circle r="8" className={styles.fix}/></g>
              {stations.map((station, i) => (
                <g key={i} transform={`translate(${coord(station)})`}>
                  <path d="M0 -7 7 6H-7Z" className={styles.beacon} />
                  <text x="11" y="-8">{String.fromCharCode(65 + i)}</text>
                </g>
              ))}
            </g>
          </svg>
          <div className={styles.readings}>
            <div className={styles.legend}><span>Known track</span><span>Estimated track</span></div>
            <div className={styles.folio}><span>Fix {String(sample+1).padStart(2,"0")} / 25</span><output aria-live="polite">{error.toFixed(1)} <small>m</small></output><span>Position error</span></div>
          </div>
        </div>
        <figcaption className={styles.controls}>
          <div id="range-caption" className={styles.mapLabel}>Fictional coast · planar model <span>Tap or drag along the track</span></div>
          <div className={styles.intro}><h2>Coastal <i>position&shy;ing.</i></h2><p>Three stations measure the distance to a moving point. Change one range to see how far the estimated position moves.</p></div>
          <div className={styles.parameters}>
            <label htmlFor="range-position">Track position <output htmlFor="range-position">{sample + 1} / 25</output></label>
            <input id="range-position" type="range" aria-valuetext={`Fix ${sample + 1} of ${traverse.length}`} min="0" max="24" value={sample} onChange={event=>setSample(+event.target.value)} />
            <label htmlFor="range-bias">Station A range offset <output htmlFor="range-bias">{bias > 0 ? "+" : ""}{bias} m</output></label>
            <input id="range-bias" type="range" aria-valuetext={`${bias} metres`} min="-6" max="6" value={bias} onChange={event=>setBias(+event.target.value)} />
          </div>
          <div className={styles.geometry}><fieldset><legend>Station geometry</legend>
            {(["spread","clustered"] as const).map(v=><button type="button" key={v} aria-pressed={configuration===v} onClick={()=>setConfiguration(v)}>{v==="spread"?"Spread":"Clustered"}</button>)}
          </fieldset></div>
        </figcaption>
        <details className={styles.explain}><summary>How the fix works</summary>
          <p>Each circle shows a measured distance from one station. The orange line connects 25 positions fitted separately by nonlinear least squares. Moving the track-position control selects a fix; it does not extend the line.</p>
          <p>With biased ranges, especially when the stations are clustered, the solver can settle on different local solutions at neighbouring points. That can create a sharp bend in the line. The short connector shows the selected position’s error. Set the offset to zero and the tracks coincide.</p>
          <p>The terrain is an illustration. Only the overlaid stations, tracks and circles share model coordinates. Distances are planar metres. A GNSS solution would also account for satellite motion and clock errors.</p>
        </details>
      </figure>
      <div className={styles.directory}><p>My projects ask how far a measurement can be trusted, in medical images, breathing signals and positions. I’m seeking a thesis-based MSc in biomedical engineering starting September 2027.</p><div><a href="#work">Selected work <span aria-hidden="true">↓</span></a><a href="/cv">Academic CV</a></div></div>
    </section>
  );
}
