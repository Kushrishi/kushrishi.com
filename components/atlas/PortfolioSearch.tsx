"use client";
import { useId, useState } from "react";
import sources from "@/server/harbor/sources.json";
import styles from "./AskKush.module.css";
import { searchPortfolio } from "./portfolio-search";

export function PortfolioSearch({ onFollow, embedded = false }: { onFollow?: () => void; embedded?: boolean }) {
  const [query, setQuery] = useState("");
  const id = useId();
  const results = searchPortfolio(sources, query);
  return (
    <section className={styles.guide}>
      {!embedded && (
        <header>
          <h2>
            Search the <i>portfolio.</i>
          </h2>
        </header>
      )}
      <label className={styles.searchLabel} htmlFor={id}>
        Find a word, name or project
      </label>
      <div className={styles.compose}>
        <input
          id={id}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={120}
          placeholder="Try Calgary, recall or replay"
        />
      </div>
      <p role="status" className={styles.searchCount}>
        {query
          ? results.length
            ? results.length +
              " matching " +
              (results.length === 1 ? "source" : "sources")
            : "No matching sources. Try a different word."
          : "Browse the public sources"}
      </p>
      <ul className={styles.searchResults}>
        {results.map((s) => (
          <li key={s.id}>
            <a href={s.href} onClick={onFollow}>
              {s.title}
              <svg className={styles.searchIcon} width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="M4 12 12 4M4 4h8v8" />
              </svg>
            </a>
            {query.trim() && <p>{s.passage}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
