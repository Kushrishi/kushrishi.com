"use client";
import { useState } from "react";
import { displacement, extent, initialOffset, project } from "./alignment";
import styles from "./AlignmentInstrument.module.css";
const origin = project(0.12, 0, 0.36);
export function AlignmentInstrument() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(initialOffset);
  const [dx, dy] = displacement(value);
  const printed = value.toFixed(2);
  return (
    <details className="alignment-extra ob-container" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Explore spatial alignment</summary>
      <noscript><p>Two synthetic contour fields are offset by +0.42 model units. <a href="/precision/alignment-preview.svg">Open the static alignment illustration</a>.</p></noscript>
      {open && <figure className={styles.instrument} aria-labelledby="field-title">
      <div className={styles.art}>
        <div className={styles.annotation}>
          <h2 id="field-title">Spatial alignment</h2>
          <span>Synthetic contour field</span>
        </div>
        <svg
          viewBox="0 0 680 410"
          role="img"
          aria-label={
            "A fixed blue reference and a mint copy translated " +
            printed +
            " synthetic units along the x axis."
          }
        >
          <image href="/precision/plate.svg" width="680" height="410" />
          <g stroke="#8bbbe5" strokeDasharray="4 1.5" opacity=".87">
            <use href="/precision/field.svg#contours" />
          </g>
          <g
            data-field="displaced"
            transform={`translate(${dx} ${dy})`}
            stroke="#b7f3d4"
          >
            <use href="/precision/field.svg#contours" />
          </g>
          <line
            data-field="vector"
            x1={origin[0]}
            y1={origin[1]}
            x2={origin[0] + dx}
            y2={origin[1] + dy}
            stroke="#fff0cb"
            strokeDasharray="4 3"
            strokeWidth="1.7"
          />
          <circle cx={origin[0]} cy={origin[1]} r="3" fill="#add4fe" />
          <circle
            cx={origin[0] + dx}
            cy={origin[1] + dy}
            r="3.2"
            fill="#d8f5d7"
          />
        </svg>
      </div>
      <figcaption className={styles.console}>
        <div className={styles.reading}>
          <span>Translation</span>
          <strong data-offset-value>
            {printed} <small>u</small>
          </strong>
        </div>
        <div className={styles.adjust}>
          <label htmlFor="field-offset">Adjust offset</label>
          <input
            id="field-offset"
            type="range"
            min={-extent}
            max={extent}
            step=".01"
            value={value}
            aria-valuetext={printed + " synthetic units"}
            onChange={(e) => setValue(Number(e.target.value))}
          />
        </div>
        <div className={styles.commands}>
          <button type="button" onClick={() => setValue(0)}>
            Align
          </button>
          <button type="button" onClick={() => setValue(initialOffset)}>
            Reset
          </button>
        </div>
        <div className={styles.legend}>
          <span>Reference</span>
          <span>Displaced</span>
        </div>
        <p className={styles.explanation}>Whether comparing aerial images or medical scans, alignment places corresponding structures in a common coordinate system. Here two identical synthetic contour fields differ only by a translation. Slide one until they coincide. <a href="#truemargin">Can agreement hide error?</a></p>
      </figcaption>
      </figure>}
    </details>
  );
}
