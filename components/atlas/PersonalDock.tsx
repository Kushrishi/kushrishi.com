import { Biography } from "../Biography";
import { ToolButton } from "../PortfolioTools";

export function PersonalDock() {
  return (
    <>
      <h3>Listening room</h3>
      <p>Electric Dreams and A Kind Of Hope by Scott Buckley.</p>
      <ToolButton tool="sound">Open Harbor FM</ToolButton>
      <Biography showHeading />
    </>
  );
}
