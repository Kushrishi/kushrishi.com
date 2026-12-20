import Link from "next/link";
import { work } from "@/lib/work";
import { LEVELS, STATUS, trustById } from "@/lib/trust";
import styles from "./Trust.module.css";

// Every result in every project, placed by the evidence it was checked on.
// The empty right-hand column is the point: nothing has reached outside use yet.
export function Overview() {
  const W = 820, left = 200, top = 58, rowH = 46, colW = (W - left - 10) / 5;
  const H = top + rowH * work.length + 10;
  const cx = (level: number) => left + colW * (level - 0.5);
  return (
    <figure className={styles.overview}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="overview-title overview-desc">
        <title id="overview-title">Every result by evidence level</title>
        <desc id="overview-desc">{work.map(p => `${p.title}: ${trustById[p.id].claims.map(c => `level ${c.evidence.level} ${STATUS[c.status].toLowerCase()}`).join(", ")}`).join(". ")}. No result has reached level 5.</desc>
        {LEVELS.map(l => (
          <g key={l.n}>
            <rect className={l.n === 5 ? styles.colEmpty : styles.col} x={left + colW * (l.n - 1) + 2} y={top - 8} width={colW - 4} height={rowH * work.length + 8} rx={4} />
            <text className={styles.colNum} x={cx(l.n)} y={20} textAnchor="middle">{l.n}</text>
            <text className={styles.colName} x={cx(l.n)} y={38} textAnchor="middle">{l.name}</text>
          </g>
        ))}
        {work.map((p, i) => {
          const y = top + rowH * i + rowH / 2 - 4;
          const claims = trustById[p.id].claims;
          return (
            <g key={p.id}>
              <text className={styles.rowName} x={0} y={y + 5}>{p.title}</text>
              {claims.map(c => {
                const same = claims.filter(d => d.evidence.level === c.evidence.level);
                const k = same.indexOf(c);
                const x = cx(c.evidence.level) + (k - (same.length - 1) / 2) * 20;
                const cls = c.status === "shown" ? styles.ptShown : c.status === "unclear" ? styles.ptUnclear : styles.ptNot;
                return <circle key={c.id} className={cls} cx={x} cy={y} r={7}><title>{`${c.question} ${STATUS[c.status]}.`}</title></circle>;
              })}
            </g>
          );
        })}
      </svg>
      <figcaption>
        One dot per result. <span className={styles.keyShown}>Filled</span>: criterion met. <span className={styles.keyUnclear}>Ringed</span>: inconclusive. <span className={styles.keyNot}>Hollow</span>: criterion not met. {" "}
        Each project page lists its results in full, for example <Link href="/research/truemargin#trust">TrueMargin</Link>.
      </figcaption>
    </figure>
  );
}
