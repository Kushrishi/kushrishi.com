import cases from "@/data/registration.json";

export type Plate = "capsule" | "truemargin" | "mrf" | "autonomy";

const correlationY = (rho: number) => 305 - rho * 195;

export function correlationEndpoint(id: string) {
  const sample = cases.find(row => row.id === id);
  if (!sample) throw new Error("Unknown registration case");
  return { x: 558, y: correlationY(sample.ice) };
}

function RegistrationPlate() {
  const y = correlationY;
  return (
    <g>
      <path fill="#d8d5bc" d="M73 34 679 44 673 410 67 397z" />
      <path fill="#f5f0d8" d="M80 27 688 35 679 402 73 390z" />
      <g fill="#243c36" fontFamily="Arial, sans-serif">
        <text x="116" y="74" fontSize="16">
          Spearman ρ with known spatial error
        </text>
        <text x="116" y="94" fontSize="12">Within each anatomy · negative values indicate an inverse association</text>
        <text x="207" y="374" fontSize="15" textAnchor="middle">
          Registration spread
        </text>
        <text x="558" y="374" fontSize="15" textAnchor="middle">
          Inverse consistency
        </text>
        {[-0.2, 0, 0.5, 1].map((value) => (
          <g key={value}>
            <path
              d={`M146 ${y(value)}h454`}
              stroke={value === 0 ? "#758377" : "#bec2ae"}
              strokeDasharray="2 5"
            />
            <text x="130" y={y(value) + 4} fontSize="12" textAnchor="end">
              {value.toFixed(1).replace("-", "−")}
            </text>
          </g>
        ))}
        {cases.map((c) => (
          <g key={c.id} stroke={c.id === "aaa0069" ? "#9c3f24" : "#386b62"}>
            <path
              d={`M207 ${y(c.spread)} 558 ${y(c.ice)}`}
              fill="none"
              strokeWidth="1.75"
            />
            <circle
              cx="207"
              cy={y(c.spread)}
              r="4.3"
              fill="#f5f0d8"
              strokeWidth="2"
            />
            <rect
              x="554.5"
              y={y(c.ice) - 3.5}
              width="7"
              height="7"
              fill="currentColor"
            />
          </g>
        ))}
      </g>
    </g>
  );
}

export function FieldAtlasArt({
  plate,
  loadImages,
}: {
  plate: Plate;
  loadImages: boolean;
}) {
  // The plate and the loupe render the same drawing through SVG <use>.
  // Keep the photographs out of the first viewport's network budget.
  const local = (path: string) => (loadImages ? path : undefined);
  switch (plate) {
    case "capsule":
      return (
        <>
          <g transform="rotate(-5 300 207)">
            <rect x="60" y="45" width="453" height="343" fill="#061e25" />
            <rect x="58" y="40" width="453" height="342" fill="#d3e3d8" />
            <image
              href={local("/precision/restored-frame.webp")}
              x="65"
              y="47"
              width="439"
              height="329.25"
            />
          </g>
          <g transform="rotate(6 566 240)">
            <rect x="473" y="135" width="202" height="216" fill="#071c21" />
            <rect x="469" y="130" width="202" height="216" fill="#fbf8ea" />
            <image
              href={local("/precision/restored-note.webp")}
              x="476"
              y="138"
              width="188"
              height="197.6"
            />
          </g>
        </>
      );
    case "truemargin":
      return <RegistrationPlate />;
    case "mrf":
      return (
        <>
          <g transform="rotate(-3 372 207)">
            <rect x="48" y="75" width="666" height="310" fill="#3a3029" />
            <rect x="45" y="68" width="666" height="311" fill="#f4ebd5" />
            <svg
              x="57"
              y="81"
              width="642"
              height="281"
              viewBox="0 80 1440 630"
              preserveAspectRatio="xMidYMid meet"
            >
              <image
                href={local("/projects/mrf-case-inspection-detail.png")}
                width="1440"
                height="725"
              />
            </svg>
          </g>
        </>
      );
    case "autonomy":
      return (
        <g transform="rotate(-3 376 205)">
          <rect x="63" y="46" width="630" height="345" fill="#0c1729" />
          <rect x="59" y="39" width="630" height="346" fill="#bacbd3" />
          <svg
            x="67"
            y="47"
            width="408"
            height="329"
            viewBox="31 180 700 570"
            preserveAspectRatio="xMidYMid slice"
          >
            <image
              href={local("/projects/asl-v1-current.webp")}
              width="1280"
              height="900"
            />
          </svg>
          <svg
            x="484"
            y="47"
            width="196"
            height="329"
            viewBox="801 90 448 518"
            preserveAspectRatio="xMidYMin slice"
          >
            <image
              href={local("/projects/asl-v1-current.webp")}
              width="1280"
              height="900"
            />
          </svg>
        </g>
      );
  }
}
