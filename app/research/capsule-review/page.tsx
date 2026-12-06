import type { Metadata } from "next";
import Image from "next/image";

import queues from "@/public/images/capsule-review/synthetic-policy-comparison.png";
import { LaunchPage, MethodChain } from "@/components/LaunchPage";
import { WorkflowFilm } from "@/components/WorkflowFilm";
import { CapsuleEvidence } from "@/components/CapsuleEvidence";

const repo = "https://github.com/Kushrishi/capsule-review-public";
const description =
  "A local capsule-endoscopy image viewer with portable projects and a locked comparison of frame selection at fixed image budgets.";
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
      number="01"
      title="Capsule Review"
      question="Review capsule images, record annotations and save a portable project."
      summary="I built a local application for examining capsule-endoscopy image sequences. A reviewer can inspect a proposed queue, return to omitted images, add notes and bookmarks, and save the review. Separately, I tested whether model-guided frame selection improves coverage at a fixed image budget."
      status="Active software development / locked study complete"
      stack="Python / FastAPI / JavaScript / CNN evaluation"
      links={[
        { label: "Code", href: repo },
        {
          label: "Locked study",
          href: `${repo}/blob/main/research/docs/GALAR_UNSEEN_11_20_RESULTS.md`,
        },
        {
          label: "Synthetic demo instructions",
          href: `${repo}/blob/main/docs/SUPERVISOR_DEMO.md`,
        },
      ]}
      visual={
        <>
          <ol className="evidence-steps" aria-label="Released review workflow">
            <li>
              <strong>Inspect</strong>Open the 24-frame generated sequence and
              inspect a frame in context.
            </li>
            <li>
              <strong>Compare</strong>Switch selection policies and revisit an
              omitted frame.
            </li>
            <li>
              <strong>Annotate</strong>Bookmark a frame and attach a review
              note.
            </li>
            <li>
              <strong>Reopen</strong>Save the portable project and reopen its
              images and review state.
            </li>
          </ol>
        </>
      }
      sections={[
        {
          id: "contribution",
          title: "Review workflow",
          content: (
            <>
              <p>
                I built a local research viewer with sequence navigation, human
                notes, bookmarks and intervals, imported model scores,
                deterministic review queues and verifiable evidence exports.
                Unselected images remain accessible; model scores stay separate
                from human findings.
              </p>
              <figure className="workflow-film" id="workflow-film">
                <WorkflowFilm />
                <figcaption id="workflow-caption">
                  A recorded session with 24 generated frames. I compare six-frame
                  queues, bookmark frame 8 and save a note. I then open the ZIP in
                  a second, empty workspace and return to the same frame, note and
                  queue. <a href="/precision/capsule-workflow.mp4" download>Download the recording</a> · <a href="https://github.com/Kushrishi/capsule-review-public/commit/27f7321beb5322a8ef1b28f22d76dc6f5c8d488c">Recorded source (v0.2.0)</a>
                </figcaption>
              </figure>
              <p>
                Portable projects preserve the images, their identities and the
                review state so a project can be saved, closed and reopened
                elsewhere. Generated browser checks verify restored state and
                image-byte hashes. Current packages are limited to 25,000 images
                and 512 MiB; whole-examination capacity is still being
                qualified.
              </p>
              <p>
                <a href={`${repo}/tree/main/src/capsule_review`}>
                  Viewer and selection code
                </a>{" "}
                · <a href={`${repo}/pull/115`}>Portable-project verification</a>{" "}
                · <a href={`${repo}/tree/main/tests`}>Tests</a>
              </p>
              <figure className="project-figure">
                <a
                  href="/images/capsule-review/synthetic-policy-comparison.png"
                  aria-label="Open the synthetic frame-selection comparison at full size"
                >
                  <Image
                    unoptimized
                    src={queues}
                    alt="Synthetic demonstration comparing frame-selection policies at the same six-image review budget."
                    sizes="(max-width: 960px) 100vw, 800px"
                    style={{ width: "100%", height: "auto" }}
                  />
                </a>
                <figcaption>
                  Frame-selection policies using deterministic generated scores
                  on the synthetic sequence. These software examples are
                  separate from the Galar research results. Select the image for
                  full size.
                </figcaption>
              </figure>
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
                    "python3 -m venv .venv\n. .venv/bin/activate\npython -m pip install -e .\ncapsule-review serve"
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
                To check selected saved public aggregates without medical images
                or model training, run{" "}
                <code>python scripts/project_status.py</code>. See the{" "}
                <a href={`${repo}/blob/main/docs/VERIFICATION.md`}>
                  verification guide
                </a>{" "}
                for software tests and reproduction boundaries. Full
                medical-image experiments require private inputs; they cannot be
                reproduced from the public aggregate alone.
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
                distinct blood-positive sequences? A swallowed camera records
                images of the digestive tract. Selecting many positive frames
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
              <CapsuleEvidence />
              <p>
                The Galar 11–20 study used 163,161 source-verified images from
                ten examinations, including 1,742 blood-positive annotated
                images in 154 contiguous annotation runs. Six examinations
                contained positive runs; recall is undefined for the other four.
              </p>
              <MethodChain
                steps={[
                  "Verify original images and chronology",
                  "Select the same exact K frames per policy",
                  "Measure frame retrieval and distinct-run coverage",
                ]}
              />
              <p>
                A fixed selected-image budget means selecting the same number of
                images under each policy. It does not measure clinician reading
                time. Uniform sampling chooses evenly spaced images;
                score-per-bin chooses the highest-scoring image within each
                chronological segment. The compact convolutional neural network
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
                tied. The 25% secondary comparison was +9.51 points, with
                substantial variation between examinations; it does not reverse
                the negative primary result.
              </p>
              <p>
                <a
                  href={`${repo}/blob/main/research/docs/GALAR_UNSEEN_11_20_EVALUATION_LOCK.json`}
                >
                  Frozen evaluation contract
                </a>{" "}
                ·{" "}
                <a
                  href={`${repo}/blob/main/research/experiments/galar-unseen-11-20-20261104/aggregate.json`}
                >
                  Preserved public aggregate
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
              This is a retrospective annotation-coverage study, not clinical
              validation. Examination IDs have not been verified as unique
              patients, and the sampled annotations are not complete video-event
              ground truth. No clinician reading-time savings or lesion
              sensitivity were measured. The evaluated 11–20 examinations are
              already inspected. The authors’ reserved 61–80 labels have not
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
                Current software work measures resource use and checks the
                complete save-and-reopen workflow on larger generated
                examinations. Independent first use of the review workflow
                remains to be evaluated.
              </p>
              <p>
                Later model studies did not establish reliable cross-examination
                improvement. Further comparison depends on qualified expert
                interpretation of short events and ambiguous labels. A private
                blinded pilot is prepared but has not been reviewed or
                distributed.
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
