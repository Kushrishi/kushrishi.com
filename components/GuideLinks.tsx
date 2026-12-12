"use client";

import { GUIDE_ANCHORS, type GuideAnchorId } from "@/server/harbor/guide-context";
import { GUIDE_DESTINATIONS } from "./guide-bindings";
import styles from "./GuideLinks.module.css";

export type GuideRequest = { trigger: HTMLElement; anchor?: GuideAnchorId };

export function openGuide(trigger: HTMLElement, anchor?: GuideAnchorId) {
  document.dispatchEvent(new CustomEvent<GuideRequest>("portfolio-ask", { detail: { trigger, anchor } }));
}

/** Each button supplies only its reviewed finite identifier. */
export function GuideLinks({ anchors, label = "Explore with Ask Kush" }: {
  anchors: readonly GuideAnchorId[];
  label?: string;
}) {
  if (!anchors.length) return null;
  return <div className={styles.links} role="group" aria-label={label}>
    <span className={styles.label}>Ask Kush</span>
    {anchors.map(id => {
      const anchor = GUIDE_ANCHORS.find(item => item.id === id);
      if (!anchor) return null;
      return <button key={id} type="button" aria-haspopup="dialog"
        data-guide-anchor={id} data-guide-source={GUIDE_DESTINATIONS[id]}
        onClick={event => openGuide(event.currentTarget, id)}>
        {anchor.label}<span aria-hidden="true"> →</span>
      </button>;
    })}
  </div>;
}
