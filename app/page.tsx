import Image from "next/image";
import Link from "next/link";
import { Header, Footer } from "@/components/SiteChrome";
import { JsonLd, homeGraph } from "@/components/structured-data";
import { WorkFigure } from "@/components/WorkFigure";
import { notesByDate, formatNoteDate } from "@/components/notes/notes";
import { work } from "@/lib/work";
import { EMAIL, profiles } from "@/lib/site";
import portrait from "@/public/images/kush-rishi-portrait-4x5.jpg";

const background = [
  { when: "2026 – now", what: "GNSS Analyst, Xona Space Systems", detail: "Python tools on Linux to collect, monitor and check satellite navigation measurements." },
  { when: "2025 – 2026", what: "Research Assistant, University of Calgary", detail: "Point-cloud processing and quality measures for doctoral research in Professor Derek Lichti’s group." },
  { when: "2026", what: "BSc Geomatics Engineering, with distinction", detail: "University of Calgary. Coursework in digital imaging, estimation and statistical testing, and data analysis." },
  { when: "2024", what: "Survey Assistant, McElhanney", detail: "GNSS, total station and levelling work for the Valley Line West LRT extension." },
];

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <JsonLd data={homeGraph()} />
      <Header />
      <main id="main">
        <section className="wrap intro" aria-labelledby="name">
          <div>
            <h1 id="name">Kush Rishi</h1>
            <p className="lead">I build open research software for medical images and physiological signals, and test how far each measurement can be trusted.</p>
            <p className="sub">By day I work on satellite navigation as a GNSS Analyst at Xona Space Systems. I studied geomatics engineering at the University of Calgary, where estimation and error analysis are the core of the work. I bring the same habits to every project here: state the question, fix the test in advance and report the limits.</p>
            <div className="links">
              <a href={`mailto:${EMAIL}`}>Email</a>
              <Link href="/cv">CV</Link>
              {profiles.map(p => <a key={p.name} href={p.url}>{p.name}</a>)}
            </div>
          </div>
          <div className="portrait">
            <Image src={portrait} alt="Kush Rishi at Xona Space Systems." sizes="(max-width: 760px) 15rem, 17rem" priority placeholder="blur" />
          </div>
        </section>

        <section id="work" className="section" aria-labelledby="work-title">
          <div className="wrap">
            <div className="section-head"><h2 id="work-title">Selected work</h2></div>
            <ul className="work-list">
              {work.map(project => (
                <li key={project.id} id={project.id} className="work-item">
                  <WorkFigure project={project} />
                  <div>
                    <p className="eyebrow">{project.field} · {project.year}</p>
                    <h3><Link href={project.href}>{project.title}</Link></h3>
                    <p className="question">{project.question}</p>
                    <p className="summary">{project.summary}</p>
                    <p className="finding"><strong>Result.</strong> {project.finding}</p>
                    <div className="links">
                      <Link href={project.href}>Project page</Link>
                      <a href={project.code}>Code</a>
                      {project.demo && <a href={project.demo.href}>{project.demo.label}</a>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section" aria-labelledby="notes-title">
          <div className="wrap">
            <div className="section-head"><h2 id="notes-title">Notes</h2><Link href="/notes">All notes</Link></div>
            <ul className="plain-list">
              {notesByDate.slice(0, 3).map(note => (
                <li key={note.slug}>
                  <span className="when"><time dateTime={note.published}>{formatNoteDate(note.published)}</time></span>
                  <div>
                    <h3><Link href={`/notes/${note.slug}`}>{note.title}</Link></h3>
                    <p>{note.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="about" className="section" aria-labelledby="about-title">
          <div className="wrap">
            <div className="section-head"><h2 id="about-title">About</h2></div>
            <div className="about">
            <div className="prose">
              <p>My training is in surveying and satellite positioning, where every coordinate comes with an error estimate. I ask the same question of medical data: how sure can we be about an alignment between two scans, a breathing rate read from a fingertip sensor, or a model’s choice of which images a doctor should see?</p>
              <p>Each project on this site is open source, runs on public data where it can, and says plainly what it has not shown yet.</p>
              <p>Outside work I follow the Lakers, collect retro games and stay active. I swam competitively in high school and built my first PC at five.</p>
            </div>
            <div>
              <ul className="plain-list" aria-label="Experience and education">
                {background.map(item => (
                  <li key={item.what}>
                    <span className="when">{item.when}</span>
                    <div><h3>{item.what}</h3><p>{item.detail}</p></div>
                  </li>
                ))}
              </ul>
              <p className="links" style={{ marginTop: "1rem" }}><Link href="/cv">Full CV</Link></p>
            </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
