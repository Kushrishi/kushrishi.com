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
# Second, locked test of a short-event detector on Galar examinations 61-80.
path2 = "research/experiments/galar-61-80/aggregate.json"
agg2 = json.loads((repos / "capsule-review-public" / path2).read_text())
locked = []
for exam, r in agg2["examinations"].items():
    if not r["positive_annotation_runs"]:
        continue
    pol = next(x for x in r["review_results"] if x["review_percent"] == 10)["policies"]
    locked.append({"exam": int(exam), "runs": r["positive_annotation_runs"],
                   "uniform": round(pol["uniform"]["annotation_run_recall"], 4),
                   "model": round(pol["score_bin"]["annotation_run_recall"], 4)})
# Gut position and its large-miss warning on 321 unused Rhode Island exams
# (the lead figure). A large miss is a section boundary more than 5% of the
# recording from the labels; the warning fires when certainty is below the cutoff.
path3 = "research/experiments/gut-position-warning-2/result.json"
pw = json.loads((repos / "capsule-review-public" / path3).read_text())
warn_exams = [{"exam": e["exam"], "certainty": round(e["certainty"], 3), "large_miss": max(e["error_pct"]) > 5,
               "warned": e["warned"]} for e in pw["by_examination"]]
assert sum(e["large_miss"] for e in warn_exams) == pw["warning"]["large_misses"]
assert sum(e["large_miss"] and e["warned"] for e in warn_exams) == pw["warning"]["caught"]
write("capsule", "capsule-review-public", [path, path2, path3],
      {"budget_percent": 10, "exams": rows, "locked": {"p": agg2["primary"]["one_sided_sign_flip_p"], "exams": locked},
       "position": {"mean_agreement": round(pw["position"]["mean_agreement"], 4),
                    "interval_95": [round(v, 4) for v in pw["position"]["interval_95"]],
                    "cutoff": pw["cutoff"], "large_misses": pw["warning"]["large_misses"], "caught": pw["warning"]["caught"],
                    "others": pw["warning"]["other_examinations"], "false_warnings": pw["warning"]["false_warnings"],
                    "exams": warn_exams}})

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
# DIR-Lab: expert landmarks from another centre (Castillo et al. 2009), same
# elastix settings, plan fixed before unsealing; case 7 left out in advance.
dl_path = "results/dirlab_elastix/primary_9.json"
paths.append(dl_path)
dl = json.loads((repos / "truemargin" / dl_path).read_text())["ranking"]["cohorts"]["dirlab"]["primary"]
dirlab = {"landmarks": dl["summary"]["landmarks"],
          "cases": [{"id": cid, "spread": round(c["signals"]["spread"]["rho"], 4), "ice": round(c["signals"]["ice"]["rho"], 4),
                     "error_mm": round(dl["accuracy_context"][cid]["mean_error_mm"], 2)}
                    for cid, c in sorted(dl["cases"].items(), key=lambda kv: int(kv[0].replace("case", "")))],
          "median": {"spread": round(dl["summary"]["spread_median_rho"], 4),
                     "ice": round(dl["summary"]["comparators"]["ice"]["median_rho"], 4)}}
write("truemargin", "truemargin", paths, {
    "dirlab": dirlab,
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
            "fixed": round(lv["constant"]["coverage"], 4),
            # Mean half-width in breaths/min: coverage alone hides that the
            # learned range is much narrower than the fixed one.
            "learned_half_width": round(lv["learned"]["mean_half_width"], 2),
            "fixed_half_width": round(lv["constant"]["mean_half_width"], 2)}
coverage = [
    cov(t1["result"], t1["result"]["records"], "First test", "mostly ventilated"),
    cov(t2["general_middle"], t2["general_middle"]["records"], "Second test", "general anaesthesia"),
    cov(t2["spontaneous_middle"], t2["spontaneous_middle"]["records"], "Second test", "breathing on their own"),
]
# Fresh test on Auricle (67 adults at rest), scored with range v3, the range
# rebuilt around the neural network; the fixed width is the constant scored on
# the same windows (auricle_summary.json, range_v2.level_0.9.constant).
third = "benchmark/results/learned/auricle_summary.json"
a = json.loads((repos / "breathlens" / third).read_text())
v3, const = a["range_v3"]["level_0.9"]["v3"], a["range_v2"]["level_0.9"]["constant"]
coverage.append({"test": "Rebuilt range", "group": "adults at rest, new dataset", "records": a["range_v3"]["records"],
                 "learned": round(v3["coverage"], 4), "learned_95": [round(v, 4) for v in v3["coverage_ci"]],
                 "fixed": round(const["coverage"], 4),
                 "learned_half_width": round(v3["mean_half_width"], 2), "fixed_half_width": round(const["mean_half_width"], 2)})
# Experimental range v6 on 171 new ICU recordings (MIMIC-IV Waveform, breathing on
# their own). No fixed-width range was scored on these windows, so that marker is left out.
fourth = "benchmark/results/learned/mimic4_summary.json"
m = json.loads((repos / "breathlens" / fourth).read_text())["modes"]["spontaneous"]
coverage.append({"test": "Experimental range", "group": "new ICU recordings", "records": m["people"],
                 "learned": round(m["v6_coverage"], 4), "learned_95": [round(v, 4) for v in m["v6_coverage_ci"]],
                 "fixed": None, "learned_half_width": round(m["v6_mean_half_width"], 2), "fixed_half_width": None})
files += [first, second, third, fourth]
write("breathlens", "breathlens", files, {"estimator": "hybrid six-rate median", "window_s": 64, "unit": "breaths/min", "sets": sets,
      "range": {"level": 0.9, "target": 0.85, "window_s": 60, "tests": coverage}})

# Prediction Diff: what the Gemini 1.5 Flash update did to 1,000 MedQA answers (HELM).
path = "examples/helm_medqa_updates/result.json"
pair = next(p for p in json.loads((repos / "prediction-diff" / path).read_text())["pairs"]
            if p["candidate"] == "gemini-1.5-flash-002")
n = pair["questions"]
right_before = round(pair["baseline_accuracy"] * n)
counts = {"right": right_before - pair["newly_wrong"], "fixed": pair["newly_right"], "broke": pair["newly_wrong"],
          "switched": pair["answers_changed"] - pair["newly_wrong"] - pair["newly_right"]}
counts["same"] = n - sum(counts.values())
# One code per question, grouped by outcome: r right in both, f became right, b became wrong,
# w moved between wrong answers, s same wrong answer in both. Aggregates only.
codes = "".join(c * counts[k] for k, c in [("right", "r"), ("fixed", "f"), ("broke", "b"), ("switched", "w"), ("same", "s")])
write("prediction-diff", "prediction-diff", [path],
      {"cases": n, "counts": counts, "order": "grouped by outcome", "codes": codes,
       "baseline": pair["baseline"], "candidate": pair["candidate"],
       "accuracy": [pair["baseline_accuracy"], pair["candidate_accuracy"]], "changed": pair["answers_changed"]})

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
