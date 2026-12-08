"use client";

import { useEffect, useRef } from "react";

// Keep optional exhibits collapsed unless a visitor follows their source link.
export function useLinkedDisclosure() {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const reveal = () => {
      const details = ref.current;
      if (details && location.hash.slice(1) === details.id) details.open = true;
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return ref;
}
