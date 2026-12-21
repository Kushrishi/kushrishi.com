import { ProjectPage, Shot, projectMetadata } from "@/components/ProjectPage";

const repo = "https://github.com/Kushrishi/capsule-review-public";
export const metadata = projectMetadata("capsule");

export default function Page() {
  return (
    <ProjectPage
      id="capsule"
      languages={["Python", "FastAPI", "JavaScript", "PyTorch"]}
      links={[
        { label: "Study results", href: `${repo}/blob/main/research/docs/GALAR_UNSEEN_11_20_RESULTS.md` },
        { label: "Analysis plan", href: `${repo}/blob/main/research/docs/GALAR_UNSEEN_11_20_EVALUATION_LOCK.json` },
      ]}
      cite="Rishi, K. (2026). Capsule Review: capsule endoscopy review software and frame-selection evaluation (Version 0.2.0) [Software]. https://github.com/Kushrishi/capsule-review-public"
      sections={[
        {
          id: "problem",
          title: "The problem",
          body: (
            <>
              <p>In capsule endoscopy a patient swallows a pill-sized camera that takes tens of thousands of images on its way through the gut. A doctor reviewing them needs to know where each image was taken: stomach, small bowel or colon. Marking where the capsule leaves the stomach and enters the colon takes time by hand, and a model that does it is only useful if you can tell when it is badly wrong.</p>
              <p>I also asked whether a model could choose a shorter set of images without missing bleeding. That benefit was not shown. I counted bleeding runs reached, not images kept: a run is a stretch of consecutive images labelled as blood, and a model can fill a short list from one stretch and miss another.</p>
            </>
          ),
        },
        {
          id: "built",
          title: "What I built",
          body: (
            <>
              <p>A viewer that runs on the reviewer’s own computer. It shows the image sequence, lets the reviewer bookmark frames, mark intervals and write notes, and saves everything as one portable file that reopens on another machine. It also shows, for any shortened list, exactly which images were left out.</p>
              <p>Alongside it, a study pipeline that checks the source images, applies each selection rule with the same image budget and scores the result against the dataset’s annotations.</p>
              <Shot src="/images/capsule-review/viewer-desktop.png" width={1440} height={1180}
                alt="The Capsule Review viewer showing a generated capsule-style demo frame with frame navigation, bookmarks and note controls."
                caption="The viewer with its generated demo sequence, made to look like a capsule camera view but containing no findings. No patient images are published." />
            </>
          ),
        },
        {
          id: "found",
          title: "What I found",
          body: (
            <>
              <p>A model, whose suggestions the viewer can show for the reader to confirm, reads where the capsule is from the images alone: where it leaves the stomach and where it enters the colon. In one test fixed in advance on twenty Galar examinations (61 to 80, which the dataset authors reserve as a test set), it put 92.9% of images in the labelled part of the gut (95% interval 85.0 to 99.1), against 72.7% for the best fixed guess, and did better in 18 of 20 (<a href={`${repo}/blob/main/research/docs/GUT_POSITION_RESULTS.md`}>result</a>).</p>
              <p>Trained only on German examinations, it was then tested at two US hospitals (Rhode Island). It placed 97.7% of images correctly in 100 examinations and, on average, 97.3% (95% interval 96.3 to 98.2) across 321 more. A warning, fixed before the second test, flagged 27 of the 35 examinations it got badly wrong (61 to 88%) and 26% of the others; 8 badly wrong examinations had no warning. In a follow-up planned after that result, the warning was not shown to do better than the model’s own entropy or a seven-model ensemble. Images of the esophagus count as stomach. These hospitals and capsule model also supplied the 100 development examinations, so this does not show the warning works elsewhere. The model and its warning are public for research use only, not for clinical use (<a href="https://huggingface.co/Kushrishi/capsule-gut-position">model</a>, <a href={`${repo}/blob/main/research/docs/GUT_POSITION_WARNING_2_RESULTS.md`}>result</a>).</p>
              <p>For the review question, I fixed the comparison before looking at the results: with room for 10% of each examination’s images, compare picking the highest-scoring image in each stretch of the video against picking evenly spaced images.</p>
              <p>On ten examinations from the public Galar dataset (163,161 images), six contained bleeding runs. Picking by score reached 49.4% of runs on average. Evenly spaced picking reached 50.6%. Score did better in two examinations, worse in two and tied in two.</p>
              <p>A second result is clearer. Ranking purely by highest score found nearly twice as many bleeding images (305 against 170) but reached fewer than half as many separate runs (28 against 63 of 154). Counting images would have told the opposite story.</p>
              <p>I then built a detector aimed at short bleeding runs on examinations 1 to 60 and ran one locked test on examinations 61 to 80, which the dataset authors reserve as a test set. Six of the twenty had bleeding runs. Picking by score reached 77.2% of runs and even spacing 67.3%, a mean gain of 9.9 points, better in four examinations and worse in none. The plan required a one-sided p below 0.05 and the test gave 0.0625, the smallest it could give with two ties, so the detector is <strong>not shown</strong> to beat even spacing (<a href={`${repo}/blob/main/research/docs/GALAR_61_80_SHORT_EVENT_RESULTS.md`}>result</a>).</p>
              <p>The same frozen detector, scored once and unchanged on 18,357 labelled still images from a Japanese hospital (SEE-AI), still ranked bleeding images above the rest: AUROC 0.968 under a plan fixed beforehand. Selected stills are easier than full video, and images from one procedure were treated as independent, so that interval is too narrow. It shows the detector is not specific to Galar, not that model-guided review beats even spacing (<a href={`${repo}/blob/main/research/docs/OUTSIDE_DETECTOR_CHECK_RESULTS.md`}>result</a>).</p>
            </>
          ),
        },
        {
          id: "limits",
          title: "What it does not show",
          body: (
            <ul>
              <li>Six examinations with bleeding per test are too few to tell the two methods apart. In the first test the 95% interval for the difference runs from −11.5 to +9.0 percentage points; in the second the gain of 9.9 points did not reach the pre-set bar. Neither is evidence that they perform the same.</li>
              <li>A run is a stretch of consecutive images labelled as blood in the dataset, not a confirmed lesion.</li>
              <li>The position model failed badly in three of the twenty Galar examinations (41%, 61% and 69% of images placed correctly). In the US test its warning missed 8 of 35 large misses (95% interval for the share caught 61% to 88%, reaching below the pre-set two-thirds bar), and on German development data it caught only 8 of 15. The two hospitals were also part of its development data, so some patients may overlap.</li>
              <li>Nothing here measures whether a doctor would read faster or miss less. I have not tested the viewer with new users.</li>
              <li>This is research software, not a medical device.</li>
            </ul>
          ),
        },
        {
          id: "next",
          title: "What comes next",
          body: <p>Examinations 61 to 80 are now used, so a further test of blood detection needs a new source. The next step is a reader study with clinicians, which needs complete examinations and a collaborator.</p>,
        },
        {
          id: "try",
          title: "Try it",
          body: (
            <>
              <p>The demo uses 24 generated images, so it needs no medical data. With Python 3.11 or later:</p>
              <pre tabIndex={0} aria-label="Demo setup commands">{`git clone ${repo}.git
cd capsule-review-public
python3 -m venv .venv && . .venv/bin/activate
python -m pip install -e .
capsule-review --data-dir ./demo-workspace serve`}</pre>
              <p>Open http://127.0.0.1:8765 and choose Open test sequence. The <a href={`${repo}/blob/main/docs/USER_GUIDE.md`}>user guide</a> covers Windows and moving a saved review between machines.</p>
            </>
          ),
        },
        {
          id: "details",
          title: "Details",
          body: (
            <>
              <p>Each method saw the same number of images per examination. “By score” took the highest-scoring image from each equal-length chronological bin, using a compact CNN fixed before the evaluation data were inspected. “Evenly spaced” took the bin midpoints. A run counts as reached when at least one chosen image falls inside it. Each examination counts equally in the mean, as specified in the analysis plan.</p>
              <div className="table-wrap" role="region" aria-label="Images found against runs reached" tabIndex={0}>
                <table>
                  <caption className="visually-hidden">Pooled over all ten examinations at a 10% budget</caption>
                  <thead><tr><th>Pooled, 10% of images</th><th className="num">Bleeding images found</th><th className="num">Runs reached</th></tr></thead>
                  <tbody>
                    <tr><td>Evenly spaced</td><td className="num">170</td><td className="num">63 of 154</td></tr>
                    <tr><td>Highest score overall</td><td className="num">305</td><td className="num">28 of 154</td></tr>
                  </tbody>
                </table>
              </div>
              <p>Paired difference, best per bin minus evenly spaced: −1.27 points, 95% t interval −11.5 to +9.0, exact sign test p = 1.0. At a 25% budget, a secondary comparison favoured best per bin by 9.51 points, with wide variation between examinations. Full numbers are in the <a href={`${repo}/blob/main/research/experiments/galar-unseen-11-20-20261104/aggregate.json`}>published summary</a>.</p>
            </>
          ),
        },
      ]}
    />
  );
}
