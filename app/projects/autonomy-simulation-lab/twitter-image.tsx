import { renderSocialCard } from "@/components/SocialCard";

export const alt = "Autonomy Simulation Lab — verify recordings, run CPU inference and compare model outputs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("asl");
}
