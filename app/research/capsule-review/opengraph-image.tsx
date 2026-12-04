import { renderSocialCard } from "@/components/SocialCard";

export const alt = "Capsule Review — image review and queue comparison, showing synthetic demo frames";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("capsule");
}
