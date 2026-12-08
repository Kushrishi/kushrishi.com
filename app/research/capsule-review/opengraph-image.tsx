import { renderSocialCard } from "@/components/SocialCard";

export const alt = "Capsule Review — a generated test frame, bookmark and saved note retained after reopening the local viewer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("capsule");
}
