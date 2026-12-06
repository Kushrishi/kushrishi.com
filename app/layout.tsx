import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./portfolio.css";
import { PortfolioTools } from "@/components/PortfolioTools";
import localFont from "next/font/local";
const manrope = localFont({
  src: "./fonts/manrope.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "200 800",
});

const indexable = process.env.PORTFOLIO_INDEXABLE === "true";
const siteTitle = "Kush Rishi";
const siteDescription =
  "Kush Rishi, GNSS Analyst at Xona. Independent software projects and experiments, with code, measured results, professional experience and a current CV.";

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f6f0" }, { media: "(prefers-color-scheme: dark)", color: "#0c131a" }],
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
    <html lang="en" className={manrope.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}})()` }} /></head>
      <body>{children}<PortfolioTools /></body>
    </html>
  );
}
