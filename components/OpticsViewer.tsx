"use client";

import { useEffect, useRef, useState } from "react";
import type { OpticalView } from "./optical-scene.mjs";
import styles from "./OpticsOpening.module.css";

export function OpticsViewer({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<OpticalView | null>(null);
  const pointer = useRef<{
    x: number;
    y: number;
    angle: number;
    pitch: number;
  } | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [angle, setAngle] = useState(-30),
    [pitch, setPitch] = useState(18),
    [spacing, setSpacing] = useState(100);
  useEffect(() => {
    dialog.current?.showModal();
    const element = canvas.current;
    if (!element) return;
    const abort = new AbortController();
    const failed = (e: Event) => {
      e.preventDefault();
      abort.abort();
      setState("failed");
    };
    element.addEventListener("webglcontextlost", failed);
    import("./optical-scene.mjs")
      .then(async ({ openOptics }) => {
        if (abort.signal.aborted) return;
        const view = await openOptics(element, abort.signal);
        if (abort.signal.aborted) {
          view.dispose();
          return;
        }
        scene.current = view;
        setState("ready");
      })
      .catch(() => {
        if (!abort.signal.aborted) setState("failed");
      });
    return () => {
      element.removeEventListener("webglcontextlost", failed);
      abort.abort();
      scene.current = null;
    };
  }, []);
  useEffect(() => {
    scene.current?.update(angle, pitch, spacing);
  }, [angle, pitch, spacing, state]);
  return (
    <dialog
      className={styles.viewer}
      ref={dialog}
      onClose={close}
      aria-labelledby="optics-title"
    >
      <header>
        <div>
          <p className="ob-label">Optical assembly</p>
          <h2 id="optics-title">Inside the imaging assembly</h2>
        </div>
        <button type="button" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </header>
      <div className={styles.viewport} data-state={state}>
        <canvas
          ref={canvas}
          aria-label="Interactive model of a conceptual imaging assembly"
          onPointerDown={(e) => {
            if (state !== "ready") return;
            pointer.current = { x: e.clientX, y: e.clientY, angle, pitch };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const p = pointer.current;
            if (!p) return;
            setAngle(
              Math.round(
                ((p.angle + (e.clientX - p.x) * 0.5 + 540) % 360) - 180,
              ),
            );
            setPitch(
              Math.min(
                70,
                Math.max(-70, Math.round(p.pitch + (e.clientY - p.y) * 0.3)),
              ),
            );
          }}
          onPointerUp={() => {
            pointer.current = null;
          }}
          onPointerCancel={() => {
            pointer.current = null;
          }}
        />
        {state !== "ready" && (
          <p className={styles.feedback} role="status" tabIndex={state === "failed" ? 0 : undefined}>
            {state === "loading"
              ? "Loading the interactive model…"
              : "The 3D view is unavailable. Close to view the still images."}
          </p>
        )}
      </div>
      <div className={styles.orbitControls}>
        <p>Drag to turn the assembly, or adjust the three controls.</p>
        <label>
          Rotation{" "}
          <input
            type="range"
            min="-180"
            max="180"
            value={angle}
            disabled={state !== "ready"}
            onChange={(e) => setAngle(+e.target.value)}
            aria-valuetext={angle + " degrees"}
          />
        </label>
        <label>
          Tilt{" "}
          <input
            type="range"
            min="-70"
            max="70"
            value={pitch}
            disabled={state !== "ready"}
            onChange={(e) => setPitch(+e.target.value)}
            aria-valuetext={pitch + " degrees"}
          />
        </label>
        <label>
          Part spacing{" "}
          <input
            type="range"
            min="85"
            max="125"
            value={spacing}
            disabled={state !== "ready"}
            onChange={(e) => setSpacing(+e.target.value)}
            aria-valuetext={spacing + " percent"}
          />
        </label>
        <button
          type="button"
          disabled={state !== "ready"}
          onClick={() => {
            setAngle(-30);
            setPitch(18);
            setSpacing(100);
          }}
        >
          Reset view
        </button>
      </div>
    </dialog>
  );
}
