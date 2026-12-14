import type { Metadata } from "next";
import { EngineeringResume } from "@/components/CvSheet";

// Print source for /Kush-Rishi-Engineering-Resume.pdf. Not linked or indexed.
export const metadata: Metadata = { title: "Kush Rishi, Engineering Résumé", robots: { index: false, follow: false } };

export default function Page() {
  return <EngineeringResume />;
}
