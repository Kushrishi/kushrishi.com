"use client";

import { GuideLinks } from "./GuideLinks";
import { useRef, useState, useSyncExternalStore } from "react";
import { OpticsViewer } from "./OpticsViewer";
import { useLinkedDisclosure } from "./useLinkedDisclosure";
import styles from "./OpticsOpening.module.css";

const views = [
  {
    label: "Assembly",
    note: "An exploded view of a conceptual imaging assembly.",
  },
  {
    label: "Iris",
    note: "Overlapping blades change the aperture, controlling how much light enters the camera.",
  },
  {
    label: "Glass",
    note: "Curved optical surfaces bend light to form an image on the sensor.",
  },
  {
    label: "Sensor",
    note: "The pixel array samples light at discrete positions. Those measurements become image pixel values.",
  },
];

function subscribeTheme(update: () => void) {
  window.addEventListener("theme-change", update);
  return () => window.removeEventListener("theme-change", update);
}
export function OpticsOpening() {
  const disclosure = useLinkedDisclosure();
  const theme = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.dataset.theme || "system",
    () => "system",
  );
  const dark =
    theme === "system"
      ? "(prefers-color-scheme: dark)"
      : theme === "dark"
        ? "all"
        : "not all";
  const [view, setView] = useState(0);
  const [model, setModel] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <details ref={disclosure} id="imaging-optics" className="alignment-extra ob-container" onToggle={e => setOpen(e.currentTarget.open)}><summary>Imaging optics</summary>
    {open && <section
      className={styles.hero}
      data-optic={view}
      aria-label="Conceptual imaging assembly"
    >
      <div className={styles.stage} aria-hidden="true">
        <picture className={styles.image}>
          <source
            media={`(max-width: 730px) and ${dark === "all" ? "(min-width: 0px)" : dark === "not all" ? "(max-width: 0px)" : dark}`}
            srcSet="/optics/dark-pocket.webp"
          />
          <source
            media="(max-width: 730px)"
            srcSet="/optics/light-pocket.webp"
          />
          <source media={dark} srcSet="/optics/dark-wide.webp" />
          <img
            alt=""
            src="/optics/light-wide.webp"
            width="1920"
            height="1080"
            loading="lazy"
            decoding="async"
          />
        </picture>
        {view > 0 && <div className={styles.macro} key={view} />}
      </div>
      <div className={styles.copy}>
        <h2>Inside the imaging assembly</h2>
        <p className={styles.intro}>Aerial survey cameras and capsule endoscopes both use lenses and sensors to capture images. This conceptual camera shows how the parts of a general imaging system fit together.</p>
      </div>
      <figure className={styles.inspector}>
        <div
          className={styles.settings}
          role="group"
          aria-label="Optical assembly views"
        >
          {views.map((item, i) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={i === view}
              onClick={() => setView(i)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          ref={trigger}
          type="button"
          className={styles.rotate}
          aria-haspopup="dialog"
          onClick={() => setModel(true)}
        >
          Rotate in 3D
        </button>
        <figcaption aria-live="polite">{views[view].note}</figcaption>
      </figure>
      <noscript>
        <style>
          {"." + styles.settings + ", ." + styles.rotate + " {display:none}"}
        </style>
      </noscript>
      {model && (
        <OpticsViewer
          close={() => {
            setModel(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </section>}
    <GuideLinks anchors={["imaging-optics.overview", "imaging-optics.lens"]} />
    <noscript><p>The iris, lenses and sensor are shown in the <a href="/optics/light-pocket.webp">imaging assembly illustration</a>.</p></noscript>
    </details>
  );
}
