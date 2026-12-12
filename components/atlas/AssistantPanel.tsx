"use client";
import { AskKush, type GuideBinding } from "./AskKush";
import styles from "./AssistantPanel.module.css";

// This build flag exposes only an opt-in control. Production capability still
// requires the server funding, privacy, evaluation and release gates.
export function AssistantPanel({ onFollow, guideContext }: { onFollow?: () => void; guideContext?: GuideBinding } = {}) {
  const aiEnabled = process.env.NEXT_PUBLIC_KUSH_AI === "enabled";
  return <section className={styles.panel} aria-label="Portfolio assistant">
    <AskKush onFollow={onFollow} aiEnabled={aiEnabled} guideContext={guideContext} />
  </section>;
}
