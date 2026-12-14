import type { Metadata } from "next";
import { PositionExhibit } from "@/components/PositionExhibit";
import { LaunchPage, MethodChain } from "@/components/LaunchPage";
import { SimulatorVisual } from "@/components/ProjectVisual";
import { NativeBenchmarkPublication } from "@/components/PublicationEvidence";

const repo = "https://github.com/Kushrishi/autonomy-simulation-lab";
const description = "Plan routes in a browser simulator and compare two ways to preprocess a recorded image sequence for CPU inference.";
export const metadata: Metadata = {
  title: "Navigation & Replay | Kush Rishi",
  description,
  alternates: { canonical: "/projects/navigation-replay" },
  openGraph: { title: "Navigation & Replay | Kush Rishi", description, url: "/projects/navigation-replay", type: "website" },
  twitter: { card: "summary_large_image", title: "Navigation & Replay | Kush Rishi", description },
};

export default function Page() {
  return (
    <LaunchPage
      project="spatial"
      question="How much time went into pixels the model never used?"
      contribution="I changed how a C++ replay tool prepares each image so it skips pixels the model never sees. In a separate browser simulator, you can plan a route and compare a position estimate with the vehicle’s known location."
      summary="On the same 108-frame KITTI recording, 40 randomized paired runs show the current code cuts preprocessing by 80.1% (exact 95% CI 78.8% to 80.8%) and whole-process time by 13.0% (10.3% to 15.1%). Model outputs were bit-identical in all 80 runs."
      status="Browser simulator · experimental native replay"
      stack="C++ / Python / TypeScript / React"
      links={[
        { label: "Live simulator", href: "https://kushrishi.github.io/autonomy-simulation-lab/" },
        { label: "Code", href: repo },
        { label: "MIT licence", href: `${repo}/blob/main/LICENSE` },
      ]}
      cover={<NativeBenchmarkPublication />}
      visual={<PositionExhibit />}
      evidenceBefore="question"
      sections={[
        {
          id: "native",
          title: "Native C++ systems case study",
          content: (
            <>
              <p>The native tool checks recording timestamps and file identities, decodes PNG images within size limits, and runs the model on the CPU with ONNX Runtime. Python tools compare the outputs and timings. You can export a recording to Rerun to inspect it frame by frame.</p>
              <MethodChain steps={["Verify recording and model identity", "Prepare images and compute model predictions", "Compare outputs and timing"]} />
              <p>The original path resized the entire image and then threw away its edges. My first change computes the resized values only for pixels inside the centre crop. A second change filters only the rows the crop reads and replaces an identity resample with exact table normalization.</p>
              <p>Each change has to be bit-exact before it is timed. A test runs the old and new code on 120 images of 40 shapes and requires identical float tensors on both CI platforms; a deliberately altered normalization fails it.</p>
              <p>The tool uses libpng, ONNX Runtime, MobileNetV2 and Rerun. KITTI data has its own terms and is excluded from this site.</p>
              <p><a href={`${repo}/blob/main/native/CONTROLLED_REPLAY_CASE_STUDY.md`}>Original case study</a> · <a href={`${repo}/blob/main/native/PAIRED_BENCHMARK.md`}>Paired benchmark with intervals</a> · <a href={`${repo}/blob/main/native/USABILITY.md`}>Native quickstart</a></p>
            </>
          ),
        },
        {
          id: "intervals",
          title: "Rerun with confidence intervals",
          content: (
            <>
              <p>The original study had three paired runs, too few for an interval. I reran it on a second host (cloud Xeon, 4 vCPU) with 40 randomized, order-balanced pairs per comparison and exact order-statistic confidence intervals. Decode and inference, which the change does not touch, serve as controls.</p>
              <div className="table-scroll" role="region" aria-label="Paired benchmark on the KITTI recording" tabIndex={0}>
                <table>
                  <caption>Original 108-frame KITTI recording, 40 pairs per row. Median reduction with exact 95% interval.</caption>
                  <thead><tr><th scope="col">Comparison</th><th scope="col">Preprocessing</th><th scope="col">Whole process</th></tr></thead>
                  <tbody>
                    <tr><th scope="row">Original vs crop-only change</th><td>56.7% (54.0 to 57.5)</td><td>8.5% (7.1 to 11.4)</td></tr>
                    <tr><th scope="row">Crop-only vs current</th><td>54.2% (52.0 to 55.7)</td><td>2.5% (0.4 to 4.2)</td></tr>
                    <tr><th scope="row">Original vs current</th><td>80.1% (78.8 to 80.8)</td><td>13.0% (10.3 to 15.1)</td></tr>
                  </tbody>
                </table>
              </div>
              <p>Decode and inference intervals included zero in every comparison. The original three-pair medians (57.5% and 8.97%) fall inside the first row’s intervals. This is one host, one compiler and one recording; Apple-silicon timing is untested.</p>
              <p><a href={`${repo}/blob/main/native/PAIRED_BENCHMARK.md`}>Method, data and limits</a></p>
            </>
          ),
        },
        {
          id: "question",
          title: "Browser simulator",
          content: <p>Edit the terrain, add an obstacle and watch the planner choose a route. The simulator also lets you add noise to a position measurement and see how far the estimate moves from the known position.</p>,
        },
        {
          id: "method",
          title: "Planning and localization",
          content: <p>BFS provides an unweighted step-count reference. A* and Dijkstra use terrain-weighted costs. Localization includes Gauss–Newton range estimation and a constant-velocity Kalman filter using position measurements, not direct nonlinear range fusion. JSON/CSV telemetry can be inspected with Python.</p>,
        },
        {
          id: "demo",
          title: "Try the browser demo",
          content: (
            <>
              <SimulatorVisual />
              <p>In the simulator, choose a scenario, compare planners with terrain costs, add an obstacle during motion and inspect the resulting route. Use arrow keys to move between grid cells and Enter or Space to apply the selected editor tool.</p>
            </>
          ),
        },
        {
          id: "verification",
          title: "Verification",
          content: <p>Automated checks cover paths, weighted optimality, queue ordering, range recovery, input validation and filter behaviour. The native workflow includes numerical-reference and repeated-run checks. Those tests are not evidence of real-vehicle perception accuracy or cross-platform numerical equivalence.</p>,
        },
        {
          id: "limits",
          title: "Limits and unresolved issues",
          content: (
            <>
              <p>The browser model uses simplified motion and deterministic noise. Its covariance has not been calibrated against real sensor errors, and the range solver can stop before converging. Assistive-technology compatibility of the simulator has not been established.</p>
              <p>The native tool builds from source. CPU inference passed checks on Linux x86_64 and macOS arm64. Tests also cover moving an installation, running generated examples and reopening JSON reports. I viewed both recordings in Rerun on Apple Silicon. Setup by a new user and reopening saved graphical Rerun sessions remain untested.</p>
              <p>An earlier run left temporary output and lock files behind. The cause is still unknown. The tool now checks for leftover files and verifies that it releases its lock.</p>
              <p><a href={`${repo}/blob/main/native/RELEASE_READINESS_2026_10.md`}>Native release-readiness record</a> · <a href={`${repo}/blob/main/analysis/numerical-audit/README.md`}>Numerical audit</a></p>
            </>
          ),
        },
        {
          id: "reproduce",
          title: "Run and reproduce",
          content: (
            <>
              <pre tabIndex={0} role="region" aria-label="Browser development commands"><code>{"npm ci\nnpm test\nnpm run build\nnpm run dev"}</code></pre>
              <p>The simulator is served at <code>/autonomy-simulation-lab/</code>. The repository and earlier study records use the name Autonomy Simulation Lab. Use these commands for the native build.</p>
              <pre tabIndex={0} role="region" aria-label="Native build commands"><code>{"cmake -S native -B native/build -DCMAKE_BUILD_TYPE=Debug\ncmake --build native/build\nctest --test-dir native/build --output-on-failure"}</code></pre>
              <p><a href={`${repo}/blob/main/native/README.md`}>Native build options</a> · <a href={`${repo}/blob/main/native/INSTALLED_RECORDING_WORKFLOW.md`}>Recording walkthrough</a> · <a href={`${repo}/releases/tag/v1.0.2`}>Browser release</a></p>
            </>
          ),
        },
        {
          id: "next",
          title: "Current scope",
          content: <p>I maintain the browser simulator. The experimental native tool compares software on recorded images. Neither project has been validated on a real vehicle.</p>,
        },
      ]}
    />
  );
}
