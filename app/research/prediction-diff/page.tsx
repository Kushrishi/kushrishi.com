import { ProjectPage, Shot, projectMetadata } from "@/components/ProjectPage";

const repo = "https://github.com/Kushrishi/prediction-diff";
export const metadata = projectMetadata("mrf");

export default function Page() {
  return (
    <ProjectPage
      id="mrf"
      languages={["Python", "HTML"]}
      links={[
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
              <p>I trained a skin-lesion classifier on half of the training lesions in HAM10000, a public set of 10,015 dermoscopy images, then retrained it on all of them: the kind of planned update that the US FDA’s guidance on change control plans for AI medical devices lets a maker agree in advance. It is a small demonstration model, not a clinical tool, and it finds only about half of melanomas. Before testing, I fixed 21 limits: no more than a 1-point drop overall and no more than 5 points in any group by sex, age, body site, how the diagnosis was confirmed, or true diagnosis (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/examples/skin_lesion_update/PROTOCOL.md">protocol</a>).</p>
              <p>On 1,493 test lesions, version 2 was more accurate (80.8% to 82.3%) and no group was shown to be worse. Even so, it would not pass the plan: 12 limits were shown met and 9 could not be settled. Melanoma is the clearest case. Both versions got 60 of 123 right, but 27 answers changed, and the data could not rule out a 13-point drop. Settling it would take about 693 test melanomas, more than the 614 in the whole dataset. Rare diagnoses, not the overall count, decide how big a test set has to be (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/medical-device-update.md">full result</a>).</p>
              <p>A second test, also fixed in advance, used 966 melanomas from two other hospitals (BCN20000 and ISIC 2020) that neither version had seen (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/examples/skin_lesion_external/PROTOCOL.md">protocol</a>). It ruled out a 5-point drop: melanoma accuracy went from 13.3% to 12.5% (simultaneous interval −3.1 to +1.7 points), and version 2 did not call more benign lesions melanoma. The more important number is the 13.3%. Both versions found about half of the HAM10000 melanomas but only about 1 in 8 from other hospitals, and called most of the rest moles. The plan limited only the change between versions, so it passed an update to a model that misses most outside melanomas. A minimum accuracy on outside data, which Prediction Diff supports, would have failed both (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/medical-device-update.md#follow-up-melanomas-from-other-hospitals">result</a>).</p>
              <p>So I built a version 3, trained on three hospitals with colour correction, and fixed a new plan before testing it on a fourth source no version had seen (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/examples/skin_lesion_v3/PROTOCOL.md">protocol</a>). On 476 melanomas it found 58.0% against version 1’s 18.5%. It still failed the plan: it called 32.7% of benign lesions melanoma, against 4.8%. A check added afterwards showed it did not tell the two apart any better (ROC area 0.680 against 0.712); it simply said melanoma more often. A plan that limited only melanomas found would have passed it (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/medical-device-update.md#follow-up-2-a-version-3-trained-on-three-hospitals">result</a>).</p>
              <p>Next I replaced the image model with a stronger one (ConvNeXt-Small, from 2022). I fixed its melanoma cut-off on development data, so it could not win by calling melanoma more often, and tested it on MILK10k, a 2025 source no version had seen (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/examples/skin_lesion_v4/PROTOCOL.md">protocol</a>). It did not tell melanoma from benign lesions any better than version 1 (ROC area 0.727 against 0.758, on 356 melanomas), so it failed its plan too. On an older test set that shares hospitals with the training data, it did better (0.815 against 0.741), as version 3 had. Training on more hospitals helped on familiar images, not on a new source. The next step needs a model that learns skin features itself (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/medical-device-update.md#follow-up-3-a-version-4-with-a-stronger-image-model">result</a>).</p>
              <p>I also checked updates that I did not make. Model vendors replace dated snapshots of their language models, and Stanford’s HELM project publishes each snapshot’s answers to 1,000 MedQA questions in the style of the US medical licensing exam. Under a plan fixed before any answer was downloaded, I compared five such updates (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/examples/helm_medqa_updates/PROTOCOL.md">protocol</a>). When Google updated Gemini 1.5 Flash, accuracy went from 65.6% to 64.4%, and a drop of up to 3.7 points could not be ruled out (95% interval −3.7 to +1.3 points). Settling a 1-point limit at those rates would take about 157,813 questions; MedQA has about 12,700. Beneath that 1.2-point change, 226 of the 1,000 answers changed and 88 right answers became wrong. The other four updates met the 1-point limit (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/vendor-updates-medqa.md">result</a>).</p>
              <p>A second plan, also fixed before download, checked the same updates on 1,089 medical questions from MMLU, a different exam benchmark (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/examples/helm_medical_updates/PROTOCOL.md">protocol</a>). There the Flash update clearly broke the limit: accuracy fell from 82.6% to 74.0% (95% interval −11.1 to −6.1 points), mostly in college biology and professional medicine. As a control, six stored reruns with no update (GPT-4o, GPT-4o mini and Llama 3.3 on other medical questions) changed none of 6,000 answers. No Gemini model was rerun, so for the Gemini updates this is indirect evidence that the changed answers came from the update. On MedQA itself the Flash limit stays open (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/vendor-updates-medical.md">result</a>).</p>
              <p>I compared a banking-intent classifier with a compressed (INT8) copy of itself on 1,969 Banking77 messages from a development split (not the official test split). Both versions got 1,734 of the 1,969 right. Underneath, 8 answers changed: 3 were fixed, 3 became wrong, and 2 moved from one wrong answer to another.</p>
              <p>The new version passed every limit on the raw numbers. But with only 7 to 37 test questions per intent, the data could not confirm any of the 77 per-intent limits. Only the overall limit could be shown met. A pass on raw accuracy said less than it appeared to.</p>
              <p>On a public search benchmark (SciFact: 1,109 scientific claims and 5,183 paper abstracts), adding word stemming to a search engine raised the share of claims whose source paper came back in the top 10 from 80.7% to 83.0%, and the 21 claims it lost did not cluster in any group. Indexing only the first three sentences of each abstract cut it to 70.1%, and the losses gathered around papers whose key finding sits later in the abstract (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/pass-fail-outcomes.md">worked example</a>).</p>
              <p>Prediction Diff can also search for groups that got worse that nobody listed. I compared that search with Domino, the best-known published method for finding where a model fails, and with plain k-means, on a test with one planted group (<a href="https://github.com/Kushrishi/prediction-diff/blob/main/docs/group-search-comparison.md">comparison</a>). Among the methods that stay quiet when nothing got worse, it ranked first in all four settings. Domino found the planted group more often only when allowed to name a group in every run, including every run where nothing had changed.</p>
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
              <p>On the command line, with Python 3.12 or later:</p>
              <pre tabIndex={0} aria-label="Install and run commands">{`python -m pip install .
prediction-diff import examples/deployment_comparison/policy.json \\
  examples/deployment_comparison/predictions.csv deployment-investigation`}</pre>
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
      ]}
    />
  );
}
