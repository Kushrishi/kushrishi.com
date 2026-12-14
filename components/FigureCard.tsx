"use client";

import Link from "next/link";
import { useRef } from "react";
import type { ReactNode } from "react";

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
  const titleId = `zoom-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className="thumb">
      {href ? <Link href={href} tabIndex={-1} aria-hidden="true">{children}</Link> : children}
      <button type="button" className="zoom" aria-label={`Enlarge the ${title} figure`} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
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
          {children}
          <figcaption>{caption} <a href={source}>Source data</a>.</figcaption>
        </figure>
      </dialog>
    </div>
  );
}
