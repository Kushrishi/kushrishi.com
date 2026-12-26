#!/usr/bin/env python3
"""One picture per project, the same in every public copy.

Each project's picture (components/ProjectPicture.tsx) is rendered once from
/kit by scripts/figures/render-media.mjs into OUT/hero, OUT/github and OUT/share.
This script copies those renders to the other repositories and records the
SHA-256 of every copy, so a copy that drifts from its source fails the check.

  python3 media_copies.py write OUT [REPOS_DIR]   copy README heroes and profile
      cards into the checkouts under REPOS_DIR (default /home/user) and write
      data/figures/media-copies.json
  python3 media_copies.py check                   fetch every copy from GitHub
      (main) and from this repository and compare it with the record; exit 1
      on any difference

GitHub social previews and LinkedIn images are uploaded by hand from the same
files (profiles-applied.md); GitHub serves no hash for them, so they are
listed in the record for the manual pass but not fetched.
"""
import hashlib, io, json, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RECORD = ROOT / "data/figures/media-copies.json"
# site slug -> (repository, README hero path, profile card name)
PROJECTS = {
    "truemargin": ("truemargin", "docs/assets/overview.png", "card-truemargin.jpg"),
    "breathlens": ("breathlens", "docs/assets/overview.png", "card-breathlens.jpg"),
    "capsule-review": ("capsule-review-public", "docs/assets/overview.png", "card-capsule-review-public.jpg"),
    "prediction-diff": ("prediction-diff", "docs/assets/overview.png", "card-prediction-diff.jpg"),
    "frameparity": ("frameparity", "docs/assets/overview.png", "card-frameparity.jpg"),
}
SITE_ROUTES = {"truemargin": "research/truemargin", "breathlens": "research/breathlens",
               "capsule-review": "research/capsule-review", "prediction-diff": "research/prediction-diff",
               "frameparity": "projects/frameparity"}
PROFILE = "Kushrishi"

def sha(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()

def write(out: Path, repos: Path):
    from PIL import Image
    record = {"note": "Written by scripts/presence/media_copies.py write; check with media_copies.py check.", "projects": {}}
    for slug, (repo, hero, card) in PROJECTS.items():
        checkout = repos / ("navigation-replay" if repo == "frameparity" and not (repos / repo).exists() else repo)
        hero_bytes = (out / "hero" / f"{slug}.png").read_bytes()
        (checkout / hero).parent.mkdir(parents=True, exist_ok=True)
        (checkout / hero).write_bytes(hero_bytes)
        buf = io.BytesIO()
        Image.open(out / "github" / f"{slug}.png").convert("RGB").resize((1280, 640), Image.LANCZOS).save(buf, "JPEG", quality=88)
        (repos / PROFILE / "assets" / card).write_bytes(buf.getvalue())
        share = (ROOT / "app" / SITE_ROUTES[slug] / "opengraph-image.png").read_bytes()
        record["projects"][slug] = {
            "source": "components/ProjectPicture.tsx via /kit",
            "readme_hero": {"repo": repo, "path": hero, "sha256": sha(hero_bytes)},
            "profile_card": {"repo": PROFILE, "path": f"assets/{card}", "sha256": sha(buf.getvalue())},
            "site_share": {"path": f"app/{SITE_ROUTES[slug]}/opengraph-image.png", "sha256": sha(share)},
            "upload_by_hand": [f"GitHub social preview of {repo} = profile card", "LinkedIn project and Featured media = site share image"],
        }
    RECORD.write_text(json.dumps(record, indent=2) + "\n")
    print("wrote", RECORD.relative_to(ROOT))

def fetch(repo: str, path: str) -> bytes:
    url = f"https://raw.githubusercontent.com/Kushrishi/{repo}/main/{path}"
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.read()

def check() -> int:
    record = json.loads(RECORD.read_text())
    bad = []
    for slug, row in record["projects"].items():
        for kind in ("readme_hero", "profile_card"):
            c = row[kind]
            try:
                got = sha(fetch(c["repo"], c["path"]))
            except Exception as e:  # a missing copy is a drift too
                got = f"unreadable ({e})"
            if got != c["sha256"]:
                bad.append(f"{slug}: {kind} {c['repo']}/{c['path']} differs from the render")
        s = row["site_share"]
        if sha((ROOT / s["path"]).read_bytes()) != s["sha256"]:
            bad.append(f"{slug}: site share image {s['path']} was re-rendered without updating the other copies")
    for b in bad:
        print("DRIFT", b)
    print("media copies:", "all match" if not bad else f"{len(bad)} differ")
    return 1 if bad else 0

if __name__ == "__main__":
    if sys.argv[1:2] == ["write"]:
        write(Path(sys.argv[2]), Path(sys.argv[3] if len(sys.argv) > 3 else "/home/user"))
    elif sys.argv[1:2] == ["check"]:
        sys.exit(check())
    else:
        print(__doc__); sys.exit(2)
