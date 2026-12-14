import Link from "next/link";
import { profiles, EMAIL } from "@/lib/site";

type Section = "work" | "notes" | "cv";

export function Header({ current }: { current?: Section } = {}) {
  const here = (s: Section) => (current === s ? ({ "aria-current": "page" } as const) : {});
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="wordmark">Kush Rishi</Link>
        <nav className="site-nav" aria-label="Main">
          <Link href="/#work" {...here("work")}>Work</Link>
          <Link href="/notes" {...here("notes")}>Notes</Link>
          <Link href="/cv" {...here("cv")}>CV</Link>
          <a href="#contact">Contact</a>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer id="contact" className="site-footer">
      <div className="wrap">
        <h2>Get in touch</h2>
        <a className="email" href={`mailto:${EMAIL}`}>{EMAIL}</a>
        <div className="links">
          {profiles.map(p => <a key={p.name} href={p.url}>{p.name}</a>)}
          <Link href="/cv">CV</Link>
          <a href="/notes/feed.xml">RSS</a>
        </div>
        <p className="colophon">© 2026 Kush Rishi. All rights reserved.</p>
      </div>
    </footer>
  );
}
