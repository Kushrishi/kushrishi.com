import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  if (process.env.PORTFOLIO_INDEXABLE !== "true") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://kushrishi.com/sitemap.xml",
  };
}
