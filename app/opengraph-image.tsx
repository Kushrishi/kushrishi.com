import { renderSocialCard } from "@/components/SocialCard";

export const alt = "Kush Rishi, Geomatics and computing. A synthetic coastal survey shows known and estimated tracks.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("home");
}
