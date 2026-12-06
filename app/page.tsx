import "@/components/atlas/harbor-services.css";
import Link from "next/link";
import Image from "next/image";
import { TrueMarginHomeSummary } from "@/components/PublicationEvidence";
import { Header, Footer } from "@/components/SiteChrome";
import { SoundLaunch } from "@/components/PortfolioTools";
import { Biography } from "@/components/Biography";
import { ViewMeter } from "@/components/atlas/ViewMeter";
import { ResearchAtlas } from "@/components/atlas/ResearchAtlas";
import viewer from "@/public/coast/viewer.webp";
import { AlignmentInstrument } from "@/components/AlignmentInstrument";
import { studies } from "@/data/study-index";

import styles from "./page.module.css";

const gh = "https://github.com/Kushrishi";
export default function Home() {
  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <section className={styles.opening} aria-labelledby="home-title">
          <p className={styles.discipline}>
            Independent engineering &amp; research
          </p>
          <div className={styles.heroGrid}>
            <div className={styles.heroText}>
              <p className={styles.role}>GNSS Analyst at Xona</p>
              <h1 id="home-title">
                Making sense of signals, images <span>and space.</span>
              </h1>
              <p className={styles.intro}>
                I’m Kush Rishi. My independent software explores signals, images and model behavior.
              </p>
              <div className={styles.actions}>
                <a href="#work" aria-label="Selected work">
                  Explore my work
                </a>
                <Link href="/cv" prefetch={false}>
                  View my CV
                </Link>
              </div>
            </div>

            <AlignmentInstrument />
            <div className={styles.under}>
              <a href="#atlas-canvas" aria-label="Explore the atlas">
                Explore Harbor
              </a>
              <SoundLaunch />
            </div>
            <nav className={styles.index} aria-label="Principal projects">
              {studies.map((s) => (
                <Link prefetch={false} key={s.path} href={s.path}>
                  {s.name}
                </Link>
              ))}
            </nav>
          </div>
        </section>
        <section id="work" className="work-section" aria-label="Selected work">
          <div className={styles.sectionTitle}>
            <div>
              <h2>Selected work</h2>
            </div>
            <span>Software, methods and measured results</span>
          </div>
          <article className="project-row" id="capsule">
            <div className="project-copy">
              <p className="eyebrow">Review software</p>
              <h3>Capsule Review</h3>
              <p className="project-question">
                How much does a reviewer see when only one frame in ten is
                selected?
              </p>
              <p>
                Inspect a capsule image sequence, compare review queues,
                bookmark frames and reopen a portable project.
              </p>
              <div className={styles.comparison}>
                <p>Separate selection study</p>
                <dl>
                  <div>
                    <dt>Score-guided</dt>
                    <dd>49.35%</dd>
                  </div>
                  <div>
                    <dt>Uniform</dt>
                    <dd>50.62%</dd>
                  </div>
                </dl>
                <p>
                  Mean annotation-run coverage at a 10% image budget across six
                  positive-run exams. Uniform sampling covered more. Clinical
                  reader benefit remains untested.
                </p>
              </div>
              <div className="project-links">
                <Link className="button" href="/research/capsule-review">
                  View project
                </Link>
                <a className="text-link" href={`${gh}/capsule-review-public`}>
                  Code
                </a>
                <Link className="text-link" href="/research/capsule-review#workflow-film" prefetch={false}>
                  Watch the workflow
                </Link>
              </div>
            </div>
            <figure className={`project-figure ${styles.viewer}`}>
              <a
                href="/images/capsule-review/viewer-desktop.png"
                aria-label="Open the Capsule Review screenshot at full size"
              >
                <Image
                  unoptimized
                  src={viewer}
                  alt="Capsule Review showing image navigation and human review controls on a synthetic sequence."
                  sizes="(max-width: 760px) 100vw, 55vw"
                  style={{ width: "100%", height: "auto" }}
                />
              </a>
              <figcaption>
                Capsule Review desktop workspace · generated image sequence and
                demonstration scores.
              </figcaption>
            </figure>
          </article>
          <article className="project-row project-tm" id="truemargin">
            <div className="project-copy">
              <p className="eyebrow">TrueMargin · controlled methods study</p>
              <h3>Registration Error</h3>
              <p className="project-question">
                When do apparently consistent alignments hide error?
              </p>
              <p>
                I tested whether disagreement between image alignments tracks
                known spatial error. Some alignments agreed and were still
                wrong.
              </p>
              <p className="status">
                Maintained research software · controlled studies complete
              </p>
              <div className="result-line">
                <b>0.6841</b>
                <span>
                  Median anatomy-level Spearman correlation
                  <br />
                  30 controlled cases · 10 anatomies
                </span>
              </div>
              <div className="finding">
                <span>Comparator</span>A forward-and-back alignment check
                (inverse-consistency error) had a higher median correlation:
                0.7203. External landmark testing is unfinished.
              </div>
              <div className="project-links">
                <Link className="button" href="/research/truemargin">
                  Read the study
                </Link>
                <a className="text-link" href={`${gh}/truemargin`}>
                  Code
                </a>
                <a
                  className="text-link"
                  href={`${gh}/truemargin/blob/main/docs/technical_report.md`}
                >
                  Report
                </a>
              </div>
            </div>
            <TrueMarginHomeSummary />
          </article>
        </section>
        <section
          className={`work-section ${styles.supporting}`}
          id="supporting"
          aria-labelledby="supporting-heading"
        >
          <div className="section-heading">
            <h2 id="supporting-heading">Supporting engineering</h2>
            <p>
              Smaller tools for comparing software behavior and working with
              spatial data.
            </p>
          </div>
          <div className={styles.supportingGrid}>
            <article className={styles.supportingProject} id="mrf">
              <Image
                className={styles.supportMedia}
                src="/projects/mrf-case-inspection-detail.png"
                width={780}
                height={430}
                alt="Case inspection in the saved-prediction comparison report"
                unoptimized
              />
              <p className="eyebrow">Model Regression Forensics</p>
              <h3>Prediction Changes</h3>
              <p>
                Turn saved classifier predictions into a local HTML report of
                changed cases. The sample contains eight changes, including
                three new errors and three corrections.
              </p>
              <p className={styles.scope}>
                Maintenance · comparison tool and completed study
              </p>
              <div className="project-links">
                <a className="text-link" href="/examples/mrf/report.html">
                  Open sample report
                </a>
                <Link
                  className="text-link"
                  href="/research/model-regression-forensics"
                >
                  Methods and limits
                </Link>
                <a
                  className="text-link"
                  href={`${gh}/model-regression-forensics`}
                >
                  Code
                </a>
              </div>
            </article>
            <article className={styles.supportingProject} id="autonomy">
              <Image
                className={styles.supportMedia}
                src="/projects/asl-v1-current.webp"
                width={1280}
                height={900}
                alt="A planned route through weighted terrain beside the simulator’s position estimates."
                unoptimized
              />
              <p className="eyebrow">Autonomy Simulation Lab</p>
              <h3>Navigation Simulator</h3>
              <p>
                A browser simulator for route planning and position estimation,
                plus a separate C++/Python tool for replaying recorded images
                and comparing model outputs.
              </p>
              <p className={styles.scope}>
                Browser maintenance · native release checks pending
              </p>
              <div className="project-links">
                <a
                  className="text-link"
                  href="https://kushrishi.github.io/autonomy-simulation-lab/"
                >
                  Try the simulator
                </a>
                <Link
                  className="text-link"
                  href="/projects/autonomy-simulation-lab"
                >
                  Engineering case study
                </Link>
                <a className="text-link" href={`${gh}/autonomy-simulation-lab`}>
                  Code
                </a>
              </div>
            </article>
          </div>
        </section>
        <section className={styles.harbor} aria-labelledby="harbor-title">
          <div className={styles.stageHeading}>
            <div>
              <h2 id="harbor-title">Inside the Harbor</h2>
              <p>
                Sail between six docks to explore the projects, try a
                demonstration or visit the listening room.
              </p>
            </div>
            <a href="#work">Return to selected work</a>
          </div>
          <ResearchAtlas />
        </section>
        <section
          className={styles.about}
          id="about"
          aria-labelledby="about-title"
        >
          <figure>
            <Image
              src="/images/kush-rishi-91.jpg"
              alt="Kush Rishi"
              width={1920}
              height={1280}
              sizes="(max-width:700px) 90vw, 38vw"
            />
            <figcaption>Kush Rishi</figcaption>
          </figure>
          <div>
            <p className="eyebrow">About</p>
            <h2 id="about-title">Curiosity, since the beginning.</h2>
            <Biography />
            <p className={styles.education}>
              University of Calgary · BSc Geomatics Engineering, With
              Distinction
            </p>
          </div>
        </section>
        <section className="experience-section" id="experience">
          <div>
            <h2>Experience</h2>
            <Link className="text-link" href="/cv">
              Full experience &amp; CV
            </Link>
          </div>
          <div className="timeline">
            <article>
              <span>2026–present</span>
              <div>
                <h3>
                  GNSS Analyst <span>· Xona</span>
                </h3>
                <p>
                  Python and Linux workflows for positioning data, validation,
                  monitoring and engineering analysis.
                </p>
              </div>
            </article>
            <article>
              <span>2025–2026</span>
              <div>
                <h3>
                  Research Assistant <span>· UCalgary</span>
                </h3>
                <p>
                  LiDAR and photogrammetric point-cloud processing, spatial
                  quality metrics and research visualizations.
                </p>
              </div>
            </article>
            <article>
              <span>2024</span>
              <div>
                <h3>
                  Survey Assistant <span>· McElhanney</span>
                </h3>
                <p>
                  Control, layout and as-built measurements for the Valley Line
                  West LRT extension.
                </p>
              </div>
            </article>
          </div>
        </section>
      </main>
      <ViewMeter />
      <Footer />
    </div>
  );
}
