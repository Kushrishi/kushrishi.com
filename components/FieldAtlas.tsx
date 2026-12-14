"use client";

import { GuideLinks } from "./GuideLinks";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { FieldAtlasArt, correlationEndpoint, type Plate } from "./FieldAtlasArt";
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
        y: 273,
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
        ...correlationEndpoint("aaa0053"),
        note: "For anatomy aaa0053, both registration spread (0.890) and inverse consistency (0.917) tracked the known error closely.",
      },
      {
        name: "Exception",
        ...correlationEndpoint("aaa0069"),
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
        x: 143,
        y: 198,
        note: "The first changed case asks whether a card will work at any ATM.",
      },
      {
        name: "Prediction",
        x: 578,
        y: 175,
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
        x: 403,
        y: 256,
        note: "The highlighted path crosses terrain with different movement costs. Its destination is marked E.",
      },
      {
        name: "Position",
        x: 649,
        y: 113,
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

// Percentage transforms use the circular hit target's own diameter.
function gripTransform(x: number, y: number) {
  return `translate(${(x / (2 * lensRadius) - .5) * 100}%, ${(y / (2 * lensRadius) - .5) * 100}%)`;
}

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
  const [onDetail, setOnDetail] = useState(true);
  const point = useRef({ x: details[0].x, y: details[0].y });
  const lens = useRef<SVGGElement>(null);
  const magnified = useRef<SVGGElement>(null);
  const grip = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const atDetail = useRef(true);
  const [ready, setReady] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; rect: DOMRect; startX: number; startY: number; offsetX: number; offsetY: number; moving: boolean } | null>(null);
  const serial = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const aperture = serial + "-aperture",
    rim = serial + "-rim";
  const chosen = details[detail];
  const initial = details[0];
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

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

  function paint() {
    frame.current = 0;
    const { x, y } = point.current;
    lens.current?.setAttribute("transform", `translate(${x} ${y})`);
    magnified.current?.setAttribute("transform", `scale(2.2) translate(${-x} ${-y})`);
    if (grip.current) grip.current.style.transform = gripTransform(x, y);
  }
  function move(x: number, y: number, active = chosen) {
    point.current = { x: bound(x, plateWidth), y: bound(y, plateHeight) };
    const match = Math.abs(active.x - point.current.x) < 1 && Math.abs(active.y - point.current.y) < 1;
    if (match !== atDetail.current) {
      atDetail.current = match;
      setOnDetail(match);
    }
    if (!frame.current) frame.current = requestAnimationFrame(paint);
  }
  function selectDetail(index: number) {
    setDetail(index);
    move(details[index].x, details[index].y, details[index]);
  }
  function positionAt(event: PointerEvent<HTMLDivElement>, gesture: NonNullable<typeof drag.current>) {
    const { rect, offsetX, offsetY } = gesture;
    move((event.clientX - rect.left) * plateWidth / rect.width + offsetX,
      (event.clientY - rect.top) * plateHeight / rect.height + offsetY);
  }
  function startGesture(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) { drag.current = null; return; }
    if (event.button !== 0 || !svg.current) return;
    const moving = event.pointerType !== "touch" || event.target === grip.current;
    const rect = svg.current.getBoundingClientRect();
    const onGrip = event.target === grip.current;
    drag.current = { id: event.pointerId, rect, startX: event.clientX, startY: event.clientY, moving,
      offsetX: onGrip ? point.current.x - (event.clientX - rect.left) * plateWidth / rect.width : 0,
      offsetY: onGrip ? point.current.y - (event.clientY - rect.top) * plateHeight / rect.height : 0,
    };
    if (moving) {
      event.currentTarget.setPointerCapture(event.pointerId);
      positionAt(event, drag.current);
    }
  }
  function endGesture(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    if (current.moving || Math.hypot(event.clientX - current.startX, event.clientY - current.startY) < 8)
      positionAt(event, current);
    drag.current = null;
  }
  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 30 : 10;
    let { x, y } = point.current;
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
    move(x, y);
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
        onPointerDown={startGesture}
        onPointerMove={event => {
          const current = drag.current;
          if (current?.id === event.pointerId && current.moving) positionAt(event, current);
        }}
        onPointerUp={endGesture}
        onPointerCancel={() => { drag.current = null; }}
        onLostPointerCapture={event => {
          if (event.target === event.currentTarget && drag.current?.id === event.pointerId) drag.current = null;
        }}
        aria-label={`${specimen.name} magnifier. Use the arrow keys to move or Home to return to the selected detail.`}
      >
        <svg
          ref={svg}
          viewBox="0 0 760 430"
          role="img"
          aria-label={specimen.alt}
        >
          <defs>
            <clipPath id={aperture}>
              <circle r={lensRadius - 5} />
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
          {/* Directly render both copies: delayed image hrefs in <use> shadows
              stay blank in affected Safari releases (WebKit bug 320438). */}
          <g>
            <rect width={plateWidth} height={plateHeight} className={styles.ground} />
            <FieldAtlasArt plate={specimen.id} loadImages={ready} />
          </g>
          <g ref={lens} transform={`translate(${initial.x} ${initial.y})`} aria-hidden="true">
            <circle
              cx="3"
              cy="6"
              r={lensRadius + 2}
              fill="#071a1c"
              opacity=".28"
            />
            <circle
              r={lensRadius + 1}
              fill="#302d25"
            />
            <circle
              r={lensRadius - 1}
              fill={`url(#${rim})`}
            />
            <g clipPath={`url(#${aperture})`}>
              <g
                ref={magnified}
                transform={`scale(2.2) translate(${-initial.x} ${-initial.y})`}
              >
                <rect width={plateWidth} height={plateHeight} className={styles.ground} />
                <FieldAtlasArt plate={specimen.id} loadImages={ready} />
              </g>
            </g>
            <circle
              r={lensRadius - 5}
              stroke="#d7cbaa"
              strokeWidth="1.2"
              fill="none"
            />
          </g>
        </svg>
        <span aria-hidden="true" className={styles.grip} ref={grip} style={{
          width: `${2 * lensRadius / plateWidth * 100}%`,
          transform: gripTransform(initial.x, initial.y),
        }} />
      </div>
      <div className={styles.bar}>
        <span>Drag the lens, tap the image or choose a detail.</span>
        <div role="group" aria-label="Loupe details">
          {details.map((item, index) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={onDetail && index === detail}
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
        <p>{onDetail ? chosen.note : specimen.alt}</p>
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
          <p>Choose a project to inspect a saved frame, compare two measures of alignment error, trace a changed prediction or follow a route.</p>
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
        <p id="modulation-lab" className={styles.releaseNote}>Also in the lab · <a href="https://github.com/Kushrishi/breathlens/releases/tag/v0.1.0rc2">BreathLens Modulation Lab 0.1.0rc2</a>. <a href="/examples/breathlens/modulation-lab.html">Open the generated example</a> to see why three pulse traces can give different breathing rates. The 0.1.0rc2 prerelease reads precomputed 4 Hz traces. The development version also starts from a raw pulse signal and is <a href="https://github.com/Kushrishi/breathlens/blob/main/docs/benchmark.md">benchmarked on CapnoBase, BIDMC and VitalDB</a>, where VitalDB is the only clean held-out test. Clinical performance is unverified.</p>
        <GuideLinks anchors={["breathlens.overview", "breathlens.install", "breathlens.methods", "breathlens.limits"]} label="Explore the public BreathLens prerelease with Ask Kush" />
        <noscript>
          <style>{`.${styles.exhibit},.${styles.inspect},.${styles.heading} p {display:none}.${styles.layout}{display:block}`}</style>
        </noscript>
      </div>
    </section>
  );
}
