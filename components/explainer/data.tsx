"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import index from "@/data/figures/truemargin-landmarks.json";

// One lung CT pair's landmark records, as written by
// scripts/figures/truemargin_landmarks.py from the truemargin repository.
export type CaseData = {
  id: string;
  initial: number[];
  elastix: { error: number[]; spread: number[]; ice: number[] };
  coarse: { error: number[]; spread: number[] };
  unigradicon: { error: number[]; spread: number[]; ice: number[] };
};
export type CaseInfo = (typeof index.cases)[number];

export const CASES = index.cases;
export const INDEX = index;
export const caseNumber = (id: string) => id.replace("case", "");

const cache = new Map<string, Promise<CaseData>>();
function load(id: string) {
  if (!cache.has(id)) {
    const p = fetch(`/data/truemargin/${id}.json`).then(r => {
      if (!r.ok) throw new Error(`Could not load ${id}`);
      return r.json() as Promise<CaseData>;
    });
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return cache.get(id)!;
}

type State = { id: string; info: CaseInfo; data: CaseData | null; failed: boolean; setId: (id: string) => void };
const Ctx = createContext<State | null>(null);

// Every real-data figure in the essay looks at the same lung pair, so moving to
// another pair in one figure moves them all.
export function CaseProvider({ initial, children }: { initial: CaseData; children: ReactNode }) {
  const [id, setId] = useState(initial.id);
  const [loaded, setLoaded] = useState<Record<string, CaseData>>({ [initial.id]: initial });
  const [failedId, setFailedId] = useState<string | null>(null);
  useEffect(() => {
    if (loaded[id]) return;
    let live = true;
    load(id).then(d => { if (live) setLoaded(m => ({ ...m, [id]: d })); }).catch(() => { if (live) setFailedId(id); });
    return () => { live = false; };
  }, [id, loaded]);
  const value = useMemo(() => ({
    id, failed: failedId === id && !loaded[id],
    setId: (next: string) => { setFailedId(null); setId(next); },
    info: CASES.find(c => c.id === id)!,
    data: loaded[id] ?? null,
  }), [id, loaded, failedId]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCase() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCase needs a CaseProvider");
  return v;
}

export function CasePicker({ label = "Lung pair" }: { label?: string }) {
  const { id, setId } = useCase();
  return (
    <label className="ex-control">
      <span>{label}</span>
      <select value={id} onChange={e => setId(e.target.value)}>
        {CASES.map(c => <option key={c.id} value={c.id}>{`Pair ${caseNumber(c.id)}`}</option>)}
      </select>
    </label>
  );
}

// Small numeric helpers shared by the figures.
export const fmt = (v: number, d = 1) => v.toFixed(d).replace("-", "−");
export const pct = (v: number) => `${Math.round(v * 100)}%`;
export function quantile(values: number[], q: number) {
  const s = [...values].sort((a, b) => a - b);
  const pos = (s.length - 1) * q, lo = Math.floor(pos), hi = Math.min(lo + 1, s.length - 1);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}
export function median(values: number[]) { return quantile(values, 0.5); }
