import { TrueMarginLead } from "./TrueMarginLead";
import { BreathLensLead } from "./BreathLensLead";
import { CapsuleWaffle } from "./CapsuleWaffle";
import { ProjectFigure } from "./figures/Figures";
import { work, type WorkId } from "@/lib/work";
import "./project-picture.css";

/* One picture per project, in one 8:5 frame, reused for its home tile, share
   image, profile card, README hero and GitHub preview (render-media.mjs). The
   medical projects use their real lead image; the two tools their data figure,
   at the same scale and weight. `tag` adds the one-line label used where the
   picture stands alone (README hero, cards). */
export const pictureTags: Record<WorkId, string> = {
  truemargin: "One lung CT, case 24: error at landmarks, the warning in blue, misses squared",
  breathlens: "One recording, 8 minutes: the 90% range each minute against the reference rate",
  capsule: "Every held-out US exam: orange = large miss, filled when the warning caught it",
  mrf: "One model update: answers that changed underneath a near-equal score",
  navigation: "New image-preparation code against the old: time taken, outputs bit-for-bit identical",
};

export function ProjectPicture({ id, tag = false, priority = false }: { id: WorkId; tag?: boolean; priority?: boolean }) {
  const p = work.find(w => w.id === id)!;
  const body =
    id === "truemargin" ? <div className="pp-ct"><TrueMarginLead fixed labels={false} priority={priority} /></div>
    : id === "breathlens" ? <div className="pp-bl"><BreathLensLead /></div>
    : id === "capsule" ? <div className="pp-cap"><CapsuleWaffle /></div>
    : <div className="pp-fig"><ProjectFigure id={id} label={p.figure.alt} /></div>;
  return (
    <div className={`pp pp-${id}${tag ? " pp-tagged" : ""}`}>
      <div className="pp-body">{body}</div>
      {tag && <p className="pp-tag">{pictureTags[id]}</p>}
    </div>
  );
}
