"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { findAnswer } from "@/server/harbor/retrieval";
import styles from "./AskKush.module.css";

type Claim = { title: string; href: string; text: string };
type Answer = {
  mode: string;
  answer: string;
  claims: Claim[];
  context: string[];
};
type Exchange = { question: string; result: Answer };
const prompts = [
  "Where did Kush go to school?",
  "How do the two imaging projects differ?",
  "What did Capsule Review find?",
];
function localAnswer(query: string, context: string[]): Answer {
  const match = findAnswer(query, context);
  const claims = match.records.flatMap((r) =>
    r.facts.map((text) => ({ title: r.title, href: r.href, text })),
  );
  return {
    mode: claims.length ? "offline" : "no-match",
    answer:
      claims.map((c) => c.text).join(" ") ||
      "I couldn’t find that in Kush’s public portfolio.",
    claims,
    context: match.context,
  };
}
export function AskKush({ onFollow }: { onFollow?: () => void } = {}) {
  const [draft, setDraft] = useState(""),
    [thread, setThread] = useState<Exchange[]>([]);
  const [pending, setPending] = useState(""),
    [notice, setNotice] = useState("");
  const request = useRef<AbortController | null>(null),
    end = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (thread.length || pending)
      end.current?.scrollIntoView({ block: "nearest" });
  }, [thread, pending]);
  async function submit(value: string) {
    const question = value.trim();
    if (!question || request.current) return;
    const context = thread.at(-1)?.result.context ?? [];
    const ctrl = new AbortController();
    request.current = ctrl;
    setPending(question);
    setNotice("");
    setDraft("");
    let result: Answer;
    try {
      const res = await fetch("/api/harbor/ask", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: question, context }),
        signal: ctrl.signal,
      });
      const body = await res.json();
      if (
        typeof body.answer !== "string" ||
        !Array.isArray(body.claims) ||
        !Array.isArray(body.context)
      )
        throw Error("Guide unavailable");
      result = body;
    } catch {
      if (ctrl.signal.aborted) return;
      result = localAnswer(question, context);
    }
    if (ctrl.signal.aborted) return;
    request.current = null;
    setPending("");
    setThread((t) => [...t.slice(-5), { question, result }]);
  }
  function cancel() {
    request.current?.abort();
    request.current = null;
    setDraft(pending);
    setPending("");
    setNotice("Question cancelled.");
    input.current?.focus();
  }
  return (
    <section className={styles.guide} aria-label="Search portfolio sources">
      <header>
        
        <h2>
          Portfolio <i>guide.</i>
        </h2>
        <p>
          Private evaluation of a guide to Kush’s public work. Each reply identifies its source and whether a model supplied it.
        </p>
      </header>
      {!thread.length && !pending && (
        <div className={styles.suggestions}>
          {prompts.map((q) => (
            <button type="button" key={q} onClick={() => void submit(q)}>
              {q}
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      )}
      <div
        role="log"
        aria-label="Conversation"
        aria-live="polite"
        className={styles.thread}
      >
        {thread.map(({ question, result }, i) => (
          <article key={i}>
            <h3>{question}</h3>
            <p>{result.answer}</p>
            {result.claims.length > 0 && (
              <div className={styles.sources}>
                {Array.from(
                  new Map(result.claims.map((c) => [c.href, c])).values(),
                ).map((c) => (
                  <Link key={c.href} href={c.href} onNavigate={onFollow}>
                    {c.title} →
                  </Link>
                ))}
              </div>
            )}
            <small>
              {result.mode === "grounded-guide"
                ? "GPT-6 Luna · cited answer"
                : result.mode === "contract-test"
                  ? "Local transport fixture"
                  : result.mode === "quota"
                    ? "Guide limit reached · local sources"
                    : result.mode === "unavailable" || result.mode === "offline"
                      ? "Public source search"
                      : result.mode === "no-match"
                        ? "Outside the available sources"
                        : "Local sources"}
            </small>
          </article>
        ))}
        {pending && (
          <article>
            <h3>{pending}</h3>
            <p role="status">Reading the public sources…</p>
          </article>
        )}
        <div ref={end} />
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit(draft);
        }}
      >
        <label htmlFor="guide-question">Ask a question</label>
        <div className={styles.compose}>
          <input
            type="text"
            id="guide-question"
            ref={input}
            autoComplete="off"
            maxLength={320}
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            placeholder={
              thread.length
                ? "Ask a follow-up…"
                : "What would you like to know?"
            }
          />
          {pending ? (
            <button
              key="cancel"
              type="button"
              onClick={(event) => {
                event.preventDefault();
                cancel();
              }}
            >
              Cancel
            </button>
          ) : (
            <button key="ask" type="submit" disabled={!draft.trim()}>
              Ask
            </button>
          )}
        </div>
      </form>
      <div className={styles.note}>
        <span role="status">
          {notice || "Search history clears when you close this window."}
        </span>
        {thread.length > 0 && !pending && (
          <button
            type="button"
            onClick={() => {
              setThread([]);
              setNotice("Conversation cleared.");
              input.current?.focus();
            }}
          >
            Clear
          </button>
        )}
      </div>
    </section>
  );
}
