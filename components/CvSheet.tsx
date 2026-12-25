// The printable CV and résumé. scripts/cv/render-pdf.mjs prints these pages to
// public/*.pdf. Everything on them comes from lib/cv.ts and lib/work.ts.
import "./cv-sheet.css";
import { EMAIL, ORCID, SITE, profiles } from "@/lib/site";
import { projectDates } from "@/lib/work";
import {
  CV_UPDATED, interests, education, researchExperience, experience, skills, service, certificates,
  resumeWork, cvResearch, cvSoftware, stack, short, bullets, resumeBullets, manuscripts, languages, type Entry,
} from "@/lib/cv";

const linkedin = profiles.find(p => p.name === "LinkedIn")!.url;

// Plain section headings: no numbers and no letter-spacing, so PDF text
// extraction (application portals, screen readers) reads whole words.
function Head({ children }: { n?: number; children: React.ReactNode }) {
  return <h2>{children}</h2>;
}

function Item({ e, inline }: { e: Entry; inline?: boolean }) {
  return (
    <div className="item">
      <div className="line">
        <h3>{e.title}{inline && <span className="org"> · {e.org}</span>}</h3>
        {e.date && <span className="date">{e.date}</span>}
      </div>
      {!inline && <p className="org">{e.org}</p>}
      {e.points && <ul>{e.points.map(p => <li key={p}>{p}</li>)}</ul>}
    </div>
  );
}

function Contact() {
  return (
    <p className="contact">
      <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
      <a href={SITE}>{short(SITE)}</a>
      <a href="https://github.com/Kushrishi">github.com/Kushrishi</a>
      <a href={`https://orcid.org/${ORCID}`}>ORCID {ORCID}</a>
      <a href={linkedin}>{short(linkedin).replace("www.", "")}</a>
    </p>
  );
}

export function AcademicCV() {
  let n = 0;
  return (
    <main className="sheet" data-cv="academic" data-footer={footer("Curriculum vitae")}>
      <PageFooter text={footer("Curriculum vitae")} />
      <header>
        <h1>Kush Rishi</h1>
        <Contact />
        <p className="interests"><strong>Research interests.</strong> {interests}</p>
      </header>

      <section>
        <Head n={++n}>Education</Head>
        {education.map(e => <Item key={e.title} e={e} />)}
      </section>

      <section>
        <Head n={++n}>Research experience</Head>
        {researchExperience.map(e => <Item key={e.title} e={e} />)}
      </section>

      <section>
        <Head n={++n}>Independent research</Head>
        {cvResearch.map(p => (
          <div className="item project" key={p.id}>
            <div className="line">
              <h3>{p.title}<span className="org"> · {p.field}</span></h3>
              <span className="date">{projectDates(p)}</span>
            </div>
            <ul>{bullets[p.id].map(b => <li key={b}>{b}</li>)}</ul>
            <p className="links">
              <a href={`${SITE}${p.href}`}>{short(SITE)}{p.href}</a>
              <a href={p.code}>{short(p.code)}</a>
              {p.doi && <a href={`https://doi.org/${p.doi}`}>doi:{p.doi}</a>}
            </p>
          </div>
        ))}
      </section>

      <section style={{ breakInside: "avoid" }}>
        <Head n={++n}>Manuscripts</Head>
        <ul className="plain">
          {manuscripts.map(m => <li key={m.title}>Rishi K. {m.title}. <em>{m.status}.</em></li>)}
        </ul>
      </section>

      <section>
        <Head n={++n}>Open-source engineering tools</Head>
        {cvSoftware.map(p => (
          <div className="item project" key={p.id}>
            <div className="line">
              <h3>{p.title}<span className="org"> · {p.field}</span></h3>
              <span className="date">{projectDates(p)}</span>
            </div>
            <ul>{bullets[p.id].map(b => <li key={b}>{b}</li>)}</ul>
            <p className="links">
              <a href={`${SITE}${p.href}`}>{short(SITE)}{p.href}</a>
              <a href={p.code}>{short(p.code)}</a>
              {p.doi && <a href={`https://doi.org/${p.doi}`}>doi:{p.doi}</a>}
            </p>
          </div>
        ))}
      </section>

      <section>
        <Head n={++n}>Professional experience</Head>
        {experience.map(e => <Item key={e.title} e={e} />)}
      </section>

      <section>
        <Head n={++n}>Technical skills</Head>
        <ul className="plain">
          {skills.map(s => <li key={s.label}><strong>{s.label}.</strong> {s.text}</li>)}
          <li><strong>Languages.</strong> {languages}</li>
        </ul>
      </section>

      <section>
        <Head n={++n}>Leadership and service</Head>
        {service.map(e => <Item key={e.title} e={e} inline />)}
      </section>

      <section>
        <Head n={++n}>Certificates</Head>
        <ul className="plain years">
          {certificates.map(c => <li key={c.text}><span className="date">{c.year}</span>{c.text}</li>)}
        </ul>
      </section>
    </main>
  );
}

export function EngineeringResume() {
  let n = 0;
  const [xona, ...restExp] = experience;
  const roles = [xona, researchExperience[0], ...restExp.filter(e => e.title === "Survey Technician")];
  const degree = education[0];
  const capstone = researchExperience[1];
  return (
    <main className="sheet resume" data-cv="resume" data-footer={footer("Résumé")}>
      <PageFooter text={footer("Résumé")} />
      <header>
        <h1>Kush Rishi</h1>
        <Contact />
      </header>

      <section>
        <Head n={++n}>Experience</Head>
        {roles.map(e => <Item key={e.title} e={e} inline />)}
      </section>

      <section>
        <Head n={++n}>Selected projects</Head>
        {resumeWork.map(p => (
          <div className="item" key={p.id}>
            <div className="line">
              <h3>{p.title}<span className="org"> · {stack[p.id]} · <a href={p.code}>{short(p.code)}</a></span></h3>
              <span className="date">{projectDates(p)}</span>
            </div>
            <ul>{resumeBullets[p.id].map(b => <li key={b}>{b}</li>)}</ul>
          </div>
        ))}
      </section>

      <section>
        <Head n={++n}>Education and leadership</Head>
        <div className="item">
          <div className="line">
            <h3>{degree.title}<span className="org"> · {degree.org}</span></h3>
            <span className="date">{degree.date}</span>
          </div>
          <ul>
            <li>{degree.points![0]}</li>
            <li>Capstone: {capstone.points![0].charAt(0).toLowerCase() + capstone.points![0].slice(1)}</li>
            <li>{service[0].title}: {service[0].org}. {service[1].title}: {service[1].org} (2025–26).</li>
          </ul>
        </div>
      </section>

      <section>
        <Head n={++n}>Technical skills</Head>
        <ul className="plain">
          {skills.map(s => <li key={s.label}><strong>{s.label}.</strong> {s.text}</li>)}
        </ul>
      </section>
    </main>
  );
}

function footer(kind: string) {
  return `Kush Rishi · ${kind} · Updated ${CV_UPDATED}`;
}

/** Running footer on every printed page, drawn in the page margin with the sheet's own font. */
function PageFooter({ text }: { text: string }) {
  return <style>{`@page cv { @bottom-left { content: "${text}"; } }`}</style>;
}
