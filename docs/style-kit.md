# Style kit

One look for the site, GitHub cards, LinkedIn images and project figures.
The live reference is `/kit` (not indexed). Render every image from it with
`npm run media -- <base-url> <out-dir>` (see `scripts/figures/render-media.mjs`).

## Colour

| Token | Light | Use |
| --- | --- | --- |
| paper | `#f7f6f2` | page |
| panel | `#edeee8` | figure and card panels |
| ink | `#16201d` | text, dark bands |
| muted | `#59645f` | secondary text |
| rule | `#dfddd4` | hairlines |
| accent | `#1f5c4f` | links, "fixed", the method being tested |
| mark | `#c0702a` | the one thing a figure wants you to see |
| quiet | `#b9c2bc` | background data |

Dark mode tokens live in `app/globals.css`. One accent and one mark colour per
figure, never more.

## Type

Instrument Serif (roman only, no italics) for names and headings. Manrope for
everything else. Section heads carry a two-digit number (`01`, `02`).

## Figures

- Every project has one figure, drawn in SVG at 800 × 500 from
  `data/figures/<project>.json`. `scripts/figures/extract.py` writes those files
  from the project repos and records the repo, commit and source file.
- Every figure sits in `FigureCard`: same panel, same magnifier, same caption,
  same "Source data" link, on the home page and on the project page.
- Marks that carry a value get a `data-tip` with a plain sentence. The card shows
  it on hover. Keep tips factual and copied from the data.
- Exported PNGs are 2400 × 1500.

## Signature

`components/MeasurementField.tsx`: one real axial chest CT slice (Lung-DIR-QA
case 20, inspiration scan, CC BY 4.0; originally TCGA-LUAD, CC BY 3.0) with the
area around landmark 198, a marked vessel branch, enlarged beside it. Simulated
alignments of that landmark arrive as dots, spread more along the vessel than
across it. The ring is the 95% prediction ellipse, the region expected to hold
95% of the dots (lib/error-ellipse.ts `spreadEllipse`), not the much smaller
confidence ellipse of their mean. The readout says how many alignments, the
median miss from the marked point, and that 95% land inside the ring. The
caption credits the data and says what was changed. Images and geometry come
from `scripts/figures/hero_ct.py` (see its header for the source files). The
view pauses on request and is static under reduced motion.

Rules: keep the image real (no drawn anatomy), keep the credit line, say the
alignments are simulated, and keep the ring a region for the dots.

## Motion

Only scroll-driven reveals and the field. All motion sits behind
`prefers-reduced-motion: no-preference` and `@supports (animation-timeline: view())`.

## Words

Plain language, short sentences, numbers copied from the repos. No em dashes.
Project wording lives only in `lib/work.ts`; GitHub READMEs, the profile README
and the LinkedIn kit copy it word for word.

- **Questions are questions.** Every `question` in `lib/work.ts` ends in a
  question mark (a browser test checks this).
- **One number, one form.** A result keeps the same digits everywhere it
  appears: 49.4%, not 49% on one page and 49.35% on another. Use the precision
  of the repository's results table.
- **One term per idea.** Capsule Review: *bleeding run* (a stretch of images
  labelled as blood, not a confirmed lesion). TrueMargin: *registration* for the
  method, *aligning two scans* the first time it is explained, *round-trip check*
  for inverse consistency. Navigation & Replay: *image preparation*, *original
  code* and *new code*. BreathLens: *pulse oximeter* or *fingertip pulse sensor*,
  *90% range* for a single reading, *95% interval* for a study result.
- **Canadian spelling.** colour, centre, labelled, favour, licence (noun), and
  -ize endings (randomized, normalized). A browser test catches the common slips.
- **Sound like a person.** Say what was done and what was found. Avoid stock
  words that read as generated (delve, leverage, robust, seamless, crucial,
  furthermore, honest); the test list is in `tests/browser/site.spec.ts`.

## Social images

Share 2400 × 1260, GitHub 2560 × 1280, figures 2400 × 1500. Latest set:
`/mnt/project-files/site-kit/` in the project workspace.

## Interactive explainers

`/notes/how-far-to-trust-an-alignment` is a note with `interactive: true`, built
from `components/explainer/`. Drawings (figures 1 and 3) say "A drawing, not a
scan" on the figure. Real-data figures read per-point records from
`public/data/truemargin/<case>.json`, written with the case index
`data/figures/truemargin-landmarks.json` by:

```bash
python3 scripts/figures/truemargin_landmarks.py <truemargin checkout>
```

The script stops if the drawn data does not reproduce the published per-case
correlations and blind-spot counts. Rerun it whenever the truemargin lung
results change. Every number in the essay text is computed from that index,
not typed. Controls are native inputs, motion only starts on Play and is off
under reduced motion, and the figures render without JavaScript.
