const report =
  "https://github.com/Kushrishi/capsule-review-public/blob/main/research/docs/GALAR_UNSEEN_11_20_RESULTS.md";
const policies = [
  { label: "Score per chronological bin", recall: 49.35 },
  { label: "Uniform sampling", recall: 50.62 },
];

export function CapsuleEvidence() {
  return (
    <figure className="run-comparison">
      <div className="run-title">
        <p>Locked frame-selection study</p>
        <h3>Which sequences did the queue reach?</h3>
      </div>
      <div className="run-plot">
        <p>Mean positive-run recall at a 10% image budget</p>
        {policies.map(({ label, recall }) => (
          <div className="run-row" key={label}>
            <div>
              {label}
              <strong>{recall.toFixed(2)}%</strong>
            </div>
            <span aria-hidden="true">
              <i style={{ width: recall + "%" }} />
            </span>
          </div>
        ))}
        <div className="run-axis" aria-hidden="true">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>
      <figcaption>
        A run is a sequence of consecutive positive labels. Each of the six
        examinations with positive runs has equal weight. The score-guided
        policy had lower mean run recall at the primary budget.{" "}
        <a href={report}>Read the locked result</a>.
      </figcaption>
    </figure>
  );
}
