export const atlasProjects = {
  capsule: {
    label: "Capsule Review",
    category: "Biomedical imaging",
    title: "Capsule Review",
    question: "Review an image sequence and keep the review together.",
    description: "Import images, inspect a review queue, add annotations and save a portable project. The application keeps unselected images available for review.",
    status: "Active development",
    evidence: "Score-guided selection covered 49.35% of annotated runs on average versus 50.62% for uniform sampling at a 10% image budget across six positive-run examinations. Clinical reader benefit remains untested.",
    href: "/research/capsule-review",
    action: "View project and evidence",
    code: "https://github.com/Kushrishi/capsule-review-public",
    exercise: "Try a small review interaction",
    position: { left: "43%", top: "18%" },
  },
  truemargin: {
    label: "Registration error",
    category: "TrueMargin · methods study",
    title: "Image Registration Error Study",
    question: "When alignments agree, can they still be wrong?",
    description: "A controlled study of whether disagreement between image alignments tracks known spatial error, including cases where agreement hides error.",
    status: "Controlled studies complete",
    evidence: "Across 30 controlled cases and ten anatomies, median anatomy-level Spearman correlation was 0.6841 for spread and 0.7203 for inverse consistency. External landmark testing is unfinished. The study page includes the recorded comparisons.",
    href: "/research/truemargin",
    action: "Read the study",
    code: "https://github.com/Kushrishi/truemargin",
    exercise: "Explore an alignment",
    position: { left: "79%", top: "36%" },
  },
  mrf: {
    label: "Model comparison",
    category: "Supporting engineering",
    title: "Model Regression Forensics",
    question: "What changed behind an unchanged score?",
    description: "Compare saved classification predictions, inspect changed cases and export a portable report without retraining a model.",
    status: "Maintained utility",
    evidence: "The published Banking77 report has eight changed predictions among 1,969 cases: three new errors, three corrections and two changes between incorrect labels. Overall accuracy stayed the same.",
    href: "/research/model-regression-forensics",
    action: "View methods and real report",
    code: "https://github.com/Kushrishi/model-regression-forensics",
    exercise: "Inspect a small comparison",
    position: { left: "23%", top: "40%" },
  },
  spatial: {
    label: "Spatial systems",
    category: "Supporting engineering",
    title: "Autonomy Simulation Lab",
    question: "How does a system find a route?",
    description: "A browser simulator for route planning and position estimation, with a separate C++/Python tool for recorded-image replay and model-output comparisons.",
    status: "Browser maintenance",
    evidence: "The educational browser simulator is usable now. The separate native replay work has a measured comparison on one Linux host; its first-use release checks remain unfinished.",
    href: "/projects/autonomy-simulation-lab",
    action: "View simulator and case study",
    code: "https://github.com/Kushrishi/autonomy-simulation-lab",
    exercise: "Choose a destination",
    position: { left: "59%", top: "57%" },
  },
} as const;

export type AtlasProjectId = keyof typeof atlasProjects;
export const atlasProjectIds = Object.keys(atlasProjects) as AtlasProjectId[];

export interface DemoModule {
  mountDemo: (id: AtlasProjectId, container: HTMLElement) => () => void;
}
