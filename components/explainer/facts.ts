// Numbers about the lung landmark study used outside the explainer (note
// description, structured data). Kept apart from Explainer.tsx so that pages
// which only list notes do not pull the explainer's interactive figures into
// their scripts.
import index from "@/data/figures/truemargin-landmarks.json";

const med = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// The pair whose disagreement correlation is the median of the 29 opens every figure.
export const middle = [...index.cases].sort((a, b) => a.published.elastix.spread.rho - b.published.elastix.spread.rho)[index.cases.length >> 1];

export const facts = {
  pairs: index.cases.length,
  landmarks: index.landmarks,
  minPoints: Math.min(...index.cases.map(c => c.landmarks)),
  maxPoints: Math.max(...index.cases.map(c => c.landmarks)),
  before: med(index.cases.map(c => c.mean_error_mm.before)),
  after: med(index.cases.map(c => c.mean_error_mm.after)),
  pairsWithCentimetreMiss: index.cases.filter(c => c.points_10mm_or_more_after > 0).length,
  coarseNegative: index.cases.filter(c => c.published.coarse.spread.rho < 0).length,
};

