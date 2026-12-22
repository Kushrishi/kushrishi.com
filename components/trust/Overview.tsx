import Link from "next/link";
import { work } from "@/lib/work";
import { LEVELS, STATUS, trustById } from "@/lib/trust";
import styles from "./Trust.module.css";

// Every result in every project, placed by the evidence it was checked on.
// The empty right-hand column is the point: nothing has reached outside use yet.
// Column names longer than a column wraps onto two lines at the middle space.
function nameLines(name: string) {
  if (name.length <= 16) return [name];
  const words = name.split(" ");
  let best = 1;
  for (let i = 1; i < words.length; i++) if (Math.abs(words.slice(0, i).join(" ").length - name.length / 2) < Math.abs(words.slice(0, best).join(" ").length - name.length / 2)) best = i;
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

export function Overview() {
  const W = 820, left = 200, top = 70, rowH = 50, colW = (W - left - 10) / 5;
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
            <text className={styles.colName} x={cx(l.n)} y={38} textAnchor="middle">{nameLines(l.name).map((t, k) => <tspan key={k} x={cx(l.n)} dy={k ? 14 : 0}>{t}</tspan>)}</text>
          </g>
        ))}
        {work.map((p, i) => {
          const rowY = top + rowH * i + rowH / 2 - 4, y = rowY;
          // More results than fit across a column go on two lines.
          const perLine = Math.floor((colW - 24) / 18) + 1;
          const claims = trustById[p.id].claims;
          return (
            <g key={p.id}>
              <text className={styles.rowName} x={0} y={y + 5}>{p.title}</text>
              {claims.map(c => {
                const same = claims.filter(d => d.evidence.level === c.evidence.level);
                const lines = same.length > perLine ? 2 : 1;
                const n = Math.ceil(same.length / lines);
                const k = same.indexOf(c) % n, line = Math.floor(same.indexOf(c) / n);
                const inLine = line === lines - 1 ? same.length - n * line : n;
                const step = Math.min(20, (colW - 24) / Math.max(inLine - 1, 1));
                const x = cx(c.evidence.level) + (k - (inLine - 1) / 2) * step;
                const y = rowY + (lines === 2 ? (line ? 10 : -10) : 0);
                const tip = <title>{`${c.question} ${STATUS[c.status]}.`}</title>;
                if (c.status === "reported") return <rect key={c.id} className={styles.ptReported} x={x - 5.5} y={y - 5.5} width={11} height={11}>{tip}</rect>;
                const cls = c.status === "shown" ? styles.ptShown : c.status === "unclear" ? styles.ptUnclear : styles.ptNot;
                return <circle key={c.id} className={cls} cx={x} cy={y} r={7}>{tip}</circle>;
              })}
            </g>
          );
        })}
      </svg>
      <figcaption>
        One dot per result. <span className={styles.keyShown}>Filled</span>: criterion met. <span className={styles.keyUnclear}>Ringed</span>: inconclusive. <span className={styles.keyNot}>Hollow</span>: criterion not met. <span className={styles.keyNot}>Square</span>: reported, no pass mark (a rank or a measured amount). {" "}
        Each project page lists its results in full, for example <Link href="/research/truemargin#trust">TrueMargin</Link>.
      </figcaption>
    </figure>
  );
}
