import { ProjectPage, Shot, projectMetadata } from "@/components/ProjectPage";

const repo = "https://github.com/Kushrishi/prediction-diff";
export const metadata = projectMetadata("mrf");

export default function Page() {
  return (
    <ProjectPage
      id="mrf"
      languages={["Python", "HTML"]}
      links={[
        { label: "Vendor updates", href: `${repo}/blob/main/docs/vendor-updates-medical.md` },
        { label: "Skin-lesion study", href: `${repo}/blob/main/docs/medical-device-update.md` },
        { label: "Walkthrough", href: `${repo}/blob/main/docs/deployment-comparison.md` },
        { label: "Technical report", href: `${repo}/blob/main/research/M4_TECHNICAL_REPORT.md` },
      ]}
      cite="Rishi, K. (2026). Prediction Diff: case-by-case comparison of classifier releases (Version 0.0.1) [Software]. https://github.com/Kushrishi/prediction-diff"
      sections={[
        {
          id: "problem",
          title: "The problem",
          body: (
            <>
              <p>Teams usually decide whether a new version of a model is safe to ship by checking one number: accuracy. But two versions can have exactly the same accuracy and still answer different people differently. Some answers get fixed, others break, and the score hides both.</p>
              <p>This matters wherever a model sorts cases, from customer messages to medical images. A patient who was correctly flagged by the old version and missed by the new one is not helped by an unchanged average.</p>
            </>
          ),
        },
        {
          id: "built",
          title: "What I built",
          body: (
            <>
              <p>Prediction Diff takes the saved answers from two versions of a classifier and lists every case that changed, sorted into fixed, newly wrong, or switched from one wrong answer to another. It then checks the limits a team sets for each group of cases, for example “no intent may lose more than 5 points”, and says whether the test data are big enough to show each limit was met.</p>
              <p>It is not limited to classifiers. Anything with a pass or fail per case works the same way: a search query that does or does not find the right document, a chatbot answer a grader accepted or not, a test that passed or failed.</p>
              <p>It writes a single HTML report that opens offline, and it can stop a release in a CI pipeline. It never loads or runs a model.</p>
              <p>Given details about each case, it also searches every group those details define, such as “messages with a number in them”, for ones where the new version got worse. Searching many groups finds some that look worse by chance, so it uses an exact test with a correction that keeps the chance of any false alarm at 5%. In 1,000 simulated updates on real Banking77 messages where nothing truly got worse, a simple “accuracy fell by 5 points” rule flagged about 10 groups every time; this search flagged one in 1.4% of runs.</p>
              <Shot src="/projects/prediction-diff-cases.webp" width={2784} height={1280}
                alt="The Prediction Diff report listing changed cases, with each customer message beside the expected, old and new labels."
                caption="The report puts each changed message beside the expected answer and both versions’ answers." />
            </>
          ),
        },
        {
          id: "found",
          title: "What I found",
          body: (
            <>
              <p>Under plans fixed before any answer was downloaded, I compared five vendor updates to language models using HELM’s published answers. On 1,011 medical MMLU questions, Google’s Gemini 1.5 Flash update clearly broke a 1-point limit: accuracy fell from 82.9% to 73.2% (95% interval −12.4 to −7.1 points). On 1,000 MedQA questions the same update cost 1.2 points, but 226 answers changed underneath and 88 right answers became wrong. Six stored reruns with no update changed none of 6,000 answers.</p>
              <p>Against three gates teams already use (NVIDIA NeMo Evaluator, rift-eval and an MLflow-style accuracy threshold), the ranking depended on the test: first of four, narrowly, on fresh simulated releases; last of four on HELM medical half-samples; second of four on 47 MMLU subjects; and first of four, narrowly, on HELM Lite, where only 2 of 600 checks were harmful.</p>
              <p>Small groups were the common lesson. A compressed banking classifier got the same 1,734 of 1,969 messages right as the original, yet with 7 to 37 questions per intent none of the 77 per-intent limits could be confirmed. A retrained skin-lesion demonstration model kept melanoma accuracy at 48.8% while 27 of 123 melanoma answers changed and a 13-point drop could not be ruled out.</p>
              <p>When searching for groups that got worse that nobody listed, it ranked first in all four settings among the methods that stay quiet when nothing got worse.</p>
              <p>Each result, with its interval, limits and evidence, is under <a href="#trust">Each result and its evidence</a>. The full account, test by test, is under <a href="#all-tests">Every test, in order</a>.</p>
            </>
          ),
        },
        {
          id: "limits",
          title: "What it does not show",
          body: (
            <ul>
              <li>The tool shows which answers changed, not why. A separate study, using two constructed benchmarks, found that simple label overlap pointed to a planted training change as well as or better than gradient-based methods. Two benchmarks are too few to generalize from.</li>
              <li>The limits are engineering choices. The statistics only say whether the test data can support them.</li>
              <li>The skin-lesion versions were built for this study, not taken from a real product. HAM10000 comes from two centres, is mostly light skin and has no skin-tone labels, so the study says nothing about groups it does not record.</li>
              <li>The method is not peer reviewed.</li>
            </ul>
          ),
        },
        {
          id: "try",
          title: "Try it",
          body: (
            <>
              <p><a href="/examples/prediction-diff">Open Prediction Diff in your browser</a> and choose two files: the test cases with their correct labels, and each version’s answers, or a single file of pass or fail outcomes. Python runs inside the page, so nothing is uploaded. Add a file of per-case details, such as source or length, and it also lists the groups of cases that got worse. <a href="/examples/mrf/report.html">Open the sample report</a> to see the Banking77 comparison above.</p>
              <p>On the command line, with Python 3.12 or later, install it from PyPI and run the bundled example:</p>
              <pre tabIndex={0} aria-label="Install and run commands">{`python -m pip install prediction-diff
prediction-diff demo`}</pre>
              <p>Version 0.1.0 is archived on Zenodo: <a href="https://doi.org/10.5281/zenodo.25621899">doi:10.5281/zenodo.25621899</a>.</p>
              <p>In GitHub Actions, the repository is itself an action that writes the result to the job summary and fails the job when a limit is shown violated.</p>
            </>
          ),
        },
        {
          id: "details",
          title: "Details",
          body: (
            <>
              <p>Each limit is checked against the observed accuracy and against simultaneous Tango score intervals with a Bonferroni correction, giving met, violated or inconclusive. The report also gives the negative flip rate (3 of 1,969, about 0.15%) with an exact Clopper–Pearson interval, an exact McNemar test on the 6 discordant cases (p = 1.0) and backward-compatibility scores.</p>
              <p>For the overall limit of at most a 1-point drop, the accuracy change was 0.00 points (95% interval −0.31 to +0.31; simultaneous −0.72 to +0.72). Every per-intent simultaneous interval still allowed a drop of 23 points or more. Banking77 text is by PolyAI (Casanueva et al., 2020, CC BY 4.0).</p>
            </>
          ),
        },
        {
          id: "all-tests",
          title: "Every test, in order",
          body: (
            <>
              <p>Model vendors replace dated snapshots of their language models, and Stanford’s HELM project publishes each snapshot’s answers to 1,000 MedQA questions in the style of the US medical licensing exam. Under a plan fixed before any answer was downloaded, I compared five such updates (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/examples/helm_medqa_updates/PROTOCOL.md">protocol</a>). When Google updated Gemini 1.5 Flash, accuracy went from 65.6% to 64.4%, and a drop of up to 3.7 points could not be ruled out (95% interval −3.7 to +1.3 points). Settling a 1-point limit at those rates would take about 157,813 questions; MedQA has about 12,700. Beneath that 1.2-point change, 226 of the 1,000 answers changed and 88 right answers became wrong. The other four updates met the 1-point limit (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/vendor-updates-medqa.md">result</a>).</p>
              <p>A second plan, also fixed before download, checked the same updates on 1,011 medical questions from MMLU, a different exam benchmark (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/examples/helm_medical_updates/PROTOCOL.md">protocol</a>). There the Flash update clearly broke the limit: accuracy fell from 82.9% to 73.2% (95% interval −12.4 to −7.1 points), mostly in college biology and professional medicine. These figures were corrected on 24 December 2026, after 78 repeated questions were found (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/mmlu-repeats-correction.md">correction</a>). As a control, six stored reruns with no update (GPT-4o, GPT-4o mini and Llama 3.3 on other medical questions) changed none of 6,000 answers. HELM’s overall scores for these models were public before the plan, though not this answer-by-answer comparison. No Gemini model was rerun, so for the Gemini updates this is indirect evidence that the changed answers came from the update. On MedQA itself the Flash limit stays open (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/vendor-updates-medical.md">result</a>).</p>
              <p>I also ran Prediction Diff’s pass-or-fail decision side by side with three other ways teams gate a model update: NVIDIA NeMo Evaluator’s gate, rift-eval, and a fixed threshold on observed accuracy as in MLflow (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/update-gate-comparison.md">comparison</a>). On 12,000 simulated releases with ten groups of 50 to 1,000 cases and a 2-point limit on each, it never passed an update that broke a group. rift-eval and the threshold passed up to 97% and 27% of those. NeMo’s gate ranked first and Prediction Diff second: both kept harmful updates under 1%, but NeMo passed 4.5% of harmless updates and Prediction Diff none, because groups of 50 to 200 cases are too small to show that a 2-point limit is met.</p>
              <p>That first run ranked NeMo’s gate first and Prediction Diff second. I then added a release decision that tests each limit on its own interval and compared it with the same three gates four more times. On fresh simulated scenarios fixed before the run it ranked first of four, narrowly: it let no harmful release through and passed 19.6% of harmless ones, while NeMo’s gate let 5.6% of harmful releases through in one condition but passed 42.5% of harmless ones (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/update-gate-rematch.md">rematch</a>). On real HELM answers it did worse: last of four on medical half-samples, where it shipped 0.5% of harmless updates against NeMo’s 21.1% (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/helm-gate-comparison.md">real-data comparison</a>). Testing each limit at its stated 5% level instead of 2.5%, a change fixed before the held-out answers were downloaded, it ranked second of four on 47 held-out MMLU subjects, 10.5% against NeMo’s 13.9% (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/release-level-plan.md">plan and result</a>), and first of four, narrowly, on HELM Lite: 22.1% against 18.8%, with overlapping intervals and NeMo ahead on the GPT-4o update (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/helm-lite-gate-plan.md">result</a>). Only 2 of HELM Lite’s 600 checks were harmful, so the real-data tests mostly measure how many harmless updates each gate lets through.</p>
              <p>Prediction Diff can also search for groups that got worse that nobody listed. I compared that search with Domino, the best-known published method for finding where a model fails, and with plain k-means, on a test with one planted group (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/group-search-comparison.md">comparison</a>). Among the methods that stay quiet when nothing got worse, it ranked first in all four settings. Domino found the planted group more often only when allowed to name a group in every run, including every run where nothing had changed.</p>
              <p>I compared a banking-intent classifier with a compressed (INT8) copy of itself on 1,969 Banking77 messages from a development split (not the official test split). Both versions got 1,734 of the 1,969 right. Underneath, 8 answers changed: 3 were fixed, 3 became wrong, and 2 moved from one wrong answer to another.</p>
              <p>The new version passed every limit on the raw numbers. But with only 7 to 37 test questions per intent, the data could not confirm any of the 77 per-intent limits. Only the overall limit could be shown met. A pass on raw accuracy said less than it appeared to.</p>
              <p>On a public search benchmark (SciFact: 1,109 scientific claims and 5,183 paper abstracts), adding word stemming to a search engine raised the share of claims whose source paper came back in the top 10 from 80.7% to 83.0%, and the 21 claims it lost did not cluster in any group. Indexing only the first three sentences of each abstract cut it to 70.1%, and the losses gathered around papers whose key finding sits later in the abstract (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/pass-fail-outcomes.md">worked example</a>).</p>
              <p>I also checked updates to a skin-lesion classifier that I trained myself on HAM10000 dermoscopy images: a small demonstration model, not a clinical tool, with each plan fixed before testing (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/examples/skin_lesion_update/PROTOCOL.md">protocol</a>). Retraining it on twice the data kept melanoma accuracy at 48.8%, yet 27 of 123 melanoma answers changed and a 13-point drop could not be ruled out. On 966 melanomas from two other hospitals the update passed its plan, but both versions found only about 1 in 8, because the plan limited only the change between versions. That led to the report’s warning for plans without a minimum accuracy. Two stronger versions, one trained on three hospitals and one with a 2022 image model, then failed their plans on sources no version had seen. Under the project’s rule of stopping after two failed plans in a row, that gap is now a stated limit (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/medical-device-update.md">full results</a>).</p>
            </>
          ),
        },
      ]}
    />
  );
}
