import { ProjectPage, Shot, projectMetadata } from "@/components/ProjectPage";

const repo = "https://github.com/Kushrishi/frameparity";
export const metadata = projectMetadata("navigation");

export default function Page() {
  return (
    <ProjectPage
      id="navigation"
      languages={["C++", "Python", "TypeScript"]}
      links={[
        { label: "Benchmark method", href: `${repo}/blob/main/native/PAIRED_BENCHMARK.md` },
        { label: "Skin-lesion check", href: `${repo}/blob/main/native/DERMOSCOPY_REPLAY.md` },
      ]}
      cite="Rishi, K. (2026). FrameParity: checking that faster image preparation changes no model output (Version 1.0.2) [Software; formerly Navigation & Replay]. https://github.com/Kushrishi/frameparity"
      sections={[
        {
          id: "problem",
          title: "The problem",
          body: (
            <>
              <p>Before a camera image reaches a vision model, it is resized and cropped. That step is easy to speed up and just as easy to break quietly: one pixel rounded differently and the model’s answers can shift. A speed-up only counts if the outputs stay exactly the same.</p>
            </>
          ),
        },
        {
          id: "built",
          title: "What I built",
          body: (
            <>
              <p>A C++ tool that replays a recorded camera sequence through a model and records every output and timing, with Python scripts to compare two runs. The old code resized the whole image and then threw away the edges. The new code computes only the pixels the crop keeps.</p>
              <p>A test runs the old and new code on 120 images of 40 different sizes and requires identical numbers, down to the last bit. A benchmark script runs the two versions in randomized, balanced pairs and refuses to report a timing if any output differs.</p>
              <p>The tool can also make an 8-bit version of the model, calibrated on real frames, and check it frame by frame against the original: how often the answer changed, with an exact interval, and a ranked list of the frames most likely to have changed so a person can check those first.</p>
              <p>Until December 2026 the project was called Navigation &amp; Replay; old links still work.</p>
              <p>The same repository holds a separate demo, a browser simulator for route planning and position estimation, built as a teaching tool. You can edit terrain, add obstacles and watch the planner reroute.</p>
              <Shot src="/projects/navigation-simulator.webp" width={2000} height={1626}
                alt="The route planner after a run: a warehouse grid with rough and slow zones, the route the robot took after replanning around an obstacle that appeared on it, and the planner controls."
                caption="The route planner after a run in which an obstacle appeared on the route and the robot replanned." />
            </>
          ),
        },
        {
          id: "found",
          title: "What I found",
          body: (
            <>
              <p>On a public KITTI driving recording of 108 frames, I ran 40 randomized pairs of the original and new code. Image preparation took 80.1% less time (95% interval 78.8% to 80.8%), about five times as fast, and the whole run, including start-up and the model itself, took 13.0% less time (10.2% to 15.1%). The model’s outputs were identical in all 80 runs.</p>
              <p>Decode time and model time, which the change does not touch, did not move. That is the check that the speed-up comes from the change and not from noise on the machine.</p>
              <p>Against common libraries, on the same 108 frames and one thread, the result is mixed (<a href={`${repo}/blob/main/native/PREP_HEAD_TO_HEAD.md`}>result</a>). Of seven methods, this is the only one whose output matches its written specification bit for bit, and it is the faster of the two that stay within its tolerance. By speed alone it ranks fifth: OpenCV’s C++ resize on 8-bit pixels takes about a third of the time, but rounds differently.</p>
              <p>I then fixed a second test in advance on images the code had never seen: 300 dermoscopy photos of skin lesions from the public HAM10000 set, run through a skin-lesion classifier from my Prediction Diff study. The prepared images were identical for all 300, the classifier’s outputs were identical in all 80 runs, and image preparation took 58.2% less time (95% interval 57.8% to 58.3%). That is less than on driving frames, as expected, because these images are closer to square and less is cropped away. Here the model-time control moved by about 1%, so the 7.8% whole-run saving may be slightly high (<a href="https://github.com/Kushrishi/frameparity/blob/main/native/DERMOSCOPY_REPLAY.md">details</a>).</p>
              <p>On eight other KITTI recordings kept aside (1,662 frames), the 8-bit model took 67% less time for inference (95% interval 66% to 69%). Where the original model was sure of its answer it agreed on 181 of 182 frames; over all frames it agreed on 80.7%, mostly swapping classes that were close to tied (<a href="https://github.com/Kushrishi/frameparity/blob/main/native/INT8_FIDELITY.md">details</a>).</p>
            </>
          ),
        },
        {
          id: "limits",
          title: "What it does not show",
          body: (
            <ul>
              <li>Real driving frames were timed on one machine, with one compiler and one recording. On Apple silicon and other processors only the open workload was rerun.</li>
              <li>A retest of the timing rule on a second, steadier host failed: it called identical builds different 5 times in 40, against 2 allowed, and so did every other method tried there (<a href={`${repo}/blob/main/native/SPEED_CLAIM_RETEST.md`}>retest</a>).</li>
              <li>The whole-run gain depends on how much of the run is image preparation, so it will differ between machines.</li>
              <li>The 8-bit check compares two models with each other, not with ground truth, and uses an image classifier rather than a driving model.</li>
              <li>The simulator is for learning, not evidence of real-vehicle performance.</li>
            </ul>
          ),
        },
        {
          id: "try",
          title: "Try it",
          body: <p>The route planner is a separate demo: <a href="https://kushrishi.github.io/frameparity/">open it in your browser</a>. The <a href={`${repo}/blob/main/native/README.md`}>native quickstart</a> covers building the replay tool and running the benchmark on the open synthetic workload.</p>,
        },
        {
          id: "details",
          title: "Details",
          body: (
            <>
              <div className="table-wrap" role="region" aria-label="Paired benchmark results" tabIndex={0}>
                <table>
                  <thead><tr><th>Comparison, 40 pairs each</th><th className="num">Image preparation</th><th className="num">Whole run</th></tr></thead>
                  <tbody>
                    <tr><td>Original vs crop-only change</td><td className="num">56.7% (54.0 to 57.5)</td><td className="num">8.5% (7.1 to 11.4)</td></tr>
                    <tr><td>Crop-only vs current</td><td className="num">54.2% (52.0 to 55.7)</td><td className="num">2.5% (0.4 to 4.2)</td></tr>
                    <tr><td>Original vs current</td><td className="num">80.1% (78.8 to 80.8)</td><td className="num">13.0% (10.2 to 15.1)</td></tr>
                  </tbody>
                </table>
              </div>
              <p>Median reduction with an exact order-statistic 95% interval, MobileNetV2 on ONNX Runtime 1.30.0 (CPU, one thread), on a 4-vCPU cloud Xeon. The decision rule, fixed before running, calls the new code faster only if the whole interval is above zero. Decode and model intervals included zero in every comparison. Method and raw records: <a href={`${repo}/blob/main/native/PAIRED_BENCHMARK.md`}>paired benchmark</a>.</p>
            </>
          ),
        },
      ]}
    />
  );
}
