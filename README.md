# Kush Rishi

I build open research software for medical images and physiological signals, and test how far each measurement can be trusted. The research is independent and separate from my job as a GNSS Analyst at Xona Space Systems. I studied Geomatics Engineering at the University of Calgary. This repository is the source for [kushrishi.com](https://kushrishi.com).

[Website](https://kushrishi.com) · [How far to trust a number](https://kushrishi.com/trust) · [CV](https://kushrishi.com/cv) · [Notes](https://kushrishi.com/notes)

| Project | Question | Code |
| --- | --- | --- |
| [Capsule Review](https://kushrishi.com/research/capsule-review) | Can a model pick which capsule-camera images a reviewer should see first? | [capsule-review-public](https://github.com/Kushrishi/capsule-review-public) |
| [TrueMargin](https://kushrishi.com/research/truemargin) | When several ways of aligning two scans agree, is the alignment right? | [truemargin](https://github.com/Kushrishi/truemargin) |
| [BreathLens](https://kushrishi.com/research/breathlens) | Can a fingertip pulse sensor measure breathing rate and show its work? | [breathlens](https://github.com/Kushrishi/breathlens) |
| [Prediction Diff](https://kushrishi.com/research/prediction-diff) | When a model update leaves accuracy unchanged, which answers changed anyway? | [model-regression-forensics](https://github.com/Kushrishi/model-regression-forensics) |
| [Navigation & Replay](https://kushrishi.com/projects/navigation-replay) | Can image preparation for a vision model run faster without changing a single output? | [autonomy-simulation-lab](https://github.com/Kushrishi/autonomy-simulation-lab) |

Two tools run in the browser with nothing to install: [Prediction Diff](https://kushrishi.com/examples/prediction-diff/) and [BreathLens](https://kushrishi.com/examples/breathlens/), which also has a [phone-camera version](https://kushrishi.com/breathe).

## Run the site

Use Node 22.13 or later.

```sh
npm ci
npm run dev
```

For the production build, run `npm run build` followed by `npm run start -- --hostname 127.0.0.1`.

## Update content

- Project wording and results live in [lib/work.ts](lib/work.ts): question, summary, finding and figure caption. Every number there must match the project repository it links to. The project pages, home cards, CV and share images read it.
- Professional facts live in [lib/cv.ts](lib/cv.ts). After changing either file, run `npm run build && npm run start`, then `npm run cv` to print the CV and résumé PDFs again.
- Figures come from the project repositories: `npm run figures -- /path/to/checkouts` (a folder with the five repositories checked out) extracts their data into `data/figures/`, and `npm run media -- <base-url> <out-dir>` renders share images and README figures. The rules are in [docs/style-kit.md](docs/style-kit.md).
- The browser tools under `public/examples/` are built copies of each repository's `web/` folder. The README in each folder records the source commit.

## Verify changes

```sh
npm run lint
npm run build
npx playwright install --with-deps chromium
npm run test:browser
```

CI runs the same checks in Chromium, Firefox and WebKit, including accessibility checks with axe. To check an already-running build, set `BASE_URL` when running the browser tests.

## Licence

All rights reserved, except third-party components, which keep their own licences. See [LICENSE](LICENSE).
