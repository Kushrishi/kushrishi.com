import { renderSocialCard } from "@/components/SocialCard";

export const alt = "Prediction Diff. One saved prediction was corrected from card_acceptance to atm_support. Eight of 1,969 decisions changed overall, with unchanged accuracy.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSocialCard("mrf");
}
