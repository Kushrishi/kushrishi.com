# Kush Rishi

I studied Geomatics Engineering at the University of Calgary and work as a GNSS Analyst at Xona Space Systems. This portfolio collects my independent software and research.

[Explore coastal positioning](https://kushrishi.com/) · [Academic CV](https://kushrishi.com/cv) · [Contact](https://kushrishi.com/#contact)

| Project | What you can inspect |
| --- | --- |
| [Capsule Review](https://kushrishi.com/research/capsule-review) | A recorded, generated-image review workflow and the negative result of a locked frame-selection comparison. |
| [TrueMargin](https://kushrishi.com/research/truemargin) | Known spatial error, registration disagreement and the cases where agreement conceals error. |
| [Prediction Diff](https://kushrishi.com/research/prediction-diff) | Eight changed classifier decisions behind unchanged accuracy. |
| [Navigation & Replay](https://kushrishi.com/projects/navigation-replay) | A weighted route simulator and a separate native CPU replay comparison. |

## Run locally

Use Node 22.13 or later. Install the locked dependencies with `npm ci`. Run `npm run dev` for development. For the optimized application run `npm run build` followed by `npm run start -- --hostname 127.0.0.1`.

The opening fits three modelled distances at each of 25 independent planar positions. For each fix, the least-squares fit responds to station geometry and range offset. The original terrain can be rebuilt with scripts/art/range-relief.py. An optional code-correlation exercise illustrates how a receiver can align a short, synthetic ranging code. A separate conceptual camera illustrates common imaging components and loads its 3D model on demand; the alignment experiment demonstrates a simple synthetic translation. All project links, research findings and the biography render as HTML. The signal bench illustrates sampling with a synthetic 4 Hz source. The light table enlarges details in released software captures and measured evidence. The optional spatial map preserves earlier links.

The conventional site, sample report, approved PDF, captions, and music are served locally. Public search matches words in the approved sources entirely in the browser. To inspect the held conversational application on loopback, visit /?guide=local and choose Search. That private interface uses /api/harbor/ask with up to two prior topics. Its metered Vercel Gateway path is locked until an explicitly approved release. Local fixture responses are labelled. Completed questions stay in memory for the open dialog. The counter is off. No credentials are needed. Audio licenses are in `public/audio/NOTICE.txt`, and fonts have their notices in `app/fonts`.

## Update content

Edit project titles and destinations in `components/atlas/projects.ts`. The work index, spatial map and production sitemap consume that register. Edit study text in the corresponding `app/research/` or `app/projects/` page. For a new conventional case study, add a registry entry with a unique anchor, thumbnail, exhibit destination and evidence. Leave `exercise` empty when there is no custom map demo. Add an App Router page with its canonical and social metadata, using `LaunchPage project="…"` and the released figure or download. The work index, map link, transitions and sitemap read the registry. A bespoke magnifier is optional. The homepage layout needs no change.

Keep measurements with their source and unit. Update `data/` and the relevant study figure together when a released aggregate changes. Only after a source has public approval, update its passages in `server/harbor/sources.json`. Biography lives in `data/biography.json`. The CV page links the coordinated academic CV and engineering résumé. The previously approved academic PDF remains at /Kush-Rishi-CV.pdf for existing links. Include publications with verified bibliographic details in the CV and link the associated study. Regenerate social artwork with `python scripts/art/export-social.py /absolute/path/to/checkout /absolute/path/to/output` (Pillow with FreeType WOFF2 support and Node are required). Inspect the affected exports at thumbnail size, then copy only the reviewed site images into `app/harbor-cards/`; LinkedIn and GitHub exports have separate dimensions. The renderer uses the bundled fonts, public research data and recorded Capsule captures. Verify the changed link, claim, responsive presentation and local search before release.

## Verify

Run `npm run lint`, `npm run build`, `node --experimental-strip-types --test tests/alignment.test.mjs tests/code-correlation.test.mjs` and `node scripts/harbor/route-check.mjs`. To run the browser suite, install its engines with `npx playwright install --with-deps` and run `npm run test:browser` after a build. An existing local build may be supplied through `BASE_URL`.
