import Image from "next/image";
import benchmark from "@/data/native-performance-publication.json";
import timingLabels from "@/data/native-performance-timing-labels.json";
export function RegistrationExceptions() {
  return (
      <figure className="tm-count failure-plate">
        <div><p className="figure-kicker">Controlled deformation study</p><h2><strong>39</strong> of 1,500</h2><p>Amber diamonds mark locations where low spread coincided with high spatial error across 11 cases. Each mark is one sampled location.</p></div>
        <svg viewBox="0 0 502 302" role="img" aria-label="Aggregate tally: 39 amber marks among 1,500 sampled locations. Marks are ordered by category and do not show anatomy.">
          <defs><pattern id="tm-tally" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.4" fill="#95b0a4"/></pattern><pattern id="tm-alert" width="10" height="10" patternUnits="userSpaceOnUse"><path d="m5 1 4 4-4 4-4-4z" fill="#ffc084"/></pattern></defs>
          <rect width="500" height="300" fill="url(#tm-tally)"/><rect width="390" height="10" fill="#243d36"/><rect width="390" height="10" fill="url(#tm-alert)"/>
        </svg>
      </figure>
  );
}

export function TrueMarginOverview() {
  return (
    <figure className="recorded-figure tm-overview publication-evidence">
      <div className="plate-heading"><span>Controlled study</span><span>10 anatomies</span></div>
      <h3>Registration spread and alignment error</h3>
      <p>Each anatomy has three synthetic deformations with known alignment errors.</p>
      <div className="tm-panel-grid">
        <div>
          <h4>Anatomy-level correlation</h4>
          <p>Each dot represents one anatomy. Higher values mean the indicator more consistently ranks larger errors above smaller ones.</p>
          <a className="tm-panel-link" href="/projects/publication/truemargin-association-publication.svg" aria-label="Open the anatomy correlations as a full-size vector figure">
            <Image
              src="/projects/publication/truemargin-association-publication.svg"
              width={800}
              height={720}
              alt="Ten anatomy-level correlations for registration spread and inverse-consistency error"
            />
          </a>
          <div className="tm-method-labels">
            <span>Registration spread<br /><strong>Median 0.6841</strong></span>
            <span>Inverse-consistency error<br /><strong>Median 0.7203</strong></span>
          </div>
          <p>The number of cases with a usable inverse-consistency result varies by anatomy.</p>
        </div>
        <div>
          <h4>Case-level correlations</h4>
          <p>Each point pairs registration spread with known error in one deformation case. Values below zero mean their ranks run in opposite directions.</p>
          <a className="tm-panel-link" href="/projects/publication/truemargin-cases-publication.svg" aria-label="Open the 30 case correlations as a full-size vector figure">
            <Image
              src="/projects/publication/truemargin-cases-publication.svg"
              width={800}
              height={720}
              alt="Thirty case correlations, including six below zero"
            />
          </a>
          <p><strong>Six correlations were negative.</strong></p>
          <p>Locations are nested within cases and anatomies.</p>
        </div>
      </div>
      <figcaption>
        Open either plot to enlarge its vector labels. A separate calibration study gave conservative bounds, some very wide. Clinical validation remains open.
      </figcaption>
      <details>
        <summary>Source tables and sampling units</summary>
        <p>Ten anatomies × three deformations × 50 locations. The source tables preserve exact values and case ordering.</p>
        <a href="https://github.com/Kushrishi/truemargin/blob/main/results/m5/m5_anatomy_comparator_table.csv">Anatomy-level results and valid-case counts</a>
        {" · "}
        <a href="https://github.com/Kushrishi/truemargin/blob/main/results/m5/m5_case_characterization.csv">Case-level results</a>
      </details>
    </figure>
  );
}

export function NativeBenchmarkPublication() {
  return (
    <figure className="recorded-figure publication-evidence">
      <div className="plate-heading"><span>C++ preprocessing</span><span>Whole-process time</span></div>
      <div className="native-traces">
        <header><p className="figure-kicker">Measured native replay</p><h2>Same outputs.<br /><i>Less preprocessing.</i></h2><p>108 frames · one Linux host</p></header>
        <div className="timing-pairs" role="group" aria-label="Paired whole-process times in seconds">{benchmark.pairs.map(pair =>
          <div key={pair.pair} className="timing-pair"><strong>Pair {pair.pair}</strong>
            {([["Baseline",pair.baseline_wall_seconds],["Crop-aware",pair.candidate_wall_seconds]] as const).map(([label,time])=>
              <div className="timing-row" key={label}><span>{label}</span><div><i style={{width:`${time/4.5*100}%`}} /></div><b>{time.toFixed(2)} s</b></div>
            )}
          </div>)}</div>
      </div>
      <figcaption>
        <strong>8.97% median paired reduction in whole-process time</strong>, with identical recorded model outputs.
        Three paired trials (six executions) of the same 108-frame workload on one Linux host using MobileNetV2 and ONNX Runtime CPU.
      </figcaption>
      <div className="table-scroll" role="region" aria-label="Recorded inference timings" tabIndex={0}>
      <table>
        <caption>Whole-process time (seconds)</caption>
        <thead><tr><th scope="col">Pair</th><th scope="col">Baseline</th><th scope="col">Candidate</th></tr></thead>
        <tbody>
          {benchmark.pairs.map((pair) => (
            <tr key={pair.pair}>
              <th scope="row">{pair.pair}</th>
              <td>{pair.baseline_wall_seconds.toFixed(6)}</td>
              <td>{pair.candidate_wall_seconds.toFixed(6)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <details>
        <summary>Inspect exact recorded timings</summary>
        <dl className="exact-timings">
          {timingLabels.map((pair) => (
            <div key={pair.pair}>
              <dt>Pair {pair.pair}: baseline (seconds)</dt><dd>{pair.baseline_wall_seconds}</dd>
              <dt>Pair {pair.pair}: candidate (seconds)</dt><dd>{pair.candidate_wall_seconds}</dd>
            </div>
          ))}
        </dl>
      </details>
      <p>
        The separately measured preprocessing stage had a 57.52% median paired reduction. Whole-process timing includes startup;
        cache and scheduling were not fully controlled. Results apply to this workload, not to inference systems generally.
        A later rerun with 40 randomized pairs on another host gave 56.7% and 8.5%, with exact 95% intervals that contain both original medians.
      </p>
      <p>
        <a href="/projects/native-asl-matched-wall-time.png">Original figure</a>
        {" · "}
        <a href="https://github.com/Kushrishi/autonomy-simulation-lab/blob/main/docs/assets/performance_data.json">Source measurements</a>
        {" · "}
        <a href="https://github.com/Kushrishi/autonomy-simulation-lab/blob/main/native/CONTROLLED_REPLAY_CASE_STUDY.md">Method and limitations</a>
      </p>
    </figure>
  );
}
