import { renderSocialCard } from "@/components/SocialCard";

export const alt = "Kush Rishi, Geomatics and computing. Coastal positioning shows a known track and its range-based estimate over fictional terrain.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("home");
}
