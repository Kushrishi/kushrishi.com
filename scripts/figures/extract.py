"""Extract the small data tables behind the five project figures.

Usage: python scripts/figures/extract.py REPOS_DIR

REPOS_DIR holds Git checkouts of the five project repositories. Each output
file in data/figures/ records the source repository, commit and file, so every
number drawn on the site can be traced back to the run that produced it.
"""
import csv
import gzip
import json
import statistics
import subprocess
import sys
from pathlib import Path

repos = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / "data" / "figures"
out.mkdir(parents=True, exist_ok=True)


def commit(repo):
    return subprocess.check_output(["git", "-C", str(repos / repo), "rev-parse", "HEAD"], text=True).strip()


def write(name, repo, files, data):
    payload = {"source": {"repository": f"github.com/Kushrishi/{repo}", "commit": commit(repo), "files": files}, **data}
    (out / f"{name}.json").write_text(json.dumps(payload, indent=1) + "\n")


# Capsule Review: blood-positive runs reached per examination at a 10% budget.
path = "research/experiments/galar-unseen-11-20-20261104/aggregate.json"
agg = json.loads((repos / "capsule-review-public" / path).read_text())
rows = [
    {"exam": r["examination"], "runs": r["positive_annotation_runs"],
     "uniform": round(r["uniform_run_recall"], 4), "model": round(r["score_bin_run_recall"], 4)}
    for r in agg["primary_per_examination"] if r["positive_annotation_runs"]
]
write("capsule", "capsule-review-public", [path], {"budget_percent": 10, "exams": rows})

# TrueMargin: per-case Spearman correlation with real lung CT landmark error
# (Lung-DIR-QA), first registration against the elastix backbone.
paths = ["results/open_lung_elastix/compare.json", "results/open_lung_elastix/summary.json"]
cmp_ = json.loads((repos / "truemargin" / paths[0]).read_text())["ldq"]
summ = json.loads((repos / "truemargin" / paths[1]).read_text())["cohorts"]["ldq"]["primary"]
cases = []
for cid, c in sorted(cmp_["cases"].items(), key=lambda kv: int(kv[0].replace("case", ""))):
    sig = summ["cases"][cid]["signals"]
    cases.append({"id": cid, "coarse": round(c["baseline_spread_rho"], 4), "spread": round(c["elastix_spread_rho"], 4),
                  "ice": round(sig["ice"]["rho"], 4), "error_before_mm": round(c["baseline_mean_error_mm"], 2),
                  "error_after_mm": round(c["elastix_mean_error_mm"], 2)})
acc = cmp_["accuracy_mean_error"]
write("truemargin", "truemargin", paths, {
    "cohort": "Lung-DIR-QA", "landmarks": summ["summary"]["landmarks"], "cases": cases,
    "median": {"coarse": round(statistics.median(c["coarse"] for c in cases), 4),
               "spread": round(summ["summary"]["spread_median_rho"], 4),
               "ice": round(summ["summary"]["comparators"]["ice"]["median_rho"], 4)},
    "spread_median_95": [round(v, 2) for v in summ["summary"]["spread_median_rho_95"]],
    "error_median_mm": {"before": round(acc["baseline_median_case_mean_error_mm"], 2), "after": round(acc["elastix_median_case_mean_error_mm"], 2)},
})

# BreathLens: per-record mean absolute error of the hybrid estimator, 64 s windows.
def record_errors(name):
    path = f"benchmark/results/{name}_w64_s3.json.gz"
    data = json.load(gzip.open(repos / "breathlens" / path))
    errs = {}
    for rid, wins in data["records"].items():
        e = [abs(w["D_hybrid_median6"] - w["ref"]) for w in wins
             if w.get("D_hybrid_median6") is not None and w.get("ref") is not None]
        if e:
            errs[rid] = round(statistics.mean(e), 3)
    return path, errs
sets = []
files = []
for name, label, role in [("capnobase", "CapnoBase", "development"), ("bidmc", "BIDMC", "seen before"), ("vitaldb", "VitalDB", "held out")]:
    path, errs = record_errors(name)
    files.append(path)
    sets.append({"dataset": label, "role": role, "records": len(errs),
                 "median": round(statistics.median(errs.values()), 2), "errors": sorted(errs.values())})
# BreathLens 90% range: how often it held the reference rate on each pre-set
# held-out test (middle of each recording, 60 s windows), learned against fixed width.
first = "benchmark/results/learned/confidence_vitaldb_test_w60.json"
second = "benchmark/results/learned/test2_summary.json"
t1 = json.loads((repos / "breathlens" / first).read_text())
t2 = json.loads((repos / "breathlens" / second).read_text())["parts"]
def cov(part, records, test, group):
    lv = part["level_0.9"]
    return {"test": test, "group": group, "records": records,
            "learned": round(lv["learned"]["coverage"], 4),
            "learned_95": [round(v, 4) for v in lv["learned"]["coverage_ci"]],
            "fixed": round(lv["constant"]["coverage"], 4)}
coverage = [
    cov(t1["result"], t1["result"]["records"], "First test", "mostly ventilated"),
    cov(t2["general_middle"], t2["general_middle"]["records"], "Second test", "ventilated"),
    cov(t2["spontaneous_middle"], t2["spontaneous_middle"]["records"], "Second test", "breathing on their own"),
]
files += [first, second]
write("breathlens", "breathlens", files, {"estimator": "hybrid six-rate median", "window_s": 64, "unit": "breaths/min", "sets": sets,
      "range": {"level": 0.9, "target": 0.85, "window_s": 60, "tests": coverage}})

# Prediction Diff: every case, classified by what the new model did to it.
base = "examples/deployment_comparison/"
policy = json.loads((repos / "prediction-diff" / base / "policy.json").read_text())
expected = {c["case_id"]: c["expected"] for c in policy["cases"]}
pred = {}
for r in csv.DictReader(open(repos / "prediction-diff" / base / "predictions.csv")):
    pred.setdefault(r["case_id"], {})[r["release_id"]] = r["observed"]
codes = []
counts = {"same": 0, "fixed": 0, "broke": 0, "switched": 0}
for cid in sorted(expected):
    b, c, e = pred[cid]["baseline"], pred[cid]["candidate"], expected[cid]
    k = "same" if b == c else "fixed" if c == e else "broke" if b == e else "switched"
    counts[k] += 1
    codes.append("sfbw"["same fixed broke switched".split().index(k)])
texts = json.loads((repos / "prediction-diff" / base / "case_inputs.json").read_text())
changed = []
for i, cid in enumerate(sorted(expected)):
    if codes[i] != "s":
        changed.append({"index": i, "text": texts[cid]["text"], "expected": expected[cid],
                        "before": pred[cid]["baseline"], "after": pred[cid]["candidate"]})
write("prediction-diff", "prediction-diff", [base + "policy.json", base + "predictions.csv", base + "case_inputs.json"],
      {"cases": len(codes), "counts": counts, "order": "case_id ascending", "codes": "".join(codes), "changed": changed})

# Navigation & Replay: per-frame stage time, original vs current code, on KITTI.
path = "docs/assets/paired-benchmark/kitti-v0v2.json"
nav = json.loads((repos / "navigation-replay" / path).read_text())
def stage(arm, name):
    runs = [r for r in nav["runs"] if r["arm"] == arm and not r["label"].startswith("warmup")]
    return round(statistics.median(r["stage_totals_ms"][name] for r in runs) / r["frames"], 3)
r = nav["runs"][0]
stages = {arm: {s: stage(arm, s) for s in ("decode", "preprocess", "inference")} for arm in ("baseline", "candidate")}
pre = nav["stage_totals"]["preprocess"]
write("navigation", "navigation-replay", [path], {
    "pairs": nav["pairs"], "frames": r["frames"], "ms_per_frame": stages,
    "preprocess_reduction": {k: round(pre[k], 1) for k in ("median_reduction_percent",)} | {"ci": [round(pre["median_ci"]["low_percent"], 1), round(pre["median_ci"]["high_percent"], 1)]},
    "exact_parity": nav["all_measured_runs_exact_parity"],
})
print("ok", [(x["dataset"], x["records"], x["median"]) for x in sets], counts)
