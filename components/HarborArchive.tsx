"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const Harbor = dynamic(
  () => import("./atlas/ResearchAtlas").then((m) => m.ResearchAtlas),
  {
    loading: () => <p role="status">Opening the spatial map…</p>,
  },
);
const anchors = new Set([
  "atlas",
  "atlas-canvas",
  "destination",
  "ask-kush-trigger",
  "harbor-guide",
  "harbor-title",
]);
export function HarborArchive() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const reveal = () => {
      if (anchors.has(location.hash.slice(1))) setOpen(true);
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  useEffect(() => {
    if (!open || !anchors.has(location.hash.slice(1))) return;
    const target = location.hash.slice(1);
    const observer = new MutationObserver(() => {
      const element = document.getElementById(target);
      if (element) {
        element.scrollIntoView({ behavior: "instant" });
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [open]);
  return (
    <section
      className="alignment-extra ob-container"
      id="harbor-title"
      aria-label="Spatial map"
    >
      <button
        className="ob-inline"
        type="button"
        aria-expanded={open}
        aria-controls="archived-world"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close the spatial map" : "Open the spatial map"}
      </button>
      <div id="archived-world">{open && <Harbor />}</div>
    </section>
  );
}
