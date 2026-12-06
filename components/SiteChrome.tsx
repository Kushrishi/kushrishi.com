import Link from "next/link";
import { ThemeSelect } from "./ThemeSelect";
import { ToolButton } from "./PortfolioTools";
export function Header({ cv = false }: { cv?: boolean } = {}) {
  return (
    <header className="folio-header site-header">
      <Link href="/" aria-label="KR · Kush Rishi, home" className="signature">
        <span className="monogram" aria-hidden="true">
          KR
        </span>
        <span className="sign-name">Kush Rishi</span>
      </Link>
      <nav aria-label="Primary navigation">
        {cv && <Link href="/">Portfolio</Link>}
        <Link href="/#work" prefetch={false}>
          Work
        </Link>
        <Link href="/#about" prefetch={false}>
          About
        </Link>
        <Link href="/cv" prefetch={false}>
          CV
        </Link>
      </nav>
      <div className="folio-tools">
        <ThemeSelect />
        <ToolButton tool="sound">Sound</ToolButton>
        <ToolButton tool="ask">Ask<span className="ask-name"> Kush</span></ToolButton>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="folio-footer" id="contact">
      <div>
        <strong>Kush Rishi</strong>
      </div>
      <div className="footer-links">
        <a href="mailto:kush.rishi@alumni.ucalgary.ca">Email</a>
        <a href="https://www.linkedin.com/in/kushrishi/">LinkedIn</a>
        <a href="https://github.com/Kushrishi">GitHub</a>
        <Link href="/cv" prefetch={false}>
          CV
        </Link>
        <a href="/audio/NOTICE.txt">Music credits</a>
        <details>
          <summary>Privacy</summary>
          <p>
            Theme and sound preferences are saved in this browser when
            available. Portfolio search reads public records. The home page
            displays its current counting status.
          </p>
        </details>
      </div>
    </footer>
  );
}
