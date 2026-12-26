"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { svgPoint } from "@/lib/svg-point";
import { spreadEllipse } from "@/lib/error-ellipse";
import ct from "@/data/figures/hero-ct.json";

// The site's signature: one slice of a real chest CT (Lung-DIR-QA case 20) and
// an enlarged view of a point where a lung vessel branches, marked in the
// dataset. Each dot is where one alignment of two scans of these lungs puts
// that branch. The ring is the region expected to hold 95% of the dots (a
// prediction ellipse, lib/error-ellipse.ts): how much simulated alignments
// vary here, not a calibrated bound on the true error. Alignments are simulated: they scatter more
// along the vessel than across it, because a tube looks the same as you slide
// along it. Tap to add one and watch the ring respond. Images come from
// scripts/figures/hero_ct.py.

// Drawing units: the enlarged view is 936 units wide whatever the image's pixel size.
const K = 936 / ct.zoom.width;
const W = 936, H = ct.zoom.height * K;
const MM = ct.zoom.pxPerMm * K;
const [LX, LY] = ct.zoom.landmark.map(v => v * K);
const ANGLE = (ct.zoom.vesselDeg * Math.PI) / 180;
const ALONG = 2.4 * MM, ACROSS = 0.95 * MM; // simulated spread, 1 standard deviation
const START = 10, MAX = 40;
const MAX_OWN = 12; // your readings kept when the view starts over
const SW = ct.slice.width, SH = ct.slice.height, GUTTER = 44;
const [BX, BY, BW, BH] = ct.slice.box;

type P = { x: number; y: number; own?: boolean };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function gauss(r: () => number) {
  const u = Math.max(r(), 1e-9), v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function reading(r: () => number): P {
  const along = gauss(r) * ALONG, across = gauss(r) * ACROSS;
  return { x: LX + along * Math.cos(ANGLE) - across * Math.sin(ANGLE), y: LY + along * Math.sin(ANGLE) + across * Math.cos(ANGLE) };
}
function initial() {
  const r = rng(11);
  return Array.from({ length: START }, () => reading(r));
}
function median(values: number[]) {
  const s = [...values].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function MeasurementField() {
  const [points, setPoints] = useState<P[]>(initial);
  const [running, setRunning] = useState(true);
  const [reduced, setReduced] = useState(false);
  const random = useRef(rng(2026));
  const root = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  // Marks the figure as live once the script runs (tests wait for it).
  useEffect(() => { root.current?.setAttribute("data-ready", ""); }, []);

  // Only animate while the figure is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduced || !running || !visible) return;
    const id = window.setInterval(() => {
      // When the view fills up it starts over, but readings you added stay.
      setPoints(ps => (ps.length >= MAX ? [...initial(), ...ps.filter(p => p.own).slice(-MAX_OWN)] : [...ps, reading(random.current)]));
    }, 600);
    return () => window.clearInterval(id);
  }, [reduced, running, visible]);

  // The screen transform maps the pointer exactly, whatever the size, zoom or scroll.
  function addAt(svg: SVGSVGElement, clientX: number, clientY: number) {
    const pt = svgPoint(svg, clientX, clientY);
    if (!pt) return;
    const x = Math.min(Math.max(pt.x, 0), W), y = Math.min(Math.max(pt.y, 0), H);
    setPoints(ps => {
      const next = [...ps, { x, y, own: true }];
      if (next.length <= MAX) return next;
      // Drop the oldest generated reading first, so your own stay on screen.
      const i = next.findIndex(p => !p.own);
      return i === -1 ? next.slice(1) : [...next.slice(0, i), ...next.slice(i + 1)];
    });
  }

  // Pointer events, not click: phone browsers move a tap's click toward the
  // nearest tappable thing, which put readings beside the finger. A press that
  // turns into a scroll is cancelled by the browser and adds nothing.
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  function onPointerDown(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
  function onPointerUp(event: PointerEvent<SVGSVGElement>) {
    const start = press.current;
    press.current = null;
    if (!start || start.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) return;
    addAt(event.currentTarget, start.x, start.y);
  }

  const e = spreadEllipse(points)!; // always START or more readings
  const own = points.filter(p => p.own).length;
  const miss = median(points.map(p => Math.hypot(p.x - LX, p.y - LY))) / MM;
  return (
    <figure ref={root} className="field" aria-labelledby="field-caption">
      <div className="field-views">
        {/* Plain lazy images, so the scan never competes with the page text for bandwidth. */}
        <div className="field-slice">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/hero/ct-slice-1x.webp" srcSet="/media/hero/ct-slice-1x.webp 1x, /media/hero/ct-slice.webp 2x" width={SW} height={SH} alt="" loading="lazy" decoding="async" />
          <svg viewBox={`0 0 ${SW + GUTTER} ${SH}`} aria-hidden="true">
            <rect x={BX} y={BY} width={BW} height={BH} className="field-box" />
            <path d={`M${BX + BW} ${BY}L${SW + GUTTER} 0M${BX + BW} ${BY + BH}L${SW + GUTTER} ${SH}`} className="field-link" />
            <text x="6" y="24" className="field-side">R</text>
            <text x={SW - 6} y="24" className="field-side" textAnchor="end">L</text>
          </svg>
        </div>
        <div className="field-zoom">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/hero/ct-zoom.webp" width={W} height={H} alt="" loading="lazy" decoding="async" />
          <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (press.current = null)} aria-hidden="true" data-testid="field">
            <ellipse cx={e.mx} cy={e.my} rx={e.a} ry={e.b} transform={`rotate(${e.theta} ${e.mx} ${e.my})`} className="field-ellipse" />
            {points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.own ? 11 : 7} className={p.own ? "field-own" : "field-dot"} style={{ opacity: p.own ? 1 : 0.45 + 0.55 * ((i + 1) / points.length) }} />)}
            <g className="field-mark">
              <circle cx={LX} cy={LY} r="13" />
              <path d={`M${LX - 30} ${LY}h17M${LX + 13} ${LY}h17M${LX} ${LY - 30}v17M${LX} ${LY + 13}v17`} />
            </g>
            <g className="field-scale" transform={`translate(36 ${H - 36})`}>
              <path d={`M0 0h${5 * MM}`} />
              <text x={(5 * MM) / 2} y="-14" textAnchor="middle">5 mm</text>
            </g>
          </svg>
          <div className="field-readout" aria-live="off">
            <span>{e.n} alignments{own ? `, ${own} yours` : ""}</span>
            <span>Typical spread {miss.toFixed(1)} mm</span>
            <span>95% land inside the ring</span>
          </div>
        </div>
      </div>
      <figcaption id="field-caption" className="field-caption">
        <div>
          <p>A real chest CT, with the boxed area enlarged. Each dot is where one alignment of two scans puts the marked vessel branch (+), and the ring holds 95% of them. It shows how much simulated alignments vary, not a calibrated bound on the true error; whether that spread tracks <Link href="/notes/how-far-to-trust-an-alignment">real error</Link> is what TrueMargin tests. Tap to add your own.</p>
          <p className="field-credit">Alignments are simulated. Scan: <a href="https://doi.org/10.5281/zenodo.8200423">Lung-DIR-QA</a> case 20 (Criscuolo et al., 2024, CC BY 4.0), originally from <a href="https://doi.org/10.7937/K9/TCIA.2016.JGNIHEP5">TCGA-LUAD</a> (The Cancer Imaging Archive, CC BY 3.0), shown in a lung window. The enlarged view is the brightest voxel through a {ct.zoom.slabMm} mm slab, smoothly resampled.</p>
        </div>
        {!reduced && (
          <button type="button" className="field-toggle" onClick={() => setRunning(r => !r)} aria-pressed={!running} aria-label="Pause the animation">
            {running ? "Pause" : "Resume"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
