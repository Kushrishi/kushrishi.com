import { ProjectPage, Shot, projectMetadata } from "@/components/ProjectPage";

const repo = "https://github.com/Kushrishi/breathlens";
export const metadata = projectMetadata("breathlens");

export default function Page() {
  return (
    <ProjectPage
      id="breathlens"
      languages={["Python", "NumPy", "SciPy", "GNU Octave"]}
      links={[{ label: "Benchmark", href: `${repo}/blob/main/docs/benchmark.md` }]}
      cite="Rishi, K. (2026). BreathLens (Version 0.2.0rc1) [Software]. https://github.com/Kushrishi/breathlens"
      sections={[
        {
          id: "problem",
          title: "The problem",
          body: (
            <>
              <p>Breathing rate is one of the earliest signs that a patient is getting worse, yet on general wards it is often counted by eye. A pulse oximeter, the clip on a fingertip, already records a light signal with every heartbeat. Breathing changes that signal in three small ways: the baseline drifts, the pulse height changes and the time between beats changes.</p>
              <p>Many methods turn those changes into a breathing rate, but most give a single number with no way to see where it came from or when to doubt it.</p>
            </>
          ),
        },
        {
          id: "built",
          title: "What I built",
          body: (
            <>
              <p>BreathLens reads a raw pulse-oximeter signal, extracts the three breathing-related features and estimates a rate from each. When the three disagree too much, it holds the reading back instead of averaging a bad answer. Every reading can be traced to the samples behind it in an offline viewer that runs in the browser.</p>
              <p>Two learned parts sit on top. A small tree model reads 30 measures of signal quality and predicts how far off each reading is likely to be, which becomes a 90% range for that minute. A small neural network reads the three breathing traces directly and gives its own rate, shown beside the classical one.</p>
              <p>The core counting method is adapted from the published RRest toolbox. A test runs RRest’s original code in GNU Octave and checks that BreathLens gives the same rates on 237 fixed windows.</p>
              <Shot src="/projects/breathlens-bidmc01.webp" width={1560} height={1292}
                alt="The BreathLens viewer on public recording bidmc_01: three breathing-related traces for the first minute, the rate from each, and a held-back combined reading with a wide 90% range."
                caption="The offline viewer on a public recording (BIDMC record 01, PhysioNet). In the first minute its six rate estimates span 9.4 to 24.9 breaths per minute, so the combined reading is held back and the 90% range is flagged as wide." />
            </>
          ),
        },
        {
          id: "found",
          title: "What I found",
          body: (
            <>
              <p>The classical estimate was chosen on one public dataset, checked on a second, and tested on an untouched third: 35 VitalDB surgical recordings, with a median error per recording of 1.88 breaths per minute. On CapnoBase it ties my reimplementation of Pimentel et al.’s autoregressive method (0.51 each), so it does not beat it there.</p>
              <p>The shipped range (v1) was tested once, on 93 more VitalDB patients, mostly ventilated. Its 90% range held the reference rate 87.2% of the time (95% interval 82.6 to 91.2). The neural network’s typical error per patient was 0.19 breaths per minute against 1.60 for the classical estimate.</p>
              <p>It failed where patients breathe on their own. In a second test fixed in advance, the range held 88.7% for 149 cases under general anaesthesia (assumed ventilated) but only 73.3% for 292 cases breathing on their own, <strong>failing the pre-set target of 85%</strong>. The network stayed more accurate in both groups, so its 0.19 headline comes from mostly ventilated patients.</p>
              <p>Experimental ranges came next, each fixed before its test. v3 held 87.6% on 67 Auricle adults at rest, but 79.8% on 194 intensive-care adults from MIMIC PERform, a fail. v6, 1.3 times as wide as v3, held 89.9% (86.8 to 92.5) on 171 new ICU recordings from MIMIC-IV, passing the 85% mark. But it is ±15 breaths/min wide, wider than any band of the NEWS2 early-warning score, so it shows that the coverage holds, not that the range is narrow enough to act on, and patient overlap with its calibration set is not excluded.</p>
              <p>Each result, with its interval, limits and evidence, is under <a href="#trust">Each result and its evidence</a>. The full account, test by test, is under <a href="#all-tests">Every test, in order</a>.</p>
            </>
          ),
        },
        {
          id: "limits",
          title: "What it does not show",
          body: (
            <ul>
              <li>This is a research benchmark, not a clinical validation.</li>
              <li>The shipped 90% range does not hold for patients breathing on their own (73.3% against a target of 85%). The network-centred range that passed on Auricle is not yet in the package, and it failed in ICU patients (79.8%). Its wider revision (v6) passed on new ICU recordings but is ±15 breaths/min wide, and is not in the package either.</li>
              <li>The network-centred range also fails when the heart rhythm is irregular. In 14 intensive-care patients in atrial fibrillation it held 73.1% of the time (95% interval 56.8 to 88.2), below the pre-set 85%, against 91.5% for 12 patients without it (<a href={`${repo}/blob/main/docs/learned.md`}>result</a>).</li>
              <li>It under-reports fast breathing: on development data, the network’s estimates were 8 to 12 breaths/min too low when the true rate was 21 or more, and too high at 8 or less.</li>
              <li>It is not reliable on wrist sensors. On wrist recordings from 15 people in WESAD the range held 91.8% of the time but was ±9.9 breaths per minute wide. A narrower wrist range built on WESAD then held 59.9% on PPG-DaLiA (15 people in daily life) against a target of 85%, and there the network ranked seventh of eight published networks (<a href="https://github.com/Kushrishi/breathlens/blob/main/docs/learned.md">details</a>).</li>
              <li>Only readings with a consistent reference were scored: 93% to 99% of one-minute windows in surgical patients under general anaesthesia, but 25% to 58% in every other set (VitalDB breathing on their own 51%, Auricle 25%, PERform AF 58%, PERform adults 56%, MIMIC-IV 47%), so coverage figures describe the clearer readings.</li>
              <li>Most VitalDB patients were under general anaesthesia, so probably on a ventilator breathing at a steady rate, which is easier than natural breathing. Ventilation was assumed from the anaesthesia type, not recorded.</li>
              <li>On BIDMC the new combined method did not beat the simpler default.</li>
              <li>Against published trained networks on BIDMC, the hybrid estimator ranks last of six (four published networks, BreathLens’s own network and the hybrid): 2.63 breaths per minute mean error per patient, against 1.66 for RRWaveNet, at 64-second windows. Those networks were trained on BIDMC itself. BreathLens’s network, refitted with the shipped recipe but without any BIDMC data (the installed network was trained on BIDMC) and scored on every 60-second window with no quality filter, averaged 1.23, below RRWaveNet, though its spread across patients was wider (±1.58 against ±1.01). That is development evidence, not a fresh test: an earlier hold-out on the same data shaped the design (<a href="https://github.com/Kushrishi/breathlens/blob/main/docs/benchmark.md">ranking</a>).</li>
              <li>The neural network was trained partly on other VitalDB patients. The installable package gives its estimate without a range; the network-centred range (v3) exists only in the research code.</li>
              <li>Published results for classical methods are close but not directly comparable, because each study processes its reference differently.</li>
            </ul>
          ),
        },
        {
          id: "try",
          title: "Try it",
          body: (
            <>
              <p><a href="/breathe">Try it with your phone camera</a>: rest a fingertip on the back camera and light for about a minute and get your breathing rate with a 90% range. It runs on the phone and uploads nothing. A breathing guide lets you check the reading against a known rate. On hospital signals made to look like a phone camera the range held the reference rate 84% of the time, not 90%, and it has not yet been tested on real phones against a known rate; a 40-session real-phone test is planned (<a href="https://github.com/Kushrishi/breathlens/blob/main/docs/camera.md">how it was tested</a>).</p>
              <p><a href="/examples/breathlens">Run it on your own recording</a>: choose a CSV of pulse oximeter samples and get the breathing rate for each minute, with a 90% range, the neural network’s estimate and the evidence behind each one. It runs in your browser and uploads nothing. Or press “Try a public recording” to see it beside the hospital reference.</p>
              <p><a href="/examples/breathlens/modulation-lab.html">The worked example</a> walks through one minute where the reading was held back. On the command line, with Python 3.11 or later:</p>
              <pre tabIndex={0} aria-label="Install and run commands">{`python -m pip install .
breathlens-modulation demo --minutes 8 --out example-run
breathlens-modulation ppg recording.csv --fs 125 --column PLETH --estimator hybrid --out ppg-review`}</pre>
            </>
          ),
        },
        {
          id: "details",
          title: "Details",
          body: (
            <>
              <div className="table-wrap" role="region" aria-label="Benchmark results" tabIndex={0}>
                <table>
                  <thead><tr><th>Dataset</th><th>Role</th><th className="num">Recordings</th><th className="num">Hybrid, median (IQR)</th><th className="num">Default, median (IQR)</th></tr></thead>
                  <tbody>
                    <tr><td>CapnoBase</td><td>chosen here</td><td className="num">42</td><td className="num">0.51 (0.21–2.11)</td><td className="num">1.52 (0.67–2.79)</td></tr>
                    <tr><td>BIDMC</td><td>seen before</td><td className="num">53</td><td className="num">1.83 (1.05–3.80)</td><td className="num">2.02 (1.30–3.04)</td></tr>
                    <tr><td>VitalDB</td><td>held out</td><td className="num">35</td><td className="num">1.88 (1.20–2.63)</td><td className="num">1.99 (1.36–3.33)</td></tr>
                  </tbody>
                </table>
              </div>
              <p>Per-recording mean absolute error in breaths per minute, 64-second windows with a 3-second step. The default takes the median of the three feature rates. The opt-in hybrid adds an autoregressive spectral rate per feature and takes the median of all six. For context, Pimentel and colleagues (IEEE TBME, 2017) reported medians from 0.8 to 10.2 on CapnoBase and 2.3 to 5.7 on BIDMC for five classical methods, with different reference processing. Paired comparisons, the protocol and data checksums are in the <a href={`${repo}/blob/main/docs/benchmark.md`}>benchmark report</a>.</p>
            </>
          ),
        },
        {
          id: "all-tests",
          title: "Every test, in order",
          body: (
            <>
              <p>I tested on three public datasets that record breathing independently, using 64-second windows. I chose the method on one dataset, checked it on a second, and opened the third only after the method was fixed.</p>
              <p>On that untouched third dataset, 35 surgical recordings from VitalDB, the median error per recording was 1.88 breaths per minute, with a reading in every window. On the other two the medians were 0.51 (CapnoBase, where the method was chosen) and 1.83 (BIDMC). On CapnoBase that ties my reimplementation of Pimentel et al.’s autoregressive method, which also scored 0.51, so the combined method does not beat it there.</p>
              <p>The learned parts were tested once, on 93 more VitalDB patients kept aside until both models were fixed (the written plan was published with the result). The 90% range held the reference rate 87.2% of the time (95% interval 82.6 to 91.2). Its ranges were narrower on average than a fixed-width range (±3.3 against ±5.8 breaths/min), which covered more often (90.6%). After the test, a learned 95% range covered more than the fixed-width 90% range (94.8% against 90.6%) and was still narrower (±4.5 against ±5.8). The neural network’s typical error per patient was 0.19 breaths per minute against 1.60 for the classical estimate, and it was better for 90 of the 93. Most of these patients were under general anaesthesia, so most were probably on a ventilator; ventilation itself was not recorded (<a href="https://github.com/Kushrishi/breathlens/blob/main/docs/learned.md">details</a>).</p>
              <p>A second test, fixed in advance, added 441 new cases from 427 patients (2 of them also had a case used in training). For 149 under general anaesthesia (assumed to be on a ventilator, from the recorded anaesthesia type) the range held 88.7% of the time. For 292 cases from 279 patients breathing on their own (spinal anaesthesia or sedation) it held only 73.3%. <strong>That failed the pre-set target of 85%.</strong> The neural network was still more accurate than the classical estimate in both groups: 0.18 against 1.28 breaths per minute under general anaesthesia, and 1.65 against 2.76 for patients breathing on their own, better for 216 of 292 cases. So its 0.19 headline comes from mostly ventilated patients. The range was not refitted on these patients.</p>
              <p>Two new ranges were then fixed before a fresh test on Auricle, an open dataset I had not used before: 67 adults at rest, some with heart failure, with a breathing belt as the reference. A range calibrated for spontaneous breathing (v2) held 93.9% of the time but was about 1.6 times as wide as a fixed-width range, so it failed its width test. (The fixed-width range was narrower but held only 79%.) A range centred on the neural network (v3) held 87.6% (83.6 to 90.9), passing the 85% target though a little under its 90% aim, with ranges less than half as wide as v2. The belt reference is counted automatically, so this is an interim test; the main one, on MIMIC-III-Ext-PPG, is still to come (<a href="https://github.com/Kushrishi/breathlens/blob/main/benchmark/learned/PROTOCOL_RANGE_V3.md">plan</a>).</p>
              <p>A second fresh test, fixed before any data was downloaded, used 194 intensive-care adults from MIMIC PERform (Charlton et al.). The network again beat the hybrid method, with a median error of 3.1 against 4.5 breaths/min, but the v3 range held only 79.8% of the time (75.1 to 83.9), failing the 85% pass mark even though it was wide (<a href={`${repo}/blob/main/docs/learned.md`}>result</a>).</p>
              <p>I then made one change, fixed in a plan before the test: a single wider multiplier for patients breathing on their own (v6, 1.3 times as wide as v3), calibrated on v3’s patients plus a separate MIMIC PERform training set. On 171 adults from the open MIMIC-IV waveform database it held the reference rate 89.9% of the time (86.8 to 92.5), passing the 85% mark, where v3 held 83.4%. Only the 47% of one-minute readings with a consistent reference were scored. The first run had dropped 51 patients through a file-reading bug; the full cohort was scored after a dated note, and only that result counts. But the range is ±15 breaths/min, wider than any band of the NEWS2 early-warning score, so it shows that the coverage holds, not that the range is narrow enough to act on. Breathing mode is not recorded there, and these are new recordings from the same hospital as PERform, so patient overlap is not excluded (<a href={`https://github.com/Kushrishi/breathlens/blob/main/benchmark/learned/PROTOCOL_RANGE_V6.md`}>result</a>).</p>
            </>
          ),
        },
      ]}
    />
  );
}
