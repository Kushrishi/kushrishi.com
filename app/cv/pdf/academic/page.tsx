import type { Metadata } from "next";
import { AcademicCV } from "@/components/CvSheet";

// Print source for /Kush-Rishi-Academic-CV.pdf. Not linked or indexed.
export const metadata: Metadata = { title: "Kush Rishi, Curriculum Vitae", robots: { index: false, follow: false } };

export default function Page() {
  return <AcademicCV />;
}
