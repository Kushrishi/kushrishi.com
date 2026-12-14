"""Per-landmark data for the TrueMargin explainer (/notes/how-far-to-trust-an-alignment).

Usage: python3 scripts/figures/truemargin_landmarks.py TRUEMARGIN_DIR

Reads the Lung-DIR-QA case records of both lung studies in a truemargin
checkout (results/open_lung/ and results/open_lung_elastix/) and writes:

  public/data/truemargin/<case>.json   one file per case, loaded on demand
  data/figures/truemargin-landmarks.json   the case index and source commit

Values keep five significant digits. Before writing, the script recomputes each
case's Spearman correlation and blind-spot count from the rounded values and
stops if they differ from the published summary.json, so the page can never
draw data that disagrees with the study. Rerun it whenever the truemargin
results change.
"""
import json
import subprocess
import sys
from pathlib import Path

repo = Path(sys.argv[1])
site = Path(__file__).resolve().parents[2]
out_cases = site / "public" / "data" / "truemargin"
out_cases.mkdir(parents=True, exist_ok=True)

STUDIES = {"coarse": "results/open_lung", "elastix": "results/open_lung_elastix"}
commit = subprocess.check_output(["git", "-C", str(repo), "rev-parse", "HEAD"], text=True).strip()


def ranks(values):
    order = sorted(range(len(values)), key=values.__getitem__)
    r = [0.0] * len(values)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and values[order[j + 1]] == values[order[i]]:
            j += 1
        for k in range(i, j + 1):
            r[order[k]] = (i + j) / 2 + 1
        i = j + 1
    return r


def spearman(a, b):
    ra, rb = ranks(a), ranks(b)
    n = len(a)
    ma, mb = sum(ra) / n, sum(rb) / n
    cov = sum((x - ma) * (y - mb) for x, y in zip(ra, rb))
    va = sum((x - ma) ** 2 for x in ra)
    vb = sum((y - mb) ** 2 for y in rb)
    return cov / (va * vb) ** 0.5


def quantile(values, q):
    # numpy's default (linear) quantile, as used by the study code.
    s = sorted(values)
    pos = (len(s) - 1) * q
    lo = int(pos)
    hi = min(lo + 1, len(s) - 1)
    return s[lo] + (s[hi] - s[lo]) * (pos - lo)


def blind_spots(error, score):
    hi, lo = quantile(error, 0.75), quantile(score, 0.25)
    return sum(1 for e, s in zip(error, score) if e >= hi and s <= lo)


def r5(values):
    # Five significant digits is the least that keeps every published rank, tie
    # and quartile count; four already moves some blind-spot counts by one.
    return [float(f"{float(v):.5g}") for v in values]


summaries = {k: json.loads((repo / p / "summary.json").read_text())["cohorts"]["ldq"]["primary"] for k, p in STUDIES.items()}
index = []
failures = []
for cid in sorted(summaries["elastix"]["cases"], key=lambda c: int(c.replace("case", ""))):
    if summaries["elastix"]["cases"][cid].get("status") != "complete":
        continue
    rec = {k: json.loads((repo / p / "cases" / f"ldq_{cid}.json").read_text())["readings"]["primary"]["values"] for k, p in STUDIES.items()}
    if rec["coarse"]["initial_error_mm"] != rec["elastix"]["initial_error_mm"]:
        failures.append(f"{cid}: the two studies list different landmarks")
        continue
    data = {
        "initial": r5(rec["elastix"]["initial_error_mm"]),
        "elastix": {"error": r5(rec["elastix"]["error_mm"]), "spread": r5(rec["elastix"]["spread_mm"]), "ice": r5(rec["elastix"]["ice_mm"])},
        "coarse": {"error": r5(rec["coarse"]["error_mm"]), "spread": r5(rec["coarse"]["spread_mm"])},
    }
    published = {}
    for study in STUDIES:
        sig = summaries[study]["cases"][cid]["signals"]
        published[study] = {}
        # The first registration's round-trip check is undefined at some
        # landmarks; the page only draws disagreement for it.
        for name in (("spread", "ice") if study == "elastix" else ("spread",)):
            rho, blind = sig[name]["rho"], sig[name]["blind_spots"]
            got_rho = spearman(data[study][name], data[study]["error"])
            got_blind = blind_spots(data[study]["error"], data[study][name])
            if abs(got_rho - rho) > 0.002 or got_blind != blind:
                failures.append(f"{cid} {study} {name}: rho {got_rho:.4f} vs {rho:.4f}, blind {got_blind} vs {blind}")
            published[study][name] = {"rho": round(rho, 4), "blind_spots": blind}
    acc = summaries["elastix"]["accuracy_context"][cid]
    entry = {"id": cid, "landmarks": len(data["initial"]), "published": published,
             "mean_error_mm": {"before": round(acc["mean_initial_error_mm"], 2), "after": round(acc["mean_error_mm"], 2)},
             "points_10mm_or_more_after": sum(1 for e in rec["elastix"]["error_mm"] if e >= 10)}
    index.append(entry)
    (out_cases / f"{cid}.json").write_text(json.dumps({"id": cid, **data}, separators=(",", ":")) + "\n")

if failures:
    sys.exit("Rounded data does not reproduce the published summary:\n" + "\n".join(failures))

s = summaries["elastix"]["summary"]
calibration = json.loads((repo / STUDIES["elastix"] / "summary.json").read_text())["cohorts"]["ldq"]["calibration"]
payload = {
    "source": {"repository": "github.com/Kushrishi/truemargin", "commit": commit,
               "files": [f"{p}/summary.json" for p in STUDIES.values()] + [f"{p}/cases/ldq_<case>.json" for p in STUDIES.values()]},
    "cohort": "Lung-DIR-QA",
    "landmarks": s["landmarks"],
    "cases_assessable": s["assessable_cases"],
    "median_rho": {"elastix_spread": round(s["spread_median_rho"], 4), "elastix_ice": round(s["comparators"]["ice"]["median_rho"], 4),
                   "coarse_spread": round(summaries["coarse"]["summary"]["spread_median_rho"], 4)},
    "blind_spots": {"elastix_spread": s["spread_blind_spots"], "elastix_ice": s["comparators"]["ice"]["blind_spots"]},
    "normalized_aurc": {"elastix_spread": round(s["spread_median_normalized_aurc"], 2), "elastix_ice": round(s["comparators"]["ice"]["median_normalized_aurc"], 2)},
    "spread_median_rho_95": [round(v, 2) for v in s["spread_median_rho_95"]],
    "spread_positive_cases": s["spread_positive_cases"],
    "ice_verdict": s["comparators"]["ice"]["verdict"],
    "calibration_spread": {str(k): calibration["spread"][str(k)] for k in (90, 95)} | {
        "calibration_cases": calibration["spread"]["calibration_cases_used"], "evaluation_cases": calibration["spread"]["evaluation_cases_used"]},
    "cases": index,
}
(site / "data" / "figures" / "truemargin-landmarks.json").write_text(json.dumps(payload, indent=1) + "\n")
print("ok", len(index), "cases", sum(c["landmarks"] for c in index), "landmarks")
