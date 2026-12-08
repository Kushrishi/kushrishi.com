import { readFileSync } from "node:fs";
import { join } from "node:path";
import type records from "@/data/registration.json";
import type { Metadata } from "next";
import { LaunchPage, MethodChain } from "@/components/LaunchPage";
import { EvidenceExplorer } from "@/components/EvidenceExplorer";
import { RegistrationExceptions, TrueMarginOverview } from "@/components/PublicationEvidence";

// Parsing the retained file preserves the source decimals in the rendered exact-value table.
const rows: typeof records = JSON.parse(readFileSync(join(process.cwd(), "data", "registration.json"), "utf8"));

const description = "Can several image registrations agree on the wrong location? Compare nine alignments with known spatial error under controlled deformations.";
const repo = "https://github.com/Kushrishi/truemargin";
export const metadata: Metadata = {
  title: "TrueMargin | Image registration error and uncertainty | Kush Rishi",
  description,
  alternates: { canonical: "/research/truemargin" },
  openGraph: { title: "TrueMargin | Image registration error and uncertainty | Kush Rishi", description, url: "/research/truemargin", type: "website" },
  twitter: { card: "summary_large_image", title: "TrueMargin | Image registration error and uncertainty | Kush Rishi", description },
};

export default function Page() {
  return (
    <LaunchPage
      project="truemargin"
      question="Can several image alignments agree about a location and still be wrong?"
      contribution="I applied known deformations to images and compared nine ways of aligning them. Because I knew where each location belonged, I could see when the alignments agreed on the wrong place."
      summary="Across ten controlled anatomies, median rank correlation with known error was 0.6841 for registration spread and 0.7203 for inverse-consistency error. The interval for their paired difference included zero. The comparison did not establish that one indicator ranked error better."
      status="Controlled studies complete · external study unfinished"
      stack="Python / SimpleITK / numerical evaluation"
      links={[
        { label: "Code", href: repo },
        { label: "MIT licence", href: `${repo}/blob/main/LICENSE` },
        { label: "Technical report", href: `${repo}/blob/main/docs/technical_report.md` },
      ]}
      cover={<><RegistrationExceptions /><EvidenceExplorer rows={rows} /></>}
      visual={<TrueMarginOverview />}
      evidenceBefore="results"
      sections={[
        {
          id: "question",
          title: "The question",
          content: <p>Image registration aligns two scans so corresponding structures can be compared. Repeating registration with different settings produces multiple alignments. Ensemble spread measures how much their displacement estimates differ locally. The question is whether larger spread identifies larger errors and whether small spread can falsely suggest a reliable alignment.</p>,
        },
        {
          id: "method",
          title: "Method",
          content: (
            <>
              <p>I built a Python/SimpleITK evaluation workflow around a fixed nine-setting registration ensemble. It compares local displacement spread with known error from synthetic deformations and three other indicators: inverse-consistency error, image residual and Jacobian deviation.</p>
              <MethodChain steps={["Align images with fixed parameter settings", "Measure displacement disagreement", "Compare with known error and baselines"]} />
              <p>The controlled study contains 30 cases across 10 anatomies and 1,500 sampled locations. Inverse-consistency error measures how far a forward alignment followed by a reverse alignment fails to return to the starting location. Image residual measures remaining image-intensity differences; Jacobian deviation describes local expansion or compression. Anatomy-level summaries avoid counting spatial samples as independent subjects.</p>
            </>
          ),
        },
        {
          id: "experiments",
          title: "Experiments",
          content: <p>The interactive plot shows measurements from the controlled deformation study. A separate study used 30 anatomies to calibrate error bounds and another 30 to evaluate them across two sources.</p>,
        },
        {
          id: "results",
          title: "Results",
          content: (
            <>
              <div className="table-scroll" role="region" aria-label="Registration-error correlations" tabIndex={0}>
              <table className="result-table">
                <caption>How well each signal ranks known error: median anatomy-level Spearman correlation</caption>
                <thead><tr><th scope="col">Signal</th><th scope="col">Correlation</th></tr></thead>
                <tbody>
                  <tr><th scope="row">Ensemble spread</th><td>0.6841</td></tr>
                  <tr><th scope="row">Inverse-consistency error</th><td>0.7203</td></tr>
                  <tr><th scope="row">Image residual</th><td>0.2851</td></tr>
                  <tr><th scope="row">Jacobian deviation</th><td>0.1689</td></tr>
                </tbody>
              </table>
              </div>
              <p>Spearman correlation measures whether larger signal values tend to accompany larger errors; it is not a percentage accuracy. All ten anatomy-level spread/error associations were positive. The median correlation confidence interval was [0.3048, 0.8284]. The paired spread-minus-ICE difference interval was [-0.0903, 0.0736], spanning zero.</p>

              <p className="original-evidence"><a href="/projects/truemargin.png">Original technical figure</a>. Calibration results below use a separate cohort.</p>
            </>
          ),
        },
        {
          id: "failures",
          title: "Failures and bounds",
          content: (
            <>
              <p>Six of 30 case-level correlations were negative. At 39 of 1,500 locations, the alignments agreed closely even though the spatial error was high.</p>
              <p>Calibration uses separate examples to set an error-bound radius. Coverage is the fraction of sampled errors within that radius; a very large radius can achieve high coverage while providing little precision. At nominal 90% coverage, the separate evaluation reached 97.73% and 99.73% mean anatomy-level coverage, with median anatomy radii of 3.93 mm and 4.36 mm. One anatomy had a 70.69 mm median radius. The 95% thresholds were infinite with fifteen calibration groups per source. Reverse-registration failures prevented the planned full-cohort calibrated baseline comparison.</p>
            </>
          ),
        },
        {
          id: "limits",
          title: "Limitations",
          content: <p>The 30 deformation cases came from ten anatomies. Repeated deformations and sampled locations are not independent patients. Calibration results varied by source, and some bounds were too wide to localize an error precisely. The technical report has not been peer reviewed.</p>,
        },
        {
          id: "reproduce",
          title: "Reproducibility",
          content: (
            <>
              <p>From a checkout with Python 3.12, check the saved calibration and evaluation records without imaging data:</p>
              <pre tabIndex={0} role="region" aria-label="Saved-result verification commands"><code>{"python scripts/verify_m6_phase_a_result.py results/m6_phase_a\npython scripts/verify_m6_phase_b_result.py results/m6_phase_b"}</code></pre>
              <p>These checks do not rerun registrations. Full experiments require the source data and documented imaging dependencies.</p>
              <p><a href={`${repo}/blob/main/docs/reproduction.md`}>Reproduction guide</a> · <a href={`${repo}/tree/main/research`}>Protocols and results</a></p>
            </>
          ),
        },
        {
          id: "next",
          title: "Study status",
          content: (
            <>
              <p>The external lung-CT study is unfinished. Early runs did not establish that registration converged or aligned the scans accurately. I have not inspected the numerical landmark results.</p>
              <p><a href={`${repo}/blob/main/docs/external_lung_validation_protocol.md`}>External protocol</a> · <a href={`${repo}/blob/main/research/STATE.md`}>Study history</a></p>
            </>
          ),
        },
      ]}
    />
  );
}
