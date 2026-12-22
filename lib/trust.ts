// The shared trust-report format (trust-report/1). Each project repository has
// trust/report.json, checked against its result files by trust/check.py.
// scripts/trust/extract.py copies the checked reports into data/trust/.

import capsule from "@/data/trust/capsule.json";
import truemargin from "@/data/trust/truemargin.json";
import breathlens from "@/data/trust/breathlens.json";
import mrf from "@/data/trust/mrf.json";
import navigation from "@/data/trust/navigation.json";
import type { WorkId } from "@/lib/work";

export type Num = { value: number; text: string };
export type Claim = {
  id: string;
  question: string;
  status: "shown" | "not shown" | "unclear" | "reported";
  answer: string;
  measure: string;
  unit: string;
  value: Num;
  range: null | {
    kind: "confidence interval" | "prediction range" | "spread";
    level: number | null;
    label: string | null;
    method: string;
    low: Num;
    high: Num;
  };
  noRangeBecause?: string | null;
  evidence: { level: number; data: string; planFixedFirst: boolean };
  limits: string[];
  details: string;
};
export type TrustReport = {
  source: { repository: string; commit: string; files: string[] };
  format: string;
  project: string;
  nextCheck: string;
  report: string;
  claims: Claim[];
};

export const trustById = { capsule, truemargin, breathlens, mrf, navigation } as Record<WorkId, TrustReport>;

export const LEVELS = [
  { n: 1, name: "Simulated", text: "The right answer was made by a program." },
  { n: 2, name: "Development data", text: "Real data used while building or tuning the method." },
  { n: 3, name: "Held-out or reused data", text: "Real data kept aside until the method was fixed, or data an earlier test had already examined." },
  { n: 4, name: "Independent data", text: "Real data from a different source that no earlier test had examined, kept aside until the method was fixed." },
  { n: 5, name: "Outside use", text: "Someone else ran it on their own data." },
] as const;

export const STATUS = { shown: "Criterion met", "not shown": "Criterion not met", unclear: "Inconclusive", reported: "Reported, no pass mark" } as const;

export function rangeLabel(c: Claim): string {
  const r = c.range;
  if (!r) return "No range";
  if (r.kind === "spread") return r.label ?? "Spread";
  const pct = `${Math.round((r.level ?? 0) * 100)}%`;
  return r.kind === "confidence interval" ? `${pct} interval` : `${pct} range`;
}

export function rangeText(c: Claim): string {
  if (!c.range) return "";
  const pct = c.unit === "%";
  const low = pct ? `${c.range.low.text}%` : c.range.low.text;
  return `${low} to ${withUnit(c.range.high.text, c.unit)}`;
}

export const withUnit = (text: string, unit: string) =>
  unit === "%" ? `${text}%` : unit ? `${text} ${unit}` : text;

/**
 * A count reads as "9 of 21" when its measure says "out of 21", so a bare number
 * never stands alone. Other values are shown with their unit.
 */
export const valueText = (c: { value: { text: string }; unit: string; measure: string }) => {
  const total = c.measure.match(/out of ([\d,]+)\s*$/)?.[1];
  return total ? withUnit(`${c.value.text} of ${total}`, c.unit) : withUnit(c.value.text, c.unit);
};
