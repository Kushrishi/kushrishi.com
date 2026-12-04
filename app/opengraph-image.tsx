import { renderSocialCard } from "@/components/SocialCard";

export const alt = "Kush Rishi, GNSS Analyst at Xona — independent engineering projects, professional experience and CV";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("home");
}
