import type { Metadata } from "next";
import Link from "next/link";
import { Header, Footer } from "@/components/SiteChrome";
import { JsonLd, cvGraph } from "@/components/structured-data";
import { work } from "@/lib/work";
import { EMAIL, ORCID } from "@/lib/site";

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
        <p className="contact">Interests: medical image analysis, biomedical signal processing, measurement uncertainty and spatial estimation.</p>
        <div className="downloads no-print">
          <a className="button" href="/Kush-Rishi-Academic-CV.pdf" download>Download CV (PDF)</a>
          <a className="button" href="/Kush-Rishi-Engineering-Resume.pdf" download>Engineering résumé (PDF)</a>
        </div>

        <section aria-labelledby="cv-education">
          <h2 id="cv-education">Education</h2>
          <Entry title="BSc, Geomatics Engineering, with distinction" date="June 2026" role="University of Calgary">
            <ul>
              <li>Final 60 graded credits: GPA 3.62 / 4.00. Final term: 3.94 / 4.00.</li>
              <li>Selected courses: Digital Imaging and Applications (A), Data Analysis in Engineering (A), Wireless Location (A), Estimation and Statistical Testing (A−).</li>
              <li>Capstone: led survey planning, network design and session analysis for a four-person static GNSS team. Advisor: Matthew Sakatch. Grade: A.</li>
            </ul>
          </Entry>
        </section>

        <section aria-labelledby="cv-experience">
          <h2 id="cv-experience">Experience</h2>
          <Entry title="GNSS Analyst" date="June 2026 – present" role="Xona Space Systems">
            <ul>
              <li>Develop Python workflows on Linux to collect, monitor and validate GNSS measurements.</li>
              <li>Implement data-quality checks and support receiver integration and troubleshooting.</li>
            </ul>
          </Entry>
          <Entry title="Research Assistant" date="Dec 2025 – Apr 2026" role="University of Calgary, Professor Derek Lichti’s group">
            <ul><li>Processed LiDAR and photogrammetric point clouds in CloudCompare, calculated spatial quality measures and prepared datasets and figures for doctoral research.</li></ul>
          </Entry>
          <Entry title="Survey Assistant" date="May – Aug 2024" role="McElhanney">
            <ul><li>Collected control, layout and as-built measurements for the Valley Line West LRT extension with GNSS receivers, total stations and digital levels.</li></ul>
          </Entry>
          <Entry title="Software Application Developer" date="Sep 2021 – June 2022" role="Hycroft Chiropractic & Massage">
            <ul><li>Built and tested appointment-booking and exercise-plan features in Dart for the Stretch2Go app.</li></ul>
          </Entry>
        </section>

        <section aria-labelledby="cv-research">
          <h2 id="cv-research">Independent research and software</h2>
          {work.map(p => (
            <Entry key={p.id} title={p.title} date={p.year} role={p.field}>
              <ul>
                <li>{p.summary}</li>
                <li>{p.finding}</li>
              </ul>
              <p className="no-print" style={{ marginTop: ".35rem" }}><Link href={p.href}>Project page</Link> · <a href={p.code}>Code</a></p>
            </Entry>
          ))}
        </section>

        <section aria-labelledby="cv-skills">
          <h2 id="cv-skills">Technical skills</h2>
          <ul>
            <li><strong>Imaging and machine learning:</strong> PyTorch, SimpleITK, NumPy, SciPy, ONNX Runtime; image registration and computer vision.</li>
            <li><strong>Signals and estimation:</strong> GNSS, least-squares estimation, Kalman filtering, statistical testing, physiological signal processing.</li>
            <li><strong>Research software:</strong> Python, C++, Linux, Git, CI, FastAPI; reproducible evaluation and data validation.</li>
          </ul>
        </section>

        <section aria-labelledby="cv-service">
          <h2 id="cv-service">Leadership and service</h2>
          <Entry title="Geomatics Engineering Students’ Society" date="2023 – 2026" role="President (2025–26), Exposition Commissioner (2024–25), Events Officer (2023–24)" />
          <Entry title="Engineering Students’ Society" date="2025 – 2026" role="Board member" />
          <Entry title="UCalgary Relectric Car Team" date="2023 – 2026" role="Documented GNSS, IMU and LiDAR measurements to support component placement" />
          <Entry title="Hindu Students Council" date="" role="Vice President" />
        </section>

        <section aria-labelledby="cv-certificates">
          <h2 id="cv-certificates">Certificates</h2>
          <ul>
            <li>2026: CBEPS Certificate of Completion of Academic Requirements for Professional Surveyors</li>
            <li>2025: Engineering Leadership Certificate, University of Calgary</li>
            <li>2024: Engineering Entrepreneurship Certificate, University of Calgary</li>
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
