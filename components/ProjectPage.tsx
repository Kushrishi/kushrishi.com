import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Header, Footer } from "./SiteChrome";
import { JsonLd, projectGraph } from "./structured-data";
import { WorkFigure } from "./WorkFigure";
import { work, workById, type WorkId } from "@/lib/work";
import { trustById } from "@/lib/trust";
import { TrustSection } from "./trust/Trust";
import { OpenOnHash } from "./OpenOnHash";
import { TrueMarginLead, truemarginLeadSource, truemarginLeadMore } from "./TrueMarginLead";
import { BreathLensLead, BreathLensKey, breathlensLeadSource } from "./BreathLensLead";
import { CapsuleWaffle, CapsuleKey, capsuleLeadSource } from "./CapsuleWaffle";
import "./project-page.css";

export type Section = { id: string; title: string; body: ReactNode };

export function projectMetadata(id: WorkId): Metadata {
  const p = workById[id];
  const title = `${p.title} | Kush Rishi`;
  return {
    title,
    description: p.summary,
    alternates: { canonical: p.href },
    openGraph: { title, description: p.question, url: p.href, type: "article" },
    twitter: { card: "summary_large_image", title, description: p.question },
  };
}

// Every project page has the same shape: the question, one result, one large
// real figure, then what was found and its limits. Everything else (how it was
// built, every test, each result's evidence) is one tap away, folded below.
// Only the project's tint changes from page to page.
const tint: Record<WorkId, string> = {
  truemargin: "tint-truemargin", breathlens: "tint-breathlens", capsule: "tint-capsule", mrf: "tint-mrf", navigation: "tint-navigation",
};
const shown = new Set(["found", "limits", "try"]);
/** Projects whose first screen has its own real picture; their chart moves to the result. */
const LEADS: string[] = ["truemargin", "breathlens", "capsule"];

export function ProjectPage({ id, languages, links, sections, cite }: {
  id: WorkId;
  languages: string[];
  links: { label: string; href: string }[];
  sections: Section[];
  cite: string;
}) {
  const p = workById[id];
  const index = work.findIndex(w => w.id === id);
  const prev = work[(index - 1 + work.length) % work.length];
  const next = work[(index + 1) % work.length];
  // Every project closes its findings with the same trust section, placed
  // after "What it does not show" so the limits and the checks sit together.
  const trust: Section = { id: "trust", title: "Each result and its evidence", body: <TrustSection report={trustById[id]} /> };
  const at = sections.findIndex(s => s.id === "limits");
  const all = at < 0 ? [...sections, trust] : [...sections.slice(0, at + 1), trust, ...sections.slice(at + 1)];
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <JsonLd data={projectGraph(id, languages)} />
      <Header current="work" />
      <OpenOnHash />
      <main id="main" className={`wrap project ${tint[id]}`}>
        {/* The first screen: one large real image and one plain sentence.
            The full result, with its losses and limits, is one tap below. */}
        <div className="lead-grid">
          <figure className="lead-figure">
            {id === "truemargin" ? <TrueMarginLead priority /> : id === "breathlens" ? <><BreathLensLead /><BreathLensKey /></> : id === "capsule" ? <><div className="cap-lead"><CapsuleWaffle /></div><CapsuleKey /></> : <WorkFigure project={p} link={false} />}
            {!LEADS.includes(id) && <Caption text={p.figure.caption} />}
          </figure>
          <div className="lead-side">
            <p className="crumbs"><Link href="/#work">Work</Link> / {p.field}</p>
            <header className="project-head">
              <h1>{p.title}</h1>
              <p className="question">{p.question}</p>
            </header>
            <p className="plain">{p.plain}</p>
            {id === "truemargin" && (
              <div className="lead-source">
                <p>{truemarginLeadSource}</p>
                <details className="caption-more"><summary>About this image</summary><p>{truemarginLeadMore}</p></details>
              </div>
            )}
            {id === "breathlens" && <div className="lead-source"><p>{breathlensLeadSource}</p></div>}
            {id === "capsule" && <div className="lead-source"><p>{capsuleLeadSource}</p></div>}
            <a className="lead-more" href="#result">Full result, losses and limits</a>
          </div>
        </div>
        <section id="result" aria-labelledby="result-h" className="result">
          <h2 id="result-h">The result</h2>
          <p className="callout">{p.finding}</p>
          {LEADS.includes(id) && (
            <figure className="result-figure">
              <WorkFigure project={p} link={false} />
              <Caption text={p.figure.caption} />
            </figure>
          )}
        </section>
        <dl className="facts project-facts">
          <div><dt>Status</dt><dd>{p.status}</dd></div>
          <div><dt>Started</dt><dd>{p.started}</dd></div>
          <div><dt>Built with</dt><dd>{languages.join(", ")}</dd></div>
          {p.data && <div className="fact-wide"><dt>Data</dt><dd>{p.data}</dd></div>}
          {p.compared && <div className="fact-wide"><dt>Compared with</dt><dd>{p.compared.text} <a href={p.compared.href}>Comparison</a></dd></div>}
          {p.group === "medicine" && <div><dt>Use</dt><dd>Research only, not for clinical use.</dd></div>}
          <div><dt>Links</dt><dd className="links">
            <a href={p.code}>Code</a>
            {p.demo && <a href={p.demo.href}>{p.demo.label}</a>}
            {links.map(l => <a key={l.href} href={l.href}>{l.label}</a>)}
          </dd></div>
        </dl>
        <div className="prose project-prose">
          {all.filter(s => shown.has(s.id)).map(s => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
              <h2 id={`${s.id}-h`}>{s.title}</h2>
              {s.body}
            </section>
          ))}
          <p className="next-step"><span className="eyebrow">Next</span> {trustById[id].nextCheck}</p>
          <div className="folds">
            {all.filter(s => !shown.has(s.id)).map(s => (
              <details key={s.id} id={s.id} className="fold">
                <summary><h2 id={`${s.id}-h`}>{s.title}</h2></summary>
                <div className="fold-body">{s.body}</div>
              </details>
            ))}
            <details id="cite" className="fold">
              <summary><h2 id="cite-h">Cite</h2></summary>
              <div className="fold-body"><p className="cite">{cite}</p></div>
            </details>
          </div>
        </div>
        <nav className="pager" aria-label="More work">
          <Link href={prev.href}><span>Previous</span><strong>{prev.title}</strong></Link>
          <Link href={next.href}><span>Next</span><strong>{next.title}</strong></Link>
        </nav>
      </main>
      <Footer />
    </>
  );
}

export function Shot({ src, alt, caption, width, height }: { src: string; alt: string; caption: ReactNode; width: number; height: number }) {
  return (
    <figure className="shot">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

// The figure says what it shows in one sentence; how to read the rest is a tap away.
function Caption({ text }: { text: string }) {
  let cut = text.search(/\.\s/);
  if (cut < 0 || cut > 220) cut = text.search(/:\s/);
  if (cut < 0 || cut > 220) return <figcaption>{text}</figcaption>;
  const first = text.slice(0, cut) + ".", rest = text.slice(cut + 2);
  const more = rest.charAt(0).toUpperCase() + rest.slice(1);
  return (
    <figcaption>
      {first}{" "}
      <details className="caption-more"><summary>How to read this chart</summary><p>{more}</p></details>
    </figcaption>
  );
}
