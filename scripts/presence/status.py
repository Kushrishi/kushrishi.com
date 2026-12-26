#!/usr/bin/env python3
"""Write one status.json that threads read instead of sweeping by hand.

Usage: python3 status.py REPOS_DIR OUT_DIR [PREVIOUS_STATUS_DIR]
REPOS_DIR holds checkouts on main of the seven public repos (kushrishi.com
included). OUT_DIR gets status.json and status.md. Files under
PREVIOUS_STATUS_DIR/mac/*.json (pushed by the Mac jobs) are copied in as-is.
Needs gh (GH_TOKEN), curl, pdfinfo and pdffonts. Every section is caught
separately, so one failing check never hides the others. Nothing here
merges, labels or comments: it only reads.
"""
import json, os, re, subprocess, sys, time, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

REPOS = ["kushrishi.com", "Kushrishi", "truemargin", "breathlens", "capsule-review-public",
         "prediction-diff", "frameparity"]
PROJECTS = REPOS[2:]
HERE = Path(__file__).resolve().parent
RD, OUT = Path(sys.argv[1]), Path(sys.argv[2])
PREV = Path(sys.argv[3]) if len(sys.argv) > 3 else None
NOW = datetime.now(timezone.utc)
MTL = ZoneInfo("America/Montreal")  # merges are grouped by Montreal day for the record
OUT.mkdir(parents=True, exist_ok=True)


def gh(path, tries=3):
    for i in range(tries):
        p = subprocess.run(["gh", "api", path], capture_output=True, text=True)
        if p.returncode == 0:
            return json.loads(p.stdout)
        time.sleep(5 * (i + 1))
    raise RuntimeError(f"gh api {path}: {p.stderr.strip()[-300:]}")


def run(cmd, cwd=None, env=None, timeout=900):
    p = subprocess.run(cmd, cwd=cwd, env=env, capture_output=True, text=True, timeout=timeout)
    return p.returncode, p.stdout + p.stderr


def checks(repo, sha):
    """Summary of check runs on one commit: success, failure, pending or none."""
    runs = gh(f"repos/Kushrishi/{repo}/commits/{sha}/check-runs?per_page=100")["check_runs"]
    failed = sorted({r["name"] for r in runs if r["conclusion"] in ("failure", "timed_out", "cancelled", "action_required")})
    pending = sorted({r["name"] for r in runs if r["status"] != "completed"})
    state = "failure" if failed else "pending" if pending else "success" if runs else "none"
    return {"state": state, "failed": failed, "pending": pending, "count": len(runs)}


def section(name, fn):
    try:
        return fn()
    except Exception as e:  # recorded, never fatal
        return {"error": f"{type(e).__name__}: {str(e)[-400:]}"}


def repos():
    out = {}
    for repo in REPOS:
        main = gh(f"repos/Kushrishi/{repo}/commits/main")
        prs = []
        for pr in gh(f"repos/Kushrishi/{repo}/pulls?state=open&per_page=100"):
            prs.append({"number": pr["number"], "title": pr["title"], "url": pr["html_url"],
                        "draft": pr["draft"], "branch": pr["head"]["ref"], "author": pr["user"]["login"],
                        "updated": pr["updated_at"], "checks": checks(repo, pr["head"]["sha"])})
        days = {(NOW.astimezone(MTL) - timedelta(days=d)).date().isoformat() for d in (0, 1)}
        merged = {}
        for p in gh(f"repos/Kushrishi/{repo}/pulls?state=closed&sort=updated&direction=desc&per_page=30"):
            day = p["merged_at"] and datetime.fromisoformat(p["merged_at"].replace("Z", "+00:00")).astimezone(MTL).date().isoformat()
            if day in days:
                merged.setdefault(day, []).append(p["number"])
        out[repo] = {"main": {"sha": main["sha"][:7], "date": main["commit"]["committer"]["date"],
                              "message": main["commit"]["message"].split("\n")[0],
                              "checks": checks(repo, main["sha"])},
                     "open_prs": prs, "merged_by_montreal_day": merged}
    return out


def trust():
    out = {}
    for repo in PROJECTS:
        env = dict(os.environ, PYTHONPATH=str(RD / repo / "src"))
        rc, text = run([sys.executable, "trust/check.py"], cwd=RD / repo, env=env)
        out[repo] = {"ok": rc == 0, "output": text.strip().splitlines()[-3:]}
    return out


def check_public():
    rc, text = run([sys.executable, str(HERE / "check_public.py"), str(RD / "kushrishi.com")], timeout=1500)
    fails = [l[5:] for l in text.splitlines() if l.startswith("FAIL ")]
    passes = sum(l.startswith("PASS ") for l in text.splitlines())
    tail = [] if fails or rc == 0 else text.strip().splitlines()[-5:]
    return {"ok": rc == 0, "pass": passes, "fail": fails, "crash": tail}


def media():
    env = dict(os.environ, REPOS_DIR=str(RD))
    rc, text = run([sys.executable, str(HERE / "media.py"), str(OUT)], env=env)
    lines = text.splitlines()
    return {"stale": [l[6:] for l in lines if l.startswith("STALE ")],
            "unmapped": [l[9:] for l in lines if l.startswith("UNMAPPED ")], "ok": rc == 0}


def media_copies():
    # Each project's README hero and profile card must be the bytes rendered
    # from its one shared picture (media_copies.py write records them).
    rc, text = run([sys.executable, str(HERE / "media_copies.py"), "check"])
    return {"ok": rc == 0, "drift": [l[6:] for l in text.splitlines() if l.startswith("DRIFT ")]}


def pdfs():
    out = {}
    for name, limit in [("Kush-Rishi-Academic-CV.pdf", 2), ("Kush-Rishi-Engineering-Resume.pdf", 1)]:
        f = OUT / name
        rc, _ = run(["curl", "-sSfL", "--retry", "3", "-o", str(f), f"https://kushrishi.com/{name}"])
        if rc:
            out[name] = {"ok": False, "problem": "not fetched"}
            continue
        _, info = run(["pdfinfo", str(f)])
        pages = int((re.search(r"Pages:\s+(\d+)", info) or [0, 0])[1])
        _, fonts = run(["pdffonts", str(f)])
        # columns end with: emb sub uni object ID
        unembedded = [l.split()[0] for l in fonts.splitlines()[2:] if len(l.split()) > 5 and l.split()[-5] == "no"]
        out[name] = {"ok": 0 < pages <= limit and not unembedded, "pages": pages, "limit": limit,
                     "unembedded_fonts": unembedded}
        f.unlink()
    return out


def links():
    runs = gh("repos/Kushrishi/kushrishi.com/actions/workflows/links.yml/runs?per_page=1")["workflow_runs"]
    r = runs[0] if runs else {}
    return {"workflow": "Outside links (weekly)", "conclusion": r.get("conclusion"),
            "date": r.get("created_at"), "url": r.get("html_url")}


def cmbec49():
    req = urllib.request.Request("https://cmbes.ca/", headers={"User-Agent": "presence-status"})
    page = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "ignore")
    hrefs = sorted(set(re.findall(r'href="([^"]*cmbec49[^"]*)"', page, re.I)))
    call = [h for h in hrefs if "call" in h.lower() or "paper" in h.lower()]
    return {"cmbec49_links": hrefs, "call_posted": bool(call), "call_links": call}


def mac():
    if not PREV or not (PREV / "mac").is_dir():
        return {}
    return {p.stem: json.loads(p.read_text()) for p in sorted((PREV / "mac").glob("*.json"))}


status = {"generated": NOW.isoformat(timespec="seconds"),
          "repos": section("repos", repos), "trust_check": section("trust", trust),
          "check_public": section("check_public", check_public), "media": section("media", media),
          "media_copies": section("media_copies", media_copies),
          "pdfs": section("pdfs", pdfs), "links": section("links", links),
          "cmbec49": section("cmbec49", cmbec49), "mac": section("mac", mac)}

# Short list a person can read in ten seconds; status.json has the rest.
need = []
for repo, r in (status["repos"] if "error" not in status["repos"] else {}).items():
    if r["main"]["checks"]["state"] == "failure":
        need.append(f"{repo} main CI failing: {', '.join(r['main']['checks']['failed'])}")
    for pr in r["open_prs"]:
        need.append(f"{repo}#{pr['number']} {pr['checks']['state']}{' (draft)' if pr['draft'] else ''}: {pr['title']}")
for repo, t in (status["trust_check"] if "error" not in status["trust_check"] else {}).items():
    if not t["ok"]:
        need.append(f"{repo} trust/check.py failed: {' '.join(t['output'])[:200]}")
cp = status["check_public"]
need += [f"check_public: {f}" for f in cp.get("fail", [])] + [f"check_public crashed: {l}" for l in cp.get("crash", [])]
need += [f"stale image {s}" for s in status["media"].get("stale", [])]
need += [f"image copy drifted: {d}" for d in status["media_copies"].get("drift", [])]
need += [f"{n}: {v}" for n, v in status["pdfs"].items() if isinstance(v, dict) and not v.get("ok")]
if status["links"].get("conclusion") == "failure":
    need.append(f"outside links failing: {status['links']['url']}")
if status["cmbec49"].get("call_posted"):
    need.append(f"CMBEC49 call for papers posted: {status['cmbec49']['call_links']}")
need += [f"{k}: {v['error']}" for k, v in status.items() if isinstance(v, dict) and "error" in v]
status["attention"] = need

(OUT / "status.json").write_text(json.dumps(status, indent=1) + "\n")
md = [f"# Presence status {status['generated']}", "", f"{len(need)} items need attention.", ""]
md += [f"- {n}" for n in need] or ["- Nothing."]
(OUT / "status.md").write_text("\n".join(md) + "\n")
print("\n".join(md))
