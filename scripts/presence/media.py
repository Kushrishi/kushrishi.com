#!/usr/bin/env python3
"""Media freshness: every public image against the source it shows.

Usage: python3 media.py OUT_DIR   (repos on main under $REPOS_DIR, default /home/user)
An image is STALE when its source (tool code, result data, figure code) has a
commit newer than the image's own last commit. Re-make it with the command in
the table, look at it, and commit. Also lists images that no table row covers,
so new media can't slip past.
Remakes:
  site tool shots   node scripts/media/capture-tools.mjs SITE NAV_SIM OUT  (kushrishi.com)
  BreathLens lab    breathlens ppg bidmc_01.csv --fs 125 --estimator hybrid, 1040x861 @1.5
  figures + share   scripts/figures/extract.py + render-media.mjs (kushrishi.com)
  README shots      see /tmp/media/readme.js pattern in the 2026-12-16 log (lab, PD report, simulator)
  LinkedIn/GitHub   post-inspector + project media re-upload; repo social preview (profiles-applied.md)
"""
import subprocess, sys
from pathlib import Path

import os
H = Path(os.environ.get("REPOS_DIR", "/home/user"))
def last(repo, *paths):
    out = subprocess.run(["git", "-C", str(H / repo), "log", "-1", "--format=%ct", "--", *paths],
                         capture_output=True, text=True).stdout.strip()
    return int(out or 0)

# (image repo, image path, [(source repo, source paths...)])
ROWS = [
    ("kushrishi.com", "public/projects/breathlens-bidmc01.webp",
     [("breathlens", "src/breathlens_modulation/assets", "src/breathlens_modulation/ppg.py")]),
    ("kushrishi.com", "public/projects/prediction-diff-cases.webp",
     [("kushrishi.com", "public/examples/mrf/report.html")]),
    ("kushrishi.com", "public/projects/navigation-simulator.webp",
     [("navigation-replay", "src", "index.html")]),
    ("kushrishi.com", "public/images/capsule-review/viewer-desktop.png",
     [("capsule-review-public", "src/capsule_review/static")]),
    ("kushrishi.com", "public/examples/breathlens/modulation-lab.html",
     [("breathlens", "examples/Modulation_Lab.html")]),
    ("kushrishi.com", "public/examples/breathlens/index.html", [("breathlens", "web/index.html")]),
    ("kushrishi.com", "public/examples/breathlens/camera", [("breathlens", "web/camera")]),
    ("breathlens", "docs/modulation-lab.png", [("breathlens", "src/breathlens_modulation/assets")]),
    ("breathlens", "examples/Modulation_Lab.html", [("breathlens", "src/breathlens_modulation/assets")]),
    ("prediction-diff", "docs/assets/report-banking77.png", [("kushrishi.com", "public/examples/mrf/report.html")]),
    ("navigation-replay", "docs/assets/simulator-cockpit.png", [("navigation-replay", "src", "index.html")]),
    ("capsule-review-public", "docs/images/viewer-desktop.png", [("capsule-review-public", "src/capsule_review/static")]),
]
for slug, data in [("truemargin", "truemargin"), ("breathlens", "breathlens"), ("capsule-review", "capsule"),
                   ("prediction-diff", "prediction-diff"), ("navigation-replay", "navigation")]:
    # components/figures is checked by pixels in figcheck.py (one figure's code change would flag all five here)
    figs = [("kushrishi.com", f"data/figures/{data}.json")]
    ROWS.append(("kushrishi.com", f"public/media/figures/{slug}.png", figs))
    base = "app/projects" if slug == "navigation-replay" else "app/research"
    ROWS.append(("kushrishi.com", f"{base}/{slug}/opengraph-image.png", figs))

# Fixed records (dated results or attested captures): never re-made, only checked to exist.
FIXED = {("prediction-diff", "docs/assets/release-investigation-real.png"),  # attested Oct capture, hash in deployment-comparison.md
         ("navigation-replay", "docs/assets/native_asl_matched_wall_time.png"),  # result figure of the controlled replay study
         ("capsule-review-public", "docs/images/synthetic-policy-comparison.png"),  # synthetic-study figure
         ("navigation-replay", "docs/assets/localization-dashboard.png")}  # June, linked nowhere (orphan)
stale = 0
for repo, img, sources in ROWS:
    t = last(repo, img)
    newer = [(r, p) for (r, *ps) in sources for p in ps if last(r, p) > t]
    if newer:
        stale += 1
        print(f"STALE {repo}/{img}: newer source " + ", ".join(f"{r}/{p}" for r, p in newer))
# images nobody maps
covered = {(r, i) for r, i, _ in ROWS}
for repo, globs in [("kushrishi.com", ["public/projects/*", "public/images/**/*.png", "public/media/figures/*.png"]),
                    ("breathlens", ["docs/*.png", "docs/assets/*.png"]), ("prediction-diff", ["docs/assets/*.png"]),
                    ("navigation-replay", ["docs/assets/*.png"]), ("capsule-review-public", ["docs/images/*.png"]),
                    ("truemargin", ["docs/assets/*.png"])]:
    for g in globs:
        for f in (H / repo).glob(g):
            rel = str(f.relative_to(H / repo))
            if (repo, rel) not in covered and (repo, rel) not in FIXED and not rel.endswith(("overview.png", "results-overview.png")):
                print(f"UNMAPPED {repo}/{rel} (add a row with its source, or confirm it is a fixed record)")
print(f"media check: {stale} stale")
# figcheck.py (pixel check of figure code) stays in the manual sweep.
