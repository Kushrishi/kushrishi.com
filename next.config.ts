import type { NextConfig } from "next";

// Preview and local builds stay non-indexable by default. The local override
// exercises production behavior without overriding a Vercel preview environment.
const indexable = process.env.VERCEL_ENV === "production" ||
  (!process.env.VERCEL_ENV && process.env.PORTFOLIO_BUILD_TARGET === "production");

const nextConfig: NextConfig = {
  env: { PORTFOLIO_INDEXABLE: String(indexable) },
  // 60 is used only for the grey lead CT, where it is indistinguishable from 75
  // and keeps the first paint inside the 3 s budget.
  images: { qualities: [60, 75] },
  async redirects() {
    return [
      // Exact paths first: the :path* rules below add a trailing slash for the
      // bare path, which costs search crawlers a second redirect.
      { source: "/research/model-regression-forensics", destination: "/research/prediction-diff", permanent: true },
      { source: "/projects/autonomy-simulation-lab", destination: "/projects/frameparity", permanent: true },
      { source: "/projects/navigation-replay", destination: "/projects/frameparity", permanent: true },
      { source: "/media/figures/navigation-replay.png", destination: "/media/figures/frameparity.png", permanent: true },
      { source: "/research/model-regression-forensics/:path*", destination: "/research/prediction-diff/:path*", permanent: true },
      { source: "/projects/autonomy-simulation-lab/:path*", destination: "/projects/frameparity/:path*", permanent: true },
      { source: "/projects/navigation-replay/:path*", destination: "/projects/frameparity/:path*", permanent: true },
      // Addresses people guess, or shorten from a real one.
      { source: "/:section(projects|work)/:project(truemargin|breathlens|capsule-review|prediction-diff)", destination: "/research/:project", permanent: false },
      { source: "/:project(truemargin|breathlens|capsule-review|prediction-diff)", destination: "/research/:project", permanent: false },
      { source: "/research/:project(frameparity|navigation-replay)", destination: "/projects/frameparity", permanent: false },
      { source: "/frameparity", destination: "/projects/frameparity", permanent: false },
      { source: "/:index(research|projects|work)", destination: "/#work", permanent: false },
      { source: "/about", destination: "/#about", permanent: false },
      { source: "/contact", destination: "/#contact", permanent: false },
      { source: "/resume", destination: "/cv", permanent: false },
      // The old CV file had out-of-date results; keep its links working.
      { source: "/Kush-Rishi-CV.pdf", destination: "/Kush-Rishi-Academic-CV.pdf", permanent: true },
      // The phone-camera page loads its scripts relative to its own file.
      { source: "/breathe", destination: "/examples/breathlens/camera/index.html", permanent: false },
      { source: "/examples/breathlens/camera", destination: "/examples/breathlens/camera/index.html", permanent: false },
    ];
  },
  async rewrites() {
    return [
      // Browser tools are static folders; serve their index without a trailing slash.
      { source: "/examples/:tool(prediction-diff|breathlens)", destination: "/examples/:tool/index.html" },
    ];
  },
  async headers() {
    return [
      // Saved copies get a plain name, also when the PDF is opened from a link
      // elsewhere (LinkedIn, ORCID) and saved from the browser's viewer.
      { source: "/Kush-Rishi-Academic-CV.pdf", headers: [{ key: "Content-Disposition", value: 'inline; filename="Kush_Rishi_CV.pdf"' }] },
      { source: "/Kush-Rishi-Engineering-Resume.pdf", headers: [{ key: "Content-Disposition", value: 'inline; filename="Kush_Rishi_Resume.pdf"' }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          ...(!indexable ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
        ],
      },
    ];
  },
  output: "standalone",
  reactStrictMode: true,
  agentRules: false,
};

export default nextConfig;
