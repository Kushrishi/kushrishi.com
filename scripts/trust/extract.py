"""Copy each project's checked trust report into data/trust/.

Usage: python scripts/trust/extract.py REPOS_DIR

REPOS_DIR holds Git checkouts of the five project repositories. For each one
this runs `python trust/check.py --json` in that checkout, which fails if any
number in the report disagrees with the result file it cites, and saves the
resolved report with the repository and commit it came from.
"""
import json
import subprocess
import sys
from pathlib import Path

REPOS = {
    "capsule": "capsule-review-public",
    "truemargin": "truemargin",
    "breathlens": "breathlens",
    "mrf": "model-regression-forensics",
    "navigation": "autonomy-simulation-lab",
}

repos = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / "data" / "trust"
out.mkdir(parents=True, exist_ok=True)

for work_id, repo in REPOS.items():
    root = repos / repo
    report = json.loads(subprocess.check_output([sys.executable, "trust/check.py", "--json"], cwd=root, text=True))
    commit = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
    claims = []
    for c in report["claims"]:
        r = c["range"]
        claims.append({
            "id": c["id"],
            "question": c["question"],
            "status": c["status"],
            "answer": c["answer"],
            "measure": c["measure"],
            "unit": c.get("unit", ""),
            "value": {"value": c["value"]["value"], "text": c["value"]["text"]},
            "range": None if r is None else {
                "kind": r["kind"], "level": r.get("level"), "label": r.get("label"), "method": r["method"],
                "low": {"value": r["low"]["value"], "text": r["low"]["text"]},
                "high": {"value": r["high"]["value"], "text": r["high"]["text"]},
            },
            "noRangeBecause": c.get("no_range_because"),
            "evidence": {"level": c["evidence"]["level"], "data": c["evidence"]["data"], "planFixedFirst": c["evidence"]["plan_fixed_first"]},
            "limits": c["limits"],
            "details": f"https://github.com/Kushrishi/{repo}/blob/{commit}/{c['details']}",
        })
    payload = {
        "source": {"repository": f"github.com/Kushrishi/{repo}", "commit": commit, "files": ["trust/report.json"]},
        "format": report["format"],
        "project": report["project"],
        "nextCheck": report["next_check"],
        "report": f"https://github.com/Kushrishi/{repo}/blob/{commit}/trust/README.md",
        "claims": claims,
    }
    (out / f"{work_id}.json").write_text(json.dumps(payload, indent=1, ensure_ascii=False) + "\n")
    print(f"{work_id}: {len(claims)} claims from {repo}@{commit[:7]}")
