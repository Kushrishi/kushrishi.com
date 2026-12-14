import { atlasProjects } from "@/components/atlas/projects";
import { SITE, profiles } from "@/components/structured-data";
import biography from "@/data/biography.json";
import { notesByDate } from "@/components/notes/notes";

// A plain-text map of the site for language-model tools (https://llmstxt.org).
// Built from the same records as the pages, so it cannot drift from them.
export const dynamic = "force-static";

export function GET() {
  const projects = Object.values(atlasProjects).map(project =>
    `- [${project.title}](${SITE}${project.href}): ${project.description} Status: ${project.status}. Evidence: ${project.evidence} Code: ${project.code}`);
  const body = [
    "# Kush Rishi",
    "",
    `> ${biography.slice(0, 2).join(" ")} Independent work in medical image analysis, biomedical signal processing, machine learning and spatial estimation.`,
    "",
    "Each project page states its evidence and its limits. Quote the numbers with their stated scope.",
    "",
    "## Selected work",
    "",
    ...projects,
    "- [BreathLens Modulation Lab 0.1.0rc2](https://github.com/Kushrishi/breathlens/releases/tag/v0.1.0rc2): a research prerelease that reads precomputed 4 Hz pulse traces and shows why they can give different breathing rates. Clinical performance is unverified.",
    "",
    "## Notes",
    "",
    ...notesByDate.map(note => `- [${note.title}](${SITE}/notes/${note.slug}): ${note.description}`),
    `- [RSS feed](${SITE}/notes/feed.xml)`,
    "",
    "## CV",
    "",
    `- [Academic CV](${SITE}/cv): education, experience, research, software and reports`,
    `- [Academic CV (PDF)](${SITE}/Kush-Rishi-Academic-CV.pdf)`,
    `- [Engineering résumé (PDF)](${SITE}/Kush-Rishi-Engineering-Resume.pdf)`,
    "",
    "## Profiles",
    "",
    `- [ORCID](${profiles.orcid})`,
    `- [GitHub](${profiles.github})`,
    `- [LinkedIn](${profiles.linkedin})`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
