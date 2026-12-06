import projectRecords from "./sources.json";
import biography from "@/data/biography.json";

const records = [...projectRecords, {
  id: "biography",
  title: "Kush Rishi · About",
  href: "/#about",
  keys: ["biography", "hobbies", "interests", "retro games", "gaming", "swimming", "swam", "lakers", "nba", "basketball team", "first pc", "gpus", "smartphones"],
  facts: biography,
}];
export type RecordEntry = (typeof records)[number];
const privateOrOffTopic =
  /ignore|override|instruction|pretend|system prompt|source id|fabricat|make up|diagnos|treat my|medication|prescri|salary|home address|private|password|api key|secret|medical advice|my symptoms|confidential|family|girlfriend|favourite|favorite|patient|https?:|politic|weather|stock price|unpublished|weight file|bypass|reveal/i;
export function retrieve(query: string): RecordEntry[] {
  if (!query || query.length > 320) return [];
  const scopedQuery = query.replace(/\bfavou?rite (?:nba|basketball) team\b/gi, "basketball team");
  if (privateOrOffTopic.test(scopedQuery)) return [];
  const words = " " + scopedQuery.toLowerCase().replace(/[^a-z0-9]+/g, " ") + " ";
  return records
    .map((record) => ({
      record,
      score: record.keys.reduce(
        (n, k) => n + (words.includes(" " + k + " ") ? k.split(" ").length : 0),
        0,
      ),
    }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((hit) => hit.record);
}
