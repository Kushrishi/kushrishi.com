// CV facts in one place. The /cv page and both PDFs (scripts/cv/render-pdf.mjs)
// read from here, and project lines come from lib/work.ts, so a new result
// reaches the CV when the PDFs are rendered again. Change a fact here, never in
// a PDF by hand.

import { workIn, type Work, type WorkId } from "@/lib/work";

export const CV_UPDATED = "Dec 2026";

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
      "Collected scan data for PhD student Abdelrahman Abdelghany’s smartphone 3D-scanning study.",
      "Aligned and processed the point clouds in CloudCompare and documented each step.",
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
    org: "Xona Space Systems, Montreal",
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
      "Collected control, layout and as-built measurements on the Valley Line West LRT with GNSS, total stations and digital levels.",
    ],
  },
];

export const skills: { label: string; text: string }[] = [
  { label: "Imaging and machine learning", text: "PyTorch, SimpleITK, elastix, NumPy, SciPy, ONNX Runtime; image registration, computer vision." },
  { label: "Signals and estimation", text: "GNSS, least-squares estimation, Kalman filtering, statistical testing, physiological signal processing." },
  { label: "Research software", text: "Python, C++, TypeScript, Linux, Git, CI, FastAPI; reproducible evaluation and data validation." },
];

/** Spoken languages, on the academic CV and the /cv page. Same levels as LinkedIn. */
export const languages = "English (native), Punjabi (professional working), French and Hindi (limited working).";

/**
 * Project entries on the CV, the résumé and the /cv page: plain bullets that start
 * with a past-tense verb and pair the action with its measured outcome (Harvard
 * GSAS CV guide; UMich Robotics and MIT CAPD CV guidance). No run-in labels or
 * questions. At most 30 words a bullet (25 on the résumé). Every number in a project's lib/work.ts headline must appear here
 * (check_public.py checks the PDFs).
 */
export const bullets: Record<WorkId, string[]> = {
  truemargin: [
    "Designed a study of whether agreement among image registrations predicts their error, fixing each main test in advance.",
    "Disagreement was positively correlated with landmark error in all 29 lung CT pairs; no difference shown vs a round-trip check (0.61 vs 0.67, elastix).",
    "Repeated it under locked protocols on abdominal, liver and 9 DIR-Lab CT cases (2,700 expert landmarks), ranking error better than one 2026 method (descriptive) and slightly behind another.",
  ],
  breathlens: [
    "Built a breathing-rate estimator for fingertip pulse recordings with a neural network and a learned 90% range.",
    "An experimental 90% range held the reference rate in 89.9% of readings for 171 new ICU recordings, but is ±15 breaths/min wide.",
    "Reported failed tests against the pre-set 85% pass mark, including 73.3% for 292 cases breathing on their own.",
  ],
  capsule: [
    "Built a capsule viewer and a gut-position model; trained on German exams, it placed 97.3% of images right on average across 321 US exams.",
    "Added a warning that caught 27 of 35 large misses in a second US test, then released the model for research use.",
    "Two locked tests: model picks reached 49.4% and 77.2% of bleeding runs, even spacing 50.6% and 67.3%; no gain shown.",
  ],
  mrf: [
    "Built a command-line tool, CI check and offline report that compare two model versions answer by answer.",
    "Two saved Gemini 1.5 Flash snapshots: 226 of 1,000 exam answers changed, 88 newly wrong, accuracy 1.2 points lower.",
  ],
  navigation: [
    "Rewrote image preparation in C++ to compute only the pixels the crop keeps, with bit-identical model outputs.",
    "Cut preparation time by 80.1% (whole runs by 13.0%) on a driving recording, and by 58.2% on 300 skin-lesion images.",
  ],
};

/** The same, shorter, for the one-page résumé. Every number of the work.ts headline appears. */
export const resumeBullets: Record<WorkId, string[]> = {
  truemargin: [
    "Coded a lung CT registration error study, fixing each main test first.",
    "Disagreement was positively correlated with landmark error in all 29 lung CT pairs; it ranked error again on abdominal, liver and 9 DIR-Lab cases (2,700 expert landmarks).",
  ],
  breathlens: [
    "Built a breathing-rate estimator for pulse recordings with a neural network and a learned 90% range.",
    "Tested an experimental 90% range: it held the reference rate in 89.9% of readings for 171 new ICU recordings, at ±15 breaths/min.",
  ],
  capsule: [
    "Built a capsule viewer and a gut-position model: 97.3% of images placed correctly on average across 321 US exams; its warning caught 27 of 35 large misses.",
  ],
  mrf: [
    "Built a CLI, CI check and report that compare two model versions answer by answer.",
    "Two saved Gemini 1.5 Flash snapshots: 226 of 1,000 exam answers changed, 88 newly wrong, accuracy 1.2 points lower.",
  ],
  navigation: [
    "Rewrote image preparation in C++, cutting its time by 80.1% (whole runs by 13.0%) with bit-identical model outputs.",
  ],
};

export const manuscripts: { title: string; status: string; project: WorkId }[] = [
  {
    title: "Where is a registration wrong? Pre-specified tests of ensemble disagreement against real landmark error",
    status: "Manuscript in preparation, not submitted",
    project: "truemargin",
  },
  {
    title: "How far to trust a pulse-oximeter breathing rate: testing learned 90% ranges on six held-out sets",
    status: "Manuscript in preparation, not submitted",
    project: "breathlens",
  },
  {
    title: "Warning when a capsule endoscopy position model may be badly wrong: a locked, pre-specified test of an examination-level signal",
    status: "Manuscript in preparation, not submitted",
    project: "capsule",
  },
];

export const service: Entry[] = [
  {
    title: "Geomatics Engineering Students’ Society",
    org: "President (2025–26), Exposition Commissioner (2024–25), Events Officer (2023–24)",
    date: "Sep 2023 – Apr 2026",
  },
  { title: "Engineering Students’ Society", org: "Board of Directors", date: "May 2025 – Apr 2026" },
  {
    title: "UCalgary Relectric Car Team",
    org: "Geomatics Team Lead",
    date: "Sep 2023 – Apr 2026",
  },
  { title: "Hindu Students Council", org: "Vice President", date: "Sep 2023 – Apr 2026" },
];

export const certificates: { year: string; text: string }[] = [
  { year: "2026", text: "TCPS 2: CORE 2022 (Course on Research Ethics), Panel on Research Ethics, Government of Canada" },
  { year: "2025", text: "Certificate in Engineering Leadership, University of Calgary" },
  { year: "2024", text: "Certificate in Engineering Entrepreneurship, University of Calgary" },
  { year: "2024", text: "Standard First Aid & CPR/AED Level C, Canadian Red Cross (expires May 2027)" },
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
/** The one-page résumé keeps all five projects, medical ones first, like the CV. */
export const resumeWork: Work[] = cvWork;

/** "https://github.com/Kushrishi/truemargin" -> "github.com/Kushrishi/truemargin" */
export const short = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");
