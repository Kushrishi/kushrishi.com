/* eslint-disable @next/next/no-img-element -- ImageResponse renders native image elements. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export type SocialCardKind = "home" | "capsule" | "tm" | "mrf" | "asl";

const ink = "#0b121c";
const paper = "#e0e9e6";
const muted = "#a4b8c2";
const mint = "#a1ded0";
const line = "#314551";

// Static instances of the site's Manrope font; see app/fonts/OFL.txt.
// ImageResponse accepts TTF, but not the WOFF2 used by the website itself.
const mediumFont = readFile(join(process.cwd(), "app/fonts/manrope-social-500.ttf"));
const boldFont = readFile(join(process.cwd(), "app/fonts/manrope-social-700.ttf"));
const capsuleCapture = readFile(join(process.cwd(), "public/images/capsule-review/viewer-desktop.png"), "base64");
const mrfCapture = readFile(join(process.cwd(), "public/projects/mrf-case-inspection-detail.png"), "base64");

const copy = {
  home: {
    eyebrow: "GNSS ANALYST AT XONA",
    title: ["Engineering.", "Applied research."],
    description: "Independent projects, professional experience and CV.",
    foot: "Projects · Experience · CV",
    accent: mint,
    titleSize: 62,
  },
  capsule: {
    eyebrow: "CAPSULE REVIEW",
    title: ["Review images.", "Compare queues."],
    description: "Local review, annotations and export.",
    foot: "Independent research software",
    accent: "#e9a598",
    titleSize: 61,
  },
  tm: {
    eyebrow: "TRUEMARGIN",
    title: ["Registration", "Error Study"],
    description: "Image-registration error and uncertainty.",
    foot: "Controlled methods study",
    accent: mint,
    titleSize: 67,
  },
  mrf: {
    eyebrow: "MODEL REGRESSION FORENSICS",
    title: ["Inspect changed", "predictions."],
    description: "Compare saved classifier outputs.",
    foot: "Local HTML reports",
    accent: "#b7a8d8",
    titleSize: 61,
  },
  asl: {
    eyebrow: "AUTONOMY SIMULATION LAB",
    title: ["Replay recordings.", "Compare outputs."],
    description: "C++ / Python tools and a browser simulator.",
    foot: "Recorded and simulated data",
    accent: "#d8bc88",
    titleSize: 56,
  },
} as const;

function WorkIcon({ kind }: { kind: "software" | "measurement" | "evaluation" }) {
  return (
    <svg width="54" height="54" viewBox="0 0 54 54">
      <rect x="5" y="5" width="44" height="44" rx="6" fill="#132832" stroke="#587c81" strokeWidth="1.5" />
      {kind === "software" ? (
        <path d="m20 18-8 9 8 9m14-18 8 9-8 9m-4-23-6 28" fill="none" stroke={mint} strokeWidth="1.5" />
      ) : kind === "measurement" ? (
        <g fill="none" stroke={mint} strokeWidth="1.5">
          <circle cx="27" cy="27" r="9" /><path d="M27 12v9m0 12v9M12 27h9m12 0h9" />
        </g>
      ) : (
        <g fill="none" stroke={mint} strokeWidth="1.5">
          <path d="M14 19h26M14 35h26" /><circle cx="23" cy="19" r="4" fill="#132832" /><circle cx="32" cy="35" r="4" fill="#132832" />
        </g>
      )}
    </svg>
  );
}

function HomeVisual() {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", padding: "29px 30px" }}>
      <div style={{ display: "flex", color: muted, fontSize: 18, letterSpacing: "0.08em", marginBottom: 17 }}>
        SELECTED WORK
      </div>
      {[
        { name: "Software", description: "Tools and workflows", kind: "software" as const },
        { name: "Measurement", description: "Spatial data and estimation", kind: "measurement" as const },
        { name: "Evaluation", description: "Comparison and verification", kind: "evaluation" as const },
      ].map((project) => (
        <div key={project.name} style={{ display: "flex", alignItems: "center", height: 100, borderTop: `1px solid ${line}` }}>
          <div style={{ display: "flex", marginRight: 19 }}><WorkIcon kind={project.kind} /></div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 29, fontWeight: 700, letterSpacing: "-0.035em" }}>{project.name}</div>
            <div style={{ display: "flex", color: muted, fontSize: 20, marginTop: 7 }}>{project.description}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ScreenshotVisual({ kind, source }: { kind: "capsule" | "mrf"; source: string }) {
  const capsule = kind === "capsule";
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", height: 67, padding: "0 25px", fontSize: 24, color: paper }}>
        <span style={{ display: "flex", width: 8, height: 8, borderRadius: "50%", background: capsule ? "#e9a598" : "#b7a8d8", marginRight: 13 }} />
        {capsule ? "Demo · synthetic frames" : "Saved-prediction report"}
      </div>
      <div style={{ display: "flex", width: 504, height: 279, overflow: "hidden", position: "relative", background: "#fff" }}>
        <img
          alt={capsule
            ? "Actual Capsule Review interface with synthetic software-test frames and the review panel"
            : "Actual report capture comparing expected, baseline and candidate labels"}
          src={`data:image/png;base64,${source}`}
          width={capsule ? 614 : 820}
          height={capsule ? 503.14 : 412.85}
          style={{ position: "absolute", maxWidth: capsule ? 614 : 820, left: capsule ? -98 : -300, top: capsule ? -105 : -131 }}
        />
      </div>
      <div style={{ display: "flex", padding: "17px 25px", fontSize: 20, color: muted }}>
        {capsule ? "Actual application capture" : "Banking77 · actual report capture"}
      </div>
    </div>
  );
}

function StudyVisual() {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", padding: "28px 30px" }}>
      <div style={{ display: "flex", color: muted, fontSize: 18, letterSpacing: "0.07em", marginBottom: 17 }}>
        METHOD SCHEMATIC
      </div>
      <svg width="444" height="173" viewBox="0 0 444 173">
        <defs>
          <pattern id="study-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0H0v24" fill="none" stroke="#35535e" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x="15" y="14" width="170" height="139" rx="6" fill="#0e1c26" stroke="#759b9f" />
        <rect x="15" y="14" width="170" height="139" rx="6" fill="url(#study-grid)" />
        <rect x="57" y="44" width="74" height="74" rx="3" fill="#153b43" stroke={mint} strokeWidth="2" />
        <path d="M79 81h29m-15-15v29" stroke={mint} strokeWidth="2" />
        <path d="M203 84h35m-8-8 8 8-8 8" fill="none" stroke={muted} strokeWidth="2" />
        <rect x="257" y="14" width="170" height="139" rx="6" fill="#0e1c26" stroke="#759b9f" />
        <rect x="257" y="14" width="170" height="139" rx="6" fill="url(#study-grid)" />
        <path d="m300 48 74-12 10 78-76 14Z" fill="#153b43" stroke={mint} strokeWidth="2" />
        <path d="m320 84 28-4m-16-12 4 29" stroke={mint} strokeWidth="2" />
        <path d="M295 43h74v74h-74Z" fill="none" stroke="#d8bc88" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.8" />
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", color: muted, fontSize: 19, padding: "0 8px", marginTop: 3 }}>
        <span>Known deformation</span><span>Registration estimate</span>
      </div>
      <div style={{ display: "flex", marginTop: 25, paddingTop: 20, borderTop: `1px solid ${line}`, fontSize: 27, lineHeight: 1.3, letterSpacing: "-0.025em" }}>
        Compare ensemble spread with known spatial error.
      </div>
    </div>
  );
}

function ReplayVisual() {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", padding: "29px 30px" }}>
      <div style={{ display: "flex", color: muted, fontSize: 18, letterSpacing: "0.08em", marginBottom: 17 }}>
        NATIVE REPLAY WORKFLOW
      </div>
      {[
        ["01", "Verify the recording"],
        ["02", "Run CPU inference"],
        ["03", "Compare model outputs"],
      ].map(([number, label]) => (
        <div key={number} style={{ display: "flex", alignItems: "center", height: 83, borderTop: `1px solid ${line}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 42, height: 42, border: "1px solid #8b7a5c", color: "#d8bc88", fontSize: 20, borderRadius: 6, marginRight: 21 }}>{number}</div>
          <div style={{ display: "flex", fontSize: 27, letterSpacing: "-0.025em" }}>{label}</div>
        </div>
      ))}
      <div style={{ display: "flex", color: muted, fontSize: 20, borderTop: `1px solid ${line}`, paddingTop: 18 }}>
        Plus an educational browser simulator
      </div>
    </div>
  );
}

export function SocialCard({ kind = "home", screenshot }: { kind?: SocialCardKind; screenshot?: string }) {
  const info = copy[kind];
  return (
    <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", background: ink, color: paper, fontFamily: "Manrope", fontWeight: 500, overflow: "hidden" }}>
      <div style={{ display: "flex", position: "absolute", left: 56, top: 44, fontSize: 23, fontWeight: 700, letterSpacing: "-0.035em" }}>Kush Rishi</div>
      <div style={{ display: "flex", position: "absolute", right: 56, top: 49, color: muted, fontSize: 17, letterSpacing: "0.08em" }}>{kind === "home" ? "PERSONAL PORTFOLIO" : "INDEPENDENT RESEARCH + ENGINEERING"}</div>
      <div style={{ display: "flex", position: "absolute", left: 56, top: 102, width: 1088, height: 1, background: line }} />

      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 56, top: 151, width: 545 }}>
        <div style={{ display: "flex", color: info.accent, fontSize: kind === "mrf" ? 19 : 21, fontWeight: 700, letterSpacing: "0.055em", marginBottom: 25 }}>{info.eyebrow}</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: info.titleSize, lineHeight: 1.1, letterSpacing: "-0.055em" }}>
          {info.title.map((text, index) => <div key={text} style={{ display: "flex", color: index === 1 ? info.accent : paper, whiteSpace: "nowrap" }}>{text}</div>)}
        </div>
        <div style={{ display: "flex", fontSize: 27, lineHeight: 1.45, color: muted, width: 480, marginTop: 27 }}>{info.description}</div>
      </div>

      <div style={{ display: "flex", position: "absolute", left: 640, top: 141, width: 504, height: 402, border: `1px solid ${line}`, borderTop: `2px solid ${info.accent}`, borderRadius: 10, background: "#10202b", overflow: "hidden" }}>
        {kind === "home" ? <HomeVisual /> : kind === "tm" ? <StudyVisual /> : kind === "asl" ? <ReplayVisual /> : <ScreenshotVisual kind={kind} source={screenshot ?? ""} />}
      </div>

      <div style={{ display: "flex", position: "absolute", left: 56, bottom: 65, width: 1088, height: 1, background: line }} />
      <div style={{ display: "flex", position: "absolute", left: 56, bottom: 27, color: paper, fontSize: 23 }}>kushrishi.com</div>
      <div style={{ display: "flex", position: "absolute", right: 56, bottom: 29, color: muted, fontSize: 21 }}>{info.foot}</div>
    </div>
  );
}

export async function renderSocialCard(kind: SocialCardKind) {
  const [medium, bold, screenshot] = await Promise.all([
    mediumFont,
    boldFont,
    kind === "capsule" ? capsuleCapture : kind === "mrf" ? mrfCapture : undefined,
  ]);
  return new ImageResponse(<SocialCard kind={kind} screenshot={screenshot} />, {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Manrope", data: medium, weight: 500, style: "normal" },
      { name: "Manrope", data: bold, weight: 700, style: "normal" },
    ],
  });
}
