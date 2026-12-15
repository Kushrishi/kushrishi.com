/**
 * The point under the pointer in an SVG's own viewBox units. Uses the screen
 * transform, so it stays exact whatever the crop (preserveAspectRatio), padding,
 * zoom or scroll. Dividing by the element's box size is only right when the
 * drawing fills the box exactly.
 */
export function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  return { x: p.x, y: p.y };
}
