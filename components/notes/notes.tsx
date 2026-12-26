import Link from "next/link";
import type { ReactNode } from "react";
import type { WorkId } from "@/lib/work";
import { facts } from "@/components/explainer/facts";

// Short technical notes. Every number here is already published on the
// project page it links to; a note explains a result, it never adds one.
export type Note = {
  slug: string;
  title: string;
  published: string; // ISO date
  description: string;
  project: WorkId;
  /** Left out for an interactive essay: its note page renders it, so that
   * pages that only list notes do not load its figures' scripts. */
  body?: ReactNode;
  /** Interactive essays get room for wide figures. */
  interactive?: boolean;
};

export const notes: Note[] = [
  {
    slug: "how-far-to-trust-an-alignment",
    title: "How far to trust an alignment",
    published: "2026-12-14",
    description: `Software that lines up two scans always returns an answer. An interactive look, on ${facts.landmarks.toLocaleString("en-US")} marked points in ${facts.pairs} pairs of lung CT scans, at where it goes wrong and whether disagreement between nine runs shows where.`,
    project: "truemargin",
    interactive: true,
  },
  {
    slug: "agreement-is-not-accuracy",
    title: "When nine alignments agree and are still wrong",
    published: "2026-12-14",
    description: "Agreement between image registrations is a useful warning sign, not a guarantee. In a controlled study, 39 of 1,500 locations agreed closely and still had a large error.",
    project: "truemargin",
    body: (
      <>
        <p>Image registration lines up two scans so the same structure sits at the same coordinates. A common way to judge a registration without ground truth is to run it several times with different settings and see whether the answers agree. If nine alignments put a point in the same place, it is tempting to trust that place.</p>
        <p>TrueMargin tests that idea where the answer is known. I moved points in an image by a known amount, ran a fixed nine-setting registration ensemble, and compared the local disagreement between settings (the spread) with the true error.</p>
        <h2>Agreement helps, on average</h2>
        <p>Across ten anatomies, larger spread did tend to go with larger error. The median correlation within an anatomy (Spearman, where 1 is a perfect ranking) was 0.68, and it was positive in all ten. A second warning sign, inverse consistency (align forward, align back, and see how far you land from the start), reached 0.72. Image residual and Jacobian deviation ranked error much less well, at 0.29 and 0.17.</p>
        <p>The 95% interval for the paired difference between spread and inverse consistency ran from −0.09 to 0.07. It spans zero, so this study cannot say which of the two is better.</p>
        <h2>Agreement is not accuracy</h2>
        <p>At 39 of 1,500 sampled locations, the nine alignments agreed closely and the spatial error was still large. Six of the 30 case-level correlations were negative. A reviewer who trusted agreement alone would have been confidently wrong at those points.</p>
        <p>Error bounds have the same weakness from the other side. Calibrated on separate anatomies at nominal 90% coverage, they covered 97.7% of sampled errors in Prostate-3T and 99.7% in Prostate-Diagnosis, with median radii of 3.9 mm and 4.4 mm. But one anatomy had a median radius of 70.7 mm, too wide to guide a decision.</p>
        <h2>Ten anatomies, not 1,500 points</h2>
        <p>Each anatomy appears in three deformation cases, and each case contributes many sampled points. Treating 1,500 points or 30 cases as independent would make the evidence look far stronger than ten anatomies can support. That is why every summary above is computed per anatomy first.</p>
        <h2>What this does not show</h2>
        <p>These are controlled deformations, not real patient motion, and the technical report has not been peer reviewed. Later tests on real lung CT landmarks found that the link depends on the registration: a median within-case correlation of 0.32 with a coarse registration and 0.61 with a stronger, published one, again with no clear difference from the round-trip check. With a pretrained AI registration it reached 0.66 and did beat the round-trip check (<Link href="/notes/how-far-to-trust-an-alignment">the interactive note</Link> covers why that may be). When you use agreement as a check, also look at the places where everything agrees, and inspect them rather than skip them.</p>
      </>
    ),
  },
  {
    slug: "frames-are-not-findings",
    title: "Picking images by score did not beat spacing them evenly",
    published: "2026-12-14",
    description: "At a 10% image budget, picking by model score reached 49.4% of bleeding runs in capsule endoscopy and evenly spaced picks reached 50.6%. Why the unit you count changes the question.",
    project: "capsule",
    body: (
      <>
        <p>A capsule endoscope is a swallowed camera that takes thousands of images on its way through the gut. A reader cannot look at all of them closely, so a natural idea is a shorter queue: let a model score every image and show the reader the highest-scoring ones first.</p>
        <p>I built Capsule Review, a local viewer for marking frames worth revisiting, and used it to ask a narrow question: if the queue only has room for 10% of an examination’s images, how much does it miss?</p>
        <h2>Count findings, not frames</h2>
        <p>A score-ranked queue can fill up with many near-identical positive frames from one bleeding sequence and still miss a second sequence entirely. Counting positive frames rewards that. So the study counts annotation runs instead: sequences of consecutive blood-positive labels at the dataset’s sampled intervals. Run recall is the fraction of those runs that at least one selected image reaches. A run is not a confirmed lesion, but it is closer to what a reader needs to find.</p>
        <h2>The result</h2>
        <p>Each policy picked the same number of images. Score-per-bin took the highest-scoring image from each chronological segment, using a compact CNN fixed before the evaluation was inspected. Uniform sampling took evenly spaced images. At the prespecified budget of 10% of each examination’s images, score-per-bin reached 49.4% of the bleeding runs on average and uniform sampling reached 50.6%. Each of the six examinations with positive runs counted equally.</p>
        <p>The paired difference was −1.27 percentage points, with a 95% interval from −11.5 to +9.0. Two examinations improved, two declined and two tied. Six examinations cannot separate the two policies, and that is not evidence that they perform the same. At a 25% budget, a secondary comparison favoured the score by 9.51 points, with large variation between examinations.</p>
        <p>At the budget chosen in advance, counted by runs rather than frames, this score showed no advantage. That does not mean the model failed, or that even spacing is better.</p>
        <h2>Update, 15 December 2026</h2>
        <p>The study did not report how well its detector ranked single images, so the flat result could come from the detector or from the rule. A stronger detector (an ImageNet-pretrained ConvNeXt-Tiny fitted on other Galar examinations), used with the same rule on the same examinations, reached 66.5% of bleeding runs against 50.6% for even spacing. That suggests the detector was a limit. It is not a test: these examinations had already been inspected, only six have bleeding runs, three of them tied, and the one-sided p is 0.125. The result above stands.</p>
        <p>The locked test then ran on examinations 61 to 80, which the dataset authors reserve for testing, with a new detector aimed at short bleeding runs and the plan fixed first. Six of the twenty had bleeding runs. Picking by score reached 77.2% of them and even spacing 67.3%: better in four examinations, tied in two and worse in none. The plan required a one-sided p below 0.05. With two ties the smallest p the test could give is 0.0625, and that is what it gave, so model picks are not shown to beat even spacing (<a href="https://github.com/Kushrishi/capsule-review-public/blob/main/research/docs/GALAR_61_80_SHORT_EVENT_RESULTS.md">result</a>).</p>
        <h2>What this does not show</h2>
        <p>The labels show which runs entered the queue, not whether a human reader would have noticed them. Whether a reader benefits from either queue is untested. The study is small, and later work tested training diversity and short-event ranking on excluded examinations.</p>
        <p>Before comparing two selection methods, decide what counts as a miss. Here, counting runs instead of frames changed the question from how many positive frames were kept to how many bleeding sequences a reader would see at all.</p>
      </>
    ),
  },
];

export const notesByDate = [...notes].sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));

export function formatNoteDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
