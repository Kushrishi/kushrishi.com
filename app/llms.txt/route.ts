import { groups, workIn, type Work } from "@/lib/work";
import { SITE, profiles } from "@/components/structured-data";
import { bio } from "@/lib/bio";
import { notesByDate } from "@/components/notes/notes";

// A plain-text map of the site for language-model tools (https://llmstxt.org).
// Built from the same records as the pages, so it cannot drift from them.
export const dynamic = "force-static";

export function GET() {
  const line = (project: Work) =>
    `- [${project.title}](${SITE}${project.href}): ${project.summary} Result: ${project.finding} Status: ${project.status}. Code: ${project.code}`;
  const projects = groups.flatMap(group => [`## ${group.title}`, "", group.intro, "", ...workIn(group.id).map(line), ""]);
  const body = [
    "# Kush Rishi",
    "",
    `> ${bio.short}`,
    "",
    "Each project page states its evidence and its limits. Quote the numbers with their stated scope.",
    `Every result is reported in one shared format (answer, number, uncertainty, evidence level 1 to 5, limits), checked against its source files: ${SITE}/trust`,
    "",
    ...projects,
    "## Notes",
    "",
    ...notesByDate.map(note => `- [${note.title}](${SITE}/notes/${note.slug}): ${note.description}`),
    `- [RSS feed](${SITE}/notes/feed.xml)`,
    "",
    "## CV",
    "",
    `- [CV](${SITE}/cv): education, experience, research, software and reports`,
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
