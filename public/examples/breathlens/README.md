# BreathLens Modulation Lab example

[Open the example](https://kushrishi.com/examples/breathlens/modulation-lab.html) · [Source code](https://github.com/Kushrishi/breathlens)

This is the standalone generated example shipped with BreathLens Modulation Lab 0.1.0rc2. It runs entirely in the browser, uses generated signals only and uploads nothing.

Copied unchanged from `examples/Modulation_Lab.html` at commit [d0fef92](https://github.com/Kushrishi/breathlens/tree/d0fef92d3532fe16bab24d61105b83f60587705e). Distributed under GPL-3.0-or-later; see LICENSE.txt. The complete corresponding source is in that repository.

## Run it on your own recording

`index.html` is the browser version of BreathLens from the repository's `web/`
folder at commit [6c89e30](https://github.com/Kushrishi/breathlens/tree/6c89e305677ab745e674ddba9900835f626bd05a), with its package wheel and a public example: record 01 of the BIDMC PPG and
Respiration Dataset 1.0.0 (PhysioNet, doi:10.13026/C2208R, ODC-BY 1.0) and its
per-minute breath-count reference. The page loads Pyodide from jsDelivr and reads
your file in the browser; nothing is uploaded. Source and provenance:
[web/README.md](https://github.com/Kushrishi/breathlens/blob/main/web/README.md).

## Breathing rate from a phone camera

`camera/` is the repository's `web/camera` folder at commit
[ba4dd34](https://github.com/Kushrishi/breathlens/tree/ba4dd344d5899e2b32315e7b6bc24262652788e0/web/camera),
copied unchanged (without its package.json). Short link: kushrishi.com/breathe. It runs
on the phone and uploads nothing. Its quality model is fitted to BUT PPG 2.0.0
(Nemcova et al., PhysioNet, CC BY 4.0) and its stored example is derived from BIDMC
record 01 (ODC-BY 1.0). How it was tested:
[docs/camera.md](https://github.com/Kushrishi/breathlens/blob/main/docs/camera.md).
