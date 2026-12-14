import type { Metadata } from "next";
import Image from "next/image";
import { LaunchPage, MethodChain } from "@/components/LaunchPage";

const repo = "https://github.com/Kushrishi/breathlens";
const benchmark = `${repo}/blob/main/docs/benchmark.md`;
const example = "/examples/breathlens/modulation-lab.html";
const description = "Estimate breathing rate from a raw pulse-oximeter signal and see which of three channels produced each estimate. Benchmarked on CapnoBase, BIDMC and VitalDB.";
export const metadata: Metadata = {
  title: "BreathLens | Kush Rishi",
  description,
  alternates: { canonical: "/research/breathlens" },
  openGraph: { title: "BreathLens | Kush Rishi", description, url: "/research/breathlens", type: "website" },
  twitter: { card: "summary_large_image", title: "BreathLens | Kush Rishi", description },
};

function LabCover() {
  return (
    <figure className="recorded-figure">
      <Image
        src="/projects/breathlens-modulation-lab.webp"
        width={1440}
        height={900}
        priority
        sizes="(max-width: 900px) 100vw, 900px"
        alt="BreathLens Modulation Lab at the fourth minute of a generated recording. Pulse floor and pulse interval oscillate at 20 per minute while pulse amplitude oscillates at 40, so the three-channel median is 20 per minute and the agreement mean is withheld."
      />
      <figcaption>Generated example, fourth minute. Two channels say 20 breaths/min and one says 40, so the median reports 20 and the agreement rule withholds its mean.</figcaption>
    </figure>
  );
}

const rows = [
  ["CapnoBase", "Development (hybrid selected here)", "42", "0.51 (0.21–2.11)", "1.52 (0.67–2.79)"],
  ["BIDMC", "Validation (seen before the hybrid was defined)", "53", "1.83 (1.05–3.80)", "2.02 (1.30–3.04)"],
  ["VitalDB", "Held out (opened after the hybrid was fixed)", "35", "1.88 (1.20–2.63)", "1.99 (1.36–3.33)"],
] as const;

export default function Page() {
  return (
    <LaunchPage
      project="breathlens"
      question="Why was this breathing rate trusted, or withheld?"
      contribution="A pulse oximeter on a fingertip also carries a breathing rhythm, in three different ways. I built an offline tool that extracts all three, estimates a breathing rate from each, and shows which ones agreed, which did not, and when the combined estimate was withheld."
      summary="On 64-second windows, the opt-in hybrid estimator had median per-record errors of 0.51, 1.83 and 1.88 breaths/min on CapnoBase, BIDMC and VitalDB, with an estimate in every window. Only VitalDB is a clean held-out test, and on BIDMC the hybrid did not beat the default estimator."
      status="Research prerelease · development version benchmarked"
      stack="Python / NumPy / SciPy / offline HTML"
      links={[
        { label: "Open the example", href: example },
        { label: "Code", href: repo },
        { label: "GPL-3.0 licence", href: `${repo}/blob/main/LICENSE` },
        { label: "Benchmark and limits", href: benchmark },
        { label: "Release 0.1.0rc2", href: `${repo}/releases/tag/v0.1.0rc2` },
      ]}
      cover={<LabCover />}
      sections={[
        {
          id: "sample",
          title: "Try the fourth minute",
          content: (
            <>
              <p>Open the example and select <strong>Next exception</strong> to reach the interval ending at 04:00. The pulse floor and pulse interval give 20 breaths/min; the pulse amplitude gives 40. Click a trace to compare all three signals at one instant, write a note and export the investigation. The JSON reopens in any copy of the lab with the same minute, cursor and note.</p>
              <p><a href={example}>Open the example</a>. It runs in the browser, uses generated signals only and uploads nothing.</p>
            </>
          ),
        },
        {
          id: "method",
          title: "From pulse to breathing rate",
          content: (
            <>
              <p>Breathing modulates the pulse in three ways: the baseline drifts, the pulse height changes, and the beat-to-beat interval changes. BreathLens detects each pulse, measures those three quantities, resamples them onto a 4 Hz clock and band-passes them to 4–60 breaths/min.</p>
              <MethodChain steps={["Detect pulses in the raw PPG", "Measure floor, amplitude and interval", "Estimate a rate per channel", "Fuse, or withhold when channels disagree"]} />
              <p>The default estimator applies Count Advanced, adapted from the RRest toolbox, to each channel and reports their median. The agreement output also requires the channel rates to have a standard deviation of at most 4 breaths/min, otherwise it is withheld. The opt-in hybrid adds an autoregressive spectral rate per channel and takes the median of all six.</p>
            </>
          ),
        },
        {
          id: "results",
          title: "Benchmark",
          content: (
            <>
              <p>Three public datasets with independent respiratory references, 64-second windows with a 3-second step. Each value is the median over records of per-record mean absolute error, with the interquartile range.</p>
              <div className="table-scroll" role="region" aria-label="BreathLens benchmark, 64-second windows" tabIndex={0}>
                <table>
                  <caption>Per-record MAE in breaths/min, median (IQR)</caption>
                  <thead><tr><th scope="col">Dataset</th><th scope="col">Role</th><th scope="col">Records</th><th scope="col">Hybrid</th><th scope="col">Default (three-channel median)</th></tr></thead>
                  <tbody>
                    {rows.map(([name, role, n, hybrid, base]) => (
                      <tr key={name}><th scope="row">{name}</th><td>{role}</td><td>{n}</td><td>{hybrid}</td><td>{base}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>At 64 seconds, paired by record, no 95% bootstrap interval shows the hybrid worse than either of its parent methods, or better than the stronger one. On BIDMC it did not beat the default. Its value is robustness: each parent method was weak on a different dataset, and the hybrid tracked the better one.</p>
              <p>For context, Pimentel and colleagues’ published 64-second comparison of five classical methods (IEEE TBME 2017) reported medians from 0.8 to 10.2 on CapnoBase and 2.3 to 5.7 on BIDMC, with different reference processing and some windows excluded. Those rows are indicative, not head-to-head.</p>
              <p><a href={benchmark}>Full tables, paired comparisons and protocol</a></p>
            </>
          ),
        },
        {
          id: "verification",
          title: "Verification",
          content: <p>RRest’s own MATLAB functions for Count Advanced and Smart Fusion, run in GNU Octave, agree with the Python adaptation on 237 fixed test windows. That cross-check runs as a test in the repository. The BIDMC and VitalDB files used were checked against PhysioNet’s published SHA-256 checksums; the CapnoBase copy could not be.</p>,
        },
        {
          id: "limits",
          title: "Limitations",
          content: <p>This is a research benchmark, not a clinical validation. The hybrid was chosen on CapnoBase, so that row is in-sample, and BIDMC had already been used. Only VitalDB, 35 surgical cases, is held out, and most of those patients were mechanically ventilated at a steady rate, which is easier than spontaneous breathing. The paired intervals are not adjusted for the 18 comparisons. The downloadable 0.1.0rc2 prerelease reads precomputed 4 Hz traces; the raw-PPG path and the benchmark are in the development version.</p>,
        },
        {
          id: "reproduce",
          title: "Run and reproduce",
          content: (
            <>
              <pre tabIndex={0} role="region" aria-label="BreathLens commands"><code>{"python -m pip install .\nbreathlens-modulation demo --minutes 8 --out example-run\nbreathlens-modulation ppg recording.csv --fs 125 --column PLETH --estimator hybrid --out ppg-review"}</code></pre>
              <p>Python 3.11 or later, with NumPy and SciPy. Open <code>index.html</code> in the new output folder. The benchmark scripts and their recorded results are in <code>benchmark/</code>.</p>
            </>
          ),
        },
      ]}
    />
  );
}
