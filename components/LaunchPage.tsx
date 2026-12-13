import type { ReactNode } from "react";
import Link from "next/link";
import { Header, Footer } from "./SiteChrome";
import { atlasProjects, type AtlasProjectId } from "./atlas/projects";
import { Fragment } from "react";
import { StudyDetails } from "./StudyDetails";
import { GuideLinks } from "./GuideLinks";
import { PROJECT_GUIDE } from "./guide-bindings";
import { JsonLd, projectGraph } from "./structured-data";
import "./study-presentation.css";

type StudySection = { id: string; title: string; content: ReactNode };
type StudyProps = {
  project: AtlasProjectId;
  evidenceBefore?: string;
  question: string;
  summary: string;
  contribution: string;
  status: string;
  stack: string;
  links: { label: string; href: string }[];
  cover: ReactNode;
  visual?: ReactNode;
  sections: StudySection[];
};

export function LaunchPage({
  project, question, summary, contribution, status, stack, links, cover, visual, sections, evidenceBefore,
}: StudyProps) {
  const study = atlasProjects[project];
  const guide = PROJECT_GUIDE[project];
  const title = study.title;
  const [firstWord, ...rest] = title.split(" ");
  const evidence = visual && <div className="case-evidence" id="case-evidence">{visual}</div>;
  return (
    <>
      <a className="skip-link" href="#case-title">Skip to project</a>
      <JsonLd data={projectGraph(project, stack, links)} />
      <Header guideAnchor={guide?.overview} />
      <main className="casefile" data-study={project}>
        <section className="case-opening" aria-labelledby="case-title">
          <p className="case-path"><Link href={`/#${study.anchor}`} prefetch={false}>Selected work</Link><span aria-hidden="true"> / </span>{study.subject}</p>
          <div className="case-mast">
            <h1 id="case-title" tabIndex={-1}>
              {project === "truemargin" ? <>True<i>Margin</i></> : <>{firstWord} <i>{rest.join(" ")}</i></>}
            </h1>
            <div className="case-lead"><p className="case-authorship">{contribution}</p><a className="case-jump" href={study.exhibit.href}>{study.exhibit.label}</a></div>
          </div>
          {cover}
          {guide && <GuideLinks anchors={[guide.overview]} />}
        </section>
        <div className="case-body">
          <div className="case-overview" id="case-summary">
            <div className="launch-summary"><h2>{question}</h2><p>{summary}</p>{guide?.summary && <GuideLinks anchors={[guide.summary]} />}</div>
            <div className="case-facts">
              <dl className="launch-metadata">
                <div><dt>Status</dt><dd>{status}</dd></div>
                <div><dt>Tools</dt><dd>{stack}</dd></div>
              </dl>
              <div className="case-links">{links.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}</div>
            </div>
          </div>
          {!evidenceBefore && evidence}
          <div className="case-reading" id="study">
            <nav className="launch-toc" aria-label="Project sections"><p>In this study</p>
              {sections.map(s => <a href={`#${s.id}`} key={s.id}>{s.title}</a>)}
            </nav>
            <div className="case-sections">{sections.map(s =>
              <Fragment key={s.id}>{evidenceBefore === s.id && evidence}
                <StudyDetails id={s.id} title={s.title} showOnPhone={s.id === "limits"}>{s.content}{guide?.sections[s.id] && <GuideLinks anchors={guide.sections[s.id]} />}</StudyDetails>
              </Fragment>
            )}</div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export function MethodChain({ steps }: { steps: string[] }) {
  return <ol className="method-chain">{steps.map(step => <li key={step}>{step}</li>)}</ol>;
}
