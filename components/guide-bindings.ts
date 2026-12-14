import type { GuideAnchorId } from "@/server/harbor/guide-context";
import type { AtlasProjectId } from "./atlas/projects";

// Explicit author bindings, never inferred from visitor text, URL queries or DOM.
// A logical anchor may share a section with another explanation of that section.
const breathlensReadme = "https://github.com/Kushrishi/breathlens/blob/d0fef92d3532fe16bab24d61105b83f60587705e/README.md";
export const GUIDE_DESTINATIONS: Record<GuideAnchorId, string> = {
  "cv.background": "/cv#cv-education",
  "biography.interests": "/#about",
  "capsule.overview": "/research/capsule-review#case-title",
  "capsule.results": "/research/capsule-review#method",
  "capsule.methods": "/research/capsule-review#question",
  "capsule.limits": "/research/capsule-review#limits",
  "registration.overview": "/research/truemargin#case-title",
  "registration.results": "/research/truemargin#results",
  "registration.spread": "/research/truemargin#question",
  "registration.methods": "/research/truemargin#method",
  "registration.limits": "/research/truemargin#limits",
  "predictions.overview": "/research/prediction-diff#case-title",
  "predictions.changes": "/research/prediction-diff#sample",
  "predictions.results": "/research/prediction-diff#case-summary",
  "predictions.methods": "/research/prediction-diff#engineering",
  "predictions.limits": "/research/prediction-diff#limits",
  "navigation.overview": "/projects/navigation-replay#case-title",
  "navigation.replay": "/projects/navigation-replay#native",
  "navigation.results": "/projects/navigation-replay#case-summary",
  "navigation.methods": "/projects/navigation-replay#method",
  "navigation.limits": "/projects/navigation-replay#limits",
  "sampling.overview": "/#instrument",
  "sampling.aliasing": "/#sampling-notes",
  "sampling.methods": "/#instrument",
  "positioning.overview": "/#range-study",
  "positioning.offset": "/#range-bias",
  "positioning.methods": "/#range-study",
  "code-correlation.overview": "/#code-correlation",
  "code-correlation.peak": "/#code-correlation",
  "imaging-optics.overview": "/#imaging-optics",
  "imaging-optics.lens": "/#imaging-optics",
  "breathlens.overview": "/research/breathlens#case-title",
  "breathlens.install": breathlensReadme,
  "breathlens.methods": "/research/breathlens#method",
  "breathlens.limits": "/research/breathlens#limits",
};

export const PROJECT_GUIDE: Partial<Record<AtlasProjectId, {
  overview: GuideAnchorId;
  summary?: GuideAnchorId;
  sections: Record<string, readonly GuideAnchorId[]>;
}>> = {
  capsule: { overview: "capsule.overview", sections: {
    method: ["capsule.results"], question: ["capsule.methods"], limits: ["capsule.limits"],
  } },
  truemargin: { overview: "registration.overview", sections: {
    results: ["registration.results"], question: ["registration.spread"],
    method: ["registration.methods"], limits: ["registration.limits"],
  } },
  mrf: { overview: "predictions.overview", summary: "predictions.results", sections: {
    sample: ["predictions.changes"], engineering: ["predictions.methods"], limits: ["predictions.limits"],
  } },
  spatial: { overview: "navigation.overview", summary: "navigation.results", sections: {
    native: ["navigation.replay"], method: ["navigation.methods"], limits: ["navigation.limits"],
  } },
  breathlens: { overview: "breathlens.overview", sections: {
    method: ["breathlens.methods"], reproduce: ["breathlens.install"], limits: ["breathlens.limits"],
  } },
};
