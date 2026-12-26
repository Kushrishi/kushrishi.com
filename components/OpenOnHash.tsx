"use client";

import { useEffect } from "react";

// Sections folded into <details> still answer links like #trust: open the
// one the address points to (or that contains it), then bring it into view.
export function OpenOnHash() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      let el: HTMLElement | null = target;
      let changed = false;
      while (el) {
        if (el instanceof HTMLDetailsElement && !el.open) { el.open = true; changed = true; }
        el = el.parentElement;
      }
      if (changed) target.scrollIntoView();
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
