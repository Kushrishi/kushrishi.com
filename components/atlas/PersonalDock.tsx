import Link from "next/link";
import { ToolButton } from "../PortfolioTools";
import styles from "./ResearchAtlas.module.css";

export function PersonalDock({ onFollow }: { onFollow: () => void }) {
  return (
    <>
      <p>Discover the soundtrack and personal interests behind the portfolio.</p>
      <div className={styles.actionChoices}>
        <ToolButton tool="sound">
          <span><strong>Open sound controls</strong><small>Electric Dreams and A Kind Of Hope by Scott Buckley.</small></span>
          <span aria-hidden="true">→</span>
        </ToolButton>
        <Link href="/#about" onClick={onFollow}>
          <span><strong>Read biography</strong><small>Background, interests and life beyond engineering.</small></span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </>
  );
}
