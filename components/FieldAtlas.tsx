"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { FieldAtlasArt, type Plate } from "./FieldAtlasArt";
import styles from "./FieldAtlas.module.css";

import { atlasProjects, atlasProjectIds } from "./atlas/projects";

type Detail = { name: string; x: number; y: number; note: string };
type Specimen = {
  id: Plate;
  name: string;
  topic: string;
  href: string;
  link: string;
  source: string;
  alt: string;
  details: [Detail, Detail];
};
const specimens: Specimen[] = [
  {
    id: "capsule",
    name: atlasProjects.capsule.title,
    topic: "Image review",
    href: atlasProjects.capsule.href,
    link: "Open Capsule Review",
    source: "Released software · generated demonstration",
    alt: "Two captures from the reopened application show generated frame eight and its saved review note.",
    details: [
      {
        name: "Frame 8",
        x: 230,
        y: 203,
        note: "The reviewer bookmarked frame 8 in a sequence of 24 generated images.",
      },
      {
        name: "Saved note",
        x: 571,
        y: 217,
        note: "After reopening the portable project, the note still points to the circle in frame 8.",
      },
    ],
  },
  {
    id: "truemargin",
    name: atlasProjects.truemargin.title,
    topic: "Spatial measurement",
    href: atlasProjects.truemargin.href,
    link: "Read TrueMargin",
    source: "Measured correlations · ten controlled anatomies",
    alt: "Each line connects one anatomy’s registration-spread and inverse-consistency correlations with known spatial error.",
    details: [
      {
        name: "Agreement",
        x: 555,
        y: 123,
        note: "For anatomy aaa0053, both registration spread (0.890) and inverse consistency (0.917) tracked the known error closely.",
      },
      {
        name: "Exception",
        x: 555,
        y: 326,
        note: "For anatomy aaa0069, both associations were weak. Spread was 0.033 and inverse consistency was −0.098.",
      },
    ],
  },
  {
    id: "mrf",
    name: atlasProjects.mrf.title,
    topic: "Classifier evaluation",
    href: atlasProjects.mrf.href,
    link: "Open Prediction Diff",
    source: "Saved classifier predictions · Banking77",
    alt: "A capture of the released comparison tool shows eight changed predictions, with the expected, baseline and candidate labels side by side.",
    details: [
      {
        name: "Case text",
        x: 125,
        y: 194,
        note: "The first changed case asks whether a card will work at any ATM.",
      },
      {
        name: "Prediction",
        x: 560,
        y: 170,
        note: "The candidate corrected card_acceptance to atm_support. Across the sample, three corrections were offset by three new errors.",
      },
    ],
  },
  {
    id: "autonomy",
    name: atlasProjects.spatial.title,
    topic: "Navigation",
    href: atlasProjects.spatial.href,
    link: "Open Navigation & Replay",
    source: "Browser simulator · weighted terrain",
    alt: "Two crops of the same simulator capture show a weighted A-star route and its numerical position estimates.",
    details: [
      {
        name: "Route",
        x: 367,
        y: 249,
        note: "The highlighted path crosses terrain with different movement costs. Its destination is marked E.",
      },
      {
        name: "Position",
        x: 585,
        y: 91,
        note: "The simulated position is (8.00, 14.00). The noisy measurement is (8.31, 13.87).",
      },
    ],
  },
];

// Future entries without a scientific plate still have a conventional link in the work index.
const linkedStudies = atlasProjectIds.filter(id => !specimens.some(study => study.href === atlasProjects[id].href));

const plateWidth = 760;
const plateHeight = 430;
const lensRadius = 66;
const bound = (v: number, limit: number) => Math.max(2, Math.min(limit - 2, v));

function MagnifierIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="10.5"
        cy="10.5"
        r="5.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="m15 15 5 5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function PlateViewer({ specimen }: { specimen: Specimen }) {
  const { details } = specimen;
  const [detail, setDetail] = useState(0);
  const [point, setPoint] = useState({ x: details[0].x, y: details[0].y });
  const [ready, setReady] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const serial = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const art = serial + "-slide",
    aperture = serial + "-aperture",
    rim = serial + "-rim";
  const chosen = details[detail];
  const atDetail =
    Math.abs(chosen.x - point.x) < 1 && Math.abs(chosen.y - point.y) < 1;

  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setReady(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "120px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function selectDetail(index: number) {
    setDetail(index);
    setPoint({ x: details[index].x, y: details[index].y });
  }
  function positionAt(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setPoint({
      x: bound(
        ((event.clientX - rect.left) * plateWidth) / rect.width,
        plateWidth,
      ),
      y: bound(
        ((event.clientY - rect.top) * plateHeight) / rect.height,
        plateHeight,
      ),
    });
  }
  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 30 : 10;
    let { x, y } = point;
    switch (event.key) {
      case "ArrowUp":
        y -= step;
        break;
      case "ArrowDown":
        y += step;
        break;
      case "ArrowLeft":
        x -= step;
        break;
      case "ArrowRight":
        x += step;
        break;
      case "Home":
        x = chosen.x;
        y = chosen.y;
        break;
      default:
        return;
    }
    event.preventDefault();
    setPoint({ x: bound(x, plateWidth), y: bound(y, plateHeight) });
  }

  return (
    <figure
      className={styles.viewer}
      aria-label={specimen.name + " specimen"}
      data-specimen={specimen.id}
    >
      <div
        className={styles.stage}
        role="group"
        tabIndex={0}
        onKeyDown={handleKeys}
        aria-label={`${specimen.name} magnifier. Use the arrow keys to move or Home to return to the selected detail.`}
      >
        <svg
          ref={svg}
          viewBox="0 0 760 430"
          role="img"
          aria-label={specimen.alt}
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary) return;
            drag.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
            positionAt(event);
          }}
          onPointerMove={(event) => {
            if (drag.current === event.pointerId) positionAt(event);
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
        >
          <defs>
            <g id={art}>
              <rect
                width={plateWidth}
                height={plateHeight}
                className={styles.ground}
              />
              <FieldAtlasArt plate={specimen.id} loadImages={ready} />
            </g>
            <clipPath id={aperture}>
              <circle cx={point.x} cy={point.y} r={lensRadius - 5} />
            </clipPath>
            <linearGradient
              id={rim}
              x1="0"
              y1="0"
              x2="1"
              y2="1"
              gradientUnits="objectBoundingBox"
            >
              <stop stopColor="#f7e8c7" />
              <stop offset=".19" stopColor="#ab956b" />
              <stop offset=".40" stopColor="#504c46" />
              <stop offset=".62" stopColor="#e2d6b1" />
              <stop offset=".81" stopColor="#9a8c70" />
              <stop offset="1" stopColor="#5b564b" />
            </linearGradient>
          </defs>
          <use href={`#${art}`} />
          <g aria-hidden="true">
            <circle
              cx={point.x + 3}
              cy={point.y + 6}
              r={lensRadius + 2}
              fill="#071a1c"
              opacity=".28"
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={lensRadius + 1}
              fill="#302d25"
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={lensRadius - 1}
              fill={`url(#${rim})`}
            />
            <g clipPath={`url(#${aperture})`}>
              <use
                href={`#${art}`}
                transform={`translate(${point.x} ${point.y}) scale(2.2) translate(${-point.x} ${-point.y})`}
              />
            </g>
            <circle
              cx={point.x}
              cy={point.y}
              r={lensRadius - 5}
              stroke="#d7cbaa"
              strokeWidth="1.2"
              fill="none"
            />
          </g>
        </svg>
      </div>
      <div className={styles.bar}>
        <span>Move the loupe or choose a detail</span>
        <div role="group" aria-label="Loupe details">
          {details.map((item, index) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={atDetail && index === detail}
              onClick={() => selectDetail(index)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
      <figcaption
        className={styles.caption}
        aria-live="polite"
        aria-atomic="true"
      >
        <p>{atDetail ? chosen.note : specimen.alt}</p>
        <span>
          {specimen.source}
          {specimen.id === "mrf" && (
            <>
              {" "}
              · PolyAI, Casanueva et al. ·{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/">
                CC BY 4.0
              </a>{" "}
              · <a href="/examples/mrf/README.md">Source</a>
            </>
          )}
        </span>
      </figcaption>
    </figure>
  );
}

export function FieldAtlas() {
  const [selected, setSelected] = useState(0);
  const current = specimens[selected];
  useEffect(() => {
    const followHash = () => {
      const index = specimens.findIndex(
        (s) => s.id === window.location.hash.slice(1),
      );
      if (index >= 0) setSelected(index);
    };
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, []);

  function entry(specimen: Specimen, index: number) {
    return (
      <>
        <a className={styles.projectLink} href={specimen.href}>
          <span>{specimen.name}</span>
          <small>{specimen.topic}</small>
        </a>
        <button
          type="button"
          className={styles.inspect}
          aria-controls="field-plate"
          aria-label={`Inspect ${specimen.name} on the light table`}
          aria-pressed={selected === index}
          onClick={() => setSelected(index)}
        >
          <MagnifierIcon />
        </button>
      </>
    );
  }

  return (
    <section className={styles.atlas} id="work" aria-labelledby="work-title">
      <div className="ob-container">
        <div className={styles.heading}>
          <h2 id="work-title">
            Selected <i>work.</i>
          </h2>
          <p>Independent software and research. Use the magnifier to inspect a source detail.</p>
        </div>
        <div className={styles.layout}>
          <div className={styles.index}>
            {specimens.slice(0, 2).map((s, i) => (
              <article
                key={s.id}
                id={s.id}
                data-selected={i === selected}
                className={styles.entry}
              >
                {entry(s, i)}
              </article>
            ))}
            <div id="supporting">
              {specimens.slice(2).map((s, i) => (
                <div
                  key={s.id}
                  id={s.id}
                  data-selected={i + 2 === selected}
                  className={styles.entry}
                >
                  {entry(s, i + 2)}
                </div>
              ))}
              {linkedStudies.map(id => <article className={styles.entry} id={atlasProjects[id].anchor} key={id}>
                <a className={styles.projectLink} href={atlasProjects[id].href}>
                  <Image unoptimized src={atlasProjects[id].thumbnail} width={84} height={45} loading="lazy" alt="" /><span>{atlasProjects[id].title}</span><small>{atlasProjects[id].category}</small>
                </a>
              </article>)}
            </div>
          </div>
          <div className={styles.exhibit} id="field-plate">
            <PlateViewer key={current.id} specimen={current} />
            <div className={styles.actions}>
              <a href={current.href}>
                {current.link} <span aria-hidden="true">→</span>
              </a>
              {current.id === "capsule" && (
                <a href="/research/capsule-review#workflow-film">
                  Watch the recorded workflow
                </a>
              )}
            </div>
          </div>
        </div>
        <noscript>
          <style>{`.${styles.exhibit},.${styles.inspect},.${styles.heading} p {display:none}.${styles.layout}{display:block}`}</style>
        </noscript>
      </div>
    </section>
  );
}
