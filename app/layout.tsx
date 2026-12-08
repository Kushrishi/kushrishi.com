import { atlasProjects } from "@/components/atlas/projects";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./portfolio.css";
import { PortfolioTools } from "@/components/PortfolioTools";
import localFont from "next/font/local";
const manrope = localFont({
  src: "./fonts/manrope.woff2",
  variable: "--font-sans",
  display: "optional",
  weight: "200 800",
});

const instrument = localFont({
  src: [
    { path: "./fonts/instrument-serif-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/instrument-serif-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
  fallback: ["Georgia", "serif"],
});

// Standalone evidence reports keep their original bytes and cannot join a
// cross-document transition. Share titles only between portfolio routes.
const projectTransitions = `
(function () {
  const sheet = document.getElementById("project-transitions").sheet;
  if (!sheet || !window.navigation || !("CSSViewTransitionRule" in window)) return;
  sheet.insertRule("@view-transition { navigation: auto }");
  const routes = new Set(${JSON.stringify(["/", ...Object.values(atlasProjects).map(project => project.href)])});
  function update(href) {
    const target = new URL(href);
    sheet.disabled = !routes.has(location.pathname) || target.origin !== location.origin || !routes.has(target.pathname);
  }
  update(location.href);
  window.navigation.addEventListener("navigate", event => update(event.destination.url));
  window.addEventListener("pageshow", () => update(location.href));
})();`;

const indexable = process.env.PORTFOLIO_INDEXABLE === "true";
const siteTitle = "Kush Rishi | Geomatics, software and independent research";
const siteDescription =
  "Kush Rishi, GNSS Analyst at Xona Space Systems. Independent software projects and experiments, with code, measured results, professional experience and a current CV.";

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f8f7f1" }, { media: "(prefers-color-scheme: dark)", color: "#111819" }],
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://kushrishi.com"),
  title: siteTitle,
  description: siteDescription,
  authors: [{ name: "Kush Rishi", url: "https://kushrishi.com" }],
  creator: "Kush Rishi",
  publisher: "Kush Rishi",
  alternates: { canonical: "/" },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: "/",
    siteName: "Kush Rishi",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
  robots: { index: indexable, follow: indexable },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable} ${instrument.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}})()` }} />
        <style id="project-transitions" media="screen and (prefers-reduced-motion: no-preference)" />
        <script dangerouslySetInnerHTML={{ __html: projectTransitions }} />
      </head>
      <body>{children}<PortfolioTools /></body>
    </html>
  );
}
