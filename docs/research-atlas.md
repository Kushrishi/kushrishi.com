# Research Atlas

The homepage uses an original isometric research scene to introduce Kush's
work. Capsule Review and TrueMargin remain the two featured biomedical
projects. Model Regression Forensics and Autonomy Simulation Lab are smaller
supporting entries. Conventional Work, About and CV navigation remains
available before the scene.

## Scene and evidence

The scene is a schematic interface, built from geometry in `public/atlas/world.js`.
Its capsule camera and review screen represent image inspection. The paired
output panels represent saved-prediction comparison. The imaging sections and
spatial instrument introduce registration and positioning. They are not product
screenshots or study results.

Each station opens a concise panel with its real project link above the small
interactive example. The examples are explicitly synthetic:

- Capsule Review: scrub a generated illustration sequence and toggle bookmarks.
- TrueMargin: shift one contour and align it with another.
- Model comparison: filter changed labels in a small invented example.
- Spatial systems: select a destination and inspect a shortest route or an
  unreachable cell in an equal-cost grid.

The examples use no clinical data, trained model, inference service, storage or
network API. The project pages retain the actual software screenshots, measured
results, scientific limitations and reproduction links. In particular, the
Capsule selection study remains a negative primary result; the Atlas does not
present it as diagnostic accuracy or proven review efficiency.

## Implementation

The server-rendered homepage supplies all essential content and normal project
links. `ResearchAtlas.tsx` adds a native dialog, keyboard navigation and a
progressively loaded scene. Heavy graphics code stays outside the initial
React bundle and is requested only near the viewport. The small examples load
when a station is opened.

Three.js is pinned to 0.187.0 in the package and lockfile. `npm run dev` and
`npm run build` copy its ES modules and licence to `public/atlas/vendor/` before
starting. These reproducible dependency files are ignored by Git. The MIT
notice is also retained in `public/atlas/THIRD_PARTY_NOTICES.txt`. The generated
modules are served from the same origin; no CDN is required.

The scene uses WebGL when available and a Canvas2D projection of the same
geometry otherwise. If neither path succeeds, the schematic outline and
project links remain. Initial and JavaScript-free links use a contained grid.
The interactive renderer positions labels after it is ready, unless someone
began using a station during loading; that visit retains the stable grid so a
target cannot move during a click or key press. The fallback remains usable at
narrow widths and 200% zoom.

Movement keys apply only while the canvas is focused. Escape leaves the scene
or closes the native dialog. Opening a dialog pauses ambient animation and
closing it returns focus. Reduced motion starts the scene paused. Explicit
pause, offscreen visibility and background-tab visibility stop animation work.
Unmounting releases listeners, observers, geometry and materials.

## Provenance

The original scene and synthetic examples were developed in the Research Atlas
prototype, source commit `57f86662418b9f8c4631cc60e7e81a7686acb388`. The production
integration is based on website commit
`661097f8e8fc82cb8398fc00e05122229f69d77d`.

Design references informed specific decisions:

- [Bruno Simon](https://bruno-simon.com/): a navigable world with clear recovery
  and conventional routes to the work. No code, model or artwork was copied.
- [Allen Cell Explorer](https://www.allencell.org/visual-guide-tutorial.html):
  connect a spatial object to readable, useful context.
- [TensorFlow Playground](https://playground.tensorflow.org/): small controls
  should produce visible, understandable consequences.

There are no generated stock images, decorative model-accuracy charts or
unlabeled synthetic results in this integration.

## Verification boundary

`tests/browser/atlas.spec.ts` verifies the four interaction outcomes, native
dialog focus, rapid station changes, reduced motion, client navigation, failed
module recovery, held-pointer and keyboard activation during loading,
320/390-pixel panels and JavaScript-free navigation. Existing browser checks
cover all content routes, light/dark themes, 320–1920-pixel layouts, 200% zoom,
image loading, automated WCAG rules, PDF fingerprints and preserved evidence.

An independent runtime check also confirmed animation activity while visible,
zero scheduled animation callbacks while offscreen or motion-paused, and
keyboard movement returning to idle after release. This is a behavior check,
not a frame-rate benchmark.

Automated browser coverage does not establish physical touch-device behavior,
screen-reader usability or performance across every GPU. Those remain useful
follow-up checks. The accepted CV, shared styles and source data are unchanged.
