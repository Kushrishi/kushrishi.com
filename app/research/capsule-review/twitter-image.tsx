import { renderSocialCard } from "@/components/SocialCard";

export const alt = "Capsule Review. Review, save and reopen a project. Frame 8 of 24 is a generated test image.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("capsule");
}
