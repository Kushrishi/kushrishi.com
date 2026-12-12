"use client";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { GUIDE_ANCHORS, type GuideAnchorId } from "@/server/harbor/guide-context";
import { openGuide, type GuideRequest } from "./GuideLinks";
import dynamic from "next/dynamic";
import Link from "next/link";
const Ask = dynamic(() => import("./atlas/AssistantPanel").then((m) => m.AssistantPanel), {
  loading: () => <p role="status">Opening the research guide…</p>,
});

class GuideBoundary extends Component<{ children: ReactNode; onFollow: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <section><h2>Research guide unavailable</h2><p>The project pages and their evidence remain available.</p><p><Link href="/cv" onClick={this.props.onFollow}>Academic CV</Link> · <Link href="/#work" onClick={this.props.onFollow}>Projects and sources</Link></p></section> : this.props.children;
  }
}
const Search = dynamic(() => import("./atlas/PortfolioSearch").then(m => m.PortfolioSearch));
const tracks = [
  { name: "Electric Dreams", slug: "electric-dreams" },
  { name: "A Kind Of Hope", slug: "a-kind-of-hope" },
];
type Preferences = {
  enabled: boolean;
  muted: boolean;
  volume: number;
  track: number;
};
const defaults: Preferences = {
  enabled: false,
  muted: false,
  volume: 0.35,
  track: 1,
};
const key = "harbor-radio-v1";
type Tool = "ask" | "sound" | "search";
function signal(type: string, trigger?: HTMLElement) {
  document.dispatchEvent(
    new CustomEvent("portfolio-" + type, { detail: trigger }),
  );
}
export function ToolButton({
  tool,
  children,
  guideAnchor,
}: {
  tool: Tool;
  children: React.ReactNode;
  guideAnchor?: GuideAnchorId;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={tool === "ask" ? "Ask Kush" : tool === "search" ? "Search portfolio" : undefined}
      onClick={(event) => tool === "ask" ? openGuide(event.currentTarget, guideAnchor) : signal(tool, event.currentTarget)}
    >
      {children}
    </button>
  );
}
export function PortfolioTools() {
  const audio = useRef<HTMLAudioElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const close = useRef<HTMLButtonElement>(null);
  const prefs = useRef(defaults);
  const [setting, setSetting] = useState(defaults),
    [tool, setTool] = useState<Tool | null>(null);
  const [guideAnchor, setGuideAnchor] = useState<GuideAnchorId | undefined>();
  const [playing, setPlaying] = useState(false),
    [message, setMessage] = useState("");
  const [duration, setDuration] = useState(0),
    [position, setPosition] = useState(0);
  const revision = useRef(0);
  const clock = (seconds: number) =>
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0");
  const update = useCallback((change: Partial<Preferences>) => {
    const next = { ...prefs.current, ...change };
    prefs.current = next;
    setSetting(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
    if (audio.current) {
      audio.current.muted = next.muted;
      audio.current.volume = next.volume;
    }
  }, []);
  const play = useCallback(
    async (explicit: boolean) => {
      const el = audio.current;
      if (!el) return;
      if (
        !explicit &&
        (!prefs.current.enabled || prefs.current.muted || document.hidden)
      )
        return;
      if (explicit) update({ enabled: true, muted: false });
      const url = "/audio/" + tracks[prefs.current.track].slug + ".m4a";
      if (el.getAttribute("src") !== url) el.src = url;
      const id = ++revision.current;
      try {
        await el.play();
        if (id === revision.current) setMessage("");
      } catch {
        if (id === revision.current)
          setMessage(
            el.error
              ? "Recording unavailable."
              : "Playback paused. Use Play to listen.",
          );
      }
    },
    [update],
  );
  useEffect(() => {
    let saved: Partial<Preferences> = {};
    try {
      saved = JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch {}
    let mounted = true;
    queueMicrotask(() => {
      if (!mounted) return;
      update({
        enabled: saved.enabled === true,
        muted: saved.muted === true,
        volume:
          typeof saved.volume === "number" && Number.isFinite(saved.volume)
            ? Math.min(1, Math.max(0, saved.volume))
            : defaults.volume,
        track: saved.track === 0 || saved.track === 1 ? saved.track : defaults.track,
      });
      void play(false);
    });
    const show = (t: Tool, event: Event) => {
      opener.current =
        (event as CustomEvent<HTMLElement>).detail ??
        (document.activeElement as HTMLElement);
      setTool(t);
      if (!dialog.current?.open) dialog.current?.showModal();
    };
    const sound = (event: Event) => {
        setPosition(audio.current?.currentTime || 0);
        show("sound", event);
      },
      ask = (event: Event) => {
        const detail: unknown = (event as CustomEvent<unknown>).detail;
        // Accept only the explicit in-process adapter shape and allowlisted ID.
        if (!detail || typeof detail !== "object" || Array.isArray(detail)) return;
        const request = detail as Partial<GuideRequest>;
        if (Object.keys(request).some(key => key !== "trigger" && key !== "anchor") ||
            !(request.trigger instanceof HTMLElement) ||
            (request.anchor !== undefined && !GUIDE_ANCHORS.some(a => a.id === request.anchor))) return;
        opener.current = request.trigger;
        setGuideAnchor(request.anchor);
        setTool("ask");
        if (!dialog.current?.open) dialog.current?.showModal();
      },
      search = (event: Event) => show("search", event);
    const hidden = () => {
      if (document.hidden) {
        revision.current++;
        audio.current?.pause();
      }
    };
    const events: [string, EventListener][] = [
      ["portfolio-sound", sound],
      ["portfolio-ask", ask],
      ["portfolio-search", search],
      ["visibilitychange", hidden],
    ];
    for (const [type, fn] of events) document.addEventListener(type, fn);
    return () => {
      mounted = false;
      for (const [type, fn] of events) document.removeEventListener(type, fn);
    };
  }, [update, play]);
  useEffect(() => {
    if (tool && dialog.current?.open) close.current?.focus();
  }, [tool]);
  function pause() {
    revision.current++;
    audio.current?.pause();
    update({ enabled: false });
    setMessage("");
  }
  return (
    <>
      <audio
        ref={audio}
        preload="none"
        loop
        onDurationChange={(e) =>
          setDuration(
            Number.isFinite(e.currentTarget.duration)
              ? e.currentTarget.duration
              : 0,
          )
        }
        onTimeUpdate={(e) => {
          if (tool === "sound") setPosition(e.currentTarget.currentTime);
        }}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setMessage("Recording unavailable.");
        }}
      />
      <dialog
        className={`utility-dialog${tool === "ask" ? " guide-dialog" : ""}`}
        ref={dialog}
        onKeyDownCapture={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            dialog.current?.close();
          }
        }}
        aria-label={tool === "sound" ? "Listening room" : tool === "ask" ? "Ask Kush research guide" : "Search portfolio"}
        onCancel={event => { event.preventDefault(); dialog.current?.close(); }}
        onClose={() => {
          setTool(null);
          if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
          opener.current = null;
        }}
      >
        {tool && (
          <>
            <button
              type="button"
              className="close-tool"
              ref={close}
              onClick={() => dialog.current?.close()}
            >
              Close
            </button>
            {tool === "search" ? <Search onFollow={() => dialog.current?.close()} /> : tool === "ask" ? (
              <div className="guide-scroll" data-guide-scroll role="region" aria-label="Research guide content" tabIndex={0}><GuideBoundary onFollow={() => dialog.current?.close()}><Ask onFollow={() => dialog.current?.close()} guideContext={guideAnchor ? { anchor: guideAnchor } : undefined} /></GuideBoundary></div>
            ) : (
              <section>
                <h2>Listening room</h2>
                <p>Music by Scott Buckley</p>
                <label>
                  Recording
                  <select
                    value={setting.track}
                    onChange={(e) => {
                      const active = playing;
                      revision.current++;
                      audio.current?.pause();
                      update({ track: Number(e.target.value) });
                      setMessage("");
                      setDuration(0);
                      setPosition(0);
                      if (active) void play(false);
                      else if (audio.current) {
                        audio.current.removeAttribute("src");
                        audio.current.load();
                      }
                    }}
                  >
                    {tracks.map((t, i) => (
                      <option key={t.slug} value={i}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="player-actions">
                  <button onClick={() => (playing ? pause() : void play(true))}>
                    {playing ? "Pause" : "Play"}
                  </button>
                  <button
                    aria-pressed={setting.muted}
                    onClick={() => {
                      const muted = !setting.muted;
                      update({ muted });
                      if (muted) audio.current?.pause();
                    }}
                  >
                    {setting.muted ? "Unmute" : "Mute"}
                  </button>
                </div>
                <label>
                  Position · {clock(position)} / {clock(duration)}
                  <input
                    type="range"
                    min="0"
                    max={duration || 1}
                    step=".1"
                    disabled={!duration}
                    value={Math.min(position, duration)}
                    onChange={(e) => {
                      if (audio.current && duration) {
                        audio.current.currentTime = Number(e.target.value);
                        setPosition(Number(e.target.value));
                      }
                    }}
                  />
                </label>
                <label>
                  Volume
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={setting.volume}
                    onChange={(e) => update({ volume: Number(e.target.value) })}
                  />
                </label>
                <p role="status">
                  {message ||
                    (setting.muted ? "Muted" : playing ? "Playing" : "Paused")}
                </p>
                <p className="license-credit">
                  <a
                    href={
                      "https://www.scottbuckley.com.au/library/" +
                      tracks[setting.track].slug +
                      "/"
                    }
                  >
                    {tracks[setting.track].name}
                  </a>{" "}
                  ·{" "}
                  <a href="https://creativecommons.org/licenses/by/4.0/">
                    CC BY 4.0
                  </a>{" "}
                  · AAC adaptation
                </p>
              </section>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
