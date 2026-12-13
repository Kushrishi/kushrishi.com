import type { Metadata } from "next";
import { QueueComparison } from "@/components/QueueComparison";

import { LaunchPage, MethodChain } from "@/components/LaunchPage";
import { WorkflowFilm } from "@/components/WorkflowFilm";
import { CapsuleEvidence } from "@/components/CapsuleEvidence";

const repo = "https://github.com/Kushrishi/capsule-review-public";
const description =
  "Follow a bookmarked frame between two workspaces. Then compare how many blood-positive sequences two image queues reached at the same review budget.";
export const metadata: Metadata = {
  title: "Capsule Review | Kush Rishi",
  description,
  alternates: { canonical: "/research/capsule-review" },
  openGraph: {
    title: "Capsule Review | Kush Rishi",
    description,
    url: "/research/capsule-review",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Capsule Review | Kush Rishi",
    description,
  },
};

export default function Page() {
  return (
    <LaunchPage
      project="capsule"
      question="Which blood-positive sequences make it into a shorter queue?"
      contribution="A swallowed camera takes thousands of images on its way through the gut. I built a viewer for marking frames worth revisiting, then tested how much a shorter queue could miss."
      summary="With room for 10% of each examination’s images, picking by score reached 49.35% of the blood-positive runs on average. Evenly spaced picks reached 50.62%. With only six examinations, the two can’t be told apart. Each of the six examinations with positive runs counted equally. The labels show what entered the queue. Whether a reader benefits remains untested."
      status="Local viewer · ten-examination study"
      stack="Python / FastAPI / JavaScript / CNN evaluation"
      links={[
        { label: "Code", href: repo },
        {
          label: "Study results",
          href: `${repo}/blob/main/research/docs/GALAR_UNSEEN_11_20_RESULTS.md`,
        },
        {
          label: "Synthetic demo instructions",
          href: `${repo}/blob/main/docs/SUPERVISOR_DEMO.md`,
        },
      ]}
      cover={<WorkflowFilm />}
      visual={<CapsuleEvidence />}
      sections={[
        {
          id: "contribution",
          title: "Review workflow",
          content: (
            <>
              <p>
                Follow frame 8 in the recording. The reviewer bookmarks it, adds a note and opens the saved project in a second workspace. At any point you can step outside the queue, mark an interval or return to a bookmark. The viewer stores your findings separately from imported scores.
              </p>
              <p><a href="#workflow-film">Explore the recorded workflow</a> · <a href="https://github.com/Kushrishi/capsule-review-public/commit/27f7321beb5322a8ef1b28f22d76dc6f5c8d488c">Recorded source (v0.2.0)</a>.</p>
              <p>
                The project archive carries the images with the review. In browser tests, the second workspace restored the saved review and every generated image matched the original byte for byte. The default archive supports up to 512 MiB.
                The opt-in version 2 supports up to 768 MiB and requires a
                compatible reader. Both allow up to 25,000 imported images.
                These are format limits, not a claim of whole-examination capacity.
              </p>
              <p>
                <a href={`${repo}/tree/main/src/capsule_review`}>
                  Viewer and selection code
                </a>{" "}
                · <a href={`${repo}/pull/134`}>Portable-project verification</a>{" "}
                · <a href={`${repo}/tree/main/tests`}>Tests</a>
              </p>
              <QueueComparison />
            </>
          ),
        },
        {
          id: "reproduce",
          title: "Try the software",
          content: (
            <>
              <p>
                The local demonstration contains 24 synthetic images and
                generated, non-AI scores. With Python 3.11 or later, from a
                checkout of the repository:
              </p>
              <pre
                tabIndex={0}
                role="region"
                aria-label="Synthetic demo setup commands"
              >
                <code>
                  {
                    "python3 -m venv .venv\n. .venv/bin/activate\npython -m pip install -e .\ncapsule-review --data-dir ./demo-workspace serve"
                  }
                </code>
              </pre>
              <p>
                Open <code>http://127.0.0.1:8765</code> and choose{" "}
                <strong>Open test sequence</strong>. The{" "}
                <a href={`${repo}/blob/main/docs/SUPERVISOR_DEMO.md`}>
                  walkthrough
                </a>{" "}
                includes Windows setup, queue comparison and evidence export.
              </p>
              <p>
                To check the published summary results without medical images
                or model training, run{" "}
                <code>python scripts/project_status.py</code>. See the{" "}
                <a href={`${repo}/blob/main/docs/VERIFICATION.md`}>
                  verification guide
                </a>{" "}
                for the software tests. Repeating the full experiment requires
                the research images and inputs.
              </p>
              <p>
                The repository contains no medical images, individual
                predictions or trained pathology weights. Source is publicly
                visible without an explicit software licence.
              </p>
            </>
          ),
        },
        {
          id: "question",
          title: "Research question",
          content: (
            <>
              <p>
                Can selecting fewer capsule-endoscopy images still capture
                distinct blood-positive sequences? Selecting many positive frames
                from one sequence can still miss other positive sequences.
              </p>
              <p>
                Here, an annotation run is a sequence of consecutive
                blood-positive labels at the dataset’s sampled image intervals;
                it is not a confirmed lesion. Run recall measures the fraction
                of those sequences reached by at least one selected image.
              </p>
              <p>
                I trained and evaluated a compact CNN, verified original images,
                compared fixed-budget selection policies and checked the
                numerical results with a separate replay. Later studies tested
                training diversity and short-event ranking across excluded
                examinations.
              </p>
            </>
          ),
        },
        {
          id: "method",
          title: "Selection study",
          content: (
            <>

              <p>
                The Galar 11–20 study used 163,161 source-verified images from
                ten examinations, including 1,742 blood-positive annotated
                images in 154 contiguous annotation runs. Six examinations
                contained positive runs; recall is undefined for the other four.
              </p>
              <MethodChain
                steps={[
                  "Verify original images and chronology",
                  "Select the same number of frames with each policy",
                  "Measure frame retrieval and distinct-run coverage",
                ]}
              />
              <p>
                Each policy selects the same number of images. Uniform sampling
                chooses evenly spaced images. Score-per-bin selects the
                highest-scoring image in each chronological segment. The compact convolutional neural network
                (CNN) and four deterministic policies were fixed before the
                corrected evaluation outcomes were inspected. Policies included
                uniform midpoint sampling, unrestricted highest-score ranking,
                score per chronological bin and score with temporal spacing. The
                prespecified primary compared score-per-bin with uniform
                selection at 10% of each examination’s annotated frames.
              </p>
              <p>
                At the primary 10% budget, mean annotation-run recall was 49.35%
                for score-per-bin selection and 50.62% for uniform sampling. The
                paired difference was −1.27 percentage points across the six
                positive-run examinations: two improved, two declined and two
                tied. The paired 95% interval runs from −11.5 to +9.0 points, so
                six examinations cannot separate the two policies; this is not
                evidence that they perform the same. The 25% secondary comparison
                was +9.51 points, with substantial variation between examinations.
              </p>
              <p>
                <a
                  href={`${repo}/blob/main/research/docs/GALAR_UNSEEN_11_20_EVALUATION_LOCK.json`}
                >
                  Analysis plan, fixed before testing
                </a>{" "}
                ·{" "}
                <a
                  href={`${repo}/blob/main/research/experiments/galar-unseen-11-20-20261104/aggregate.json`}
                >
                  Published summary data
                </a>
              </p>
            </>
          ),
        },
        {
          id: "frames-and-runs",
          title: "Frames are not runs",
          content: (
            <>
              <p>
                A policy can retrieve many positive frames from relatively few
                runs. The highest-score policy illustrates this failure at the
                same 10% budget:
              </p>
              <div
                className="table-scroll"
                role="region"
                aria-label="Frame and annotation-run counts"
                tabIndex={0}
              >
                <table className="result-table">
                  <caption>
                    Pooled counts, separate from the mean-examination primary
                    endpoint
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Policy</th>
                      <th scope="col">Positive frames</th>
                      <th scope="col">Runs reached</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Highest score</th>
                      <td>305</td>
                      <td>28 / 154</td>
                    </tr>
                    <tr>
                      <th scope="row">Uniform</th>
                      <td>170</td>
                      <td>63 / 154</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>
                Pooled run counts give more weight to examinations with more
                runs. The primary result instead gives each positive-run
                examination equal weight.
              </p>
            </>
          ),
        },
        {
          id: "limits",
          title: "Limitations",
          content: (
            <p>
              The study measured coverage of existing annotations. Examination
              IDs do not establish how many unique patients were represented,
              and the annotations do not identify every event in the videos.
              The study did not measure reading time or lesion sensitivity.
              I have not tested the review workflow with new users. The results
              from examinations 11–20 are now known. The authors’ reserved
              61–80 labels have not
              been interpreted or used for model development or evaluation. An
              earlier archive integrity check decompressed their CSV bytes; the
              access and correction are{" "}
              <a
                href={`${repo}/blob/main/research/docs/GALAR_RUN_COVERAGE_RESULTS.md#technical-integrity-check-correction-disclosed`}
              >
                disclosed in the source-run audit
              </a>
              .
            </p>
          ),
        },
        {
          id: "next",
          title: "Current development and research",
          content: (
            <>
              <p>
                I’m measuring resource use when saving and reopening larger
                generated examinations.
              </p>
              <p>
                Later model studies did not show reliable improvement across
                examinations. Short events and ambiguous labels still need
                expert interpretation. A blinded expert review has not yet taken place.
              </p>
              <p>
                <a href={`${repo}/blob/main/docs/PROJECT_STATUS.md`}>
                  Current status
                </a>{" "}
                ·{" "}
                <a
                  href={`${repo}/blob/main/docs/RESEARCH_COLLABORATION_BRIEF.md`}
                >
                  Scientific synthesis
                </a>{" "}
                ·{" "}
                <a
                  href={`${repo}/blob/main/research/docs/FROZEN_REPRESENTATION_SHORT_EVENT_RESULTS_20261109.md`}
                >
                  Later representation study
                </a>
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
