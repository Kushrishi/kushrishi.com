import type { Metadata } from "next";
import Link from "next/link";
import { Header, Footer } from "@/components/SiteChrome";
import { JsonLd, cvGraph } from "@/components/structured-data";
import { CV_UPDATED, interests, education, researchExperience, experience, skills, service, certificates, cvResearch, cvSoftware, role, manuscripts, languages, type Entry as CvEntry } from "@/lib/cv";
import { EMAIL, ORCID } from "@/lib/site";
import { projectDates } from "@/lib/work";

const description = "Kush Rishi’s education, experience, research software and technical skills.";

export const metadata: Metadata = {
  title: "CV | Kush Rishi",
  description,
  alternates: { canonical: "/cv" },
  openGraph: { title: "CV | Kush Rishi", description, url: "/cv", images: [{ url: "/opengraph-image.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: "CV | Kush Rishi", description, images: ["/opengraph-image.png"] },
};

function Entry({ title, date, role, children }: { title: string; date: string; role?: string; children?: React.ReactNode }) {
  return (
    <article>
      <div className="entry"><h3>{title}</h3><span className="date">{date}</span></div>
      {role && <p className="role">{role}</p>}
      {children}
    </article>
  );
}

function Entries({ items }: { items: CvEntry[] }) {
  return items.map(e => (
    <Entry key={e.title} title={e.title} date={e.date} role={e.org}>
      {e.points && <ul>{e.points.map(pt => <li key={pt}>{pt}</li>)}</ul>}
    </Entry>
  ));
}

export default function CVPage() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <JsonLd data={cvGraph()} />
      <Header current="cv" />
      <main id="main" className="wrap cv">
        <h1>Kush Rishi</h1>
        <p className="contact">
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a> · <a href="https://kushrishi.com">kushrishi.com</a> · <a href="https://github.com/Kushrishi">github.com/Kushrishi</a> · <a href={`https://orcid.org/${ORCID}`}>ORCID {ORCID}</a>
        </p>
        <p className="contact">Interests: {interests.charAt(0).toLowerCase() + interests.slice(1)}</p>
        <div className="downloads no-print">
          <a className="button" href="/Kush-Rishi-Academic-CV.pdf" download>Download CV (PDF)</a>
          <a className="button" href="/Kush-Rishi-Engineering-Resume.pdf" download>Engineering résumé (PDF)</a>
        </div>
        <p className="contact no-print">Updated {CV_UPDATED}.</p>

        <section aria-labelledby="cv-education">
          <h2 id="cv-education">Education</h2>
          <Entries items={education} />
        </section>

        <section aria-labelledby="cv-research-exp">
          <h2 id="cv-research-exp">Research experience</h2>
          <Entries items={researchExperience} />
        </section>

        <section aria-labelledby="cv-research">
          <h2 id="cv-research">Independent medical research</h2>
          {cvResearch.map(p => (
            <Entry key={p.id} title={p.title} date={projectDates(p)} role={p.field}>
              <ul>
                <li>{p.summary}</li>
                <li>{role[p.id]}</li>
                <li>{p.finding}</li>
              </ul>
              <p className="no-print" style={{ marginTop: ".35rem" }}><Link href={p.href}>Project page</Link> · <a href={p.code}>Code</a></p>
            </Entry>
          ))}
        </section>

        <section aria-labelledby="cv-manuscripts">
          <h2 id="cv-manuscripts">Manuscripts</h2>
          <ul>
            {manuscripts.map(m => <li key={m.title}>{m.title}. <em>{m.status}.</em></li>)}
          </ul>
        </section>

        <section aria-labelledby="cv-software">
          <h2 id="cv-software">Open-source engineering tools</h2>
          {cvSoftware.map(p => (
            <Entry key={p.id} title={p.title} date={projectDates(p)} role={p.field}>
              <ul>
                <li>{p.summary}</li>
                <li>{role[p.id]}</li>
                <li>{p.finding}</li>
              </ul>
              <p className="no-print" style={{ marginTop: ".35rem" }}><Link href={p.href}>Project page</Link> · <a href={p.code}>Code</a></p>
            </Entry>
          ))}
        </section>

        <section aria-labelledby="cv-experience">
          <h2 id="cv-experience">Professional experience</h2>
          <Entries items={experience} />
        </section>

        <section aria-labelledby="cv-skills">
          <h2 id="cv-skills">Technical skills</h2>
          <ul>
            {skills.map(s => <li key={s.label}><strong>{s.label}:</strong> {s.text}</li>)}
            <li><strong>Languages:</strong> {languages}</li>
          </ul>
        </section>

        <section aria-labelledby="cv-service">
          <h2 id="cv-service">Leadership and service</h2>
          <Entries items={service} />
        </section>

        <section aria-labelledby="cv-certificates">
          <h2 id="cv-certificates">Certificates</h2>
          <ul>
            {certificates.map(c => <li key={c.text}>{c.year}: {c.text}</li>)}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
