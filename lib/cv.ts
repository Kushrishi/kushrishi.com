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
    date: "Jun 2026",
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
    date: "Jun 2026 – present",
    points: [
      "Develop Python workflows on Linux to collect, monitor and validate GNSS measurements.",
      "Implement data-quality checks and support receiver integration and troubleshooting.",
    ],
  },
  {
    title: "Survey Technician",
    org: "McElhanney, Edmonton",
    date: "May 2024 – Aug 2024",
    points: [
      "Collected control, layout and as-built measurements for the Valley Line West LRT extension with GNSS receivers, total stations and digital levels.",
    ],
  },
];

export const skills: { label: string; text: string }[] = [
  { label: "Imaging and machine learning", text: "PyTorch, SimpleITK, elastix, NumPy, SciPy, ONNX Runtime; image registration and computer vision." },
  { label: "Signals and estimation", text: "GNSS, least-squares estimation, Kalman filtering, statistical testing, physiological signal processing." },
  { label: "Research software", text: "Python, C++, TypeScript, Linux, Git, CI, FastAPI; reproducible evaluation and data validation." },
];

/** Spoken languages, on the academic CV and the /cv page. Same levels as LinkedIn. */
export const languages = "English (native), Punjabi (professional working), French and Hindi (limited working).";

/**
 * What I did on each project, one line that starts with a verb. Admissions
 * readers and recruiters both look for the person's own part, not only the result.
 */
export const role: Record<WorkId, string> = {
  truemargin:
    "Designed the study and wrote the code. Published each protocol before computing landmark error, then ran it with three registration methods.",
  breathlens:
    "Built the estimator, its learned 90% range and an offline viewer. Fixed each held-out test before opening its data.",
  capsule:
    "Built the offline viewer and a pipeline that scores each selection rule at the same image budget.",
  mrf:
    "Built the comparison tool, its offline report and CI check, and a group search that keeps the chance of any false alarm at 5%.",
  navigation:
    "Rewrote image preparation in C++ to compute only the pixels the crop keeps, with a bit-exact test and a randomized benchmark that refuses to time runs whose outputs differ.",
};

/** The same, cut to one line for the one-page résumé. */
export const resumeLead: Record<WorkId, string> = {
  truemargin: "Designed and coded a lung CT study, with each protocol fixed before any error was computed.",
  breathlens: "Built a breathing-rate estimator with a learned 90% range and an offline viewer.",
  capsule: "Built an offline capsule endoscopy viewer and a pipeline that scores image-selection rules.",
  mrf: "Built a command-line tool, CI check and offline report that compare two model versions case by case.",
  navigation: "Rewrote image preparation in C++ and proved the outputs bit-for-bit identical in randomized benchmarks.",
};

/** Written-up studies. Titles follow the current drafts; venue added only once submitted. */
export const manuscripts: { title: string; status: string; project: WorkId }[] = [
  {
    title: "How far to trust a lung CT registration: ensemble spread against real landmark error on open data",
    status: "In preparation",
    project: "truemargin",
  },
  {
    title: "How far to trust a pulse-oximeter breathing rate: learned 90% ranges tested on unseen surgical patients",
    status: "In preparation",
    project: "breathlens",
  },
];

export const service: Entry[] = [
  {
    title: "Geomatics Engineering Students’ Society",
    org: "President (2025–26), Exposition Commissioner (2024–25), Events Officer (2023–24)",
    date: "Sep 2023 – Apr 2026",
  },
  { title: "Engineering Students’ Society", org: "Board member", date: "May 2025 – Apr 2026" },
  {
    title: "UCalgary Relectric Car Team",
    org: "Geomatics Team Lead: documented GNSS, IMU and LiDAR measurements to support component placement",
    date: "Sep 2023 – Apr 2026",
  },
  { title: "Hindu Students Council", org: "Vice President", date: "Sep 2023 – Apr 2026" },
];

export const certificates: { year: string; text: string }[] = [
  { year: "2026", text: "CBEPS Certificate of Completion of Academic Requirements for Professional Surveyors" },
  { year: "2025", text: "Certificate in Engineering Leadership, University of Calgary" },
  { year: "2024", text: "Certificate in Engineering Entrepreneurship, University of Calgary" },
  { year: "2024", text: "Standard First Aid with CPR/AED, Canadian Red Cross (valid to 2027)" },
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
/**
 * The one-page résumé keeps four projects. Capsule Review stays on the CV and the
 * site; its result is a careful negative that needs more room than one line gives.
 */
export const resumeWork: Work[] = cvWork.filter(w => w.id !== "capsule");

/** "https://github.com/Kushrishi/truemargin" -> "github.com/Kushrishi/truemargin" */
export const short = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");
