import { SITE } from "@/components/structured-data";
import { notesByDate } from "@/components/notes/notes";

export const dynamic = "force-static";

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function GET() {
  const items = notesByDate.map(note => {
    const url = `${SITE}/notes/${note.slug}`;
    return `    <item>
      <title>${escape(note.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(`${note.published}T12:00:00Z`).toUTCString()}</pubDate>
      <description>${escape(note.description)}</description>
    </item>`;
  }).join("\n");
  const latest = notesByDate[0];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Kush Rishi, Notes</title>
    <link>${SITE}/notes</link>
    <atom:link href="${SITE}/notes/feed.xml" rel="self" type="application/rss+xml" />
    <description>Short technical notes on measurement, uncertainty and evaluation.</description>
    <language>en</language>
    ${latest ? `<lastBuildDate>${new Date(`${latest.published}T12:00:00Z`).toUTCString()}</lastBuildDate>` : ""}
${items}
  </channel>
</rss>
`;
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
