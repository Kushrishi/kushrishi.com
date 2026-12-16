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
  /** The main result, one or two sentences, plain words. */
  finding: string;
  code: string;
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
    status: "Lung, abdomen and liver studies complete",
    question: "When several ways of aligning two scans agree, is the alignment right?",
    summary:
      "A study of whether disagreement between several registrations (ways of aligning two scans) shows where the alignment is wrong, tested first where the true error is known and then on real lung, abdomen and liver CT landmarks.",
    finding:
      "On real lung CT scans with a published elastix setup, disagreement ranked landmark error in all 29 cases, but no better than a simpler round-trip check (median correlation 0.61 against 0.67). With uniGradICON, a pretrained deep-learning registration, it did better (0.66 against 0.51). In a test fixed in advance on abdominal and liver CT, it ranked error again (median 0.67 and 0.46), and an error model trained only on lung beat it on both. On 2,700 expert-placed landmarks from another centre (DIR-Lab), it still ranked error in all 9 cases, though no better than the round-trip check. Against two uncertainty methods published in 2026, run on the same cases, it ranked error far better than one, though that one was better calibrated on abdomen and liver, and it slightly trailed the other’s best version.",
    code: "https://github.com/Kushrishi/truemargin",
    figure: {
      alt: "Strip chart on a scale from −0.4 to 1, one dot per lung CT case. Three rows of 29 dots for Lung-DIR-QA: disagreement with the first registration has a median of 0.32; with a stronger registration it moves right to 0.61, with every case above zero; the round-trip check with the stronger registration sits at 0.67. Two rows of 9 dots for DIR-Lab expert landmarks: disagreement at 0.57 and the round-trip check at 0.45, every case above zero.",
      caption:
        "How well each sign ranked the measured landmark error within one lung CT case (Spearman correlation, 1 is a perfect ranking). 29 Lung-DIR-QA cases, 36,941 landmarks from a registration-assisted pipeline. A stronger, published registration cut the median error from 7.2 to 3.3 mm and lifted disagreement from 0.32 to 0.61. The round-trip check did as well (0.67). The lower two rows repeat the test on 2,700 expert landmarks in 9 DIR-Lab cases (Castillo et al., 2009), with the plan fixed before the landmarks were read: 0.57 against 0.45, a difference that was not established.",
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
      "Its 90% range held the true rate 87.2% and 88.7% of the time in two held-out tests on ventilated patients, but only 73.3% for 292 patients breathing on their own, which failed the pre-set 85% target. A range rebuilt around the neural network then held 87.6% for 67 adults at rest in a fresh open dataset, at under half the width of the earlier range.",
    code: "https://github.com/Kushrishi/breathlens",
    demo: { href: "/breathe", label: "Try it with your phone camera" },
    figure: {
      alt: "Dot chart of four held-out tests. The learned 90% range held the true rate 87.2% of the time in the first test (93 patients, mostly ventilated) and 88.7% in a second test of 149 ventilated patients, both above a dashed 85% target. For 292 patients breathing on their own it held 73.3%, below the target. A fixed-width range, 1.5 to 1.8 times as wide, held 90.6%, 91.5% and 81.2%. A fourth row shows the range rebuilt around the neural network on 67 adults at rest from a new dataset: it held 87.6%, above the target, where a wider fixed range held 79.0%.",
      caption:
        "Share of one-minute readings whose 90% range contained the reference breathing rate, for people no model had seen: three tests on VitalDB patients, then 67 adults at rest from Auricle, a dataset new to the project, scored with the range rebuilt around the neural network. Lines are 95% intervals over people. Open circles are a fixed-width range of the same nominal level. The learned ranges were narrower (±3.2 to ±6.1 against ±5.8 to ±8.5 breaths/min on average), so they trade some coverage for precision. Every test and its targets were set before its data were opened.",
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
    question: "Can a model pick which capsule-camera images a reviewer should see first?",
    summary:
      "An offline viewer for capsule endoscopy videos, plus a study of whether a model can choose a shorter set of images without missing bleeding.",
    finding:
      "With room for 10% of the images, model picks reached 49.4% of bleeding runs against 50.6% for even spacing. In a second locked test with a new detector they reached 77.2% against 67.3%, but p = 0.0625 missed the pre-set p < 0.05, so model picks are not shown to be better.",
    code: "https://github.com/Kushrishi/capsule-review-public",
    figure: {
      alt: "Two paired dot charts of six examinations each. Each line joins the share of bleeding runs reached by evenly spaced images and by model-chosen images. In the first test two lines rise, two fall and two are flat. In the locked test four rise and two are flat.",
      caption:
        "Share of bleeding runs that at least one chosen image landed in, for each Galar examination that had any: six of exams 11–20 in the first test and six of exams 61–80 in the locked test of a new detector. A run is a stretch of consecutive images labelled as blood in the dataset, not a confirmed lesion. Both methods saw 10% of the images. Means: 50.6% evenly spaced and 49.4% by model in the first test; 67.3% and 77.2% in the locked test, where p = 0.0625 missed the pre-set p < 0.05.",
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
      "When a skin-lesion classifier was retrained on twice the data, melanoma accuracy stayed at 48.8%, yet 27 of 123 melanoma answers changed. On 966 melanomas from other hospitals the update passed its check, but both versions found only about 1 in 8.",
    code: "https://github.com/Kushrishi/prediction-diff",
    demo: { href: "/examples/prediction-diff", label: "Try it in your browser" },
    figure: {
      alt: "A grid of 123 squares, one per test melanoma. Forty-nine are filled because both versions were right, and 47 are pale because both gave the same wrong answer. Twenty-seven are ringed: 11 became right, 11 became wrong and 5 moved between wrong answers.",
      caption:
        "Every test melanoma in the skin-lesion comparison (HAM10000), one square each. Ringed squares changed between version 1 and version 2. Melanoma accuracy was 48.8% in both, so the score alone shows none of this.",
    },
  },
  {
    id: "navigation",
    group: "engineering",
    title: "Navigation & Replay",
    href: "/projects/navigation-replay",
    field: "Navigation and vision",
    year: "2026",
    started: "June 2026",
    status: "Maintained",
    question: "Can image preparation for a vision model run faster without changing a single output?",
    summary:
      "A C++ and Python tool that replays recorded camera data through a model to check that a code change keeps every output the same, plus a browser route-planning simulator.",
    finding:
      "The new code cut image preparation time by 80.1% on a public driving recording and by 58.2% on 300 skin-lesion images, over 40 randomized pairs of runs each, and the model outputs were bit-for-bit identical in every run.",
    code: "https://github.com/Kushrishi/navigation-replay",
    demo: { href: "https://kushrishi.github.io/navigation-replay/", label: "Open the simulator" },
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
