import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header, Footer } from "@/components/SiteChrome";
import { JsonLd, noteGraph } from "@/components/structured-data";
import { notes, formatNoteDate } from "@/components/notes/notes";
import { Explainer } from "@/components/explainer/Explainer";
import { workById } from "@/lib/work";
import styles from "@/components/notes/Notes.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return notes.map(note => ({ slug: note.slug }));
}

function find(slug: string) {
  return notes.find(note => note.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const note = find((await params).slug);
  if (!note) return {};
  const title = `${note.title} | Kush Rishi`;
  const url = `/notes/${note.slug}`;
  // A note shares the image of the project it explains.
  const project = workById[note.project];
  const image = { url: `${project.href}/opengraph-image.png`, width: 1200, height: 630, alt: `${project.title}: ${project.question}` };
  return {
    title,
    description: note.description,
    alternates: { canonical: url, types: { "application/rss+xml": [{ url: "/notes/feed.xml", title: "Kush Rishi, Notes" }] } },
    openGraph: { title, description: note.description, url, type: "article", publishedTime: note.published, authors: ["https://kushrishi.com/"], images: [image] },
    twitter: { card: "summary_large_image", title, description: note.description, images: [image] },
  };
}

export default async function NotePage({ params }: { params: Promise<{ slug: string }> }) {
  const note = find((await params).slug);
  if (!note) notFound();
  const project = workById[note.project];
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <JsonLd data={noteGraph(note)} />
      <Header current="notes" />
      <main id="main" className={note.interactive ? `${styles.page} ${styles.interactive}` : styles.page}>
        <p className={styles.label}><Link href="/notes">Notes</Link></p>
        <article>
          <h1 className={styles.title}>{note.title}</h1>
          {note.interactive && <p className={`${styles.deck} ${styles.standfirst}`}>{note.description}</p>}
          <p className={styles.meta}>Kush Rishi · <time dateTime={note.published}>{formatNoteDate(note.published)}</time> · From <Link href={project.href}>{project.title}</Link></p>
          <div className={styles.article}>{note.interactive ? <Explainer /> : note.body}</div>
        </article>
        <nav className={styles.footer} aria-label="Related">
          <Link href={project.href}>Read the full {project.title} study</Link>
          <a href={project.code}>Code and data records</a>
          <Link href="/notes">All notes</Link>
        </nav>
      </main>
      <Footer />
    </>
  );
}
