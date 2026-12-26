"use client";

import { useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

// Adds an image's layers one tap at a time: first the measured error, then the
// warning, then what the warning missed. Before the script runs, and for
// visitors who ask for reduced motion, every layer shows at once.
const steps = [
  { button: "Show the warning", status: "Showing the measured error." },
  { button: "Show what it missed", status: "Showing the measured error and the warning." },
  { button: "Start again", status: "Showing the error, the warning and what it missed." },
];

const QUERY = "(prefers-reduced-motion: reduce)";
function subscribe(change: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export function LeadSteps({ children, fixed = false, keys }: { children: ReactNode; fixed?: boolean; keys?: ReactNode[] }) {
  // A small copy (home page) shows every layer and no controls.
  if (fixed) return <div className="ct-steps">{children}</div>;
  return <Steps keys={keys}>{children}</Steps>;
}

function Steps({ children, keys }: { children: ReactNode; keys?: ReactNode[] }) {
  // On the server (and before hydration) there is no step, so every layer shows.
  const motion = useSyncExternalStore(subscribe, () => (window.matchMedia(QUERY).matches ? "reduce" : "full"), () => "server");
  const [chosen, setStep] = useState<number | null>(null);
  const step = motion === "server" ? null : chosen ?? (motion === "reduce" ? 3 : 1);
  return (
    <div className="ct-steps" data-step={step ?? undefined}>
      {children}
      {keys && (
        <ul className="ct-key" aria-label="How to read the image">
          {keys.map((k, i) => <li key={i} className={`key-${i + 1}`}>{k}</li>)}
        </ul>
      )}
      {step !== null && (
        <div className="ct-step-bar">
          <button type="button" onClick={() => setStep(step === 3 ? 1 : step + 1)}>{steps[step - 1].button}</button>
          <span className="ct-step-count" aria-hidden="true">Step {step} of 3</span>
          <span className="visually-hidden" role="status">{steps[step - 1].status}</span>
        </div>
      )}
    </div>
  );
}
