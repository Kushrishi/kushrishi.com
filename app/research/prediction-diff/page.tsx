import type { Metadata } from "next";
import { PredictionExhibit } from "@/components/PredictionExhibit";
import { LaunchPage, MethodChain } from "@/components/LaunchPage";
import { RegressionVisual, ReleaseInvestigationVisual } from "@/components/ProjectVisual";

const repo = "https://github.com/Kushrishi/model-regression-forensics";
const sampleReport = "/examples/mrf/report.html";
const sampleSource = `${repo}/blob/b2154ab00c677535679783c847542108996fe6c0/docs/deployment-comparison.md`;
const description = "Compare two classifiers on 1,969 Banking77 cases. Eight predictions changed while overall accuracy stayed the same, and the test set was too small to confirm any per-intent limit.";
export const metadata: Metadata = {
  title: "Prediction Diff | Kush Rishi",
  description,
  alternates: { canonical: "/research/prediction-diff" },
  openGraph: { title: "Prediction Diff | Kush Rishi", description, url: "/research/prediction-diff", type: "website" },
  twitter: { card: "summary_large_image", title: "Prediction Diff | Kush Rishi", description },
};

export default function Page() {
  return (
    <LaunchPage
      project="mrf"
      question="Which mistakes disappeared, and which took their place?"
      contribution="A banking classifier can keep the same accuracy and start giving the wrong answer to a different customer. I built a report that puts each message beside the old and new predictions so you can see which decisions changed."
      summary="Both releases got 1,734 of 1,969 Banking77 cases right. Three corrections offset three new errors, and two other cases changed from one wrong label to another. The release passed every limit on observed accuracy, yet simultaneous confidence intervals could confirm only the all-case limit: none of the 77 per-intent limits can be shown met with 7 to 37 cases each."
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
              <p>Open the report and choose “Correct → incorrect” to filter the eight changed cases. Read the three messages alongside the two predictions, then export their case IDs. The candidate passes the example’s release policy despite those errors, and the report’s statistical evidence shows how little that pass proves for each intent.</p>
              <p><a href={sampleReport}>Open sample report</a> · <a href={sampleReport} download="mrf-release-comparison.html">Download report (HTML)</a> · <a href={sampleSource}>Reproduce from source</a></p>
              <p>The downloaded HTML works offline with saved predictions. It uploads no data and runs no model. The accompanying source record identifies the files used to build it.</p>
              <p>Banking77 text: PolyAI, Casanueva et al. (2020), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Original MRF software: MIT. See the <a href="/examples/mrf/provenance.json">source and fixture identities</a> and <a href="/examples/mrf/README.md">reproduction notes</a>.</p>
            </>
          ),
        },
        {
          id: "question",
          title: "The question",
          content: <p>Finding a changed label is straightforward when you have both releases. Finding its cause is harder. I tested whether a ranking could recover a training change I had deliberately introduced in two separate benchmarks.</p>,
        },
        {
          id: "engineering",
          title: "Release comparison software",
          content: (
            <>
              <p>I wrote the importer that matches case IDs across releases and checks the result against a policy for each group of cases. Each limit is checked twice: on the observed accuracy, and against simultaneous confidence intervals (Tango score intervals with a Bonferroni correction) that say whether the cases show the limit met, show it violated, or cannot tell. The report adds the negative flip rate with an exact Clopper–Pearson interval, an exact McNemar test and backward-compatibility scores. It produces the offline report and can compare proposed repairs when supplied. The Banking77 example includes no repair.</p>
              <p>With <code>--fail-on policy</code>, <code>violation</code> or <code>unproven</code>, the same command becomes a CI gate that exits with status 1. Overall scores and flip counts alone cannot say whether a test set is large enough to support a release decision.</p>
              <pre tabIndex={0} role="region" aria-label="Saved-prediction import commands"><code>{"python -m pip install .\nmrf-import examples/deployment_comparison/policy.json examples/deployment_comparison/predictions.csv deployment-investigation"}</code></pre>
              <p>From a checkout with Python 3.12 or later, choose a new output directory and open its <code>index.html</code>. The repository and package still use the name Model Regression Forensics.</p>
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
          content: <p>The two constructed benchmarks do not establish how often a ranking would identify the cause of a production failure. A policy threshold is an engineering decision; the intervals only say whether the cases can support it. Bonferroni intervals are conservative when there are many limits. The study has not been peer reviewed.</p>,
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
          content: <p>I maintain the comparison tool. The two-benchmark study is complete. I have not evaluated the tool with independent users.</p>,
        },
      ]}
    />
  );
}
