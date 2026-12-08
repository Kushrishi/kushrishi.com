export type OpticalView = {
  update(angle: number, pitch: number, spacing: number): void;
  dispose(): void;
};
export function openOptics(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<OpticalView>;
