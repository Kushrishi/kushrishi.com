"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

const film = "/precision/capsule-workflow.mp4";

export function WorkflowFilm() {
  const [opened, setOpened] = useState(false);
  const player = useRef<HTMLVideoElement>(null);

  if (opened) {
    return (
      <video
        ref={player}
        width={1440}
        height={1040}
        controls
        playsInline
        muted
        preload="auto"
        poster="/precision/capsule-workflow.webp"
        aria-label="Capsule Review walkthrough with generated images"
        aria-describedby="workflow-caption"
        tabIndex={0}
      >
        <source src={film} type="video/mp4" />
        <track kind="captions" src="/precision/capsule-workflow.vtt" srcLang="en" label="English" default />
      </video>
    );
  }

  return (
    <a
      className="workflow-play"
      href={film}
      aria-describedby="workflow-caption"
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        flushSync(() => setOpened(true));
        const video = player.current;
        if (video) {
          video.focus({ preventScroll: true });
          // Native controls remain available if the browser requires another gesture.
          void video.play().catch(() => {});
        }
      }}
    >
      <Image src="/precision/capsule-workflow.webp" width={1440} height={1040}
        alt="" unoptimized sizes="(max-width: 900px) 100vw, 800px" />
      <span>Play the review walkthrough</span>
    </a>
  );
}
