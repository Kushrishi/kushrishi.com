import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_DESCRIPTION } from "@/lib/site";

const manrope = localFont({
  src: "./fonts/manrope.woff2",
  variable: "--font-sans",
  // Optional, not swap: on a slow first visit the page keeps the fallback
  // instead of reflowing when the font arrives late (layout shift).
  display: "optional",
  weight: "200 800",
});

const instrument = localFont({
  src: [{ path: "./fonts/instrument-serif-latin-400-normal.woff2", weight: "400", style: "normal" }],
  variable: "--font-instrument",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  fallback: ["Georgia", "serif"],
});

const onVercel = process.env.VERCEL === "1";
const indexable = process.env.PORTFOLIO_INDEXABLE === "true";
const siteTitle = "Kush Rishi";
const siteDescription = SITE_DESCRIPTION;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#111716" },
  ],
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://kushrishi.com"),
  title: siteTitle,
  description: siteDescription,
  authors: [{ name: "Kush Rishi", url: "https://kushrishi.com" }],
  creator: "Kush Rishi",
  alternates: { canonical: "/", types: { "application/rss+xml": [{ url: "/notes/feed.xml", title: "Kush Rishi, Notes" }] } },
  openGraph: { title: siteTitle, description: siteDescription, url: "/", siteName: "Kush Rishi", type: "website" },
  twitter: { card: "summary_large_image", title: siteTitle, description: siteDescription },
  robots: { index: indexable, follow: indexable },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${manrope.variable} ${instrument.variable}`}>
      <body>
        {children}
        {/* Vercel Web Analytics: page views only, no cookies, no personal data.
            Vercel serves the script only on its own hosting, so other builds leave
            it out. A plain async tag adds no JavaScript bundle and never blocks the first paint. */}
        {onVercel && <script src="/_vercel/insights/script.js" async />}
      </body>
    </html>
  );
}
