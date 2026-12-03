"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { atlasProjects, atlasProjectIds, type AtlasProjectId, type AtlasWorld, type DemoModule, type WorldModule } from "./projects";
import styles from "./ResearchAtlas.module.css";

const worldModule = "/atlas/world.js";
const demoModule = "/atlas/demos.js";
const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(callback: () => void) {
  const query = matchMedia(motionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function prefersReducedMotion() { return matchMedia(motionQuery).matches; }
function serverMotion() { return true; }

function AtlasOutline() {
  return (
    <svg viewBox="0 0 720 530" aria-hidden="true" className={styles.outline}>
      <path d="M72 284 333 130 655 290 390 462Z" fill="#213145" stroke="#5b7181" />
      <path d="M72 284v28l318 178 265-172v-28L390 462Z" fill="#101c2a" />
      <g fill="none" stroke="#7b939e" strokeWidth="1.5">
        <path d="m185 214 315 165m-84-202L228 388" strokeDasharray="6 12" />
        <path d="m153 290 94-54 100 51-96 57Zm226-121 97-54 106 54-97 57Zm1 169 96-54 107 54-98 58Z" opacity=".45" />
      </g>
      <g transform="translate(320 195) rotate(-28)">
        <rect x="-67" y="-24" width="130" height="48" rx="24" fill="#dce5df" />
        <ellipse cx="51" cy="0" rx="14" ry="22" fill="#1b3541" />
        <ellipse cx="54" cy="0" rx="7" ry="13" fill="#89d6ce" />
      </g>
      <g fill="#72ccc7" fillOpacity=".2" stroke="#75c8c4">
        <path d="m465 210 60-34 66 35-61 36Z" /><path d="m465 187 60-34 66 35-61 36Z" /><path d="m465 164 60-34 66 35-61 36Z" />
      </g>
      <g fill="#182536" stroke="#a99dc7"><path d="m186 271 43-25v-56l-43 25Z" /><path d="m242 300 43-25v-56l-43 25Z" /></g>
      <g fill="none" stroke="#d5b779" strokeWidth="3"><path d="m450 348 25 15 22-13-21-12 31-18" /><path d="M465 341v-48m-24 0 24-13 26 14-25 14Z" /></g>
      <ellipse cx="390" cy="312" rx="22" ry="12" fill="#dce5df" /><circle cx="407" cy="309" r="7" fill="#81d8cc" />
    </svg>
  );
}

export function ResearchAtlas() {
  const reducedMotion = useSyncExternalStore(subscribeMotion, prefersReducedMotion, serverMotion);
  const [motionChoice, setMotionChoice] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [labelsProjected, setLabelsProjected] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [active, setActive] = useState<AtlasProjectId | null>(null);
  const motionEnabled = motionChoice ?? !reducedMotion;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<AtlasWorld | null>(null);
  const labelRefs = useRef<Partial<Record<AtlasProjectId, HTMLAnchorElement>>>({});
  const labelNavRef = useRef<HTMLElement>(null);
  const sceneReady = useRef(false);
  const stationUsedDuringLoading = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const demoRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const currentMotion = useRef(motionEnabled);
  const activeRef = useRef(active);

  const openProject = useCallback((id: AtlasProjectId) => {
    if (!atlasProjects[id]) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setActive(id);
    worldRef.current?.goTo(id);
  }, []);

  useEffect(() => {
    currentMotion.current = motionEnabled;
    activeRef.current = active;
    worldRef.current?.setMotion(motionEnabled && !active);
  }, [motionEnabled, active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    let cancelled = false;
    let started = false;
    let visible = true;

    function fail() {
      if (cancelled) return;
      setUnavailable(true);
      canvas!.tabIndex = -1;
    }
    async function start() {
      if (started || cancelled) return;
      started = true;
      try {
        // Runtime modules keep the 3D engine out of the page's initial React bundle.
        const { createWorld } = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ worldModule) as WorldModule;
        if (cancelled) return;
        const world = createWorld({
          canvas: canvas!,
          reducedMotion: !currentMotion.current,
          onSelect: openProject,
          onReady: ({ renderer }) => {
            if (cancelled) return;
            canvas!.dataset.renderer = renderer;
            sceneReady.current = true;
            setReady(true);
            // Keep the grid for this visit if interaction began before the scene loaded.
            // Moving targets on pointer-up can lose the click, especially on touch screens.
            if (!stationUsedDuringLoading.current && !labelNavRef.current?.matches(":hover, :focus-within, :active")) setLabelsProjected(true);
          },
          onError: fail,
          onPosition: (positions) => {
            for (const id of atlasProjectIds) {
              const position = positions[id];
              const label = labelRefs.current[id];
              if (!label || !position) continue;
              const halfWidth = label.offsetWidth / 2 + 8;
              label.style.left = `${Math.max(halfWidth, Math.min(stage!.clientWidth - halfWidth, position.x))}px`;
              label.style.top = `${Math.max(label.offsetHeight + 8, Math.min(stage!.clientHeight - 20, position.y))}px`;
            }
          },
        });
        worldRef.current = world;
        world.setVisible(visible);
        world.setMotion(currentMotion.current && !activeRef.current);
      } catch { fail(); }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      worldRef.current?.setVisible(visible);
      if (visible) void start();
    }, { rootMargin: "120px" });
    observer.observe(stage);
    return () => {
      cancelled = true;
      observer.disconnect();
      worldRef.current?.dispose();
      worldRef.current = null;
    };
  }, [openProject]);

  useEffect(() => {
    if (!active) return;
    const dialog = dialogRef.current;
    const container = demoRef.current;
    if (!dialog || !container) return;
    let cancelled = false;
    let disposeDemo: (() => void) | undefined;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    dialog.scrollTop = 0;
    closeRef.current?.focus();
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ demoModule).then((module: DemoModule) => {
      if (!cancelled) disposeDemo = module.mountDemo(active, container);
    }).catch(() => {
      if (!cancelled) container.textContent = "The small example could not load. The project and evidence links above remain available.";
    });
    return () => {
      cancelled = true;
      disposeDemo?.();
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [active]);

  function closeProject() {
    dialogRef.current?.close();
    setActive(null);
    previousFocus.current?.focus({ preventScroll: true });
  }
  const project = active ? atlasProjects[active] : null;

  return (
    <div id="atlas" className={styles.atlas}>
      <div className={styles.topline}>
        <p>Research atlas</p>
        <div className={styles.controls}>
          <button type="button" disabled={!ready || unavailable} aria-pressed={!motionEnabled} onClick={() => setMotionChoice(!motionEnabled)}>{motionEnabled ? "Pause motion" : "Resume motion"}</button>
          <button type="button" disabled={!ready || unavailable} onClick={() => worldRef.current?.reset()}>Reset</button>
        </div>
      </div>
      <div ref={stageRef} className={`${styles.stage} ${ready && !unavailable ? styles.ready : ""} ${labelsProjected && !unavailable ? styles.projected : ""}`}>
        <AtlasOutline />
        <canvas ref={canvasRef} id="atlas-canvas" tabIndex={ready && !unavailable ? 0 : -1} aria-label="Research atlas. Click a station to open its project. With this view focused, use arrow keys or WASD to move the capsule, Enter near a station to open it, and R to reset." aria-describedby="atlas-help" />
        <nav ref={labelNavRef} className={styles.labels} aria-label="Research stations" onPointerEnter={() => {
          if (!sceneReady.current) stationUsedDuringLoading.current = true;
        }} onPointerDownCapture={() => {
          if (!sceneReady.current) stationUsedDuringLoading.current = true;
        }} onFocusCapture={() => {
          if (!sceneReady.current) stationUsedDuringLoading.current = true;
        }}>
          {atlasProjectIds.map((id) => (
            <a key={id} ref={(element) => { if (element) labelRefs.current[id] = element; }} href={atlasProjects[id].href} className={`${styles.station} ${styles[id]}`} style={atlasProjects[id].position} onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              openProject(id);
            }}>
              <span>{atlasProjects[id].label}</span>
              <small>{atlasProjects[id].category}</small>
            </a>
          ))}
        </nav>
      </div>
      <div className={styles.bottomline}>
        <p id="atlas-help">Select a station to explore a project.</p>
        <span className={styles.keyboardHint}>WASD / arrow keys to move</span>
      </div>
      <p className={styles.sceneNote}>Schematic instruments. Project pages contain the actual work.</p>
      {unavailable && <p className={styles.fallbackStatus} role="status">The interactive view is unavailable. Each station still opens its project.</p>}
      <noscript><p className={styles.fallbackStatus}>Select a station or use the work links below. The moving atlas needs JavaScript.</p></noscript>
      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="atlas-project-title" onCancel={(event) => { event.preventDefault(); closeProject(); }} onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeProject();
      }}>
        {project && <>
          <div className={styles.dialogHead}><span>{project.category}</span><button ref={closeRef} type="button" aria-label="Close project" onClick={closeProject}>Close <span aria-hidden="true">×</span></button></div>
          <div className={styles.dialogBody}>
            <p className={styles.projectStatus}>{project.status}</p>
            <h2 id="atlas-project-title">{project.title}</h2>
            <p className={styles.question}>{project.question}</p>
            <div className={styles.projectLinks}><Link href={project.href}>{project.action}</Link><a href={project.code}>Code</a></div>
            <p>{project.description}</p>
            <section className={styles.exercise} aria-label="Synthetic interactive example">
              <h3>{project.exercise}</h3>
              <p className={styles.exerciseNote}>Synthetic example. No clinical images or model inference.</p>
              <div ref={demoRef} className={styles.demoRoot}><p>Loading the example…</p></div>
            </section>
            <section className={styles.evidence}><h3>What the project shows</h3><p>{project.evidence}</p></section>
          </div>
        </>}
      </dialog>
    </div>
  );
}
