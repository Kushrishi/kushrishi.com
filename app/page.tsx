import Link from "next/link";
import Image from "next/image";
import { TrueMarginHomeSummary } from "@/components/PublicationEvidence";
import { Header, Footer } from "@/components/SiteChrome";
import { ResearchAtlas } from "@/components/atlas/ResearchAtlas";
import viewer from "@/public/images/capsule-review/viewer-desktop.png";
import styles from "./page.module.css";

const gh = "https://github.com/Kushrishi";
export default function Home() {
  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <section className={styles.hero} aria-labelledby="home-title">
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <p className={styles.heroEyebrow}>Biomedical imaging · Machine learning</p>
              <h1 id="home-title">Building tools for <em>medical imaging.</em></h1>
              <p className={styles.heroDeck}>I’m Kush. I build software to inspect medical images and study how to measure image-processing errors.</p>
              <p className={`hero-statement ${styles.role}`}>GNSS Analyst at Xona</p>
              <p className={styles.educationLine}>Geomatics Engineering · University of Calgary</p>
              <p className={styles.personalViews}>Views are my own and do not necessarily reflect those of my employer.</p>
              <div className={styles.heroActions}>
                <a href="#atlas-canvas" className={styles.exploreLink}>Explore the atlas</a>
                <a href="#work" className={styles.workLink}>See the work</a>
              </div>
              <nav className={`work-index ${styles.workIndex}`} aria-label="Selected projects">
                <a href="#capsule">Capsule Review</a>
                <a href="#truemargin">TrueMargin</a>
                <a href="#supporting">Supporting engineering</a>
              </nav>
            </div>
            <ResearchAtlas />
          </div>
        </section>
        <section className="work-section" id="work">
          <div className="section-heading">
            <h2>The work behind the atlas</h2>
            <p>Two biomedical projects: an image-review application and a controlled study of spatial error.</p>
          </div>
          <article className="project-row" id="capsule">
            <div className="project-copy">
              <p className="eyebrow">Current focus</p>
              <h3>Capsule Review</h3>
              <p className="project-question">Review an image sequence and keep the review together.</p>
              <p>Import capsule-endoscopy images, inspect proposed review queues, add notes and save a portable project. Unselected images remain available.</p>
              <p className="status">Active development · larger-examination testing</p>
              <div className="finding"><span>Separate selection study</span>At a 10% selected-image budget, the tested score-guided policy did not improve average annotation-run coverage over evenly spaced sampling.</div>
              <div className="project-links">
                <Link className="button" href="/research/capsule-review">View project</Link>
                <a className="text-link" href={`${gh}/capsule-review-public`}>Code</a>
                <a className="text-link" href={`${gh}/capsule-review-public/blob/main/docs/SUPERVISOR_DEMO.md`}>Synthetic demo instructions</a>
              </div>
            </div>
            <figure className={`project-figure ${styles.viewer}`}>
              <a href="/images/capsule-review/viewer-desktop.png" aria-label="Open the Capsule Review screenshot at full size">
                <Image unoptimized src={viewer} alt="Capsule Review showing image navigation and human review controls on a synthetic sequence." sizes="(max-width: 760px) 100vw, 55vw" style={{ width: "100%", height: "auto" }} />
              </a>
              <figcaption>The local viewer using generated images and demonstration scores. The public walkthrough uses this synthetic sequence.</figcaption>
            </figure>
          </article>
          <article className="project-row project-tm" id="truemargin">
            <div className="project-copy">
              <p className="eyebrow">TrueMargin · methods study</p>
              <h3>Image-registration uncertainty</h3>
              <p className="project-question">When do apparently consistent alignments hide error?</p>
              <p>I tested whether disagreement between image alignments tracks known spatial error. Some alignments agreed and were still wrong.</p>
              <p className="status">Maintained research software · controlled studies complete</p>
              <div className="result-line">
                <b>0.6841</b>
                <span>Median anatomy-level Spearman correlation<br />30 controlled cases · 10 anatomies</span>
              </div>
              <div className="finding"><span>Comparator</span>A forward-and-back alignment check (inverse-consistency error) had a higher median correlation: 0.7203. External landmark testing is unfinished.</div>
              <div className="project-links">
                <Link className="button" href="/research/truemargin">Read the study</Link>
                <a className="text-link" href={`${gh}/truemargin`}>Code</a>
                <a className="text-link" href={`${gh}/truemargin/blob/main/docs/technical_report.md`}>Report</a>
              </div>
            </div>
            <TrueMarginHomeSummary />
          </article>
        </section>
        <section className={`work-section ${styles.supporting}`} id="supporting" aria-labelledby="supporting-heading">
          <div className="section-heading">
            <h2 id="supporting-heading">Supporting engineering</h2>
            <p>Smaller tools for comparing software behavior and working with spatial data.</p>
          </div>
          <div className={styles.supportingGrid}>
            <article className={styles.supportingProject} id="mrf">
              <p className="eyebrow">Model Regression Forensics</p>
              <h3>Model comparison reports</h3>
              <p>Turn saved classifier predictions into a local HTML report of changed cases. The sample contains eight changes, including three new errors and three corrections.</p>
              <p className={styles.scope}>Maintenance · comparison tool and completed study</p>
              <div className="project-links">
                <a className="text-link" href="/examples/mrf/report.html">Open sample report</a>
                <Link className="text-link" href="/research/model-regression-forensics">Methods and limits</Link>
                <a className="text-link" href={`${gh}/model-regression-forensics`}>Code</a>
              </div>
            </article>
            <article className={styles.supportingProject} id="autonomy">
              <p className="eyebrow">Autonomy Simulation Lab</p>
              <h3>Simulation and recorded inference</h3>
              <p>A browser simulator for route planning and position estimation, plus a separate C++/Python tool for replaying recorded images and comparing model outputs.</p>
              <p className={styles.scope}>Browser maintenance · native release checks pending</p>
              <div className="project-links">
                <a className="text-link" href="https://kushrishi.github.io/autonomy-simulation-lab/">Try the simulator</a>
                <Link className="text-link" href="/projects/autonomy-simulation-lab">Engineering case study</Link>
                <a className="text-link" href={`${gh}/autonomy-simulation-lab`}>Code</a>
              </div>
            </article>
          </div>
        </section>
        <section className="experience-section" id="experience">
          <div>
            <h2>Experience</h2>
            <Link className="text-link" href="/cv">Full experience &amp; CV</Link>
          </div>
          <div className="timeline">
            <article><span>2026–present</span><div><h3>GNSS Analyst <span>· Xona</span></h3><p>Python and Linux workflows for positioning data, validation, monitoring and engineering analysis.</p></div></article>
            <article><span>2025–2026</span><div><h3>Research Assistant <span>· UCalgary</span></h3><p>LiDAR and photogrammetric point-cloud processing, spatial quality metrics and research visualizations.</p></div></article>
            <article><span>2024</span><div><h3>Survey Assistant <span>· McElhanney</span></h3><p>Control, layout and as-built measurements for the Valley Line West LRT extension.</p></div></article>
          </div>
        </section>
        <section className="about-section" id="about">
          <div>
            <h2>About</h2>
            <Image className="about-portrait" src="/images/kush-rishi-91.jpg" alt="Kush Rishi" width={1920} height={1280} sizes="360px" />
          </div>
          <div className="about-copy">
            <p>My background is in surveying, LiDAR, photogrammetry and GNSS. I’m interested in applying spatial analysis and machine learning to medical imaging, especially how image-processing errors affect the conclusions we draw.</p>
            <div className="education"><span className="eyebrow">Education</span><h3>University of Calgary</h3><p>BSc Geomatics Engineering<br />With Distinction · 2022–2026</p></div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
