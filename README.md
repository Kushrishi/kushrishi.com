# Kush Rishi

I studied Geomatics Engineering at the University of Calgary and work as a GNSS Analyst at Xona Space Systems. This is the source for my personal website and independent work.

[Try coastal positioning](https://kushrishi.com/) · [Academic CV and engineering résumé](https://kushrishi.com/cv) · [Contact](https://kushrishi.com/#contact)

| Project | Explore the work |
| --- | --- |
| [Capsule Review](https://kushrishi.com/research/capsule-review) | Follow a generated test image through a saved and reopened review. In a separate annotation study, score-guided selection did not improve on uniform sampling at the primary budget. |
| [TrueMargin](https://kushrishi.com/research/truemargin) | Compare image alignments with known spatial error and inspect locations where the alignments agreed on the wrong place. |
| [Prediction Diff](https://kushrishi.com/research/prediction-diff) | Inspect eight changed classifier decisions behind unchanged accuracy, including three corrections and three regressions. |
| [Navigation & Replay](https://kushrishi.com/projects/navigation-replay) | Plan a route in a browser simulator, then compare a separate C++ replay experiment on one Linux host. |
| [BreathLens Modulation Lab](https://github.com/Kushrishi/breathlens/releases/tag/v0.1.0rc2) | Open the generated example and inspect a minute when three precomputed pulse traces disagree. Offline software prerelease for 4 Hz traces. Clinical performance is unverified. |

## Run the site

Use Node 22.13 or later.

```sh
npm ci
npm run dev
```

For the production build, run `npm run build` followed by `npm run start -- --hostname 127.0.0.1`.

The opening estimates a position from three distances at each of 25 points on a fictional coast. Move a station’s range offset or change the station geometry and watch the estimate move. The sampling and code-correlation experiments use short synthetic signals. The imaging assembly is a conceptual camera. The case studies link to software captures, measured results and their sources.

Navigation, the CV, the research summaries and project links work as HTML. Search runs entirely in the browser. The optional map, music and 3D view load when opened. Audio credits are in [the music notice](public/audio/NOTICE.txt). Font licences are in [app/fonts](app/fonts).

## Update content

- Edit a title, thumbnail or destination in [the project registry](components/atlas/projects.ts). The homepage, map and sitemap read it. For a new case study, add a registry entry and a page under `app/research/` or `app/projects/` with its canonical URL, social metadata and evidence. Custom map exercises and magnified details are optional.
- Keep measured values with their units and sources. Update the relevant study page, figure, `data/` entry and approved search passages in [sources.json](server/harbor/sources.json) together. Edit the [biography](data/biography.json) and [CV page](app/cv/page.tsx) when professional facts change. Keep the historical PDF at `/Kush-Rishi-CV.pdf` for existing links.
- To regenerate share artwork, run `python scripts/art/export-social.py /absolute/path/to/checkout /absolute/path/to/output` with Pillow, FreeType WOFF2 support and Node. Inspect the exports at their display sizes and copy the website images to `app/harbor-cards/`. The script also produces LinkedIn and GitHub sizes.

## Verify changes

```sh
npm run lint
node --experimental-strip-types --test tests/alignment.test.mjs tests/code-correlation.test.mjs tests/portfolio-search.test.mjs
npm run build
npx playwright install --with-deps
npm run test:browser
```

To check an already-running build, set `BASE_URL` when running the browser tests. Run `node scripts/harbor/route-check.mjs` to [check all 36 dock-to-dock routes and their clearance from the islands](scripts/harbor/route-check.mjs). The conversational test interface is restricted to loopback at `/?guide=local`. Fixture replies are labelled, external inference is held and the visitor counter is off.

## Licence

All rights reserved, except third-party components, which keep their own licences. See [LICENSE](LICENSE).
