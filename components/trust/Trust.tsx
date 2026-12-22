import { LEVELS, STATUS, rangeLabel, rangeText, valueText, withUnit, type Claim, type TrustReport } from "@/lib/trust";
import styles from "./Trust.module.css";

// One small number line per result: the value as a dot, the interval as a bar.
// A spread is drawn dashed because it is variation across cases, not uncertainty.
function Strip({ claim }: { claim: Claim }) {
  const W = 320, H = 34, pad = 14;
  const { value, range } = claim;
  const pts = [value.value, ...(range ? [range.low.value, range.high.value] : [])];
  let lo = Math.min(...pts), hi = Math.max(...pts);
  const crossesZero = lo < 0 && hi > 0;
  if (lo === hi) { lo -= 1; hi += 1; }
  const span = hi - lo;
  lo -= span * 0.15; hi += span * 0.15;
  const x = (v: number) => pad + ((v - lo) / (hi - lo)) * (W - 2 * pad);
  const label = range
    ? `${rangeLabel(claim)} from ${withUnit(range.low.text, claim.unit)} to ${withUnit(range.high.text, claim.unit)}, value ${withUnit(value.text, claim.unit)}`
    : `Value ${valueText(claim)}, no range`;
  return (
    <svg className={styles.strip} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <line className={styles.axis} x1={pad} x2={W - pad} y1={H / 2} y2={H / 2} />
      {crossesZero && <line className={styles.zero} x1={x(0)} x2={x(0)} y1={4} y2={H - 4} />}
      {range && (
        <line
          className={range.kind === "spread" ? styles.spread : styles.bar}
          x1={x(range.low.value)} x2={x(range.high.value)} y1={H / 2} y2={H / 2}
        />
      )}
      <circle className={styles.dot} cx={x(value.value)} cy={H / 2} r={5} />
    </svg>
  );
}

export function Ladder({ level }: { level: number }) {
  return (
    <span className={styles.ladder} role="img" aria-label={`Evidence level ${level} of 5`}>
      {LEVELS.map(l => <span key={l.n} className={l.n <= level ? styles.on : styles.off} />)}
    </span>
  );
}

export function StatusTag({ status }: { status: Claim["status"] }) {
  const cls = status === "shown" ? styles.shown : status === "unclear" ? styles.unclear : status === "reported" ? styles.reported : styles.notShown;
  return <span className={`${styles.status} ${cls}`}>{STATUS[status]}</span>;
}

export function ClaimCard({ claim }: { claim: Claim }) {
  const level = LEVELS[claim.evidence.level - 1];
  const r = claim.range;
  return (
    <article className={styles.claim} id={`trust-${claim.id}`}>
      <header>
        <StatusTag status={claim.status} />
        <h3>{claim.question}</h3>
      </header>
      <p className={styles.answer}>{claim.answer}</p>
      <div className={styles.figure}>
        <p className={styles.value}>{valueText(claim)}</p>
        <Strip claim={claim} />
      </div>
      <details className={styles.more}>
        <summary>Number, uncertainty and what it was checked on</summary>
      <dl className={styles.rows}>
        <div><dt>Number</dt><dd>{claim.measure}</dd></div>
        <div><dt>Uncertainty</dt><dd>{r
          ? <>{rangeLabel(claim)}: {rangeText(claim)} ({r.method})</>
          : <>None given: {claim.noRangeBecause}</>}</dd></div>
        <div><dt>Checked on</dt><dd><Ladder level={claim.evidence.level} /> Level {level.n}, {level.name.toLowerCase()}: {claim.evidence.data}. {claim.evidence.planFixedFirst ? "Plan fixed before the result was seen." : "Plan not fixed in advance."}</dd></div>
        <div><dt>Does not show</dt><dd>{claim.limits.map(l => (l.endsWith(".") ? l : `${l}.`)).join(" ")}</dd></div>
      </dl>
      </details>
      <p className={styles.source}><a href={claim.details}>Details</a></p>
    </article>
  );
}

// The section that closes every project page.
export function TrustSection({ report }: { report: TrustReport }) {
  return (
    <>
      <p>Each result in the same five parts used in every project: the answer, the number, its uncertainty, what it was checked on and what it does not show. A script checks every number against the result file that produced it. <a href="/trust">About this format</a>.</p>
      <div className={styles.claims}>
        {report.claims.map(c => <ClaimCard key={c.id} claim={c} />)}
      </div>
      <p className={styles.next}><strong>Next check.</strong> {report.nextCheck}</p>
      <p className={styles.source}><a href={report.report}>Trust report in the repository</a> · {report.source.repository} at {report.source.commit.slice(0, 7)}</p>
    </>
  );
}
