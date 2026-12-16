import Image from "next/image";
import Link from "next/link";
import { Header, Footer } from "@/components/SiteChrome";
import { JsonLd, homeGraph } from "@/components/structured-data";
import { WorkFigure } from "@/components/WorkFigure";
import { MeasurementField } from "@/components/MeasurementField";
import { notesByDate, formatNoteDate } from "@/components/notes/notes";
import { work, groups, workIn } from "@/lib/work";
import { EMAIL, profiles } from "@/lib/site";
import portrait from "@/public/images/kush-rishi-portrait-4x5.jpg";

const recent = [
  { when: "Dec 2026", what: "Prediction Diff: ran its pass-or-fail decision against NeMo Evaluator’s gate, rift-eval and a fixed threshold on 12,000 simulated releases. It never passed an update that broke a group, but ranked second: NeMo’s gate also passed some harmless updates.", href: "/research/prediction-diff" },
  { when: "Dec 2026", what: "Capsule Review: a second locked test, on examinations 61 to 80 with a new detector. Model picks reached 77.2% of bleeding runs against 67.3% for even spacing, but p = 0.0625 missed the pre-set 0.05.", href: "/research/capsule-review" },
  { when: "Dec 2026", what: "BreathLens: tested the rebuilt 90% range on 67 adults from an open dataset new to the project. It held 87.6% of the time at under half the earlier width.", href: "/research/breathlens" },
  { when: "Dec 2026", what: "TrueMargin: repeated the landmark test on abdominal and liver CT with the plan fixed first. Disagreement ranked error again (median 0.67 and 0.46), but an error model trained only on lung beat it on both.", href: "/research/truemargin" },
  { when: "Dec 2026", what: "BreathLens: a second pre-set test on 441 more held-out patients. The 90% range held 88.7% for ventilated patients but only 73.3% for 292 breathing on their own, which failed its target.", href: "/research/breathlens" },
  { when: "Dec 2026", what: "Prediction Diff: repeated the melanoma check on 966 melanomas from two other hospitals, with the plan fixed first. The update passed, but both versions found only about 1 in 8 of them.", href: "/research/prediction-diff" },
  { when: "Dec 2026", what: "Prediction Diff: checked a retrained skin-lesion classifier group by group, with every rule fixed first. Melanoma accuracy held at 48.8%, yet 27 of 123 melanoma answers changed.", href: "/research/prediction-diff" },
  { when: "Dec 2026", what: "TrueMargin: ran the lung CT landmark study with a pretrained AI registration. Its disagreement ranked error better than the round-trip check, 0.66 against 0.51.", href: "/research/truemargin" },
  { when: "Dec 2026", what: "BreathLens: every reading now comes with a 90% range, tested once on 93 held-out patients. There is also a version that runs on a phone camera.", href: "/research/breathlens" },
  { when: "Dec 2026", what: "TrueMargin: repeated the lung CT landmark study with a stronger registration. Error fell from 7.2 to 3.3 mm and disagreement ranked it in all 29 cases.", href: "/research/truemargin" },
  { when: "Dec 2026", what: "Navigation & Replay: repeated the speed test on 300 skin-lesion images the code had never seen. Outputs were identical in every run and image preparation was 58.2% faster.", href: "/projects/navigation-replay" },
  { when: "Jun 2026", what: "Joined Xona Space Systems as a GNSS Analyst, and graduated from the University of Calgary with distinction." },
];

const background = [
  { when: "Jun 2026 – present", what: "GNSS Analyst, Xona Space Systems", detail: "Python tools on Linux to collect, monitor and check satellite navigation measurements." },
  { when: "Dec 2025 – Apr 2026", what: "Research Assistant, University of Calgary", detail: "Data collection, point-cloud processing and accuracy measures for a PhD study of smartphone 3D scanning, in Professor Derek Lichti’s group." },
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
            <p className="sub">These are independent projects, done in my own time and separate from my job. By day I work on satellite navigation as a GNSS Analyst at Xona Space Systems. I studied geomatics engineering at the University of Calgary, where estimation and error analysis are the core of the work. In each project I fix the test before looking at the results and report what it does not show. I use AI coding assistants to help write and fix the code (<Link href="/trust#how-i-work">how I work</Link>).</p>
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

        <div className="wrap"><MeasurementField /></div>

        <div id="work">
          {groups.map((group, g) => (
            <section key={group.id} id={group.id} className="section" aria-labelledby={`${group.id}-title`}>
              <div className="wrap">
                <div className="section-head"><h2 id={`${group.id}-title`}><span className="num" aria-hidden="true">{String(g + 1).padStart(2, "0")}</span>{group.title}</h2></div>
                <p className="section-intro">{group.intro}</p>
                <ul className="work-list">
                  {workIn(group.id).map(project => (
                    <li key={project.id} id={project.id} className="work-item reveal">
                      <WorkFigure project={project} />
                      <div>
                        <p className="eyebrow"><span className="index">{String(work.indexOf(project) + 1).padStart(2, "0")}</span>{project.field} · {project.year}</p>
                        <h3><Link href={project.href}>{project.title}</Link></h3>
                        <p className="question">{project.question}</p>
                        <p className="summary">{project.summary}</p>
                        <p className="finding">{project.finding}</p>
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
              <p>I’ve been fascinated by the human body for as long as I’ve been building computers. In my free time I read about anatomy and physiology, and that reading shapes the questions my projects ask.</p>
              <p>My training is in surveying and satellite positioning, where every coordinate comes with an error estimate. I ask the same question of medical data: how sure can we be about an alignment between two scans, a breathing rate read from a fingertip sensor, or a model’s choice of which images a doctor should see?</p>
              <p>Each project on this site is open source, runs on public data where it can, and says plainly what it has not shown yet.</p>
              <h3 className="off-title">Off the clock</h3>
              <p>I built my first PC at five, and I still write software for fun to look at signals, images and maps. I swam competitively at the provincial level in high school and still stay active. I love basketball and I’m a big Lakers fan.</p>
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
