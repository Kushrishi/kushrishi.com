import Image from "next/image";
import Link from "next/link";
import { ThemeSelect } from "./ThemeSelect";
import { ToolButton } from "./PortfolioTools";
import type { GuideAnchorId } from "@/server/harbor/guide-context";

export function Header({ guideAnchor }: { guideAnchor?: GuideAnchorId } = {}) {
  return (
    <header className="ob-header">
      <Link href="/" aria-label="Kush Rishi, home" className="ob-sign">
        <span className="ob-mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        Kush Rishi
      </Link>
      <nav aria-label="Primary navigation">
        <Link href="/#work">Work</Link>
        <Link href="/#about">About</Link>
        <Link href="/notes">Notes</Link>
        <Link href="/cv">Academic CV</Link>
        <a href="#contact">Contact</a>
      </nav>
      <div className="ob-tools">
        <ThemeSelect />
        <ToolButton tool="sound">Sound</ToolButton>
        <ToolButton tool="search">Search</ToolButton>
        <ToolButton tool="ask" guideAnchor={guideAnchor}>Ask Kush</ToolButton>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer id="contact" className="ob-footer">
      <Image className="coast-colophon" unoptimized src="/range/coast-lines.webp" alt="" width={840} height={210} loading="lazy" />
      <div className="ob-container">

        <div className="ob-contact">
          <h2>
            Get in <i>touch.</i>
          </h2>
          <a href="mailto:kush.rishi@alumni.ucalgary.ca">
            kush.rishi@alumni.ucalgary.ca
          </a>
        </div>
        <div className="ob-colophon">
          <span className="ob-rights">
            © 2026 Kush Rishi. All rights reserved.
            <small>Third-party materials and open-source software retain their respective licences.</small>
          </span>
          <nav aria-label="Contact and credits">
            <a href="https://www.linkedin.com/in/kushrishi/">LinkedIn</a>
            <a href="https://github.com/Kushrishi">GitHub</a>
            <a href="https://orcid.org/0009-0005-5799-1268">ORCID</a>
            <Link href="/cv">Academic CV</Link>
            <Link href="/notes">Notes</Link>
            <a href="/notes/feed.xml">RSS</a>
            <a href="/audio/NOTICE.txt">Music credits</a>
          </nav>
          <details>
            <summary>Privacy</summary>
            <p>
              Theme and sound preferences are stored in this browser. Portfolio search and Ask Kush use bundled public sources. Your questions stay in this browser’s memory; closing the guide clears the conversation.
            </p>
          </details>
        </div>
      </div>
    </footer>
  );
}
