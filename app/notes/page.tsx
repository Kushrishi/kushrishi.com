import type { Metadata } from "next";
import Link from "next/link";
import { Header, Footer } from "@/components/SiteChrome";
import { JsonLd, notesIndexGraph } from "@/components/structured-data";
import { notesByDate, formatNoteDate } from "@/components/notes/notes";
import { atlasProjects } from "@/components/atlas/projects";
import styles from "@/components/notes/Notes.module.css";

const title = "Notes | Kush Rishi";
const description = "Short technical notes on measurement, uncertainty and evaluation, each tied to a project and its published evidence.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/notes", types: { "application/rss+xml": [{ url: "/notes/feed.xml", title: "Kush Rishi, Notes" }] } },
  openGraph: { title, description, url: "/notes", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function NotesIndex() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <JsonLd data={notesIndexGraph()} />
      <Header />
      <main id="main" className={styles.page}>
        <p className={styles.label}>Notes</p>
        <h1 className={styles.title}>Working <i>notes.</i></h1>
        <p className={styles.deck}>Short explanations of what a result means and what it does not. Every number comes from a project page and its repository. <a href="/notes/feed.xml">Subscribe by RSS</a>.</p>
        <ul className={styles.list}>
          {notesByDate.map(note => (
            <li key={note.slug}>
              <p className={styles.meta}><time dateTime={note.published}>{formatNoteDate(note.published)}</time> · <Link href={atlasProjects[note.project].href}>{atlasProjects[note.project].title}</Link></p>
              <h2><Link href={`/notes/${note.slug}`}>{note.title}</Link></h2>
              <p>{note.description}</p>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </>
  );
}
