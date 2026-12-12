"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

const film = "/precision/capsule-workflow.mp4";
const scenes = [
  { title: "Inspect", stamp: "00:00", start: 0, image: "sequence", width: 864, height: 718, caption: "Open a sequence of 24 generated images and inspect a frame in its original order." },
  { title: "Annotate", stamp: "00:05", start: 5.15, image: "annotation", width: 875, height: 700, caption: "Bookmark frame 8 and add a review note. Model scores appear separately." },
  { title: "Reopen", stamp: "00:10", start: 10.4, image: "reopen", width: 788, height: 630, caption: "Open the exported ZIP in an empty second workspace and inspect the import summary." },
  { title: "Verify", stamp: "00:13", start: 13.568, image: "restored", width: 900, height: 656, caption: "Frame 8, the note and the selected queue are present after reopening the project." },
] as const;

export function WorkflowFilm() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  const scene = scenes[sceneIndex];

  const chapterImage = scene.image === "sequence"
    ? "/studies/capsule/inspect-3x.webp"
    : `/studies/capsule/${scene.image}.webp`;

  function choose(index: number) {
    setSceneIndex(index);
    if (player.current) player.current.currentTime = scenes[index].start;
  }

  return (
    <figure className="workflow-exhibit" id="workflow-film" aria-labelledby="film-heading">
      <div className="film-preview">
        {playing ? (
          <video ref={player} controls playsInline muted width={1440} height={1040}
            aria-label="Capsule Review walkthrough with generated images" aria-describedby="workflow-caption"
            onTimeUpdate={event => {
              const time = event.currentTarget.currentTime;
              const chapter = scenes.reduce((current, item, index) => time >= item.start ? index : current, 0);
              setSceneIndex(chapter);
            }}
            onLoadedMetadata={() => {
              if (!player.current) return;
              player.current.currentTime = scene.start;
              void player.current.play().catch(() => {});
            }}>
            <source src={film} type="video/mp4" />
            <track kind="captions" src="/precision/capsule-workflow.vtt" srcLang="en" label="English" default />
          </video>
        ) : (
          <a className="film-watch" href={film + "#t=" + scene.start} aria-label="Play the review walkthrough"
            onClick={event => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              flushSync(() => setPlaying(true));
              player.current?.focus({ preventScroll: true });
            }}>
            <picture>
              {scene.image === "sequence" && <source
                srcSet="/studies/capsule/inspect-1x.webp 864w, /studies/capsule/inspect-2x.webp 1728w, /studies/capsule/inspect-3x.webp 2592w"
                sizes="(max-width: 690px) 92vw, (max-width: 1399px) 61vw, 864px"
              />}
              <Image unoptimized src={scene.image === "sequence" ? "/studies/capsule/inspect-1x.webp" : chapterImage}
                width={scene.width} height={scene.height} loading="eager" alt={scene.caption} />
            </picture>
            <span className="film-play-label"><span aria-hidden="true">▶</span> Play the review walkthrough</span>
          </a>
        )}
      </div>
      <div className="film-edit">
        <p className="figure-kicker">Recorded software · Generated frames</p>
        <h2 id="film-heading">One frame, <br /><i>two workspaces.</i></h2>
        <noscript><style>{".film-scenes {display:none}"}</style></noscript>
        <div className="film-scenes" role="group" aria-label="Walkthrough chapters">
          {scenes.map((item, index) => (
            <button key={item.title} type="button" aria-pressed={index === sceneIndex} onClick={() => choose(index)}>
              <Image unoptimized src={'/studies/capsule/' + item.image + '-thumb.webp'} alt="" width={item.width} height={item.height} loading="lazy" /><span>{item.title}</span><time>{item.stamp}</time>
            </button>
          ))}
        </div>
        <p className="film-annotation" aria-live="polite">{scene.caption}</p>
      </div>
      <figcaption id="workflow-caption">
        Walkthrough recorded with generated test images. The opening still was captured from the same software release. <a href={chapterImage}>Open this chapter image</a> · <a href={film} download>Download the recording</a> · <a href="/images/capsule-review/viewer-desktop.png">Full viewer capture</a> · <a href="/precision/restored-note.webp">Saved note</a>
      </figcaption>
    </figure>
  );
}
