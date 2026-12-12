"use client";
import { useState } from "react";
import { AskKush, type GuideBinding } from "./AskKush";
import { PortfolioSearch } from "./PortfolioSearch";
import styles from "./AssistantPanel.module.css";

// This build flag exposes only an opt-in control. Production capability still
// requires the server funding, privacy, evaluation and release gates.
export function AssistantPanel({ onFollow, guideContext }: { onFollow?: () => void; guideContext?: GuideBinding } = {}) {
  const [view, setView] = useState<"ask" | "browse">("ask");
  const aiEnabled = process.env.NEXT_PUBLIC_KUSH_AI === "enabled";
  return <section className={styles.panel} aria-label="Portfolio assistant">
    <div className={styles.switcher} role="group" aria-label="Portfolio tools">
      <button type="button" aria-pressed={view === "ask"} onClick={() => setView("ask")}>Ask a question</button>
      <button type="button" aria-pressed={view === "browse"} onClick={() => setView("browse")}>Browse sources</button>
    </div>
    <div hidden={view !== "ask"}><AskKush onFollow={onFollow} aiEnabled={aiEnabled} guideContext={guideContext} /></div>
    <div hidden={view !== "browse"}><PortfolioSearch onFollow={onFollow} embedded /></div>
  </section>;
}
