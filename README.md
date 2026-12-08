# Kush Rishi

I studied Geomatics Engineering at the University of Calgary and work as a GNSS Analyst at Xona Space Systems. This portfolio collects my independent software and research.

[Explore the synthetic coastal survey](https://kushrishi.com/) · [Academic CV](https://kushrishi.com/cv) · [Contact](https://kushrishi.com/#contact)

| Project | What you can inspect |
| --- | --- |
| [Capsule Review](https://kushrishi.com/research/capsule-review) | A recorded, generated-image review workflow and the negative result of a locked frame-selection comparison. |
| [TrueMargin](https://kushrishi.com/research/truemargin) | Known spatial error, registration disagreement and the cases where agreement conceals error. |
| [Prediction Diff](https://kushrishi.com/research/model-regression-forensics) | Eight changed classifier decisions behind unchanged accuracy. |
| [Navigation & Replay](https://kushrishi.com/projects/autonomy-simulation-lab) | A weighted route simulator and a separate native CPU replay comparison. |

## Run locally

Use Node 22.13 or later. Install the locked dependencies with `npm ci`. Run `npm run dev` for development. For the optimized application run `npm run build` followed by `npm run start -- --hostname 127.0.0.1`.

The opening uses a synthetic two-dimensional survey. At each of 25 survey positions, the least-squares fit responds to station geometry and range offset. The original terrain can be rebuilt with scripts/art/range-relief.py. The optional optical study loads its 3D model on demand. All project links, research findings and the biography render as HTML. The signal bench illustrates sampling with a synthetic 4 Hz source. The light table enlarges details in released software captures and measured evidence. The optional spatial map preserves earlier links.

The conventional site, sample report, approved PDF, captions, and music are served locally. Public search matches words in the approved sources entirely in the browser. To inspect the held conversational application on loopback, visit /?guide=local and choose Search. That private interface uses /api/harbor/ask with up to two prior topics. Its metered Vercel Gateway path is locked until an explicitly approved release. Local fixture responses are labelled. Completed questions stay in memory for the open dialog. The counter is off. No credentials are needed. Audio licenses are in `public/audio/NOTICE.txt`, and fonts have their notices in `app/fonts`.

## Update content

Edit project titles and destinations in `components/atlas/projects.ts`. The work index, spatial map and production sitemap consume that register. Edit study text in the corresponding `app/research/` or `app/projects/` page. For a new conventional case study, add a registry entry with a unique anchor, thumbnail, exhibit destination and evidence. Leave `exercise` empty when there is no custom map demo. Add an App Router page with its canonical and social metadata, using `LaunchPage project="…"` and the released figure or download. The work index, map link, transitions and sitemap read the registry. A bespoke magnifier is optional. The homepage layout needs no change.

Keep measurements with their source and unit. Update `data/` and the relevant study figure together when a released aggregate changes. Only after a source has public approval, update its passages in `server/harbor/sources.json`. Biography lives in `data/biography.json`. The CV page links the coordinated academic CV and engineering résumé. The previously approved academic PDF remains at /Kush-Rishi-CV.pdf for existing links. Include publications with verified bibliographic details in the CV and link the associated study. Regenerate the affected social image in the profile kit. Verify the changed link, claim, responsive presentation and local search before release.

## Verify

Run `npm run lint`, `npm run build`, `node tests/alignment.test.mjs` and `node scripts/harbor/route-check.mjs`. To run the browser suite, install its engines with `npx playwright install --with-deps` and run `npm run test:browser` after a build. An existing local build may be supplied through `BASE_URL`.
