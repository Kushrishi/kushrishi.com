# Kush Rishi

Personal website with independent research and engineering projects.

The homepage's Research Atlas is an original, interactive miniature of that
work. Every station also has an ordinary project link; the scene is optional.

[Website](https://kushrishi.com) · [Experience and CV](https://kushrishi.com/cv)

## Selected independent projects

- **[Capsule Review](https://kushrishi.com/research/capsule-review):** local image review, annotations and portable projects. The software walkthrough is separate from the locked frame-selection study, whose primary comparison was negative.
- **[Image Registration Error Study (TrueMargin)](https://kushrishi.com/research/truemargin):** a methods study of image-registration uncertainty, known error, blind spots and calibrated bounds.

## Supporting engineering work

- **[Model Regression Forensics](https://kushrishi.com/research/model-regression-forensics):** saved classifier predictions become a portable comparison report. A separate completed study examines attribution and ambiguous repairs.
- **[Autonomy Simulation Lab](https://kushrishi.com/projects/autonomy-simulation-lab):** an educational planning/localization simulator and a separate native recording-replay tool.

Project entries link to methods, results, limitations, code and reproduction instructions. The interactive plot on the registration-study page uses the retained anatomy comparator CSV. `data/registration.json` preserves its numeric values; rounding is applied only in the display. Comparator failures and valid-case counts remain in the linked source record.

## Run

Node.js 22 or later:

```bash
npm ci
npm run dev
```

## Verify

```bash
npm run lint
npm run build
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
```

Chromium, Firefox and WebKit checks cover six content routes at 320, 360, 390, 430, 768, 1024, 1440 and 1920 pixels, plot selection, keyboard focus, automated WCAG checks, reduced motion, image loading, CSS zoom, print styles and content without JavaScript. Chromium also checks the reviewed PDF download. Unknown routes and the retired PrairieReach routes have separate status/indexing checks.

Two additional device-emulation projects use touch input in Chromium and WebKit. In portrait and landscape viewports they open, use and close all four Atlas panels, follow a project link, navigate to the CV and retrieve the PDF. These are browser-engine and emulation checks, not certification of every device. Real iOS/Android hardware, Safari/Chrome releases and screen readers require separate manual checks; CSS zoom does not reproduce every browser's zoom behavior.

Reading-preference checks double the default font size, apply WCAG text-spacing
overrides, and exercise keyboard scrolling in wide evidence tables. They include
the Atlas panels at 320 pixels; table scrolling stays within the table region.

## Structure

- `app/`: static routes, metadata and social images.
- `components/EvidenceExplorer.tsx`: small client-side recorded-data comparison.
- `components/atlas/`: accessible scene controls, project panels and descriptions.
- `public/atlas/`: original procedural scene and small synthetic interactions.
- `scripts/prepare-atlas.mjs`: copies the pinned Three.js dependency into ignored
  local assets before development and production builds.
- `components/LaunchPage.tsx`: project-page structure and navigation.
- `components/SocialCard.tsx`: project-specific previews in the shared visual system.
- `data/registration.json`: numeric display data from the public research record.
- `tests/browser/`: three browser engines and two touch-emulation projects, also run by CI.

Essential content renders as HTML. The Atlas loads its graphics engine only
when its area approaches the viewport; the other pages do not load it. A
Canvas2D renderer supports browsers without WebGL, and ordinary project links
remain available if the graphics module fails or JavaScript is disabled.
Reduced-motion preferences pause ambient animation. The pause control and
offscreen visibility stop the render loop. The site uses no trackers, remote
graphics CDN, patient images or model inference. See [Atlas design and
verification](docs/research-atlas.md) for provenance and test scope.

## CV download

`/cv` is the maintained CV source. `/Kush-Rishi-CV.pdf` is its reviewed two-page
export. Download the PDF to view, save or print the reviewed layout. Browser
printing of the web page can vary with browser and paper settings.
After changing CV content, styles, layout or its font, rebuild and regenerate the PDF:

```bash
npm run build
UPDATE_CV_PDF=1 npx playwright test --project=chromium -g "Letter resume PDF"
```

Inspect both PDF pages, check links and commit the PDF and `tests/cv-pdf.json`
with the source change. Normal CI checks the source fingerprints, served PDF
bytes and two-page count so the download cannot silently become stale.

## Sharing previews

Project previews use the shared `SocialCard` layout with distinct project
accents; they do not follow a visitor’s light/dark preference.
