import type { Metadata } from "next";
import { ProjectFigure } from "@/components/figures/Figures";
import { ProjectPicture } from "@/components/ProjectPicture";
import { work, workIn, type Work } from "@/lib/work";

// The style kit: palette, type and every rendered asset in one place.
// scripts/figures/render-media.mjs screenshots the elements on this page to
// make share images, README images and profile cards. Not linked or indexed.
export const metadata: Metadata = { title: "Style kit | Kush Rishi", robots: { index: false, follow: false } };

const swatches = [
  ["paper", "#f7f6f2"], ["panel", "#edeee8"], ["ink", "#16201d"], ["muted", "#59645f"],
  ["rule", "#dfddd4"], ["accent", "#1f5c4f"], ["mark", "#c0702a"], ["quiet", "#b9c2bc"],
];

function Card({ id, w, h, children }: { id: string; w: number; h: number; children: React.ReactNode }) {
  return <div id={id} className="kit-card" style={{ width: w, height: h }}>{children}</div>;
}

function ProjectCard({ p, w, h }: { p: Work; w: number; h: number }) {
  // Share cards keep a wide side margin: LinkedIn's mobile app crops link
  // images to about 1.65:1, cutting roughly 6.5% from each side of a 1.91:1 card.
  const share = w / h > 1.85;
  const figW = Math.round(w * (share ? 0.44 : 0.5));
  return (
    <div className="kit-social" style={{ padding: share ? `${Math.round(h * 0.1)}px ${Math.round(w * 0.11)}px` : Math.round(h * 0.1) }}>
      <div className="kit-text">
        <p className="kit-name">Kush Rishi · {p.field}</p>
        <p className="kit-title" style={{ fontSize: Math.round(h * (share ? 0.115 : 0.135)) }}>{p.title}</p>
        <p className="kit-question" style={{ fontSize: Math.round(h * 0.042) }}>{p.question}</p>
        <p className="kit-url">kushrishi.com</p>
      </div>
      {/* Every card uses the project's one shared picture (components/ProjectPicture). */}
      <div className="kit-fig" style={{ width: figW }}><ProjectPicture id={p.id} tag /></div>
    </div>
  );
}

function HomeCard({ w, h }: { w: number; h: number }) {
  return (
    <div className="kit-home" style={{ padding: `${Math.round(h * 0.1)}px ${Math.round(w * (w / h > 1.85 ? 0.11 : 0.06))}px` }}>
      <p className="kit-title" style={{ fontSize: Math.round(h * 0.15) }}>Kush Rishi</p>
      <p className="kit-question" style={{ fontSize: Math.round(h * 0.045), maxWidth: "80%" }}>Open research software for medical images and physiological signals, tested for how far each reading can be trusted.</p>
      <div className="kit-strip">{workIn("medicine").map(p => <ProjectPicture key={p.id} id={p.id} />)}</div>
      <p className="kit-url">kushrishi.com</p>
    </div>
  );
}

export default function Kit() {
  return (
    <main className="kit">
      <style>{`
        .kit{padding:40px;display:grid;gap:40px;justify-items:start;color-scheme:light}
        .kit-swatches{display:flex;gap:12px;flex-wrap:wrap}
        .kit-swatches div{width:120px;font-size:13px}
        .kit-swatches span{display:block;height:64px;border-radius:6px;border:1px solid #dfddd4;margin-bottom:6px}
        .kit-card{background:#f7f6f2;overflow:hidden;position:relative}
        .kit-figure{width:800px}
        .kit-social{display:flex;align-items:center;gap:5%;height:100%;box-sizing:border-box}
        .kit-text{flex:1;display:flex;flex-direction:column;height:100%;justify-content:center;gap:.9em}
        .kit-name{font:600 15px/1.3 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:#59645f}
        .kit-title{font-family:var(--display);line-height:1;letter-spacing:-.02em;color:#16201d}
        .kit-question{font-family:var(--sans);line-height:1.35;color:#16201d;text-wrap:balance}
        .kit-url{font:600 15px/1 var(--sans);color:#1f5c4f;margin-top:auto}
        .kit-fig{flex:none}
        .kit-home{display:flex;flex-direction:column;gap:18px;height:100%;box-sizing:border-box}
        .kit-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:auto}
        .kit-card > .pp{height:100%;border-radius:0}
      `}</style>
      <h1 style={{ fontFamily: "var(--display)", fontSize: 48 }}>Style kit</h1>
      <div className="kit-swatches">{swatches.map(([n, c]) => <div key={n}><span style={{ background: c }} />{n}<br />{c}</div>)}</div>
      {work.map(p => (
        <div key={p.id} id={`figure-${p.id}`} className="kit-figure"><ProjectFigure id={p.id} label={p.figure.alt} /></div>
      ))}
      <Card id="social-home" w={1200} h={630}><HomeCard w={1200} h={630} /></Card>
      {work.map(p => <Card key={p.id} id={`social-${p.id}`} w={1200} h={630}><ProjectCard p={p} w={1200} h={630} /></Card>)}
      <Card id="github-home" w={1280} h={640}><HomeCard w={1280} h={640} /></Card>
      {work.map(p => <Card key={p.id} id={`github-${p.id}`} w={1280} h={640}><ProjectCard p={p} w={1280} h={640} /></Card>)}
      {/* README heroes: the same picture alone, with its one-line label. */}
      {work.map(p => <Card key={p.id} id={`hero-${p.id}`} w={800} h={500}><ProjectPicture id={p.id} tag /></Card>)}
    </main>
  );
}
