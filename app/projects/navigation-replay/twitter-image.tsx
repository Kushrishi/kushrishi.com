import { renderSocialCard } from "@/components/SocialCard";

export const alt = "Navigation & Replay. Baseline and candidate wall times for three paired 108-frame replays on one host.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("asl");
}
