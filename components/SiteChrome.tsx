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
          <Link href="/trust">How far to trust a number</Link>
        </div>
        <p className="colophon">Set in Instrument Serif and Manrope. Every chart is drawn from the project’s own result files, and its Source data link names the exact commit. The TrueMargin CT shows real data from one case picked by a set rule (the middle result of 29): the measured errors, the warning and what it missed. Visits are counted with Vercel Web Analytics, which sets no cookies and keeps no personal data.</p>
        <p className="colophon copy">© 2026 Kush Rishi. All rights reserved.</p>
      </div>
    </footer>
  );
}
