// Client side of the /api/ask stream: newline-delimited JSON.
// Line 1: {"sources":[{n,id,title,href}]}, then {"d":"text"} lines, then
// {"done":true} or {"error":"..."}. Only text and citation numbers are rendered.

export type AskSource = { n: number; id: string; title: string; href: string };
export type AskEvent =
  | { type: "sources"; sources: AskSource[] }
  | { type: "delta"; text: string }
  | { type: "done" }
  | { type: "error" };
export type Segment = { text: string } | { cite: number };

const MAX_STREAM_BYTES = 65_536;
const MAX_SOURCES = 12;

export function parseSources(value: unknown): AskSource[] | null {
  if (!Array.isArray(value) || value.length > MAX_SOURCES) return null;
  const sources: AskSource[] = [];
  for (const [index, raw] of value.entries()) {
    if (!raw || typeof raw !== "object") return null;
    const { n, id, title, href } = raw as Record<string, unknown>;
    if (n !== index + 1 || typeof id !== "string" || !/^[a-z0-9-]{1,64}$/.test(id) ||
        typeof title !== "string" || typeof href !== "string") return null;
    sources.push({ n, id, title, href });
  }
  return sources;
}

// Control characters other than newlines are dropped from model text.
export const cleanAnswer = (text: string) => text.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "");

export function parseLine(line: string, first: boolean): AskEvent {
  const value = JSON.parse(line) as Record<string, unknown>;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("bad line");
  if (first) {
    const sources = parseSources(value.sources);
    if (!sources) throw Error("bad sources");
    return { type: "sources", sources };
  }
  if (typeof value.d === "string") return { type: "delta", text: cleanAnswer(value.d) };
  if (value.done === true) return { type: "done" };
  if (typeof value.error === "string") return { type: "error" };
  throw Error("bad line");
}

// Resolves "done" only when the server marked the answer complete.
export async function readAskStream(body: ReadableStream<Uint8Array>, onEvent: (event: AskEvent) => void): Promise<"done" | "error"> {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let buffer = "", bytes = 0, first = true;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (value) {
        bytes += value.length;
        if (bytes > MAX_STREAM_BYTES) throw Error("too large");
      }
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      let index: number;
      while ((index = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (!line) continue;
        const event = parseLine(line, first);
        first = false;
        onEvent(event);
        if (event.type === "done" || event.type === "error") return event.type;
      }
      if (done) return "error";
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

// Splits "text [1][2] more" into text and citation segments. Citations outside
// 1..count are dropped; markdown emphasis markers are removed.
export function citationSegments(text: string, count: number): Segment[] {
  const segments: Segment[] = [];
  const pattern = /\s*\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) segments.push({ text: text.slice(last, match.index) });
    for (const n of match[1].split(",").map((part) => Number(part.trim()))) {
      const previous = segments.at(-1);
      if (n >= 1 && n <= count && !(previous && "cite" in previous && previous.cite === n)) segments.push({ cite: n });
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments.map((s) => ("text" in s ? { text: s.text.replace(/\*\*|__/g, "") } : s)).filter((s) => !("text" in s) || s.text);
}

export function citedNumbers(text: string, count: number): number[] {
  return [...new Set(citationSegments(text, count).flatMap((s) => ("cite" in s ? [s.cite] : [])))].sort((a, b) => a - b);
}

export const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
