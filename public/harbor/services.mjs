// No provider, endpoint or browser storage. A future server implementation needs separate approval.
export function lookupPublicSources(input, sources) {
  if (typeof input !== "string" || input.length > 160) return [];
  const stop = new Set(
    "what which does with how have has for the are and can about from kush rishi".split(
      " ",
    ),
  );
  const tokens = [
    ...new Set(input.toLowerCase().match(/[a-z0-9]+/g) || []),
  ].filter((t) => t.length > 1 && !stop.has(t));
  return sources
    .filter((s) =>
      /^\/(cv$|research\/[a-z-]+$|projects\/[a-z-]+$)/.test(s.href),
    )
    .map((s) => ({
      s,
      score: tokens.filter((t) =>
        (s.title + " " + s.description).toLowerCase().includes(t),
      ).length,
    }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
// This fixture-only view adapter has no live data source or increment operation.
export function fixturePageViews(input) {
  if (
    input?.mode !== "fixture" ||
    input.environment !== "production" ||
    !Number.isSafeInteger(input.pageViews) ||
    input.pageViews < 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(input.since || "")
  )
    return null;
  return {
    label: "Test fixture · production page views",
    value: input.pageViews,
    since: input.since,
  };
}
