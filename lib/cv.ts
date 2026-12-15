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
      "Collected control, layout and as-built measurements for the Valley Line West LRT extension with GNSS receivers, total stations and digital levels.",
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
 * questions. Every number in a project's lib/work.ts finding must appear here
 * (check_public.py checks the PDFs).
 */
export const bullets: Record<WorkId, string[]> = {
  truemargin: [
    "Designed and coded a study of whether agreement among image registrations predicts their error, publishing each protocol before computing any landmark error.",
    "Found that on 29 lung CT pairs, disagreement among elastix runs ranked landmark error in every case but trailed a simpler round-trip check (median correlation 0.61 against 0.67); with uniGradICON, a pretrained deep-learning model, it led (0.66 against 0.51).",
    "Tested it on abdominal and liver CT with a protocol fixed in advance: it ranked error again (median correlation 0.67 and 0.46), and an error model trained only on lung beat it on both organs.",
  ],
  breathlens: [
    "Built a breathing-rate estimator for fingertip pulse recordings with a neural network, a learned 90% range and an offline viewer.",
    "Ran held-out tests fixed in advance: the range held the true rate 87.2% and 88.7% of the time on ventilated patients but 73.3% for 292 patients breathing on their own (target 85%).",
    "Rebuilt the range around the network; on 67 adults from an open dataset new to the project it held 87.6% at under half the earlier width.",
  ],
  capsule: [
    "Built an offline viewer for capsule endoscopy images and a pipeline that scores image-selection rules at equal budgets.",
    "Ran two tests fixed in advance at a 10% image budget: model picks reached 49.4% of bleeding runs against 50.6% for even spacing, then 77.2% against 67.3% with a new detector (p = 0.0625, short of the p < 0.05 bar).",
  ],
  mrf: [
    "Built a command-line tool, CI check and offline report that compare two model versions answer by answer.",
    "Showed that retraining a skin-lesion classifier on twice the data kept melanoma accuracy at 48.8% but changed 27 of 123 answers; on 966 outside melanomas both versions found about 1 in 8.",
  ],
  navigation: [
    "Rewrote image preparation in C++ to compute only the pixels the crop keeps, with bit-identical model outputs.",
    "Cut preparation time by 80.1% on a public driving recording and 58.2% on 300 skin-lesion images (40 run pairs each).",
  ],
};

/** The same, shorter, for the one-page résumé. Same rule: every finding number appears. */
export const resumeBullets: Record<WorkId, string[]> = {
  truemargin: [
    "Designed and coded a lung CT registration study, publishing each protocol before computing any error.",
    "Found that on 29 scan pairs, elastix disagreement ranked error but trailed a round-trip check (correlation 0.61 against 0.67); with uniGradICON it led (0.66 against 0.51).",
    "On abdominal and liver CT, in a test fixed in advance, it ranked error again (0.67 and 0.46).",
  ],
  breathlens: [
    "Built a breathing-rate estimator for pulse recordings with a neural network and a learned 90% range.",
    "Tested it on held-out patients: its range held the true rate 87.2% and 88.7% of the time on ventilated patients but 73.3% for 292 breathing on their own (target 85%); a rebuilt range held 87.6% on 67 new adults at under half the width.",
  ],
  capsule: [
    "Built an offline capsule endoscopy viewer; in a locked test, model picks reached 77.2% of bleeding runs at a 10% budget against 67.3% for even spacing, short of the pre-set bar.",
  ],
  mrf: [
    "Built a CLI, CI check and report that compare two model versions answer by answer.",
    "Showed that retraining a skin-lesion classifier on twice the data kept melanoma accuracy at 48.8% but changed 27 of 123 answers; on 966 outside melanomas both versions found about 1 in 8.",
  ],
  navigation: [
    "Rewrote image preparation in C++, cutting time by 80.1% on a driving recording and 58.2% on 300 skin-lesion images (40 randomized run pairs each) with bit-identical model outputs.",
  ],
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
  { title: "Engineering Students’ Society", org: "Board of Directors", date: "May 2025 – Apr 2026" },
  {
    title: "UCalgary Relectric Car Team",
    org: "Geomatics Team Lead",
    date: "Sep 2023 – Apr 2026",
  },
  { title: "Hindu Students Council", org: "Vice President", date: "Sep 2023 – Apr 2026" },
];

export const certificates: { year: string; text: string }[] = [
  { year: "2026", text: "CBEPS Certificate of Completion of Academic Requirements for Professional Surveyors" },
  { year: "2025", text: "Certificate in Engineering Leadership, University of Calgary" },
  { year: "2024", text: "Certificate in Engineering Entrepreneurship, University of Calgary" },
  { year: "2024", text: "CPR, AED & First Aid Certification, Canadian Red Cross (expires May 2027)" },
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
