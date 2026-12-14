import type { MetadataRoute } from "next";
import { work } from "@/lib/work";
import { notes } from "@/components/notes/notes";

export default function sitemap(): MetadataRoute.Sitemap {
  if (process.env.PORTFOLIO_INDEXABLE !== "true") return [];
  return ["/", "/cv", ...work.map(project => project.href), "/notes", "/trust", ...notes.map(note => `/notes/${note.slug}`)]
    .map(path => ({url: new URL(path, "https://kushrishi.com").href}));
}
