// CV facts in one place. The /cv page and both PDFs (scripts/cv/render-pdf.mjs)
// read from here, and project lines come from lib/work.ts, so a new result
// reaches the CV when the PDFs are rendered again. Change a fact here, never in
// a PDF by hand.

import { workIn, type Work, type WorkId } from "@/lib/work";

export const CV_UPDATED = "December 2026";

export const interests =
  "Medical image analysis, biomedical signal processing, measurement uncertainty and spatial estimation.";

export type Entry = { title: string; org: string; date: string; points?: string[] };

export const education: Entry[] = [
  {
    title: "BSc, Geomatics Engineering, with distinction",
    org: "University of Calgary",
    date: "June 2026",
    points: [
      "Final 60 graded credits: GPA 3.62 / 4.00. Final term: 3.94 / 4.00.",
      "Selected courses: Digital Imaging and Applications (A), Data Analysis in Engineering (A), Wireless Location (A), Estimation and Statistical Testing (A−).",
    ],
  },
];

export const researchExperience: Entry[] = [
  {
    title: "Research Assistant",
    org: "University of Calgary, Professor Derek Lichti’s group",
    date: "Dec 2025 – Apr 2026",
    points: [
      "Processed LiDAR and photogrammetric point clouds in CloudCompare, calculated spatial quality measures and prepared datasets and figures for doctoral research.",
    ],
  },
  {
    title: "Capstone: High-Precision Network Expansion",
    org: "University of Calgary. Advisor: Matthew Sakatch",
    date: "Sep 2025 – Apr 2026",
    points: ["Led survey planning, network design and static GNSS session analysis for a four-person team extending the university’s high-precision survey control network. Grade: A."],
  },
];

export const experience: Entry[] = [
  {
    title: "GNSS Analyst",
    org: "Xona Space Systems",
    date: "June 2026 – present",
    points: [
      "Develop Python workflows on Linux to collect, monitor and validate GNSS measurements.",
      "Implement data-quality checks and support receiver integration and troubleshooting.",
    ],
  },
  {
    title: "Survey Assistant",
    org: "McElhanney",
    date: "May – Aug 2024",
    points: [
      "Collected control, layout and as-built measurements for the Valley Line West LRT extension with GNSS receivers, total stations and digital levels.",
    ],
  },
  {
    title: "Software Application Developer",
    org: "Hycroft Chiropractic & Massage",
    date: "Sep 2021 – June 2022",
    points: ["Built and tested appointment-booking and exercise-plan features in Dart for the Stretch2Go app."],
  },
];

export const skills: { label: string; text: string }[] = [
  { label: "Imaging and machine learning", text: "PyTorch, SimpleITK, elastix, NumPy, SciPy, ONNX Runtime; image registration and computer vision." },
  { label: "Signals and estimation", text: "GNSS, least-squares estimation, Kalman filtering, statistical testing, physiological signal processing." },
  { label: "Research software", text: "Python, C++, TypeScript, Linux, Git, CI, FastAPI; reproducible evaluation and data validation." },
];

export const service: Entry[] = [
  {
    title: "Geomatics Engineering Students’ Society",
    org: "President (2025–26), Exposition Commissioner (2024–25), Events Officer (2023–24)",
    date: "2023 – 2026",
  },
  { title: "Engineering Students’ Society", org: "Board member", date: "2025 – 2026" },
  {
    title: "UCalgary Relectric Car Team",
    org: "Documented GNSS, IMU and LiDAR measurements to support component placement",
    date: "2023 – 2026",
  },
  { title: "Hindu Students Council", org: "Vice President", date: "2023 – 2026" },
];

export const certificates: { year: string; text: string }[] = [
  { year: "2026", text: "CBEPS Certificate of Completion of Academic Requirements for Professional Surveyors" },
  { year: "2025", text: "Engineering Leadership Certificate, University of Calgary" },
  { year: "2024", text: "Engineering Entrepreneurship Certificate, University of Calgary" },
];

/** Tools named on the one-page résumé, per project. */
export const stack: Record<WorkId, string> = {
  capsule: "Python, FastAPI",
  truemargin: "Python, SimpleITK, elastix",
  breathlens: "Python",
  mrf: "Python, GitHub Actions",
  navigation: "C++, Python, TypeScript",
};

/** Medical research first, then the engineering tools, in lib/work.ts order. */
export const cvResearch: Work[] = workIn("medicine");
export const cvSoftware: Work[] = workIn("engineering");
export const cvWork: Work[] = [...cvResearch, ...cvSoftware];

/** "https://github.com/Kushrishi/truemargin" -> "github.com/Kushrishi/truemargin" */
export const short = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");
