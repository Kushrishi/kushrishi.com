"use client";
import Link from "next/link";
import { useId, useState } from "react";
import sources from "@/server/harbor/sources.json";
import styles from "./AskKush.module.css";

const fold = (text: string) =>
  text.toLocaleLowerCase("en").replace(/[’']/g, "").normalize("NFKC");

export function PortfolioSearch({ onFollow }: { onFollow?: () => void }) {
  const [query, setQuery] = useState("");
  const id = useId();
  const words = fold(query.trim()).split(/\s+/).filter(Boolean);
  const results = sources.flatMap((source) => {
    const title = fold(source.title);
    const passage = source.passages.find((p) =>
      words.every((word) => (title + " " + fold(p.text)).includes(word)),
    );
    return passage ? [{ ...source, passage: passage.text }] : [];
  });
  return (
    <section className={styles.guide}>
      <header>
        <h2>
          Search the <i>portfolio.</i>
        </h2>
      </header>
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
            <Link href={s.href} onNavigate={onFollow}>
              {s.title}
              <span aria-hidden="true"> ↗</span>
            </Link>
            {words.length > 0 && <p>{s.passage}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
