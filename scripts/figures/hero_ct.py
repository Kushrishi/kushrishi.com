"""Images for the home page hero: one real chest CT slice and an enlarged view.

Usage: python3 scripts/figures/hero_ct.py CASE20_IMAGE1_NII CASE20_LANDMARKS1_TXT

Source: Lung-DIR-QA (Criscuolo, Fu, Hao, Zhang and Yang, Med Phys 2024,
doi:10.1002/mp.17026; data doi:10.5281/zenodo.8200423, CC BY 4.0), case 20,
inspiration scan, landmark 198 (a vessel branch point). Case 20 is TCGA-LUAD
patient 5942 from The Cancer Imaging Archive (doi:10.7937/K9/TCIA.2016.JGNIHEP5,
CC BY 3.0). Read the two files from the Zenodo archive
(zenodo_zip/images_and_landmarks/nii-txt/) with remotezip, as truemargin's
scripts/open_lung_run_case.py does.

Changes made to the data: cropped, shown in a lung window, the enlarged view is
a maximum-intensity view of a 5.7 mm slab (9 slices) resampled with cubic
interpolation. Landmark rows are read as zero-based (i, j, k) = (x, y, z - 1),
the convention truemargin checked on voxel data.

Writes public/media/hero/ct-slice.webp (2x), ct-slice-1x.webp, ct-zoom.webp and
data/figures/hero-ct.json (geometry the component needs).
"""
import hashlib
import json
import sys
from pathlib import Path

import nibabel as nib
import numpy as np
from PIL import Image
from scipy import ndimage

LANDMARK = 198
SLAB = 4            # slices either side of the landmark's slice
HALF = (36, 24)     # enlarged view half size in voxels (columns, rows)
SHIFT = -9          # move the enlarged view this many voxels toward the patient's right (viewer's left)
ZOOM = 20           # resample factor for the enlarged view
LO, HI = -1150.0, 150.0  # display window, HU

site = Path(__file__).resolve().parents[2]
nii, txt = Path(sys.argv[1]), Path(sys.argv[2])
img = nib.load(str(nii))
hu = np.asarray(img.dataobj).astype(np.float32) - 1024.0  # stored as HU + 1024
sp = float(img.header.get_zooms()[0])
lm = np.loadtxt(txt, delimiter=",")[LANDMARK] - [0, 0, 1]
i, j, k = (int(round(v)) for v in lm)


def disp(a):
    # Radiological view: anterior up, the patient's right on the viewer's left.
    return np.flipud(np.fliplr(a.T))


def gray(a):
    return (np.clip((a - LO) / (HI - LO), 0, 1) * 235).astype(np.uint8)


# Enlarged view. Display column c <-> voxel i = ic + hx - 1 - c (left-right flip).
hx, hy = HALF
ic = i - SHIFT
slab = hu[ic - hx:ic + hx, j - hy:j + hy, k - SLAB:k + SLAB + 1].max(axis=2)
z = disp(slab)
big = ndimage.zoom(z, ZOOM, order=3)
Image.fromarray(gray(big)).save(site / "public/media/hero/ct-zoom.webp", quality=84, method=6)
lx = (ic + hx - 1 - i + 0.5) * ZOOM
ly = (j + hy - 1 - j + 0.5) * ZOOM

# Vessel direction at the landmark: main axis of bright voxels within 5 mm.
yy, xx = np.mgrid[0:z.shape[0], 0:z.shape[1]]
cx, cy = lx / ZOOM - 0.5, ly / ZOOM - 0.5
m = (z > -500) & ((xx - cx) ** 2 + (yy - cy) ** 2 < (5 / sp) ** 2)
w, v = np.linalg.eigh(np.cov(np.stack([xx[m] - cx, yy[m] - cy])))
axis = float(np.degrees(np.arctan2(v[1, 1], v[0, 1]))) % 180

# Whole slice, outside the body made transparent.
s = hu[:, :, k]
# Opening breaks the thin link to the scanner table before taking the body.
lab, n = ndimage.label(ndimage.binary_opening(s > -400, iterations=4))
body = lab == (np.argmax(ndimage.sum(np.ones_like(s), lab, range(1, n + 1))) + 1)
body = ndimage.binary_fill_holes(body)
rows, cols = np.where(body.any(1))[0], np.where(body.any(0))[0]
i0, i1 = max(rows.min() - 4, 0), min(rows.max() + 5, s.shape[0])
j0, j1 = max(cols.min() - 4, 0), min(cols.max() + 5, s.shape[1])
crop = disp(s[i0:i1, j0:j1])
alpha = ndimage.gaussian_filter(disp(body[i0:i1, j0:j1]).astype(np.float32), 0.8)
rgba = np.dstack([gray(crop)] * 3 + [(np.clip(alpha, 0, 1) * 255).astype(np.uint8)])
H, W = crop.shape
slice_img = Image.fromarray(rgba, "RGBA")
slice_img.save(site / "public/media/hero/ct-slice-1x.webp", quality=76, method=6)
slice_img.resize((W * 2, H * 2), Image.LANCZOS).save(site / "public/media/hero/ct-slice.webp", quality=76, method=6)
# Enlarged area on the slice, in slice voxels (display coordinates).
bx = (i1 - 1) - (ic + hx - 1)
by = (j1 - 1) - (j + hy - 1)

out = {
    "source": {"dataset": "Lung-DIR-QA", "case": "case20", "scan": "image1", "landmark": LANDMARK,
               "nii_sha256": hashlib.sha256(nii.read_bytes()).hexdigest()},
    "spacingMm": sp,
    "slice": {"width": W, "height": H, "box": [int(bx), int(by), 2 * hx, 2 * hy]},
    "zoom": {"width": 2 * hx * ZOOM, "height": 2 * hy * ZOOM, "pxPerMm": ZOOM / sp,
             "landmark": [round(lx, 1), round(ly, 1)], "vesselDeg": round(axis, 1), "slabMm": round((2 * SLAB + 1) * float(img.header.get_zooms()[2]), 1)},
}
(site / "data/figures/hero-ct.json").write_text(json.dumps(out, indent=2) + "\n")
print(json.dumps(out, indent=2))
