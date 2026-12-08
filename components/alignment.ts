// One synthetic unit is a model-space distance. The screen projection is affine.
export const initialOffset = 0.42;
export const extent = 0.8;
export const axis = [130, -28];
export function project(x: number, y: number, z = 0): [number, number] {
  return [324 + axis[0] * x - 74 * y, 229 + axis[1] * x - 68 * y - 58 * z];
}
export function displacement(offset: number) {
  return axis.map((component) => component * offset);
}
export function ring(level: number, angle: number): [number, number, number] {
  const radius =
    level *
    (1 +
      0.095 * Math.sin(3 * angle + 0.64) +
      0.055 * Math.cos(5 * angle - 0.36) +
      0.07 * Math.sin(angle));
  return [
    1.27 * radius * Math.cos(angle) + 0.12 * (1 - level),
    1.02 * radius * Math.sin(angle),
    0.36 * (1 - level * level),
  ];
}
