import sharp from "sharp";

type Probe = {
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tone: "dark" | "ink" | "cyan" | "light";
  minimum: number;
  maximum?: number;
};

type LightTableCase = {
  id: string;
  name: string;
  probes: Probe[];
  details: { name: string; caption: string; probe: Probe }[];
};

// These small interior regions contain source content, not the decorative paper
// or lens rim. A blank paper rectangle must fail even when its <image> has a URL,
// the request succeeded, and the accessible caption is present.
export const lightTableCases: LightTableCase[] = [
  {
    id: "capsule",
    name: "Capsule Review",
    probes: [
      { label: "generated frame", x: 330, y: 120, width: 100, height: 120, tone: "dark", minimum: .6 },
      { label: "saved note", x: 495, y: 155, width: 140, height: 45, tone: "ink", minimum: .008 },
    ],
    details: [
      { name: "Frame 8", caption: "bookmarked frame 8", probe: { label: "magnified frame", x: 205, y: 178, width: 50, height: 50, tone: "cyan", minimum: .6 } },
      { name: "Saved note", caption: "note still points", probe: { label: "magnified note", x: 546, y: 248, width: 50, height: 50, tone: "ink", minimum: .008 } },
    ],
  },
  {
    id: "truemargin",
    name: "TrueMargin",
    probes: [
      { label: "correlation lines", x: 210, y: 130, width: 290, height: 180, tone: "ink", minimum: .02 },
    ],
    details: [
      { name: "Agreement", caption: "aaa0053", probe: { label: "magnified agreement", x: 533, y: 101, width: 50, height: 50, tone: "ink", minimum: .02 } },
      { name: "Exception", caption: "aaa0069", probe: { label: "magnified exception", x: 533, y: 299, width: 50, height: 50, tone: "ink", minimum: .01 } },
    ],
  },
  {
    id: "mrf",
    name: "Prediction Diff",
    probes: [
      { label: "comparison table", x: 280, y: 155, width: 360, height: 175, tone: "ink", minimum: .008 },
    ],
    details: [
      { name: "Case text", caption: "any ATM", probe: { label: "magnified case", x: 118, y: 173, width: 50, height: 50, tone: "ink", minimum: .008 } },
      { name: "Prediction", caption: "atm_support", probe: { label: "magnified prediction", x: 553, y: 150, width: 50, height: 50, tone: "ink", minimum: .008 } },
    ],
  },
  {
    id: "autonomy",
    name: "Navigation & Replay",
    probes: [
      { label: "terrain map", x: 90, y: 100, width: 210, height: 200, tone: "dark", minimum: .6 },
      { label: "position readings", x: 510, y: 95, width: 135, height: 235, tone: "dark", minimum: .6 },
    ],
    details: [
      { name: "Route", caption: "destination is marked E", probe: { label: "magnified destination E", x: 391, y: 244, width: 24, height: 24, tone: "light", minimum: .02, maximum: .4 } },
      { name: "Position", caption: "(8.31, 13.87)", probe: { label: "magnified position numbers", x: 624, y: 88, width: 50, height: 50, tone: "light", minimum: .015, maximum: .4 } },
    ],
  },
];

export async function measureLightTablePaint(png: Buffer, specimen: LightTableCase, detailIndex: number) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return [...specimen.probes, specimen.details[detailIndex].probe].map(probe => {
    const left = Math.ceil(probe.x / 760 * info.width);
    const top = Math.ceil(probe.y / 430 * info.height);
    const right = Math.floor((probe.x + probe.width) / 760 * info.width);
    const bottom = Math.floor((probe.y + probe.height) / 430 * info.height);
    let painted = 0;
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const offset = (y * info.width + x) * info.channels;
        const [red, green, blue] = data.subarray(offset, offset + 3);
        const matches = probe.tone === "cyan"
          ? red < 140 && green > 140 && blue > 130
          : probe.tone === "light"
            ? Math.min(red, green, blue) > 80
            : Math.max(red, green, blue) < (probe.tone === "dark" ? 120 : 180);
        if (matches) painted++;
      }
    }
    const fraction = painted / ((right - left) * (bottom - top));
    const maximum = probe.maximum ?? 1;
    return { label: probe.label, fraction, minimum: probe.minimum, maximum, painted: fraction >= probe.minimum && fraction <= maximum };
  });
}
