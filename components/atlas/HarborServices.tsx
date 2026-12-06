"use client";
import { useEffect, useRef, useState } from "react";
import { lookupPublicSources } from "@/public/harbor/services.mjs";
import { atlasProjects } from "./projects";
export const sources = [
  {
    href: "/cv",
    title: "Kush Rishi · CV",
    description:
      "GNSS Analyst at Xona. Geomatics Engineering, University of Calgary, With Distinction.",
  },
  ...Object.values(atlasProjects).map((p) => ({
    href: p.href,
    title: p.title,
    description: [p.description, p.evidence, p === atlasProjects.capsule ? "Review tools include bookmarks and notes." : p === atlasProjects.mrf ? "Inspect classifier predictions case by case." : ""].filter(Boolean).join(" "),
  })),
];
export function Lighthouse() {
  const [query, setQuery] = useState("");
  const hits = lookupPublicSources(query, sources);
  return (
    <>
      <label htmlFor="harbor-search">Search the portfolio</label>
      <input
        id="harbor-search"
        type="search"
        value={query}
        maxLength={160}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Try registration, bookmarks or GNSS"
      />
      <p>Search runs on this device across the CV and four project records.</p>
      {query.trim() && (
        <div aria-live="polite">
          {hits.length ? (
            hits.map(({ s }) => (
              <article key={s.href}>
                <a href={s.href}>{s.title} →</a>
                <p>{s.description}</p>
              </article>
            ))
          ) : (
            <p>No matching source. Try a project name or a measurement term.</p>
          )}
        </div>
      )}
      <p>
        <a href="/cv">Open CV</a> ·{" "}
        <a href="mailto:kush.rishi@alumni.ucalgary.ca">Email Kush</a>
      </p>
    </>
  );
}
export function Radio() {
  const audio = useRef<AudioContext | null>(null),
    gain = useRef<GainNode | null>(null);
  const [playing, setPlaying] = useState(false),
    [volume, setVolume] = useState(0.18),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    const stop = () => {
      if (document.hidden) {
        void audio.current?.suspend();
        setPlaying(false);
      }
    };
    const hush=()=>{void audio.current?.suspend();setPlaying(false)};
    document.addEventListener("harbor-track-start",hush);
    document.addEventListener("visibilitychange", stop);
    return () => {
      document.removeEventListener("harbor-track-start",hush);
      document.removeEventListener("visibilitychange", stop);
      void audio.current?.close();
      audio.current = null;
    };
  }, []);
  async function toggle() {
    try {
      if (playing) {
        await audio.current?.suspend();
        setPlaying(false);
        return;
      }
      if (!audio.current) {
        const ctx = new AudioContext();
        audio.current = ctx;
        const g = ctx.createGain();
        gain.current = g;
        g.gain.value = volume * 0.24;
        g.connect(ctx.destination);
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
          data = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < data.length; i++) {
          last = (last + Math.random() * 0.035 - 0.0175) / 1.018;
          data[i] =
            last * (0.65 - 0.35 * Math.cos((2 * Math.PI * i) / data.length));
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.connect(g);
        src.start();
      }
      document.dispatchEvent(new Event("harbor-ambience-start"));
      await audio.current.resume();
      setPlaying(true);
    } catch {
      setFailed(true);
      setPlaying(false);
    }
  }
  return (
    <>
      <p>
        Harbor FM plays an original, locally synthesized shoreline ambience.
      </p>
      <button onClick={toggle} aria-pressed={playing}>
        {playing ? "Pause Harbor FM" : "Play Harbor FM"}
      </button>{" "}
      <label>
        Volume{" "}
        <input
          type="range"
          min="0"
          max="1"
          step=".01"
          value={volume}
          onChange={(e) => {
            const v = Number(e.target.value);
            setVolume(v);
            if (gain.current) gain.current.gain.value = v * 0.24;
          }}
        />
      </label>
      {failed && <p>Audio is unavailable in this browser.</p>}
    </>
  );
}
