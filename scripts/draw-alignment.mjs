// Deterministic, synthetic geometry for the portfolio instrument and presentation graphics.
import { writeFileSync } from "node:fs";
import {
  project,
  ring,
  displacement,
  initialOffset,
} from "../components/alignment.ts";
const out = new URL("../public/precision/", import.meta.url);
const pt = (p) => p.map((v) => Number(v.toFixed(2))).join(" ");
const line = (a, b) => "M" + pt(project(...a)) + "L" + pt(project(...b));
const outline =
  [
    [-1.74, -1.52],
    [1.74, -1.52],
    [1.74, 1.52],
    [-1.74, 1.52],
  ]
    .map((v, i) => (i ? "L" : "M") + pt(project(...v)))
    .join("") + "Z";
const grid = [];
for (let i = -16; i <= 16; i++)
  grid.push(line([i / 10, -1.52], [i / 10, 1.52]));
for (let j = -15; j <= 15; j++)
  grid.push(line([-1.74, j / 10], [1.74, j / 10]));
function contour(level) {
  return (
    Array.from(
      { length: 121 },
      (_, i) =>
        (i ? "L" : "M") + pt(project(...ring(level, (2 * Math.PI * i) / 120))),
    ).join("") + "Z"
  );
}
const loops = Array.from({ length: 17 }, (_, i) => contour(0.12 + i * 0.055));
const paths =
  '<g id="contours" fill="none" stroke-linejoin="round"><path stroke-width="1.08" d="' +
  loops.slice(0, -1).join("") +
  '"/><path stroke-width="2.35" d="' +
  loops.at(-1) +
  '"/></g>';
const svg = (s) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 410">' +
  s +
  "</svg>\n";
const background =
  '<defs><radialGradient id="sea" cx=".62" cy=".45" r=".75"><stop stop-color="#28404c"/><stop offset="1" stop-color="#101c27"/></radialGradient><linearGradient id="sheet" x2=".85" y2="1"><stop stop-color="#243b47"/><stop offset=".6" stop-color="#1d323e"/><stop offset="1" stop-color="#122532"/></linearGradient></defs><rect width="680" height="410" fill="url(#sea)"/><path d="' +
  outline +
  '" transform="translate(0 6)" fill="#0b1620" stroke="#38505b"/><path d="' +
  outline +
  '" fill="url(#sheet)" stroke="#73848c" stroke-width=".9"/><path d="' +
  grid.join("") +
  '" stroke="#81a4ad" stroke-opacity=".23" stroke-width=".59" fill="none"/><path d="' +
  line([-1.74, 0], [1.74, 0]) +
  line([0, -1.52], [0, 1.52]) +
  '" stroke="#acd4d0" opacity=".42" stroke-width=".85" stroke-dasharray="3 5"/>';
writeFileSync(new URL("plate.svg", out), svg(background));
writeFileSync(new URL("field.svg", out), svg(paths));
const delta = pt(displacement(initialOffset));
writeFileSync(
  new URL("alignment-preview.svg", out),
  svg(
    background +
      '<g stroke="#83b4df" stroke-dasharray="4 1.5" opacity=".78">' +
      paths +
      '</g><g stroke="#b7f3d4" transform="translate(' +
      delta +
      ')">' +
      paths.replace('id="contours"', "") +
      "</g>",
  ),
);
