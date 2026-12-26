"""Lead image of the TrueMargin page: one real lung CT slice with the warning and the error.

Usage: python3 scripts/figures/truemargin_lead.py TRUEMARGIN_DIR

Reads, from a truemargin checkout:

  results/round_trip_pair/figure_case24.npz   the frozen figure case
  results/open_lung_elastix/cases/ldq_case24.json   the case's full record

Case 24 was picked by a rule written into docs/round_trip_pair_protocol.md
before this figure was made: the Lung-DIR-QA case whose elastix disagreement
rho is the median of the 29 (rho values from the earlier elastix study), so it
is neither the best nor the worst case. Lung-DIR-QA (Criscuolo et al., Med Phys
2024, doi:10.1002/mp.17026, CC BY 4.0) case 24 is a TCGA-LUSC scan from The
Cancer Imaging Archive (doi:10.7937/K9/TCIA.2016.TYGKKFMQ, CC BY 3.0).

The logic is the same as truemargin's paper/miua2027/make_ct_figure.py: lung
window -1024 to 226 HU, lungs = largest air region not touching the slice edge,
disagreement drawn inside the lungs up to its 99th percentile, and blind spots
by the frozen rule (error in the case's top quarter and disagreement in its
bottom quarter, quartiles over every landmark of the case).

Writes public/media/truemargin/case24-ct.webp (the CT) and case24-warning.webp
(the disagreement shading, transparent elsewhere), 2x and 1x, and data/figures/truemargin-lead.json (each landmark's position as
a fraction of the image, its error and disagreement, and the blind-spot flag),
so the page draws the dots and labels as sharp vector marks.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
SCALE = 8  # output pixels per 2 mm voxel
WARN = (92, 200, 255)  # light blue, kept apart from the orange error scale


def main(tm: Path) -> None:
    d = np.load(tm / "results/round_trip_pair/figure_case24.npz")
    if not bool(d["reproduced"]):
        raise SystemExit("figure ensemble did not reproduce the recorded members")
    ct, dis = d["fixed_slice"], d["disagreement_slice"]
    sx, _, sz = (float(v) for v in d["spacing_xyz"])
    xz, err = d["landmark_xz_mm"], d["landmark_error_mm"]
    keep = np.isfinite(err)
    xz, err, spread = xz[keep], err[keep], d["landmark_spread_mm"][keep]

    case = json.loads((tm / "results/open_lung_elastix/cases/ldq_case24.json").read_text())
    vals = case["readings"]["primary"]["values"]
    all_err = np.asarray([np.nan if v is None else v for v in vals["error_mm"]], float)
    all_dis = np.asarray([np.nan if v is None else v for v in vals["spread_mm"]], float)
    ok = np.isfinite(all_err) & np.isfinite(all_dis)
    blind = (err >= np.quantile(all_err[ok], 0.75)) & (spread <= np.quantile(all_dis[ok], 0.25))

    labels, count = ndimage.label(ndimage.binary_opening(ct < 600, iterations=1))
    edge = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    sizes = {i: int(np.sum(labels == i)) for i in range(1, count + 1) if i not in edge}
    lungs = labels == max(sizes, key=sizes.get)
    dis_max = float(np.ceil(np.percentile(dis[lungs], 99) * 2) / 2)

    h, w = ct.shape
    size = (w * SCALE, h * SCALE)
    gray = (np.clip(ct / 1250, 0, 1) * 255).astype(np.uint8)[::-1]  # origin lower
    img = Image.fromarray(gray).resize(size, Image.LANCZOS)
    # Blue only where the warning is high: at or above the case's top quarter of
    # landmark disagreement, the same line the blind-spot rule uses.
    high = float(np.quantile(all_dis[ok], 0.75))
    t = np.clip((dis - high) / (dis_max - high), 0, 1)
    alpha = np.where((dis >= high) & lungs, 150 + 95 * t, 0)
    shade = np.zeros((h, w, 4), np.uint8)
    shade[..., :3] = WARN
    # Few alpha levels keep the lossless file small (about 6 KB): it is the
    # page's largest image, so its size sets how fast the first screen paints.
    shade[..., 3] = (alpha[::-1] // 24 * 24).astype(np.uint8)
    smooth = np.where(lungs, ndimage.uniform_filter(dis, 7), 0)
    zp, xp = np.unravel_index(np.argmax(smooth), dis.shape)
    peak = {"x": round(float((xp + 0.5) / w), 4), "y": round(float(1 - (zp + 0.5) / h), 4)}
    folder = ROOT / "public/media/truemargin"
    folder.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(folder / "case24-ct.webp", quality=82, method=6)
    # The shading is smooth, so half resolution is enough.
    half = (size[0] // 2, size[1] // 2)
    small = np.array(Image.fromarray(shade).resize(half, Image.NEAREST))
    small[..., :3] = np.where(small[..., 3:] > 0, WARN, 0)
    Image.fromarray(small).save(folder / "case24-warning.webp", lossless=True, method=6)
    pct = lambda v: float((all_dis[ok] < v).mean() * 100)
    marks = [
        {
            "x": round(float(x / (w * sx)), 4),
            "y": round(float(1 - z / (h * sz)), 4),
            "error": round(float(e), 2),
            "spread": round(float(s), 3),
            "spreadPercentile": round(pct(s)),
            "blind": bool(b),
        }
        for (x, z), e, s, b in zip(xz, err, spread, blind)
    ]
    commit = subprocess.run(["git", "-C", str(tm), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
    data = {
        "source": f"truemargin {commit}, results/round_trip_pair/figure_case24.npz",
        "case": "Lung-DIR-QA case 24 (TCGA-LUSC)",
        "caseRho": round(float(d["case_rho"]), 3),
        "width": size[0],
        "height": size[1],
        "disagreementMax": dis_max,
        "warningHigh": round(high, 3),
        "highShare": round(float(np.mean(dis[lungs] >= high)), 3),
        "warningPeak": peak,
        "errorCap": 10.0,
        "landmarks": len(marks),
        "medianError": round(float(np.median(err)), 1),
        "blindSpots": int(blind.sum()),
        "marks": sorted(marks, key=lambda m: m["error"]),
    }
    (ROOT / "data/figures/truemargin-lead.json").write_text(json.dumps(data, indent=1) + "\n")
    print(f"rho {data['caseRho']}; {len(marks)} landmarks; median {data['medianError']} mm; blind {data['blindSpots']}; {size}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
