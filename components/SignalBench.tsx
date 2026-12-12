"use client";

import { GuideLinks } from "./GuideLinks";
import { useState } from "react";
import styles from "./SignalBench.module.css";

const sourceHz = 4;
const wave = (frequency: number, time: number) =>
  Math.cos(2 * Math.PI * frequency * time);

const heightAt = (frequency: number, time: number) =>
  50 - 39 * wave(frequency, time);

// Coordinates are expressed as a percentage of one second and normalized amplitude.
function trace(frequency: number) {
  return Array.from({ length: 241 }, (_, i) => {
    const time = i / 240;
    return `${i ? "L" : "M"}${(time * 100).toFixed(2)},${heightAt(frequency, time).toFixed(2)}`;
  }).join(" ");
}

const sourceTrace = trace(sourceHz);
const grid = [0, 25, 50, 75, 100].map((x) => `M${x} 0V100`).join(" ");
const timeTicks = Array.from(
  { length: 41 },
  (_, i) => `M${i * 2.5} 100v${i % 10 === 0 ? -4 : -1.8}`,
).join(" ");

export function SignalBench() {
  const [blind, setBlind] = useState(false);
  const [sampleRate, setSampleRate] = useState(5);
  const aliasHz = Math.abs(
    sourceHz - sampleRate * Math.round(sourceHz / sampleRate),
  );
  const observations = Array.from({ length: sampleRate + 1 }, (_, i) => {
    const time = i / sampleRate;
    return { x: time * 100, y: heightAt(sourceHz, time) };
  });
  const explanation =
    aliasHz === 0
      ? "Every sample lands on a crest. A constant signal fits the same points."
      : aliasHz === sourceHz
        ? "The lowest-frequency fit follows all four cycles of the source."
        : `A ${aliasHz} Hz wave passes through every recorded point, just like the 4 Hz source.`;
  const otherRate = sampleRate === 12 ? 5 : 12;

  return (
    <section
      id="instrument"
      className={styles.bench}
      aria-labelledby="sampling-title"
    >
      <div className={styles.inner}>
        <div className={styles.intro}>
          <p className={styles.overline}>Sampling experiment</p>
          <h2 id="sampling-title">
            Four cycles
            <br />
            or one?
          </h2>
          <p>
            A 4 Hz cosine starts at its crest. Take evenly spaced samples and see how a slower wave can leave the same measurements.
          </p>
        </div>

        <figure
          className={styles.plate}
          data-blind={blind}
          aria-labelledby="trace-title"
        >
          <div className={styles.exposure}>
            <button
              aria-pressed={blind}
              type="button"
              onClick={() => setBlind(!blind)}
            >
              {blind ? "Reveal the waves" : "Show samples alone"}
            </button>
          </div>
          <div className={styles.legend} id="trace-title">
            <span>
              <i className={styles.sourceKey} />4 Hz source
            </span>
            <span>
              <i className={styles.pointKey} />
              Samples
            </span>
            <span>
              <i className={styles.fitKey} />
              Lowest-frequency fit
            </span>
          </div>
          <div className={styles.plot}>
            <div className={styles.plotArea}>
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                focusable="false"
                role="img"
                aria-label={`One second of a synthetic cosine, sampled ${sampleRate} times per second. ${explanation}`}
              >
                <g className={styles.grid}>
                  <path d={grid} />
                  <path d="M0 11H100M0 89H100" strokeDasharray="1 5" />
                  <path d="M0 50H100" />
                </g>
                <path className={styles.ruler} d={timeTicks} />
                <path className={styles.source} d={sourceTrace} />
                <path className={styles.fit} d={trace(aliasHz)} />
              </svg>
              {/* Screen-space circles avoid stretched zero-length SVG line caps
                  in affected Safari releases (WebKit bug 249265). */}
              <div className={styles.points} aria-hidden="true">
                {observations.map(({ x, y }, index) => (
                  <span key={index} style={{ left: `${x}%`, top: `${y}%` }} />
                ))}
              </div>
            </div>
          </div>
          <div className={styles.axis} aria-hidden="true">
            <span>0 s</span>
            <span>0.25</span>
            <span>0.50</span>
            <span>0.75</span>
            <span>1 s</span>
          </div>
          <figcaption>
            One second of a synthetic signal. Each dot is one observation. The
            last dot also begins the next second.{" "}
            {blind &&
              "Both curves have been hidden. The dots alone do not identify the source frequency."}
          </figcaption>
        </figure>

        <noscript>
          <style>{`#instrument input, #instrument button, #instrument .${styles.endpoints} { display: none }`}</style>
          <p>
            This figure shows five samples per second. Enable JavaScript to tune
            the sampling rate.
          </p>
        </noscript>
        <div className={styles.tuning}>
          <div className={styles.control}>
            <label htmlFor="sample-rate">
              Sampling rate{" "}
              <b>
                {sampleRate}
                <small> / s</small>
              </b>
            </label>
            <input
              id="sample-rate"
              type="range"
              min={3}
              max={16}
              step={1}
              value={sampleRate}
              aria-valuetext={`${sampleRate} samples per second`}
              onChange={(event) =>
                setSampleRate(Number(event.currentTarget.value))
              }
            />
            <div className={styles.endpoints} aria-hidden="true">
              <span>3 / s</span>
              <span>16 / s</span>
            </div>
          </div>
          <div className={styles.result}>
            <p aria-live="polite" aria-atomic="true">
              <strong>{aliasHz} Hz</strong>
              <span>{explanation}</span>
            </p>
            <button type="button" onClick={() => setSampleRate(otherRate)}>
              Compare at {otherRate} samples/s
            </button>
          </div>
        </div>

        <details className={styles.notes} id="sampling-notes">
          <summary>Why the traces agree</summary>
          <p>
            At a sampling rate of 5 per second, the 4 Hz source advances four
            fifths of a turn between observations. A 1 Hz cosine running
            backwards reaches the same positions, and reversing time leaves a
            cosine unchanged. This ambiguity is called aliasing. Here the lowest
            matching frequency is the distance from 4 Hz to the nearest integer
            multiple of the sampling rate. The comparison assumes evenly spaced
            samples of a cosine starting at its crest.
          </p>
        </details>
        <GuideLinks anchors={["sampling.overview", "sampling.aliasing", "sampling.methods"]} label="Explore signal sampling with Ask Kush" />
      </div>
    </section>
  );
}
