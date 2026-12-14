import { FigureCard } from "./FigureCard";
import { ProjectFigure } from "./figures/Figures";
import { figureSource, type Work } from "@/lib/work";

export function WorkFigure({ project, link = true }: { project: Work; link?: boolean }) {
  return (
    <FigureCard title={project.title} href={link ? project.href : undefined} caption={project.figure.caption} source={figureSource(project.id)}>
      <ProjectFigure id={project.id} label={project.figure.alt} />
    </FigureCard>
  );
}
