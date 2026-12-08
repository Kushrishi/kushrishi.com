import type { Metadata } from "next";
import { PredictionExhibit } from "@/components/PredictionExhibit";
import { LaunchPage, MethodChain } from "@/components/LaunchPage";
import { RegressionVisual, ReleaseInvestigationVisual } from "@/components/ProjectVisual";

const repo = "https://github.com/Kushrishi/model-regression-forensics";
const sampleReport = "/examples/mrf/report.html";
const sampleSource = `${repo}/blob/8d72cc3afd07e93d5e3fb6906900c5b1b26078de/docs/deployment-comparison.md`;
const description = "Compare classifier releases and inspect changed predictions, with a separate completed localization study.";
export const metadata: Metadata = {
  title: "Prediction Diff | Kush Rishi",
  description,
  alternates: { canonical: "/research/model-regression-forensics" },
  openGraph: { title: "Prediction Diff | Kush Rishi", description, url: "/research/model-regression-forensics", type: "website" },
  twitter: { card: "summary_large_image", title: "Prediction Diff | Kush Rishi", description },
};

export default function Page() {
  return (
    <LaunchPage
      project="mrf"
      question="What changed between two classifier releases?"
      contribution="I built a comparison tool that traces a release decision back to the individual predictions that changed."
      summary="The local report reconciles two classifier releases against the same expected labels. Across 1,969 Banking77 cases, three corrections offset three new errors. Two more cases moved between incorrect labels. The saved predictions show which decisions changed. They cannot establish the cause. The repository and historical records use the name Model Regression Forensics."
      status="Maintenance · comparison tool and completed study"
      stack="Python / release policies / local HTML reports"
      links={[
        { label: "Open sample report", href: sampleReport },
        { label: "Code", href: repo },
        { label: "MIT licence", href: `${repo}/blob/main/LICENSE` },
        { label: "Technical report", href: `${repo}/blob/main/research/M4_TECHNICAL_REPORT.md` },
        { label: "Run the example", href: `${repo}/blob/main/docs/deployment-comparison.md` },
      ]}
      cover={<PredictionExhibit />}
      visual={<ReleaseInvestigationVisual />}
      evidenceBefore="engineering"
      sections={[
        {
          id: "sample",
          title: "Try the comparison",
          content: (
            <>
              <p>Open the working report for 1,969 cases with saved baseline and candidate predictions. Start with the eight changed cases, filter to the three new errors, inspect the messages and export the visible case IDs. The candidate still passes its declared policy.</p>
              <p><a href={sampleReport}>Open sample report</a> · <a href={sampleReport} download="mrf-release-comparison.html">Download report (HTML)</a> · <a href={sampleSource}>Reproduce from source</a></p>
              <p>This public saved-prediction snapshot runs locally in your browser. The downloaded HTML also works offline. No model is run and no data is uploaded. Source integrity was checked when the report was generated; the snapshot does not continuously verify its source files. Repairs are unevaluated in this example.</p>
              <p>Banking77 text: PolyAI, Casanueva et al. (2020), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Original MRF software: MIT. See the <a href="/examples/mrf/provenance.json">source and fixture identities</a> and <a href="/examples/mrf/README.md">reproduction notes</a>.</p>
            </>
          ),
        },
        {
          id: "question",
          title: "The question",
          content: <p>The application compares saved predictions and checks declared release requirements. A separate research study asks whether a diagnostic ranking can identify the training change responsible for a regression. A successful repair does not necessarily identify a unique cause.</p>,
        },
        {
          id: "engineering",
          title: "Release comparison software",
          content: (
            <>
              <p>I implemented the prediction importer, identity checks, slice-policy comparison, supplied-repair assessment and local HTML report. The retained example contains 1,969 cases: eight labels change, including three new errors and three corrections, while the candidate still passes its declared policy. Repairs are unevaluated in this example.</p>
              <pre tabIndex={0} role="region" aria-label="Saved-prediction import commands"><code>{"python -m pip install .\nmrf-import examples/deployment_comparison/policy.json examples/deployment_comparison/predictions.csv deployment-investigation"}</code></pre>
              <p>From a checkout with Python 3.12 or later, use a new output directory and open its <code>index.html</code>. The example needs no model training or report server.</p>
              <p><a href={`${repo}/blob/main/docs/deployment-comparison.md`}>Walkthrough</a> · <a href={`${repo}/blob/main/docs/architecture.md`}>Architecture</a></p>
            </>
          ),
        },
        {
          id: "method",
          title: "Study design",
          content: (
            <>
              <p>The study deliberately changed training labels in a banking-intent classification dataset (Banking77), so the responsible change was known for scoring. These are constructed tests, not observed production failures. Two benchmarks contain five matched label-swap candidates each. A third-party DistilBERT classifier was trained across three paired trajectories per benchmark. Rankings were finalized before truth scoring.</p>
              <MethodChain steps={["Construct candidate changes and paired model releases", "Rank candidates without planted truth", "Finalize rankings and evaluate"]} />
              <p>The comparison includes random ranking, shared target labels, word overlap (lexical Jaccard), and two gradient-based methods for ranking influential training examples: Grad-Dot at the final checkpoint and TracIn across seven checkpoints. Repeated training trajectories are not additional independent benchmarks.</p>
            </>
          ),
        },
        {
          id: "results",
          title: "Research results",
          content: (
            <>
              <p>Label overlap and lexical similarity ranked the planted change first in both benchmarks. Grad-Dot and TracIn ranked it first in one and fifth in the other. The random reference ranked it third in each.</p>
              <p>In these two benchmarks, model-based diagnostics did not improve on the label-overlap baseline at rank one. Known target labels and disjoint candidate pairs provide a semantic shortcut for the simple baseline.</p>
              <RegressionVisual />
            </>
          ),
        },
        {
          id: "failures",
          title: "Ambiguous repairs",
          content: <p>A separate deterministic example restores identical predictions in two ways: correcting feature order or reversing model weights. The report returns <code>ambiguous_repairs</code> and leaves the historical cause <code>not_identified</code>. Passing a policy is not proof of a unique cause.</p>,
        },
        {
          id: "limits",
          title: "Limitations",
          content: <p>Two constructed settings are a narrow basis for inference. The project does not establish general causal identification, superiority to attribution methods, statistical significance from policy thresholds, or independent-user benefit. No peer-reviewed publication is claimed.</p>,
        },
        {
          id: "experiments",
          title: "Experiment history",
          content: <p>Earlier unsuccessful tasks, confounds and competing repairs remain in the <a href={`${repo}/blob/main/research/EXPERIMENT_HISTORY.md`}>experimental history</a>.</p>,
        },
        {
          id: "reproduce",
          title: "Reproducibility",
          content: (
            <>
              <pre tabIndex={0} role="region" aria-label="Development verification commands"><code>{"uv sync --extra dev\nuv run ruff check .\nuv run ruff format --check .\nuv run pytest"}</code></pre>
              <p><a href={`${repo}/blob/main/research/REPRODUCE_M4.md`}>Saved-result replay</a> checks aggregation and truth scoring without retraining. It does not regenerate original checkpoints or scores. Optional research dependencies are documented separately.</p>
            </>
          ),
        },
        {
          id: "next",
          title: "Current scope",
          content: <p>The comparison tool is in maintenance and the research study is complete. Its usefulness to independent users has not been evaluated.</p>,
        },
      ]}
    />
  );
}
