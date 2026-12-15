# BreathLens Modulation Lab example

[Open the example](https://kushrishi.com/examples/breathlens/modulation-lab.html) · [Source code](https://github.com/Kushrishi/breathlens)

This is the standalone generated example shipped with BreathLens Modulation Lab 0.1.0rc2. It runs entirely in the browser, uses generated signals only and uploads nothing.

Copied unchanged from `examples/Modulation_Lab.html` at commit [d0fef92](https://github.com/Kushrishi/breathlens/tree/d0fef92d3532fe16bab24d61105b83f60587705e). Distributed under GPL-3.0-or-later; see LICENSE.txt. The complete corresponding source is in that repository.

## Run it on your own recording

`index.html` is the browser version of BreathLens from the repository's `web/`
folder at commit [a6ec996](https://github.com/Kushrishi/breathlens/tree/a6ec9966950d9d1bd8c197d5c2856d4332388e8b), with its package wheel and a public example: record 01 of the BIDMC PPG and
Respiration Dataset 1.0.0 (PhysioNet, doi:10.13026/C2208R, ODC-BY 1.0) and its
per-minute breath-count reference. The page loads Pyodide from jsDelivr and reads
your file in the browser; nothing is uploaded. Source and provenance:
[web/README.md](https://github.com/Kushrishi/breathlens/blob/main/web/README.md).

## Breathing rate from a phone camera

`camera/` is the repository's `web/camera` folder at commit
[758993d](https://github.com/Kushrishi/breathlens/tree/758993dd264dc4a3f45e2181980133dd0a244e2d/web/camera),
copied unchanged (without its package.json). Short link: kushrishi.com/breathe. It runs
on the phone and uploads nothing. Its quality model is fitted to BUT PPG 2.0.0
(Nemcova et al., PhysioNet, CC BY 4.0) and its stored example is derived from BIDMC
record 01 (ODC-BY 1.0). How it was tested:
[docs/camera.md](https://github.com/Kushrishi/breathlens/blob/main/docs/camera.md).

## Changes on this site

`index.html` and `camera/index.html` add two things to the repository files: the
site's fonts (served from `/fonts/`) and a one-line link back to the site. The
code that reads and analyses a recording is unchanged.
