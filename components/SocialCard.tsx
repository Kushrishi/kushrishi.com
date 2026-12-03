import records from "@/data/registration.json";

type Props = { kind?: "home" | "capsule" | "tm" | "mrf" | "asl" };

export function SocialCard({ kind = "home" }: Props) {
  const correlationX = (value: number) => 20 + ((value + 0.5) / 1.5) * 350;
  const info = {
    home: {
      name: "Kush Rishi",
      sub: "Biomedical imaging and engineering.",
      color: "#284bea",
      label: "BIOMEDICAL WORK",
      foot: "Experience · Projects · CV",
    },
    capsule: {
      name: "Capsule Review",
      sub: "Image review and frame-selection research.",
      color: "#284bea",
      label: "MEAN RUN RECALL · 10% OF IMAGES",
      foot: "Locked Galar study · Six positive-run examinations",
    },
    tm: {
      name: "TrueMargin",
      sub: "Image-registration error and uncertainty.",
      color: "#6b4c9a",
      label: "ANATOMY-LEVEL CORRELATIONS",
      foot: "30 controlled cases · 10 anatomies",
    },
    mrf: {
      name: "Model Regression Forensics",
      sub: "Inspect changed classifier predictions.",
      color: "#a6532e",
      label: "SAVED-PREDICTION COMPARISON",
      foot: "1,969 Banking77 cases · Local HTML report",
    },
    asl: {
      name: "Autonomy Simulation Lab",
      sub: "Replay sensor data. Compare outputs.",
      color: "#136c64",
      label: "RECORDING COMPARISON",
      foot: "C++ · Python · Browser simulator",
    },
  }[kind];

  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#fafbfc",
        color: "#192132",
        padding: 56,
        position: "relative",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 590,
          paddingRight: 30,
        }}
      >
        <div style={{ display: "flex", fontSize: 16, letterSpacing: "0.08em", color: "#586170" }}>
          {kind === "home" ? "PORTFOLIO" : "KUSH RISHI / SELECTED WORK"}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 66,
            letterSpacing: "-0.045em",
            lineHeight: 1.05,
            marginTop: 90,
          }}
        >
          {info.name}
        </div>
        <div style={{ display: "flex", fontSize: 29, lineHeight: 1.35, color: info.color, marginTop: 24 }}>
          {info.sub}
        </div>
        <div style={{ display: "flex", fontSize: 17, lineHeight: 1.5, color: "#586170", marginTop: "auto" }}>
          {info.foot}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 470,
          background: info.color,
          color: "#fff",
          padding: 28,
          justifyContent: "center",
        }}
      >
        <div style={{ display: "flex", fontSize: kind === "home" ? 18 : 13, letterSpacing: "0.04em", marginBottom: 24 }}>
          {info.label}
        </div>
        {kind === "home" ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[
              ["Capsule Review", "Local image review and annotations"],
              ["TrueMargin", "Image-registration uncertainty"],
            ].map(([name, description]) => (
              <div key={name} style={{ display: "flex", flexDirection: "column", padding: "24px 0", borderBottom: "1px solid #8298f4" }}>
                <span style={{ fontSize: 34, lineHeight: 1.25 }}>{name}</span>
                <span style={{ fontSize: 19, lineHeight: 1.4, marginTop: 12 }}>{description}</span>
              </div>
            ))}
            <span style={{ fontSize: 18, lineHeight: 1.4, marginTop: 28 }}>Supporting work: classifier comparisons, simulation and replay</span>
          </div>
        ) : kind === "capsule" ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[ ["Score per bin", "49.35%"], ["Uniform sampling", "50.62%"] ].map(([name, value]) => (
              <div key={name} style={{ display: "flex", flexDirection: "column", padding: "26px 0", borderBottom: "1px solid #8298f4" }}>
                <span style={{ fontSize: 24 }}>{name}</span>
                <span style={{ fontSize: 52, marginTop: 12 }}>{value}</span>
              </div>
            ))}
            <span style={{ fontSize: 16, marginTop: 24 }}>Annotation runs, not adjudicated lesions</span>
          </div>
        ) : kind === "tm" ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", position: "relative", width: 410, height: 330 }}>
              <svg width="410" height="296" viewBox="0 0 410 296">
                {[-0.5, 0, 0.5, 1].map((value) => (
                  <line key={value} x1={correlationX(value)} x2={correlationX(value)} y1="8" y2="292" stroke="#dcccf0" opacity="0.35" />
                ))}
                {records.map((record, i) => (
                  <g key={record.id}>
                    <line x1={correlationX(record.spread)} x2={correlationX(record.ice)} y1={20 + i * 29} y2={20 + i * 29} stroke="#dcccf0" />
                    <circle cx={correlationX(record.ice)} cy={20 + i * 29} r="6" fill="#efb17e" />
                    <circle cx={correlationX(record.spread)} cy={20 + i * 29} r="6" fill="#fff" />
                  </g>
                ))}
              </svg>
              {[-0.5, 0, 0.5, 1].map((value) => (
                <div key={value} style={{ display: "flex", justifyContent: "center", position: "absolute", left: correlationX(value) - 18, top: 298, width: 36, fontSize: 13, lineHeight: 1.2 }}>
                  {value.toFixed(1)}
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "center", position: "absolute", top: 317, width: 410, fontSize: 12, lineHeight: 1 }}>Rank correlation with error (Spearman ρ)</div>
            </div>
            <div style={{ display: "flex", fontSize: 15 }}>
              White: ensemble spread · Amber: ICE
            </div>
          </div>
        ) : kind === "mrf" ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[
              ["Changed predictions", "8"],
              ["New errors", "3"],
              ["Corrections", "3"],
            ].map(([name, value]) => (
              <div key={name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "22px 0", borderBottom: "1px solid #d9a487" }}>
                <span style={{ fontSize: 24 }}>{name}</span>
                <span style={{ fontSize: 44 }}>{value}</span>
              </div>
            ))}
            <span style={{ fontSize: 16, lineHeight: 1.4, marginTop: 24 }}>Two other changes remained incorrect.</span>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[
              "01   Check the recording",
              "02   Run CPU inference",
              "03   Compare changed frames",
            ].map((step) => (
              <div key={step} style={{ display: "flex", fontSize: 21, padding: "24px 0", borderBottom: "1px solid #7bb5af" }}>
                {step}
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ display: "flex", position: "absolute", bottom: 18, right: 56, fontSize: 15, color: "#586170" }}>
        kushrishi.com
      </div>
    </div>
  );
}
