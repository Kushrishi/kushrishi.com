"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { retrieve } from "@/server/harbor/retrieval";
type Item = { title: string; href: string; text: string };
export function AskKush({ onFollow }: { onFollow?: () => void } = {}) {
  const [query, setQuery] = useState(""),
    [result, setResult] = useState<{ mode: string; claims?: Item[] } | null>(
      null,
    );
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const records = retrieve(query);
  function change(value: string) {
    pending.current?.abort();
    setQuery(value);
    setResult(null);
  }
  async function ask() {
    pending.current?.abort();
    const ctl = new AbortController();
    pending.current = ctl;
    setResult({ mode: "loading" });
    try {
      const response = await fetch("/api/harbor/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
        signal: ctl.signal,
      });
      const value = await response.json();
      if (!ctl.signal.aborted) setResult(value);
    } catch {
      if (!ctl.signal.aborted) setResult({ mode: "unavailable" });
    }
  }
  return (
    <section aria-label="Ask Kush">
      <h3>Ask Kush</h3>
      <p>
        Explore the projects, CV and biography. Select a question or search in
        your own words.
      </p>
      <div className="harbor-prompts">
        {[
          "What did uniform sampling cover?",
          "How did inverse consistency compare?",
          "What changed on Banking77?",
        ].map((q) => (
          <button key={q} onClick={() => change(q)}>
            {q}
          </button>
        ))}
      </div>
      <label htmlFor="harbor-search">Search the portfolio</label>
      <input
        type="search"
        id="harbor-search"
        value={query}
        maxLength={320}
        onChange={(e) => change(e.target.value)}
        placeholder="Try registration, bookmarks or GNSS"
      />
      <div aria-live="polite">
        {query.trim() &&
          (records.length ? (
            records.map((s) => (
              <article key={s.id}>
                <Link href={s.href} onNavigate={onFollow}>
                  {s.id === "registration"
                    ? "Image Registration Error Study"
                    : s.title}{" "}
                  →
                </Link>
                <p>{s.facts.join(" ")}</p>
              </article>
            ))
          ) : (
            <p>No matching source. Try a project name or a measurement term.</p>
          ))}
      </div>
      {records.length > 0 && (
        <button onClick={ask} disabled={result?.mode === "loading"}>
          {result?.mode === "unavailable"
            ? "Retry guide"
            : "Check guide availability"}
        </button>
      )}
      {result?.mode === "loading" && (
        <button
          onClick={() => {
            pending.current?.abort();
            setResult({ mode: "cancelled" });
          }}
        >
          Cancel
        </button>
      )}
      <div role="status">
        {result?.mode === "loading"
          ? "Checking…"
          : result?.mode === "contract-test"
            ? "Private transport test · cited excerpts"
            : result?.mode === "grounded-guide"
              ? "Cited public sources"
              : result?.mode === "quota"
                ? "Test quota reached. The sources above remain available."
                : result?.mode === "cancelled"
                  ? "Cancelled."
                  : result
                    ? "Model service is off or unavailable. Read the matched sources above."
                    : ""}
      </div>
      {result?.claims?.map((s, i) => (
        <p key={i}>
          {s.text}{" "}
          <Link href={s.href} onNavigate={onFollow}>
            {s.title}
          </Link>
        </p>
      ))}
    </section>
  );
}
