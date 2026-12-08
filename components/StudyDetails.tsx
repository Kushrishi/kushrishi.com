"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function StudyDetails({ id, title, children, showOnPhone }: {
  id: string;
  title: string;
  children: ReactNode;
  showOnPhone: boolean;
}) {
  const element = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const details = element.current;
    if (!details) return;
    const narrow = window.matchMedia("(max-width: 690px)");
    const selected = () => {
      const target = document.getElementById(location.hash.slice(1));
      return !!target && details.contains(target);
    };
    const respond = () => { details.open = !narrow.matches || showOnPhone || selected(); };
    const follow = () => { if (selected()) details.open = true; };
    let wasOpen = details.open;
    const expandForPrint = () => { wasOpen = details.open; details.open = true; };
    const restoreAfterPrint = () => { details.open = wasOpen; };
    respond();
    narrow.addEventListener("change", respond);
    window.addEventListener("hashchange", follow);
    window.addEventListener("beforeprint", expandForPrint);
    window.addEventListener("afterprint", restoreAfterPrint);
    return () => {
      narrow.removeEventListener("change", respond);
      window.removeEventListener("hashchange", follow);
      window.removeEventListener("beforeprint", expandForPrint);
      window.removeEventListener("afterprint", restoreAfterPrint);
    };
  }, [showOnPhone]);
  return (
    <details open ref={element} className="study-disclosure" id={id}>
      <summary><h2>{title}</h2></summary>
      <div className="study-section">{children}</div>
    </details>
  );
}
