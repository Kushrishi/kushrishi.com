// One record per project. The home page, project pages, share images, sitemap,
// structured data and llms.txt all read from here, so the wording stays the same
// everywhere. Every number must match the project repository it links to.

export type WorkId = "capsule" | "truemargin" | "breathlens" | "mrf" | "navigation";

/** Medical measurement leads; the engineering tools come from the same habit of checking. */
export type WorkGroup = "medicine" | "engineering";

export type Work = {
  id: WorkId;
  group: WorkGroup;
  title: string;
  href: string;
  field: string;
  year: string;
  /** Month the work began: first commit of the earliest repository, private
   *  predecessors included (TrueMargin began in a private lab repo in July 2026). */
  started: string;
  status: string;
  /** The question in plain words. Shared word for word with LinkedIn. */
  question: string;
  /** What it is, one sentence. */
  summary: string;
  /** The main result, one or two sentences, plain words. Project pages only. */
  finding: string;
  /** The result in one sentence of at most 25 words, for the home page, CV,
   *  GitHub profile and LinkedIn. Shared word for word with those. */
  headline: string;
  /** The first thing a visitor reads on the project page: one or two plain
   *  sentences a non-scientist follows, at most one number, never claiming
   *  more than the finding below it. */
  plain: string;
  /** Medical projects: the public datasets the results come from. */
  data?: string;
  /** Medical projects: the same-data rank against published methods, stated plainly. */
  compared?: { text: string; href: string };
  code: string;
  /** Concept DOI of the archived release (all versions), once one exists. */
  doi?: string;
  demo?: { href: string; label: string };
  figure: { alt: string; caption: string };
};

export const work: Work[] = [
  {
    id: "truemargin",
    group: "medicine",
    title: "TrueMargin",
    href: "/research/truemargin",
    field: "Medical imaging",
    year: "2026",
    started: "July 2026",
    status: "Lung, abdomen and liver tests complete",
    question: "When several ways of aligning two scans agree, is the alignment right?",
    summary:
      "A study of whether disagreement between several registrations (ways of aligning two scans) shows where the alignment is wrong, tested first where the true error is known and then on real lung, abdomen and liver CT landmarks.",
    finding:
      "Disagreement was positively correlated with landmark error in all 29 lung CT pairs. A round-trip check from the same registrations scored 0.67 against its 0.61 with elastix, but 0.51 against 0.66 with uniGradICON. It also ranked error on abdominal and liver CT and on 2,700 expert-placed DIR-Lab landmarks; of two 2026 methods, it ranked error better than one (descriptive) and slightly trailed the other.",
    plain:
      "Software lines up two scans so they can be compared. Where several line-ups disagreed, errors tended to be larger in all 29 lung pairs, but the link is moderate and some large errors got no warning.",
    headline:
      "Disagreement was positively correlated with landmark error in all 29 lung CT pairs, and it ranked error again on abdominal, liver and DIR-Lab CT.",
    data: "Public scans: Lung-, Abdominal- and Liver-DIR-QA CT and prostate MRI from TCIA, POPI and DIR-Lab lung CT (including COPDgene), Lung250M-4B lung CT and BraTS-Reg brain MRI.",
    compared: {
      text: "On the same lung cases, it ranked landmarks within each case better than Ruggieri et al.’s 2026 error bars, which their paper does not claim to do (0.62 against 0.21, descriptive), though theirs were better calibrated on abdomen and liver. Tian et al.’s small-shift ensembles ranked it slightly better (0.70 against 0.66); with nine registrations each on 140 brain MRI pairs, no difference was shown.",
      href: "https://github.com/Kushrishi/truemargin/blob/main/docs/open_lung_equivariance_result.md",
    },
    code: "https://github.com/Kushrishi/truemargin",
    figure: {
      alt: "Strip chart on a scale from −0.4 to 1, one dot per lung CT case. Three rows of 29 dots for Lung-DIR-QA: disagreement with the first registration has a median of 0.32; with a stronger registration it moves right to 0.61, with every case above zero, and case 24 (0.61) and the weakest case, 29 (0.33), are ringed; the round-trip check with the stronger registration sits at 0.67. Two rows of 9 dots for DIR-Lab expert landmarks: disagreement at 0.57 and the round-trip check at 0.45, every case above zero.",
      caption:
        "How well each sign ranked the measured landmark error within one lung CT case (Spearman correlation, 1 is a perfect ranking). 29 Lung-DIR-QA cases, 36,941 landmarks from a registration-assisted pipeline. A stronger, published registration cut the median error from 7.2 to 3.3 mm and lifted disagreement from 0.32 to 0.61. Ringed on that row: case 24, the scan shown above (0.61), and the weakest case, 29 (0.33). The round-trip check scored 0.67, a difference that was not established. The lower two rows repeat the test on 2,700 expert landmarks in 9 DIR-Lab cases (Castillo et al., 2009), with the plan fixed before the landmarks were read: 0.57 against 0.45, a difference that was not established.",
    },
  },
  {
    id: "breathlens",
    group: "medicine",
    title: "BreathLens",
    href: "/research/breathlens",
    field: "Biomedical signals",
    year: "2026",
    started: "December 2026",
    status: "Research preview",
    question: "Can a fingertip pulse sensor measure breathing rate and show its work?",
    summary:
      "Open software that estimates breathing rate from a pulse oximeter signal, shows which signal features each reading came from, and gives each reading a 90% range.",
    finding:
      "Its 90% range held the reference rate 87.2% and 88.7% of the time in two tests, mostly under general anaesthesia, but 73.3% for 292 cases (279 patients) breathing on their own, below the pre-set 85%. A research range failed in ICU patients (79.8%); a wider one held 89.9% on 171 new ICU recordings, at ±15 breaths/min, on the 47% of readings with a consistent reference.",
    plain:
      "On new ICU recordings, an experimental range from a fingertip pulse sensor usually contained the reference breathing rate, but it is wide: ±15 breaths a minute.",
    headline:
      "An experimental 90% range held the reference rate in 89.9% of readings for 171 new ICU recordings, but it is ±15 breaths/min wide.",
    data: "Public recordings from CapnoBase, BIDMC, VitalDB, MIMIC PERform, Auricle and MIMIC-IV Waveform, plus PPG-DaLiA and WESAD for wrist checks.",
    compared: {
      text: "On BIDMC (53 ICU recordings, 60-second windows), its network, trained without BIDMC, had a lower mean error per patient than the published networks trained on it, including RRWaveNet (1.23 against 1.66 breaths/min). This is development evidence, not a fresh test. Its hand-built estimator had the highest error (2.63).",
      href: "https://github.com/Kushrishi/breathlens/blob/main/docs/benchmark.md",
    },
    code: "https://github.com/Kushrishi/breathlens",
    demo: { href: "/breathe", label: "Try it with your phone camera" },
    figure: {
      alt: "Dot chart of five held-out results. The learned 90% range held the reference rate 87.2% of the time in the first test (93 patients, mostly ventilated) and 88.7% in a second test of 149 cases under general anaesthesia, both above a dashed 85% target. For 292 cases (279 patients) breathing on their own it held 73.3%, below the target. A fixed-width range, 1.5 to 1.8 times as wide, held 90.6%, 91.5% and 81.2%. A fourth row shows the range rebuilt around the neural network on 67 adults at rest from a new dataset: it held 87.6%, above the target, where a wider fixed range held 79.0%. A fifth row shows an experimental range on 171 new ICU recordings breathing on their own: it held 89.9%, but at ±15 breaths/min; no fixed range was scored there.",
      caption:
        "Share of one-minute readings whose 90% range contained the reference breathing rate, on held-out data: three tests on VitalDB (93 new patients, then 441 cases from 427 patients, 2 of whom also had a training case, under 0.5% of readings), then 67 adults at rest from Auricle, a dataset new to the project, scored with the range rebuilt around the neural network, and last an experimental range on 171 new ICU recordings from MIMIC-IV Waveform, breathing on their own, shown without a fixed-width comparison because none was scored. Lines are 95% intervals over people (over cases in the second test). Each value is followed by the learned range’s mean half-width in breaths/min. Open circles are a fixed-width range of the same nominal level. The first four learned ranges were narrower (±3.2 to ±6.1 against ±5.8 to ±8.5 breaths/min on average), so they trade some coverage for precision; the experimental one is ±15. Targets were fixed before the data were opened; the first test’s plan was published with its result.",
    },
  },
  {
    id: "capsule",
    group: "medicine",
    title: "Capsule Review",
    href: "/research/capsule-review",
    field: "Medical imaging",
    year: "2026",
    started: "November 2026",
    status: "Active",
    question: "Can a model locate a capsule in the gut and warn when it's badly wrong?",
    summary:
      "An offline viewer for capsule endoscopy videos with a model that marks where the capsule leaves the stomach and enters the colon, and warns when an exam's estimate may be badly off.",
    finding:
      "Trained only on German exams, the gut-position model placed 97.3% of images correctly (mean over 321 US exams, 95% interval 96.3 to 98.2). A warning set in advance caught 27 of 35 large misses (61 to 88%), but 8 badly wrong exams had no warning. Model-chosen images were not shown to reach more bleeding than evenly spaced ones.",
    plain:
      "Trained on German exams, a model placed most capsule images in the right part of the gut on US exams. Its warning flagged most of its large mistakes, but not all.",
    headline:
      "German-trained, its gut-position model placed 97.3% of images correctly on average across 321 US exams; a warning caught 27 of 35 large misses.",
    data: "Public capsule videos from Galar (Germany), Rhode Island (US) and SEE-AI still images (Japan).",
    compared: {
      text: "On the same Galar test exams, its gut-position model scored above the dataset authors’ ResNet-50 on all five measures, but they split the gut into five sections and it uses three, so this is not a strict ranking. Its bleeding detector found fewer bleeding images than SEE-AI’s own detector at the same 99% specificity (58% against 88%), on a hospital it had never seen.",
      href: "https://github.com/Kushrishi/capsule-review-public/blob/main/docs/RESULTS.md#how-this-compares-with-published-work",
    },
    code: "https://github.com/Kushrishi/capsule-review-public",
    figure: {
      alt: "Dot chart of 321 US capsule examinations by model certainty, in two rows: 35 large misses and 286 other examinations. A shaded band marks certainty below the warning cutoff of 2.2. It holds 27 of the 35 large misses and 74 of the 286 others.",
      caption:
        "Gut-position certainty for each of 321 Rhode Island examinations the model had never seen, trained only on German (Galar) examinations. A large miss is a section boundary placed more than 5% of the recording away from the labels. The warning, fixed in advance, fires below a certainty of 2.2: it caught 27 of 35 large misses (95% interval 61 to 88%) and flagged 26% of the other examinations. Eight large misses had no warning.",
    },
  },
  {
    id: "mrf",
    group: "engineering",
    title: "Prediction Diff",
    href: "/research/prediction-diff",
    field: "Model evaluation",
    year: "2026",
    started: "August 2026",
    status: "Maintained",
    question: "When a model update leaves accuracy unchanged, which answers changed anyway?",
    summary:
      "A tool that compares two versions of a classifier case by case, in the browser, on the command line or in CI, and finds the groups of cases that got worse.",
    finding:
      "When Google updated Gemini 1.5 Flash, its accuracy on 1,000 medical exam questions moved by 1.2 points, yet 226 answers changed and 88 right answers became wrong. On 1,011 other medical questions it lost 9.7 points, while six reruns with no update changed none of 6,000 answers.",
    plain:
      "After a Gemini update, accuracy on medical exam questions barely moved, yet 226 answers changed underneath.",
    headline:
      "When Google updated Gemini 1.5 Flash, accuracy on 1,000 medical exam questions moved 1.2 points, yet 226 answers changed and 88 right ones became wrong.",
    code: "https://github.com/Kushrishi/prediction-diff",
    doi: "10.5281/zenodo.25621899",
    demo: { href: "/examples/prediction-diff", label: "Try it in your browser" },
    figure: {
      alt: "A grid of 1,000 small squares, one per medical exam question, grouped by what the update did: 568 right in both versions, 76 became right, 88 became wrong, 62 moved between wrong answers and 206 wrong in both with the same answer.",
      caption:
        "Every MedQA question in Stanford’s HELM Lite, one square each, before and after Google’s update of Gemini 1.5 Flash (001 to 002). Accuracy moved by 1.2 points, but 226 answers changed.",
    },
  },
  {
    id: "navigation",
    group: "engineering",
    title: "FrameParity",
    href: "/projects/frameparity",
    field: "Navigation and vision",
    year: "2026",
    started: "June 2026",
    status: "Maintained",
    question: "Can image preparation for a vision model run faster without changing a single output?",
    summary:
      "A C++ and Python tool that replays recorded camera data through a model to check that a code change keeps every output the same, plus a separate browser route-planning demo.",
    finding:
      "The new code cut image preparation time by 80.1% on a public driving recording and by 58.2% on 300 skin-lesion images, over 40 randomized pairs of runs each, and the model outputs were bit-for-bit identical in every run.",
    plain:
      "New image-preparation code took 80.1% less time on a driving recording, and the model's outputs stayed bit-for-bit identical.",
    headline:
      "The new code cut image preparation time by 80.1%, and whole-run time by 13.0%, on a public driving recording, with bit-for-bit identical model outputs.",
    code: "https://github.com/Kushrishi/frameparity",
    demo: { href: "https://kushrishi.github.io/frameparity/", label: "Route planner demo" },
    figure: {
      alt: "Two horizontal bars split into three stages: decode, prepare and model. The prepare stage shrinks from 8.2 to 1.6 milliseconds per frame. The other stages stay about the same.",
      caption:
        "Median time per frame for each stage, original code against new code, over 40 randomized pairs of runs on 108 KITTI frames. Decode and model time act as controls and barely move.",
    },
  },
];

export const groups: { id: WorkGroup; title: string; intro: string }[] = [
  {
    id: "medicine",
    title: "Medical measurement",
    intro: "Three open studies of medical images and physiological signals, each asking how far the result can be trusted.",
  },
  {
    id: "engineering",
    title: "Engineering tools",
    intro: "Two engineering tools: one checks what a model update changed, the other speeds up vision code without changing its output.",
  },
];

export const workIn = (group: WorkGroup) => work.filter(w => w.group === group);

export const workById = Object.fromEntries(work.map(w => [w.id, w])) as Record<WorkId, Work>;

const dataFiles: Record<WorkId, string> = {
  capsule: "capsule",
  truemargin: "truemargin",
  breathlens: "breathlens",
  mrf: "prediction-diff",
  navigation: "navigation",
};

/** The JSON behind each figure, with the commit it was taken from. */
export const figureSource = (id: WorkId) =>
  `https://github.com/Kushrishi/kushrishi.com/blob/main/data/figures/${dataFiles[id]}.json`;

/** CV date range. Every project is still active, so each one ends in "present". */
export function projectDates(p: Pick<Work, "started">): string {
  const [month, year] = p.started.split(" ");
  return `${month.slice(0, 3)} ${year} – present`;
}
