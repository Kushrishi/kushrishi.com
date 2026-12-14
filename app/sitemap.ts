import type { MetadataRoute } from "next";
import { atlasProjects } from "@/components/atlas/projects";
import { notes } from "@/components/notes/notes";

export default function sitemap(): MetadataRoute.Sitemap {
  if (process.env.PORTFOLIO_INDEXABLE !== "true") return [];
  return ["/", "/cv", ...Object.values(atlasProjects).map(project => project.href), "/notes", ...notes.map(note => `/notes/${note.slug}`)]
    .map(path => ({url: new URL(path, "https://kushrishi.com").href}));
}
