#!/usr/bin/env python3
"""Re-verify every public item that can be checked from the cloud container.

Usage: python3 check_public.py [SITE_CHECKOUT]   (default /home/user/kushrishi.com, on main)
Runs daily in .github/workflows/presence-status.yml; results land in status.json.
Needs: gh (repo-scoped access to the 7 public repos), curl, pdftotext.
Prints one line per check: PASS / FAIL with the item. Exit 1 if any FAIL.
LinkedIn, ORCID and Google need Kush's Chrome: see the manual list in the inventory doc.
"""
import json, re, subprocess, sys, html, urllib.request, urllib.error, os
SITE = sys.argv[1] if len(sys.argv) > 1 else "/home/user/kushrishi.com"
fails = 0
def ok(cond, item):
    global fails
    print(("PASS " if cond else "FAIL ") + item)
    fails += 0 if cond else 1
def gh(path):
    return json.loads(subprocess.check_output(["gh", "api", path], text=True))
def ghfile(repo, path):
    out = subprocess.run(["gh", "api", f"repos/Kushrishi/{repo}/contents/{path}", "--jq", ".content"], capture_output=True, text=True)
    if out.returncode: return None
    import base64; return base64.b64decode(out.stdout).decode()
def get(url):
    import time
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "public-audit"})
            with urllib.request.urlopen(req, timeout=30) as r: return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, b""
        except Exception:
            time.sleep(2 + 3 * attempt)
    return 0, b""
def norm(s): return re.sub(r"\s+", " ", html.unescape(s.replace("&amp;", "&")))

# Single source of wording
src = open(f"{SITE}/lib/work.ts").read()
work = {}
for b in re.split(r"\n  \{\n", src)[1:]:
    f = lambda k: (re.search(k + r':\s*\n?\s*"((?:[^"\\]|\\.)*)"', b) or [None, None])[1]
    if f("id") and f("question"): work[f("id")] = {k: f(k) for k in ["title", "question", "summary", "finding", "headline", "code", "href"]}
REPO = {"truemargin": "truemargin", "breathlens": "breathlens", "capsule": "capsule-review-public",
        "mrf": "prediction-diff", "navigation": "frameparity"}
BANNED = ["—", "expert landmarks", "expert-placed", "bleeding episode", "Modulation Lab", "Model Regression Forensics",
          "Autonomy Simulation Lab", "honest", "delve", "leverage", "seamless", "cutting-edge", "robust", "About 80%", "image preprocessing",
          # Qualifiers that were wrong once (outside audit, 22 Dec 2026): the learned and fixed
          # BreathLens ranges were never compared at matched coverage (checked below); the 171 MIMIC-IV ICU
          # people are new recordings, not certainly new patients; nothing is registered.
          "new ICU patients", "pre-registered", "preregistered", "MIDL"]
EXPERT = ("expert landmarks", "expert-placed")
def banned_in(text):
    # DIR-Lab landmarks really were placed by experts (Castillo et al. 2009); the
    # ban only guards Lung-DIR-QA ("registration-assisted, expert-checked").
    import re as _re
    low = text.lower()
    def hit(w):
        w = w.lower()
        if w not in EXPERT: return w in low
        # allowed only next to a DIR-Lab or BraTS-Reg mention (both sets were placed by
        # experts; within 400 characters either side), or the DIR-Lab trust claim
        # "independent expert landmarks"
        for m in _re.finditer(_re.escape(w), low):
            near = low[max(0, m.start() - 400): m.end() + 400]
            if not any(k in near for k in ("dir-lab", "dirlab", "brats-reg")) and "independent expert landmarks" not in near: return True
        return False
    return [w for w in BANNED if hit(w)]


# 0. LENGTH CAPS (Kush 16 Dec 2026: nothing long). Caps come from the strongest
# comparables per field (inventory doc, "Length vs comparables"): headline <= 25
# words, finding <= 65, profile README <= 200 words, repo README opening (before
# the second heading) <= 80, GitHub About <= 20.
def wc(t):
    t = re.sub(r"<[^>]+>|!\[[^\]]*\]\([^)]*\)", " ", t or ""); t = re.sub(r"\]\([^)]*\)", "]", t)
    return len(re.sub(r"[\[\]]", " ", t).split())
for k, w in work.items():
    ok(w["headline"] and wc(w["headline"]) <= 25, f"length: {k} headline {wc(w['headline'] or '')} <= 25 words")
    ok(wc(w["finding"]) <= 65, f"length: {k} finding {wc(w['finding'])} <= 65 words")

# 1. Profile README
prof = norm(ghfile("Kushrishi", "README.md"))
for k, w in work.items():
    # Since 18 Dec the profile carries the question (card alt text) and links only;
    # headlines live on the site, CV, READMEs and LinkedIn (peers: 0-70 words).
    for fld in ["question"]:
        ok(w[fld] in prof.replace("&amp;", "&"), f"profile README has {k} {fld} word for word")
ok(not banned_in(prof), f"profile README banned terms {banned_in(prof)}")
ok(wc(prof) <= 100, f"length: profile README {wc(prof)} <= 100 words")

# 2. Each project repo
for k, repo in REPO.items():
    w = work[k]; meta = gh(f"repos/Kushrishi/{repo}")
    rd = norm(ghfile(repo, "README.md") or "")
    ok(f"**{w['question']}**" in rd, f"{repo} README bold question matches work.ts")
    raw = ghfile(repo, "README.md") or ""; parts = re.split(r"\n## ", raw, maxsplit=1)
    op = re.sub(r"^#.*$", "", parts[0], flags=re.M)
    ok(wc(op) <= 80, f"length: {repo} README opening {wc(op)} <= 80 words")
    ok(wc(meta["description"]) <= 15, f"length: {repo} About {wc(meta['description'])} <= 15 words")
    ok(not banned_in(rd[:6000]), f"{repo} README top banned terms {banned_in(rd[:6000])}")
    d = meta["description"] or ""
    ok(d and not banned_in(d) and d.endswith("."), f"{repo} About description present and clean: {d[:70]}")
    hp = meta["homepage"] or ""
    want = "https://kushrishi.com" + w["href"]  # FrameParity too: the route planner is a separate demo
    ok(hp.rstrip("/") == want.rstrip("/"), f"{repo} website = {want}")
    ok(len(meta["topics"]) >= 5, f"{repo} has topics ({len(meta['topics'])})")
    ok(not meta["has_wiki"] and not meta["has_projects"] or repo == "frameparity", f"{repo} empty Wiki/Projects tabs off")
    cff = ghfile(repo, "CITATION.cff") or ""
    t = (re.search(r'^title:\s*"?([^"\n]+)', cff, re.M) or [None, ""])[1]
    ok(t.split(":")[0].strip() == w["title"], f"{repo} CITATION title '{t.strip()}' == '{w['title']}'")
    # Versions: the citation names the version the package declares.
    cv_ = (re.search(r'^version:\s*"?([^"\s]+)', cff, re.M) or [None, ""])[1]
    pp = ghfile(repo, "pyproject.toml") or ""
    pv = (re.search(r'^version\s*=\s*"([^"]+)"', pp, re.M) or [None, ""])[1]
    ok(not pv or cv_ == pv, f"{repo} CITATION version {cv_} == pyproject version {pv or '(none)'}")
    ok(not banned_in(cff), f"{repo} CITATION banned terms {banned_in(cff)}")
    for rel in gh(f"repos/Kushrishi/{repo}/releases?per_page=20"):
        name = (rel["name"] or "").replace("as Autonomy Simulation Lab", "")  # historical first release, named honestly
        ok(not banned_in(name), f"{repo} release name clean: {rel['name']}")
for repo in ["Kushrishi", "kushrishi.com"]:
    d = gh(f"repos/Kushrishi/{repo}")["description"] or ""
    ok(d and not banned_in(d), f"{repo} About description clean: {d[:70]}")

# 2b. Manuscripts listed on the CV: titles match the paper source where it is public,
# and no venue is named while a paper is unsubmitted (double-blind review).
cvsrc = open(f"{SITE}/lib/cv.ts").read()
pubs = re.findall(r'title:\s*"([^"]+)",\s*\n\s*status:\s*"([^"]+)",\s*\n\s*project:\s*"(\w+)"', cvsrc)
ok(len(pubs) >= 3, f"CV lists {len(pubs)} manuscripts")
tex = ghfile("truemargin", "paper/miua2027/main.tex") or ""
tm_title = norm((re.search(r"\\title\{([^}]+)\}", tex) or [None, ""])[1])
for title, status_, proj in pubs:
    if proj == "truemargin":
        ok(title.lower() == tm_title.lower(), f"CV TrueMargin manuscript title matches paper/miua2027/main.tex")
    ok("not submitted" in status_ and not re.search(r"MIUA|MIDL|MICCAI", status_), f"CV manuscript status '{status_}' says not submitted and names no blind-review venue")
# BreathLens range versions: v6 is experimental, v1 is what ships.
bl_page = open(f"{SITE}/app/research/breathlens/page.tsx").read()
hl = work["breathlens"]["headline"]
ok("171" not in hl or "experimental" in hl.lower(), "BreathLens headline calls the 171-recording range experimental")
ok("shipped" in bl_page and re.search(r"v6[^.]{0,300}(?:experimental|research|not in the package)|(?:experimental|research)[^.]{0,300}v6", bl_page) is not None,
   "BreathLens page names the shipped range and says v6 is not what ships")
# The learned and fixed BreathLens ranges were never compared at matched coverage
# (TrueMargin's radius comparisons really were, so this is BreathLens only).
bl_readme = ghfile("breathlens", "README.md") or ""
for name, text in [("BreathLens page", bl_page), ("BreathLens README", bl_readme), ("BreathLens work.ts entry", json.dumps(work["breathlens"]))]:
    ok("matched coverage" not in text.lower(), f"{name} does not claim a matched-coverage comparison")

# 3. Live site
status, sm = get("https://kushrishi.com/sitemap.xml")
urls = re.findall(r"<loc>([^<]+)", sm.decode())
ok(len(urls) >= 12, f"sitemap lists {len(urls)} pages")
for u in urls + ["https://kushrishi.com/llms.txt"]:
    s, body = get(u); t = body.decode("utf-8", "ignore")
    text = norm(re.sub(r"<[^>]+>", " ", re.sub(r"<script.*?</script>|<style.*?</style>", "", t, flags=re.S)))
    ok(s == 200 and not banned_in(text), f"{u} 200 and clean {banned_in(text)}")
    og = re.search(r'property="og:image" content="([^"]+)"', t)
    if og:
        s2, img = get(html.unescape(og[1]))
        ok(s2 == 200 and img[:8] == b"\x89PNG\r\n\x1a\n" and int.from_bytes(img[16:20], "big") == 1200, f"{u} og:image is a 1200-wide PNG")
for w in work.values():
    s, body = get("https://kushrishi.com" + w["href"]); t = norm(body.decode("utf-8", "ignore"))
    ok(w["question"] in t and w["finding"] in t, f"live {w['href']} shows work.ts question and finding")
for old, new in [("/research/model-regression-forensics", "/research/prediction-diff"), ("/projects/autonomy-simulation-lab", "/projects/frameparity"), ("/projects/navigation-replay", "/projects/frameparity"), ("/Kush-Rishi-CV.pdf", "/Kush-Rishi-Academic-CV.pdf")]:
    r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code} %{redirect_url}", "https://kushrishi.com" + old], capture_output=True, text=True).stdout
    ok(r.startswith("30") and new in r, f"old link {old} redirects to {new}")
# 3b. No page still promises a test as "next" or "planned" after it has run.
# (15 Dec: the Capsule note said the 61-80 locked test "is next" hours after it reported.)
for u in urls:
    s_, body_ = get(u); t_ = norm(re.sub(r"<[^>]+>", " ", body_.decode("utf-8", "ignore")))
    hits = re.findall(r"[^.]{0,80}\b(?:is next|will be run|runs next)\b[^.]{0,40}", t_)
    ok(not hits, f"{u} has no stale 'is next' promise {hits[:2] or ''}")
# 4. CV PDFs on the live site match main and the current findings
for pdf in ["Kush-Rishi-Academic-CV.pdf", "Kush-Rishi-Engineering-Resume.pdf"]:
    s, live = get("https://kushrishi.com/" + pdf)
    ok(live == open(f"{SITE}/public/{pdf}", "rb").read(), f"live {pdf} == main")
    open("/tmp/_cv.pdf", "wb").write(live)
    txt = norm(subprocess.check_output(["pdftotext", "/tmp/_cv.pdf", "-"], text=True))
    for wid, w in work.items():
        # The CV and resume state findings as bullets (lib/cv.ts bullets), so check
        # every number of the current finding instead of the exact sentence.
        nums = [n.rstrip(".,") for n in re.findall(r"\d[\d,.]*\d|\d", w["headline"])]
        missing = [n for n in nums if n not in txt]
        ok(not missing, f"{pdf} has every number of the current {w['title']} headline {missing or ''}")
    ok(not banned_in(txt), f"{pdf} banned terms {banned_in(txt)}")
print(f"\n{fails} failing checks")
sys.exit(1 if fails else 0)
