"use client";

import Image from "next/image";
import { useState } from "react";

// Coordinates rounded as displayed in the simulator's retained localization panel.
const truth = [8, 14] as const;
const positions = [
  { label: "Measurement", x: 8.31, y: 13.87 },
  { label: "Range estimate", x: 8.10, y: 13.96 },
  { label: "Kalman estimate", x: 8.57, y: 14.43 },
] as const;
const px = (x: number) => 100 + (x - truth[0]) * 122;
const py = (y: number) => 100 - (y - truth[1]) * 122;

export function PositionExhibit() {
  const [index, setIndex] = useState(0);
  const point = positions[index];
  return (
    <figure className="position-exhibit">
      <a className="position-map" href="/projects/asl-v1-current.webp" aria-label="Open the complete simulator capture">
        <span className="terrain-frame"><Image alt="Captured A-star route across the weighted terrain, from the start to the goal."
          src="/projects/asl-v1-current.webp" width={1280} height={900} loading="eager" unoptimized /></span>
      </a>
      <div className="position-inspector">
        <p className="figure-kicker">One simulated fix</p>
        <h2>Where is <br /><i>the vehicle?</i></h2>
        <svg viewBox="0 0 220 180" role="img" aria-label={'Offset of ' + point.label + ' from simulated truth at 8, 14. Coordinates are listed below.'}>
          <path d="M24 100H212M100 19V165" className="fix-axis" />
          <circle r="61" cx="100" cy="100" className="fix-ring" />
          {positions.map(item => <circle key={item.label} cx={px(item.x)} cy={py(item.y)} r="3.5" className="fix-other" />)}
          <line x1="100" y1="100" x2={px(point.x)} y2={py(point.y)} className="fix-vector" />
          <path d="m100 94 6 6-6 6-6-6Z" className="fix-truth" />
          <circle r="5" cx={px(point.x)} cy={py(point.y)} className="fix-measured" />
        </svg>
        <label>Position source<select value={index} onChange={e => setIndex(Number(e.target.value))}>
          {positions.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
        </select></label>
        <p className="fix-reading" aria-live="polite"><b>{point.x.toFixed(2)}, {point.y.toFixed(2)}</b>Simulated truth · 8.00, 14.00</p>
      </div>
      <figcaption>The map shows the simulated route. The measurement includes simulated noise. The diamond marks the true position. The dotted ring is half a grid unit from it. The plot uses the rounded positions displayed in this run. <a href="/projects/asl-localization-current.webp">Original position readout</a> · <a href="/projects/asl-v1-current.webp">Full map</a></figcaption>
    </figure>
  );
}
