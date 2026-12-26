import Image from "next/image";
import Link from "next/link";
import { Header, Footer } from "@/components/SiteChrome";
import { JsonLd, homeGraph } from "@/components/structured-data";
import { capsuleWaffleFacts as cw } from "@/components/CapsuleWaffle";
import { ProjectPicture } from "@/components/ProjectPicture";
import { TrueMarginLead, truemarginLeadKeys, truemarginLeadFacts as tm } from "@/components/TrueMarginLead";
import "./home-tiles.css";
import { notesByDate, formatNoteDate } from "@/components/notes/notes";
import { work, groups, workIn } from "@/lib/work";
import { EMAIL, profiles } from "@/lib/site";
import portrait from "@/public/images/kush-rishi-portrait-4x5.jpg";

/* One real picture per medical project, each labelled as one example. */
function TilePicture({ id, href }: { id: string; href: string }) {
  if (id === "breathlens") return (
    <div className="tile-pic bl">
      <Link href={href} className="frame" tabIndex={-1} aria-hidden="true"><ProjectPicture id="breathlens" /></Link>
      <p className="tile-note">One recording, 8 minutes: the range held the reference in 7 and missed minute 2.</p>
    </div>
  );
  if (id === "capsule") return (
    <div className="tile-pic cap">
      <Link href={href} className="frame" tabIndex={-1} aria-hidden="true"><ProjectPicture id="capsule" /></Link>
      <p className="tile-note">All {cw.exams} held-out US exams, one square each. Of {cw.large} large errors, <i className="k-caught" />{cw.caught} were flagged and <i className="k-silent" />{cw.silent} were not; <i className="k-alarm" />{cw.alarms} flags had no large error.</p>
    </div>
  );
  return null;
}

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
            <Image src={portrait} alt="Portrait of Kush Rishi." sizes="(max-width: 760px) 6rem, 17rem" loading="eager" placeholder="blur" />
          </div>
        </section>

        <div id="work">
          {groups.map((group, g) => (
            <section key={group.id} id={group.id} className="section" aria-labelledby={`${group.id}-title`}>
              <div className="wrap">
                <div className="section-head"><h2 id={`${group.id}-title`}><span className="num" aria-hidden="true">{String(g + 1).padStart(2, "0")}</span>{group.title}</h2></div>
                <ul className={group.id === "medicine" ? "work-list tiles" : "work-list"}>
                  {workIn(group.id).map(project => (
                    project.id === "truemargin" ? (
                    // TrueMargin leads: its real CT, labelled, full width.
                    <li key={project.id} id={project.id} className="work-item feature">
                      <Link href={project.href} className="feature-img" tabIndex={-1} aria-hidden="true"><TrueMarginLead fixed priority /></Link>
                      <div>
                        <p className="eyebrow"><span className="index">01</span>{project.field} · {project.year}</p>
                        <h3><Link href={project.href}>{project.title}</Link></h3>
                        <p className="question">{project.question}</p>
                        <p className="finding">{project.headline}</p>
                        <p className="feature-text">The scan: one real lung CT, lined up nine slightly different ways. Of {tm.landmarks} landmarks near this slice, the median error was {tm.median} mm; the warning caught the largest ({tm.largest.toFixed(1)} mm) and missed {tm.blind}.</p>
                        <ul className="ct-key on-dark">{truemarginLeadKeys().map((k, i) => <li key={i}>{k}</li>)}</ul>
                        <p className="feature-credit">Lung-DIR-QA case 24, a TCGA-LUSC scan from The Cancer Imaging Archive, CC BY 3.0. Picked by a set rule: the case with the middle result of the 29.</p>
                        <div className="links">
                          <Link href={project.href}>Project page</Link>
                          <a href={project.code}>Code</a>
                        </div>
                      </div>
                    </li>
                    ) : (
                    <li key={project.id} id={project.id} className={group.id === "medicine" ? "work-item reveal" : "work-item compact reveal"}>
                      {group.id === "medicine" && <TilePicture id={project.id} href={project.href} />}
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
                    )
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>

        <section className="section" aria-labelledby="notes-title">
          <div className="wrap">
            <div className="section-head"><h2 id="notes-title"><span className="num" aria-hidden="true">03</span>Notes</h2><Link href="/notes">All notes</Link></div>
            <ul className="note-titles">
              {notesByDate.slice(0, 3).map(note => (
                <li key={note.slug}><Link href={`/notes/${note.slug}`}>{note.title}</Link><time dateTime={note.published}>{formatNoteDate(note.published)}</time></li>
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
              <p className="links"><Link href="/cv">Experience and education (CV)</Link></p>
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
