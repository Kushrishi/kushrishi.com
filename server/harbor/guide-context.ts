import corpus from "./sources.json" with { type: "json" };

export const GUIDE_DEPTHS = ["accessible", "technical", "evidence"] as const;
export type GuideDepth = (typeof GUIDE_DEPTHS)[number];

/** Logical adapter identifiers. They are not asserted to be existing DOM fragments.
 * A page integrates one approved ID explicitly; no URL, DOM or selected text is read.
 */
export const GUIDE_ANCHORS = [
  { id: "cv.background", subject: "cv", label: "Background", cue: "education background role" },
  { id: "biography.interests", subject: "biography", label: "Outside work", cue: "hobbies interests" },
  { id: "capsule.overview", subject: "capsule", label: "Capsule Review overview", cue: "overview purpose" },
  { id: "capsule.results", subject: "capsule", label: "Frame-selection results", cue: "recall comparison negative result" },
  { id: "capsule.methods", subject: "capsule", label: "Review method", cue: "annotation run sampling budget" },
  { id: "capsule.limits", subject: "capsule", label: "Clinical limits", cue: "clinical reader benefit limitation" },
  { id: "registration.overview", subject: "registration", label: "TrueMargin overview", cue: "overview registration" },
  { id: "registration.results", subject: "registration", label: "Registration results", cue: "correlation comparison results" },
  { id: "registration.spread", subject: "registration", label: "Spread and error", cue: "ensemble spread error agreement" },
  { id: "registration.methods", subject: "registration", label: "Registration method", cue: "registration inverse consistency landmark" },
  { id: "registration.limits", subject: "registration", label: "Registration limits", cue: "clinical limitation validation" },
  { id: "predictions.overview", subject: "predictions", label: "Prediction Diff overview", cue: "overview purpose" },
  { id: "predictions.changes", subject: "predictions", label: "Changed decisions", cue: "unchanged accuracy transitions corrected introduced" },
  { id: "predictions.results", subject: "predictions", label: "Prediction comparison", cue: "accuracy changed cases" },
  { id: "predictions.methods", subject: "predictions", label: "Comparison method", cue: "transition table compare saved predictions" },
  { id: "predictions.limits", subject: "predictions", label: "Prediction limits", cue: "limitation causal attribution" },
  { id: "navigation.overview", subject: "navigation", label: "Navigation and Replay overview", cue: "overview simulator replay" },
  { id: "navigation.replay", subject: "navigation", label: "Recorded replay", cue: "replay captured transitions verification" },
  { id: "navigation.results", subject: "navigation", label: "Replay measurements", cue: "runtime measured latency" },
  { id: "navigation.methods", subject: "navigation", label: "Navigation method", cue: "planner replay reproducibility" },
  { id: "navigation.limits", subject: "navigation", label: "Navigation limits", cue: "simulation physical robot limitation" },
  { id: "sampling.overview", subject: "sampling", label: "Signal Bench overview", cue: "sampling signal" },
  { id: "sampling.aliasing", subject: "sampling", label: "Sampling and aliasing", cue: "sampling aliasing frequency" },
  { id: "sampling.methods", subject: "sampling", label: "Sampling controls", cue: "sample rate frequency aliases" },
  { id: "positioning.overview", subject: "positioning", label: "Coastal Positioning overview", cue: "positioning station geometry" },
  { id: "positioning.offset", subject: "positioning", label: "Offset and geometry", cue: "offset geometry fix residual" },
  { id: "positioning.methods", subject: "positioning", label: "Positioning controls", cue: "least squares station geometry" },
  { id: "code-correlation.overview", subject: "code-correlation", label: "Code Correlation overview", cue: "code correlation delay" },
  { id: "code-correlation.peak", subject: "code-correlation", label: "Correlation peak", cue: "peak code delay alignment" },
  { id: "imaging-optics.overview", subject: "imaging-optics", label: "Imaging Optics overview", cue: "lens sensor image" },
  { id: "imaging-optics.lens", subject: "imaging-optics", label: "Lens and sensor", cue: "lens sensor light optics" },
  { id: "breathlens.overview", subject: "breathlens", label: "BreathLens Modulation Lab", cue: "overview precomputed modulation traces" },
  { id: "breathlens.install", subject: "breathlens", label: "Install the research preview", cue: "install public release GPL software" },
  { id: "breathlens.methods", subject: "breathlens", label: "Supported inputs", cue: "precomputed 4 Hz modulation traces" },
  { id: "breathlens.limits", subject: "breathlens", label: "Research scope", cue: "experimental prerelease limitation clinical" },
] as const;
export type GuideAnchorId = (typeof GUIDE_ANCHORS)[number]["id"];
export type GuideOptions = { subject?: string; anchor?: GuideAnchorId; depth?: GuideDepth };

export function validGuideOptions(input: unknown): input is GuideOptions {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  if (Object.keys(value).some(key => !["subject", "anchor", "depth"].includes(key))) return false;
  if (value.subject !== undefined && (typeof value.subject !== "string" || !corpus.some(g => g.id === value.subject))) return false;
  if (value.depth !== undefined && !GUIDE_DEPTHS.some(depth => depth === value.depth)) return false;
  const anchor = value.anchor === undefined ? undefined : GUIDE_ANCHORS.find(a => a.id === value.anchor);
  if (value.anchor !== undefined && !anchor) return false;
  return !anchor || value.subject === undefined || anchor.subject === value.subject;
}
