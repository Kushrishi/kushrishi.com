"use client";
import { AskKush, type GuideBinding } from "./AskKush";
import styles from "./AssistantPanel.module.css";

// AskKush checks /api/ask itself and falls back to local answers when AI is off.
export function AssistantPanel({ onFollow, guideContext }: { onFollow?: () => void; guideContext?: GuideBinding } = {}) {
  return <section className={styles.panel} aria-label="Portfolio assistant">
    <AskKush onFollow={onFollow} guideContext={guideContext} />
  </section>;
}
