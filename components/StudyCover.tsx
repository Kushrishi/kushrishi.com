import { TrueMarginComparison } from "./TrueMarginComparison";
import Image from "next/image";
const covers: Record<string, { src: string; caption: string; alt: string }> = {
  "03": {
    src: "/projects/mrf-case-inspection-detail.png",
    caption: "Eight predictions changed. For “Will this card work at any ATM?” the baseline returned “card acceptance” and the candidate returned the expected label, “atm support”.",
    alt: "Case-level evidence in the prediction comparison report",
  },
  "04": {
    src: "/projects/autonomy.jpg",
    caption: "The browser simulator’s warehouse scenario, with a planned route and controls for introducing obstacles.",
    alt: "A warehouse grid showing the planned route beside the path-planning controls",
  },
};
export function StudyCover({ number }: { number: string }) {
  if (number === "02") return <TrueMarginComparison />;
  if (number === "01") return (
    <figure className="study-cover capsule-detail-cover">
      <div className="capsule-evidence-pair">
        <Image src="/precision/restored-frame.webp" alt="Generated frame 8 of 24, showing a circle on a test grid" width={640} height={480} unoptimized />
        <div><h2>A saved review, reopened</h2>
          <p>Two six-frame queues were compared. The reviewer bookmarked frame 8, added a note and opened the saved ZIP in an empty workspace.</p>
          <Image src="/precision/restored-note.webp" alt="Checked bookmark and restored note: Revisit the circle on generated frame 8." width={295} height={310} unoptimized />
        </div>
      </div>
      <figcaption>Details from the restored workspace. The images and queue scores are generated examples. <a href="#workflow-film">Watch the 18-second recording</a> · <a href="/images/capsule-review/viewer-desktop.png">Full viewer screenshot</a></figcaption>
    </figure>
  );
  const c = covers[number];
  return (
    <figure className="study-cover">
      <a
        href={c.src}
        aria-label="Open the study figure at full size"
      >
        <Image
          unoptimized
          src={c.src}
          width={1000}
          height={580}
          alt={c.alt}
          loading="eager"
        />
      </a>
      <figcaption>{c.caption}</figcaption>
    </figure>
  );
}
