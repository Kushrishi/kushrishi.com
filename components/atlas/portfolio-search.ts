type Source = {
  id: string;
  title: string;
  href: string;
  keys: string[];
  passages: { text: string }[];
};

const fold = (text: string) =>
  text.toLocaleLowerCase("en").normalize("NFKD")
    .replace(/\p{M}/gu, "").replace(/[’']/g, "")
    .replace(/[-‐‑‒–—]/g, " ").replace(/&/g, " and ")
    .replace(/\s+/g, " ").trim();

const searchAliases: Record<string, string[]> = {
  capsule: ["capsule endoscopy"],
  predictions: ["MRF", "Model Regression Forensics"],
  navigation: ["ASL", "Autonomy Simulation Lab"],
};

export function searchPortfolio<T extends Source>(sources: T[], query: string) {
  const normalized = fold(query);
  const words = normalized.split(" ").filter(Boolean);
  return sources.flatMap(source => {
    const title = fold(source.title);
    const passage = source.passages.find(p =>
      words.every(word => (title + " " + fold(p.text)).includes(word)),
    );
    const alias = normalized && [...source.keys, ...(searchAliases[source.id] ?? [])]
      .some(name => fold(name) === normalized);
    const match = passage ?? (alias ? source.passages[0] : undefined);
    return match ? [{ ...source, passage: match.text }] : [];
  });
}
