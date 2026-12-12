import Image from "next/image";

export function RegressionVisual() {
  const rows = [
    ["Label overlap", 1, 1],
    ["Lexical similarity", 1, 1],
    ["Grad-Dot", 1, 5],
    ["TracIn", 1, 5],
    ["Random reference", 3, 3],
  ] as const;

  return (
    <div className="rank-plate">
      <div className="plate-heading"><span>Banking77</span><span>Two constructed benchmarks</span></div>
      <h3>Simple baselines found<br />both planted changes.</h3>
      <div className="diagnostic-flow" role="group" aria-label="Study workflow">
        <div><small>Training change</small>Baseline → retrained model</div>
        <div><small>Evaluation</small>Rank five candidate changes</div>
        <div className="flow-outcome"><small>Separate repair example</small>Two repairs → same predictions</div>
      </div>
      <table>
        <caption>Rank of the planted training change. 1 is best; 5 is last.</caption>
        <thead><tr><th scope="col">Diagnostic</th><th scope="col">Benchmark A</th><th scope="col">Benchmark B</th></tr></thead>
        <tbody>
          {rows.map(([name, a, b]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td><span className="rank-cell"><i style={{ width: `${a * 18}%` }} />{a}</span></td>
              <td><span className="rank-cell"><i style={{ width: `${b * 18}%` }} />{b}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="plot-note">
        The constructed labels give simple baselines a shortcut. Repeated training runs are not additional independent benchmarks.
      </p>
    </div>
  );
}

export function SimulatorVisual() {
  return (
    <figure className="simulator-plate">
      <div className="plate-heading"><span>Navigation & Replay</span><span>Browser demo</span></div>
      <a className="simulator-launch" href="https://kushrishi.github.io/autonomy-simulation-lab/">
        <Image
          unoptimized src="/projects/asl-v1-current.webp"
          width={1280}
          height={900}
          alt="Preview of an A-star route through weighted terrain beside position-estimation results"
          sizes="(max-width: 800px) 100vw, 55vw"
        />
        <span className="simulator-launch-label">Open the live simulator <span aria-hidden="true">↗</span></span>
      </a>
      <figcaption>Preview of a completed A* run with simulated measurements. Select the image to open the interactive browser simulator.</figcaption>
    </figure>
  );
}

export function ReleaseInvestigationVisual() {
  return (
    <figure className="recorded-figure">
      <div className="plate-heading"><span>Banking77</span><span>1,969 matched predictions</span></div>
      <h3>Eight decisions changed.</h3>
      <ul className="change-counts"><li><b>3</b><span>Corrections</span></li><li><b>3</b><span>New errors</span></li><li><b>2</b><span>Different wrong labels</span></li></ul>
      <a href="/projects/mrf-release-investigation-real.png" aria-label="Open the full Prediction Diff report screenshot">
        <Image
          unoptimized src="/projects/mrf-case-inspection-detail.png"
          width={1440}
          height={725}
          alt="Detail of the classifier report showing the filter controls and eight changed predictions"
          sizes="(max-width: 800px) 100vw, 900px"
        />
      </a>
      <figcaption>
        Both releases correctly classified 1,734 of the 1,969 messages. The report shows the eight that changed labels.
        {" "}Banking77: PolyAI, Casanueva et al. (2020), <a href="https://github.com/PolyAI-LDN/task-specific-datasets">source</a>,
        {" "}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
        Case selection, predictions and grouping were added for this example.
        {" "}<a href="https://github.com/Kushrishi/model-regression-forensics/blob/main/docs/deployment-comparison.md#published-report-capture">Example details</a>.
      </figcaption>
    </figure>
  );
}
