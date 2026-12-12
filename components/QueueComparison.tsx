import styles from "./QueueComparison.module.css";

// Transcribed from the linked generated demonstration. Keep the displayed precision.
const policies = [
  { name: "Highest model scores", gap: 11, score: "5.15", omitted: 11 },
  { name: "Score + ordinal separation", gap: 3, score: "3.24", omitted: 6 },
  { name: "Top score per chronology bin", gap: 3, score: "3.24", omitted: 6 },
  { name: "Uniform baseline", gap: 2, score: "2.14", omitted: 3 },
  { name: "Experimental: uniform-gap guarded scores", gap: 3, score: "2.4", omitted: 3 },
  { name: "Joint gap-guarded (experimental)", gap: 3, score: "3.12", omitted: 3 },
] as const;

export function QueueComparison() {
  return (
    <figure className={`project-figure ${styles.figure}`} aria-labelledby="queue-heading">
      <p className="figure-kicker">Generated sequence · 6 of 24 images selected</p>
      <h3 id="queue-heading">How many images in a row did each queue skip?</h3>
      <p>Choosing the six highest scores leaves 11 images in a row outside the queue. With evenly spaced picks, the longest gap is three.</p>
      <h4>Longest omitted span <span>(images)</span></h4>
      <ol className={styles.plot}>
        {policies.map(policy => (
          <li key={policy.name}>
            <span>{policy.name}</span>
            <div className={styles.track} aria-hidden="true"><i style={{ width: `${100 * policy.omitted / 12}%` }} /></div>
            <strong>{policy.omitted}</strong>
          </li>
        ))}
      </ol>
      <details>
        <summary>Compare all three queue measures</summary>
        <p className={styles.tableHint}>Scroll the table sideways to compare every measure.</p>
        <div className={styles.scroll} role="region" tabIndex={0} aria-label="All six policies and three recorded measures">
          <table>
            <caption>Generated review queue, identical six-image budget</caption>
            <thead><tr><th scope="col">Policy</th><th scope="col">Worst nearest-position gap</th><th scope="col">Raw score sum</th><th scope="col">Longest omitted span (images)</th></tr></thead>
            <tbody>{policies.map(policy => (
              <tr key={policy.name}><th scope="row">{policy.name}</th><td>{policy.gap}</td><td>{policy.score}</td><td>{policy.omitted}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </details>
      <figcaption>All 24 generated images remain available to the reviewer. The clinical-image selection study below uses a separate set of annotations. <a href="/images/capsule-review/synthetic-policy-comparison.png">Original software capture</a></figcaption>
    </figure>
  );
}
