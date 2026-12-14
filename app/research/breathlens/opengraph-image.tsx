import { renderSocialCard } from "@/components/SocialCard";

export const alt = "BreathLens. Median per-record breathing-rate error on 64-second windows: 0.51 breaths/min on CapnoBase (development), 1.83 on BIDMC (validation) and 1.88 on VitalDB (held out).";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("breathlens");
}
