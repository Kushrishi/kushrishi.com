"use client";
import { useEffect, useState, useRef } from "react";
type Meter = { mode: string; views?: number; since?: string };
export function ViewMeter() {
  const [metric, setMetric] = useState<Meter | null>(null);
  const event = useRef<string | null>(null);
  useEffect(() => {
    if (
      !["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) &&
      process.env.NEXT_PUBLIC_HARBOR_COUNT !== "enabled"
    )
      return;
    const c = new AbortController();
    fetch("/api/harbor/views", { signal: c.signal })
      .then((r) => r.json())
      .then(async (x) => {
        if (c.signal.aborted) return;
        setMetric(x);
        if (
          x.mode === "production" &&
          location.pathname === "/" &&
          document.visibilityState === "visible"
        ) {
          event.current ??= crypto.randomUUID();
          const r = await fetch("/api/harbor/views", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: c.signal,
            body: JSON.stringify({ event: event.current, path: "/" }),
          });
          if (r.ok && !c.signal.aborted) setMetric(await r.json());
        }
      })
      .catch(() => {});
    return () => c.abort();
  }, []);
  return (
    <div className="harbor-meter">
      {metric?.mode === "private-test" ? (
        <>
          <span>
            Private test · home page views since {metric.since} · {metric.views}
          </span>{" "}
          <button
            onClick={async () => {
              try {
                const r = await fetch("/api/harbor/views", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    event: crypto.randomUUID(),
                    path: "/",
                  }),
                });
                setMetric(await r.json());
              } catch {
                setMetric(null);
              }
            }}
          >
            Record test navigation
          </button>
        </>
      ) : metric?.mode === "production" ? (
        <span>
          Home page views since {metric.since} · {metric.views}
        </span>
      ) : (
        <span>Home page views · counting is off</span>
      )}
    </div>
  );
}
