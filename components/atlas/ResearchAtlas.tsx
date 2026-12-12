"use client";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import chart from "@/public/harbor/chart.json";
import {
  atlasProjects,
  atlasProjectIds,
  type AtlasProjectId,
  type DemoModule,
} from "./projects";
// Keep dock content inside the already-lazy harbour bundle: another unbounded
// lazy import would replace the whole map with its outer loading fallback.
import { PersonalDock } from "./PersonalDock";
import { AssistantPanel as Search } from "./AssistantPanel";

import styles from "./ResearchAtlas.module.css";
import harbor from "./harbor.module.css";

type Dock = keyof typeof chart;
type Panel = Dock | AtlasProjectId;
type Reading = {
  distance: number;
  bearing: number | null;
  x: number;
  y: number;
};
type World = {
  select: (id: Dock) => void;
  travel: (instant: boolean) => void;
  reset: () => void;
  quality: (high: boolean) => Promise<boolean>;
  setMotion: (v: boolean) => void;
  setVisible: (v: boolean) => void;
  dispose: () => void;
};
const worldUrl = "/atlas/world.js",
  demoUrl = "/atlas/demos.js",
  mq = "(prefers-reduced-motion: reduce)";
function subscribe(cb: () => void) {
  const m = matchMedia(mq);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
const destinations = Object.keys(chart) as Dock[];
const routeFor: Record<Dock, string> = {
  pier: "/cv",
  imaging: atlasProjects.capsule.href,
  observatory: atlasProjects.truemargin.href,
  workshop: "#supporting",
  arcade: "#harbor-guide",
  light: "#contact",
};
const panelFor: Partial<Record<Dock, AtlasProjectId>> = {
  imaging: "capsule",
  observatory: "truemargin",
};
export function ResearchAtlas() {
  const reduced = useSyncExternalStore(
    subscribe,
    () => matchMedia(mq).matches,
    () => true,
  );
  const [choice, setChoice] = useState<boolean | null>(null),
    motion = choice ?? !reduced;
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [high, setHigh] = useState(false);
  const [goal, setGoal] = useState<Dock>("pier"),
    [panel, setPanel] = useState<Panel | null>(null),
    [lit, setLit] = useState(false);
  const [reading, setReading] = useState<Reading>({
    x: 160,
    y: 446,
    distance: 0,
    bearing: null,
  });
  const canvas = useRef<HTMLCanvasElement>(null),
    world = useRef<World | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const previous = useRef<HTMLElement | null>(null),
    demo = useRef<HTMLDivElement>(null),
    close = useRef<HTMLButtonElement>(null);
  const state = useRef({ motion, panel }),
    mounted = useRef(false);
  const show = useCallback((p: Panel) => {
    if (!dialog.current?.open)
      previous.current = document.activeElement as HTMLElement;
    if (p === "light") setLit(true);
    setPanel(p);
  }, []);
  useEffect(() => {
    state.current = { motion, panel };
    world.current?.setMotion(motion && !panel);
  }, [motion, panel]);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let cancelled = false,
      visible = false;
    mounted.current = true;
    // This lightweight renderer initializes even in reduced motion. Visibility gates frames, not readiness.
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ worldUrl)
      .then((module) => {
        if (cancelled) return;
        const instance: World = module.createWorld({
          canvas: c,
          chart,
          reducedMotion: !state.current.motion,
          onReady: ({ renderer }: { renderer: string }) => {
            c.dataset.renderer = renderer;
            setReady(true);
          },
          onQuality: setHigh,
          onTelemetry: (r: Reading & { destination: Dock }) => {
            setReading(r);
            setGoal(r.destination);
          },
          onDock: (d: Dock) => {
            setGoal(d);
            show(panelFor[d] ?? d);
          },
        });
        world.current = instance;
        instance.setVisible(visible);
        instance.setMotion(state.current.motion && !state.current.panel);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    const obs = new IntersectionObserver(() => {
      const bounds = c.getBoundingClientRect();
      visible = bounds.bottom > 0 && bounds.top < window.innerHeight;
      world.current?.setVisible(visible);
    });
    obs.observe(c);
    return () => {
      cancelled = true;
      mounted.current = false;
      obs.disconnect();
      world.current?.dispose();
      world.current = null;
    };
  }, [show]);
  const panelOpen = panel !== null;
  useLayoutEffect(() => {
    const d = dialog.current;
    if (!panelOpen || !d) return;
    const overflow = document.body.style.overflow;
    // Lock the page and establish the modal before the browser can paint it.
    document.body.style.overflow = "hidden";
    d.showModal();
    return () => {
      d.close();
      document.body.style.overflow = overflow;
    };
  }, [panelOpen]);
  useLayoutEffect(() => {
    if (!panel) return;
    close.current?.focus({ preventScroll: true });
    if (dialog.current) dialog.current.scrollTop = 0;
  }, [panel]);
  useEffect(() => {
    if (!panel) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    if (panel in atlasProjects && demo.current) {
      const container = demo.current;
      import(/* webpackIgnore: true */ /* turbopackIgnore: true */ demoUrl)
        .then((m: DemoModule) => {
          if (!cancelled)
            cleanup = m.mountDemo(panel as AtlasProjectId, container);
        })
        .catch(() => {
          if (!cancelled)
            container.textContent =
              "Example unavailable. The evidence page remains accessible.";
        });
    }
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [panel]);
  function dismiss() {
    dialog.current?.close();
    setPanel(null);
    previous.current?.focus({ preventScroll: true });
  }
  function select(d: Dock) {
    setGoal(d);
    world.current?.select(d);
  }
  function move(instant: boolean) {
    const engine = world.current;
    if (!engine) {
      show(panelFor[goal] ?? goal);
      return;
    }
    if (!instant && motion && canvas.current) {
      // The helm can be visible while the map is offscreen on a phone.
      // A deliberate sailing action brings the boat into view before starting its clock.
      const map = canvas.current;
      const bounds = map.getBoundingClientRect();
      if (bounds.bottom < 48 || bounds.top > window.innerHeight - 48) {
        map.scrollIntoView({ block: "center", behavior: "instant" });
      }
      const visible = map.getBoundingClientRect();
      engine.setVisible(visible.bottom > 0 && visible.top < window.innerHeight);
    }
    engine.travel(instant);
  }
  const project =
    panel && panel in atlasProjects
      ? atlasProjects[panel as AtlasProjectId]
      : null;
  return (
    <section id="atlas" className={harbor.atlas} aria-label="Spatial map">
      <div
        className={harbor.map}
        role="group"
        aria-label="Illustrated coastal chart with six destinations"
      >
        <picture className={harbor.poster}>
          <source media="(prefers-color-scheme: dark)" srcSet="/harbor/evening-720.webp 720w, /harbor/evening-1440.webp 1440w" sizes="(max-width:760px) 100vw, 92vw"/>
          {/* Precompressed local chart sheet; source selection precedes hydration. */}
          <img loading="lazy" src="/harbor/day-720.webp" srcSet="/harbor/day-720.webp 720w, /harbor/day-1440.webp 1440w" sizes="(max-width:760px) 100vw, 92vw" width="1200" height="520" alt="An illustrated harbor with a marina, imaging pavilion, dish observatory, workshop, arcade and lighthouse." decoding="async"/>
        </picture>
        {!ready && (
          <span className={harbor.boatStill} aria-hidden="true">
            ◈
          </span>
        )}
        <canvas
          ref={canvas}
          id="atlas-canvas"
          tabIndex={ready ? 0 : -1}
          aria-label="Map helm. Steer with arrow keys or WASD. Enter docks nearby. R resets."
        />
        {destinations.map((d, i) => (
          <a
            key={d}
            data-lit={(d === "light" && lit) || undefined}
            data-selected={goal === d || undefined}
            className={harbor.pin}
            href={routeFor[d]}
            aria-label={"Chart: " + chart[d].label}
            style={{
              left: chart[d].island[0] / 12 + "%",
              top: (chart[d].island[1] + chart[d].island[3] * .70) / 5.2 + "%",
            }}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              select(d);
            }}
          >
            <span className={harbor.pinNumber} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            <span className={harbor.pinName} aria-hidden="true">{({pier:"CV Pier",imaging:"Imaging",observatory:"Observatory",workshop:"Workshop",arcade:"Arcade",light:"Lighthouse"})[d]}</span>
          </a>
        ))}
        <div className={harbor.compass} aria-hidden="true">
          N<br />↑
        </div>
        <div className={harbor.chartTitle}>
          RISHI HARBOR <span>Fictional coastal chart</span>
        </div>
      </div>
      <button id="ask-kush-trigger" className={harbor.ask} onClick={()=>{select("light");show("light")}}>Ask about Kush →</button>
      <div className={harbor.console}>
        <div>
          <label htmlFor="destination">Destination</label>
          <select
            id="destination"
            value={goal}
            onChange={(e) => select(e.target.value as Dock)}
          >
            {destinations.map((d, i) => (
              <option key={d} value={d}>
                {String(i + 1).padStart(2, "0")} · {chart[d].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span>Chart course</span>
          <strong>
            {reading.bearing === null
              ? "Docked"
              : `${reading.distance} chart units · ${reading.bearing}°`}
          </strong>
        </div>
        <button onClick={() => move(false)}>
          {motion ? "Sail to dock" : "Dock instantly"}
        </button>
        <button onClick={() => move(true)}>Fast travel</button>
      </div>
      <details id="harbor-guide" className={harbor.guide}>
        <summary>Helm controls &amp; chart notes</summary>
        <p>
          Choose a numbered dock, then sail or fast travel. Focus the chart to
          steer with arrow keys or WASD. Enter opens a nearby dock. Distances
          follow the buoyed channel in simulated chart units, not real-world
          distances; bearing points along its next leg.
        </p>
      </details>
      <div className={harbor.controls}>
        <button
          disabled={!ready}
          aria-pressed={!motion}
          onClick={() => setChoice(!motion)}
        >
          {motion ? "Pause motion" : "Resume motion"}
        </button>
        <button
          disabled={!ready}
          onClick={() => {
            setGoal("pier");
            world.current?.reset();
          }}
        >
          Reset
        </button>
        <button
          aria-pressed={high}
          disabled={!ready}
          onClick={async () => {
            const ok = await world.current?.quality(!high);
            if (mounted.current) setHigh(Boolean(ok));
          }}
        >
          {high ? "Use chart graphics" : "Enable water glints"}
        </button>
      </div>
      {failed && (
        <p role="status">
          The interactive view is unavailable. Direct station links and fast
          travel remain available.
        </p>
      )}
      <nav aria-label="Research stations" className={harbor.shortcuts}>
        {atlasProjectIds.map((id) => (
          <a
            key={id}
            href={atlasProjects[id].href}
            onClick={(e) => {
              if (!atlasProjects[id].exercise || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              show(id);
            }}
          >
            {atlasProjects[id].title}
          </a>
        ))}
      </nav>
      <noscript><p>Use the chart and project links to read the portfolio. Boat controls, local search and sound need JavaScript.</p></noscript>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label={panel === "light" ? "Ask Kush portfolio guide" : undefined}
        aria-labelledby={panel === "light" ? undefined : "atlas-project-title"}
        onKeyDownCapture={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            dismiss();
          }
        }}
        onCancel={(e) => {
          e.preventDefault();
          dismiss();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) {
            const r = dialog.current.getBoundingClientRect();
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            )
              dismiss();
          }
        }}
      >
        {panel && (
          <>
            <div className={styles.dialogHead}>
              <span>{panel === "light" ? "Kush Rishi · Public portfolio" : "Map guide"}</span>
              <button ref={close} aria-label="Close project" onClick={dismiss}>
                Close ×
              </button>
            </div>
            <div className={styles.dialogBody}>
              {panel !== "light" && <h2 id="atlas-project-title">
                {project?.title ?? chart[panel as Dock]?.label}
              </h2>}
              {project ? (
                <>
                  <p className={styles.question}>{project.question}</p>
                  <p>{project.description}</p>
                  <div className={styles.projectLinks}>
                    <Link href={project.href}>{project.action}</Link>
                    <a href={project.code}>Code</a>
                  </div>
                  <h3>{project.exercise}</h3>
                  <p className={styles.exerciseNote}>
                    Synthetic example. No clinical images or model inference.
                  </p>
                  <div ref={demo} className={styles.demoRoot} />
                  <section className={styles.evidence}>
                    <h3>What the project shows</h3>
                    <p>{project.evidence}</p>
                  </section>
                </>
              ) : panel === "pier" ? (
                <>
                  <p>
                    GNSS Analyst at Xona Space Systems. Geomatics Engineering,
                    University of Calgary.
                  </p>
                  <div className={styles.actionChoices}>
                    <Link href="/cv" onClick={dismiss}>
                      <span><strong>Academic CV</strong><small>Explore education, research and experience.</small></span>
                      <span aria-hidden="true">→</span>
                    </Link>
                    <a href="/Kush-Rishi-Academic-CV.pdf" download>
                      <span><strong>Download CV (PDF)</strong><small>Keep a copy of the academic document.</small></span>
                      <span aria-hidden="true">↓</span>
                    </a>
                  </div>
                </>
              ) : panel === "workshop" ? (
                <>
                  <p>Choose a project to try its interactive example.</p>
                  <div className={styles.actionChoices}>
                    <button type="button" onClick={() => show("mrf")}>
                      <span><strong>{atlasProjects.mrf.title}</strong><small>Compare saved classifier predictions.</small></span>
                      <span aria-hidden="true">→</span>
                    </button>
                    <button type="button" onClick={() => show("spatial")}>
                      <span><strong>{atlasProjects.spatial.title}</strong><small>Explore a route-planning example.</small></span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </>
              ) : panel === "light" ? (
                <>
                  <Search onFollow={dismiss} />
                </>
              ) : (
                <PersonalDock onFollow={dismiss} />
              )}
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
