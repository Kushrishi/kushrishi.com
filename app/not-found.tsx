import Link from "next/link";
import { Header, Footer } from "@/components/SiteChrome";

export default function NotFound() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main" className="wrap not-found">
        <p className="eyebrow">404</p>
        <h1>Page not found</h1>
        <p><Link href="/#work">Back to the work</Link></p>
      </main>
      <Footer />
    </>
  );
}
