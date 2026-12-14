"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";

// Shows the data-tip of whatever figure mark is under the pointer.
// Details on demand: the figure stays clean until someone asks.
function Tips({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const tipBox = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ text: string; x: number; y: number; flip: boolean } | null>(null);
  // Keep the label inside the figure: place it beside the pointer, then clamp.
  useLayoutEffect(() => {
    const el = tipBox.current, rect = box.current?.getBoundingClientRect();
    if (!el || !rect || !tip) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    let left = tip.flip ? tip.x - w - 14 : tip.x + 14;
    left = Math.min(Math.max(left, 6), rect.width - w - 6);
    let top = tip.y - h - 10;
    if (top < 6) top = tip.y + 18;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }, [tip]);
  function move(event: PointerEvent<HTMLDivElement>) {
    const mark = (event.target as Element).closest("[data-tip]");
    const rect = box.current?.getBoundingClientRect();
    if (!mark || !rect) return setTip(null);
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    setTip({ text: mark.getAttribute("data-tip") || "", x, y, flip: x > rect.width * 0.55 });
  }
  return (
    <div ref={box} className="tips" onPointerMove={move} onPointerDown={move}
      onPointerLeave={event => { if (event.pointerType === "mouse") setTip(null); }}>
      {children}
      {tip && (
        <div ref={tipBox} className="tip" role="presentation">
          {tip.text}
        </div>
      )}
    </div>
  );
}

// The project figure with its magnifier. Every project uses this same card,
// on the home page and at the top of its own page.
export function FigureCard({ title, href, caption, source, children }: {
  title: string;
  href?: string;
  caption: string;
  source: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The enlarged copy is only built once someone asks for it.
  const [opened, setOpened] = useState(false);
  const titleId = `zoom-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className="thumb">
      <Tips>{href ? <Link href={href} tabIndex={-1} aria-hidden="true">{children}</Link> : children}</Tips>
      <button type="button" className="zoom" aria-label={`Enlarge the ${title} figure`} aria-haspopup="dialog" onClick={() => { setOpened(true); dialog.current?.showModal(); }}>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6" stroke="currentColor" strokeWidth="1.8" />
          <path d="m15 15 5.5 5.5M10.5 8v5M8 10.5h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      <dialog ref={dialog} className="lightbox" aria-labelledby={titleId}
        onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}>
        <div className="lightbox-bar">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="lightbox-close" aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
        </div>
        <figure style={{ margin: 0 }}>
          {opened && <Tips>{children}</Tips>}
          <figcaption>{caption} Point at or tap any mark for its value. <a href={source}>Source data</a>.</figcaption>
        </figure>
      </dialog>
    </div>
  );
}
