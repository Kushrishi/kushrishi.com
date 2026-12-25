import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Header, Footer } from "./SiteChrome";
import { JsonLd, projectGraph } from "./structured-data";
import { WorkFigure } from "./WorkFigure";
import { work, workById, type WorkId } from "@/lib/work";
import { trustById } from "@/lib/trust";
import { TrustSection } from "./trust/Trust";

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

// Every project page has the same shape: the question, key facts, the figure,
// then the same sequence of sections, so a reader knows where to look.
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
      <main id="main" className="wrap">
        <p className="crumbs"><Link href="/#work">Work</Link> / {p.field}</p>
        <header className="project-head">
          <h1>{p.title}</h1>
          <p className="question">{p.question}</p>
          <section aria-labelledby="in-short" className="callout-wrap">
            <h2 id="in-short" className="visually-hidden">In short</h2>
            <p className="callout">{p.finding}</p>
          </section>
        </header>
        <figure className="lead-figure">
          <WorkFigure project={p} link={false} />
          <figcaption>{p.figure.caption}</figcaption>
        </figure>
        <div className="project-meta">
          <dl className="facts">
            <div><dt>Status</dt><dd>{p.status}</dd></div>
            <div><dt>Started</dt><dd>{p.started}</dd></div>
            <div><dt>Built with</dt><dd>{languages.join(", ")}</dd></div>
            {p.data && <div><dt>Data</dt><dd>{p.data}</dd></div>}
            {p.compared && <div><dt>Compared with</dt><dd>{p.compared.text} <a href={p.compared.href}>Comparison</a></dd></div>}
            {p.group === "medicine" && <div><dt>Use</dt><dd>Research only, not for clinical use.</dd></div>}
            <div><dt>Links</dt><dd className="links">
              <a href={p.code}>Code</a>
              {p.demo && <a href={p.demo.href}>{p.demo.label}</a>}
              {links.map(l => <a key={l.href} href={l.href}>{l.label}</a>)}
            </dd></div>
          </dl>
          <p className="next-step"><span className="eyebrow">Next</span> {trustById[id].nextCheck}</p>
        </div>
        <div className="project-body">
          <nav className="toc" aria-label="On this page">
            <p className="eyebrow">On this page</p>
            <ol>{[...all, { id: "cite", title: "Cite" }].map(s => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
          </nav>
          <div className="prose">
            {all.map(s => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
                <h2 id={`${s.id}-h`}>{s.title}</h2>
                {s.body}
              </section>
            ))}
            <section id="cite" aria-labelledby="cite-h">
              <h2 id="cite-h">Cite</h2>
              <p className="cite">{cite}</p>
            </section>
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
