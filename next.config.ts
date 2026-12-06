import type { NextConfig } from "next";

// Preview and local builds stay non-indexable by default. The local override
// exercises production behavior without overriding a Vercel preview environment.
const indexable = process.env.VERCEL_ENV === "production" ||
  (!process.env.VERCEL_ENV && process.env.PORTFOLIO_BUILD_TARGET === "production");

const nextConfig: NextConfig = {
  env: { PORTFOLIO_INDEXABLE: String(indexable) },
  async headers() {
    return indexable ? [] : [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  output: "standalone",
  reactStrictMode: true,
  agentRules: false,
};

export default nextConfig;
