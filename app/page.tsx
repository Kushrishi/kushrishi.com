import Image from "next/image";
import Link from "next/link";
import { Header, Footer } from "@/components/SiteChrome";
import { JsonLd, homeGraph } from "@/components/structured-data";
import { WorkFigure } from "@/components/WorkFigure";
import { TrueMarginLead, truemarginLeadKeys, truemarginLeadFacts as tm } from "@/components/TrueMarginLead";
import "./home-tiles.css";
import { notesByDate, formatNoteDate } from "@/components/notes/notes";
import { work, groups, workIn } from "@/lib/work";
import { EMAIL, profiles } from "@/lib/site";
import { manuscripts } from "@/lib/cv";
import portrait from "@/public/images/kush-rishi-portrait-4x5.jpg";

const recent = [
  { when: "Dec 2026", what: "Capsule Review: the gut-position model is now public for research use, with a warning that caught 27 of 35 large misses.", href: "/research/capsule-review" },
  { when: "Dec 2026", what: "BreathLens: a revised 90% range held 89.9% of the time on 171 new ICU recordings, passing its pre-set mark, but it is ±15 breaths/min wide.", href: "/research/breathlens" },
  { when: "Dec 2026", what: "TrueMargin: on 15 fresh Lung250M-4B lung pairs, adding the round-trip check to disagreement was not shown to rank error better than disagreement alone.", href: "/research/truemargin" },
]

const background = [
  { when: "Jun 2026 – present", what: "GNSS Analyst, Xona Space Systems", detail: "Python tools on Linux to collect, monitor and check satellite navigation measurements." },
  { when: "Dec 2025 – Apr 2026", what: "Research Assistant, University of Calgary", detail: "Data collection, point-cloud alignment and processing, and documentation for a PhD study of smartphone 3D scanning, in Professor Derek Lichti’s group. TrueMargin asks the same question of CT scans: how far off is an alignment?" },
  { when: "Jun 2026", what: "BSc Geomatics Engineering, with distinction", detail: "University of Calgary. Coursework in digital imaging, estimation and statistical testing, and data analysis." },
  { when: "May 2024 – Aug 2024", what: "Survey Technician, McElhanney, Edmonton", detail: "GNSS, total station and levelling work for the Valley Line West LRT extension." },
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
            <p className="eyebrow">Medical imaging · Biomedical signals · Measurement</p>
            <h1 id="name">Kush Rishi</h1>
            <p className="lead">I build open research software for medical images and physiological signals, and test <Link href="/trust">how far each measurement can be trusted</Link>.</p>
            <p className="sub">BSc in geomatics engineering, University of Calgary, 2026. These are independent projects, separate from my GNSS Analyst job at Xona Space Systems. I fix each main test in advance (<Link href="/trust#how-i-work">how I work</Link>).</p>
            <div className="links">
              <a href={`mailto:${EMAIL}`}>Email</a>
              <Link href="/cv">CV</Link>
              {profiles.map(p => <a key={p.name} href={p.url}>{p.name}</a>)}
            </div>
          </div>
          <div className="portrait">
            <Image src={portrait} alt="Portrait of Kush Rishi." sizes="(max-width: 760px) 15rem, 17rem" priority placeholder="blur" />
          </div>
        </section>

        <div className="wrap">
          <figure className="home-lead">
            <Link href="/research/truemargin" className="home-lead-img" tabIndex={-1} aria-hidden="true"><TrueMarginLead fixed /></Link>
            <figcaption>
              <p className="eyebrow">TrueMargin</p>
              <h2 className="home-lead-title">Where is a scan alignment wrong?</h2>
              <p className="home-lead-text">One real lung CT, lined up nine slightly different ways. Of {tm.landmarks} landmarks near this slice, the median error was {tm.median} mm; the warning caught the largest ({tm.largest.toFixed(1)} mm) and missed {tm.blind}.</p>
              <ul className="ct-key on-dark">{truemarginLeadKeys().map((k, i) => <li key={i}>{k}</li>)}</ul>
              <p className="home-lead-credit">Lung-DIR-QA case 24, a TCGA-LUSC scan from The Cancer Imaging Archive, CC BY 3.0. Picked by a set rule: the case with the middle result of the 29.</p>
              <Link href="/research/truemargin">See what was found</Link>
            </figcaption>
          </figure>
        </div>

        <div id="work">
          {groups.map((group, g) => (
            <section key={group.id} id={group.id} className="section" aria-labelledby={`${group.id}-title`}>
              <div className="wrap">
                <div className="section-head"><h2 id={`${group.id}-title`}><span className="num" aria-hidden="true">{String(g + 1).padStart(2, "0")}</span>{group.title}</h2></div>
                <p className="section-intro">{group.intro}</p>
                <ul className={group.id === "medicine" ? "work-list tiles" : "work-list"}>
                  {workIn(group.id).map(project => (
                    <li key={project.id} id={project.id} className={group.id === "medicine" ? "work-item reveal" : "work-item compact reveal"}>
                      {group.id === "medicine" && <WorkFigure project={project} />}
                      <div>
                        <p className="eyebrow"><span className="index">{String(work.indexOf(project) + 1).padStart(2, "0")}</span>{project.field} · {project.year}</p>
                        <h3><Link href={project.href}>{project.title}</Link></h3>
                        <p className="question">{project.question}</p>
                        <p className="finding">{project.headline}</p>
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
          ))}
        </div>

        <section className="section" aria-labelledby="notes-title">
          <div className="wrap">
            <div className="section-head"><h2 id="notes-title"><span className="num" aria-hidden="true">03</span>Recent</h2></div>
            <ul className="plain-list">
              {recent.map(item => (
                <li key={item.what}>
                  <span className="when">{item.when}</span>
                  <p className="news">{item.href ? <Link href={item.href}>{item.what}</Link> : item.what}</p>
                </li>
              ))}
            </ul>
            <div className="section-head sub-head"><h3 className="sub-title">Papers in progress</h3><Link href="/cv">CV</Link></div>
            <ul className="plain-list">
              {manuscripts.map(m => (
                <li key={m.title}>
                  <span className="when">Draft</span>
                  <div>
                    <h4><Link href={work.find(w => w.id === m.project)!.href}>{m.title}</Link></h4>
                    <p>{m.status}. Not peer reviewed.</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="section-head sub-head"><h3 className="sub-title">Notes</h3><Link href="/notes">All notes</Link></div>
            <ul className="plain-list">
              {notesByDate.slice(0, 3).map(note => (
                <li key={note.slug}>
                  <span className="when"><time dateTime={note.published}>{formatNoteDate(note.published)}</time></span>
                  <div>
                    <h4><Link href={`/notes/${note.slug}`}>{note.title}</Link></h4>
                    <p>{note.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="about" className="section" aria-labelledby="about-title">
          <div className="wrap">
            <div className="section-head"><h2 id="about-title"><span className="num" aria-hidden="true">04</span>About</h2></div>
            <div className="about">
            <div className="prose">
              <p>I trained in geomatics engineering, where measurements are reported with an error estimate. My projects ask the same of medical data: how much to rely on an alignment between two scans, a breathing rate from a fingertip sensor, or a model’s choice of which images a reviewer sees first.</p>
              <h3 className="off-title">Off the clock</h3>
              <p>I swam at the provincial level in high school, still stay active and am a big Lakers fan.</p>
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
              <p className="ai-note">AI tools were used to assist with software development and technical implementation, including code generation, debugging and refinement.</p>
            </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
