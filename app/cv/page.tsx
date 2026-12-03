import type { Metadata } from "next";
import Link from "next/link";
import { ThemeSelect } from "@/components/ThemeSelect";

const description = "Academic CV: medical image analysis, spatial estimation, research software and evidence from independent studies.";

export const metadata: Metadata = {
  title: "Academic CV | Kush Rishi",
  description,
  alternates: { canonical: "/cv" },
  openGraph: {
    title: "Academic CV | Kush Rishi",
    description,
    url: "/cv",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Kush Rishi | Selected work" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Academic CV | Kush Rishi",
    description,
  },
};

export default function CVPage() {
  return (
    <main className="cv-page">
      <header className="site-header compact-header">
        <Link className="wordmark" href="/" prefetch={false}>KR</Link>
        <div className="header-controls"><Link href="/" prefetch={false}>Portfolio</Link><ThemeSelect /></div>
      </header>

      <div className="cv-sheet">
        <div className="cv-intro">
          <h1>Kush Rishi</h1>
          <p className="cv-interests">Research interests: Medical image analysis, spatial estimation and ML evaluation</p>
          <p className="cv-contact print-contact">
            <a href="mailto:kush.rishi@alumni.ucalgary.ca">kush.rishi@alumni.ucalgary.ca</a>
            <span aria-hidden="true"> | </span>
            <a href="https://kushrishi.com/">kushrishi.com</a>
            <span aria-hidden="true"> | </span>
            <a href="https://github.com/Kushrishi">GitHub</a>
            <span aria-hidden="true"> | </span>
            <a href="https://www.linkedin.com/in/kushrishi/">LinkedIn</a>
          </p>
          <div className="cv-links web-only">
            <a className="button" href="/Kush-Rishi-CV.pdf" download>Download CV (PDF)</a>
          </div>
        </div>

        <section aria-labelledby="cv-education">
          <h2 id="cv-education">Education</h2>
          <article>
            <div className="cv-entry-heading"><h3>University of Calgary</h3><p className="cv-date">June 2026</p></div>
            <p>BSc, Geomatics Engineering (With Distinction)</p>
            <p><strong>GPA:</strong> 3.62/4.00 (final 60 graded credits); 3.94/4.00 (final term).</p>
            <p><strong>Selected coursework:</strong> Digital Imaging &amp; Applications (A); Data Analysis in Engineering (A); Wireless Location (A); Estimation and Statistical Testing (A−).</p>
          </article>
        </section>

        <section aria-labelledby="cv-supervised-research">
          <h2 id="cv-supervised-research">Supervised research</h2>
          <article>
            <div className="cv-entry-heading"><h3>Research Assistant · University of Calgary</h3><p className="cv-date">Dec 2025 – Apr 2026</p></div>
            <p className="cv-context">Professor Derek Lichti’s research group, Geomatics Engineering</p>
            <ul>
              <li>Processed LiDAR and photogrammetric point clouds in CloudCompare, calculated spatial quality measures, and prepared datasets and figures for doctoral research.</li>
            </ul>
          </article>
        </section>

        <section aria-labelledby="cv-biomedical-research">
          <h2 id="cv-biomedical-research">Independent biomedical research</h2>
          <article>
            <div className="cv-entry-heading"><h3>Capsule Review · Capsule-endoscopy image selection</h3><p className="cv-date">2026 – present</p></div>
            <ul>
              <li>Designed a locked retrospective study on <strong>163,161 source-verified Galar images from ten examinations</strong> to test whether model-guided selection reaches more blood-positive annotation runs at a fixed review budget.</li>
              <li>At a 10% image budget, mean run recall was 49.35% for score-per-bin and 50.62% for uniform sampling across six positive-run examinations. Annotation runs were not clinically adjudicated lesions.</li>
              <li>At the 10% image budget, highest-score ranking retrieved 305 positive frames spanning 28 of 154 annotated runs; uniform sampling retrieved 170 positive frames across 63 runs. More positive frames did not imply broader coverage.</li>
              <li>Built a local Python/FastAPI viewer with deterministic review queues, annotations and verified portable <a href="https://github.com/Kushrishi/capsule-review-public/pull/115">project handoff</a>.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/capsule-review-public/blob/main/docs/RESEARCH_COLLABORATION_BRIEF.md">Research synthesis</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/capsule-review-public/blob/main/docs/GALAR_UNSEEN_11_20_RESULTS.md">Locked evaluation</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/capsule-review-public">Code</a></p>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>TrueMargin · Deformable image registration</h3><p className="cv-date">2026</p></div>
            <ul>
              <li>Evaluated a nine-setting registration ensemble on 30 synthetic-deformation cases across ten anatomies to test whether registration disagreement tracks known spatial error.</li>
              <li>Compared ensemble spread with inverse-consistency error (median anatomy-level Spearman correlation: 0.6841 vs. 0.7203); identified 39 high-error, low-spread observations across 11 cases.</li>
              <li>Studied error-bound calibration on separate sets of 30 calibration and 30 evaluation anatomies; documented conservative bounds. External landmark validation remains incomplete.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/truemargin/blob/main/docs/technical_report.md">Technical report</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/truemargin">Code &amp; study records</a></p>
          </article>
        </section>

        <section aria-labelledby="cv-professional-experience">
          <h2 id="cv-professional-experience">Professional experience</h2>
          <article>
            <div className="cv-entry-heading"><h3>GNSS Analyst · Xona Space Systems</h3><p className="cv-date">June 2026 – present</p></div>
            <ul>
              <li>Develop Python/Linux workflows for GNSS data collection, monitoring and validation; implement data-quality checks and support receiver integration and troubleshooting.</li>
            </ul>
          </article>
        </section>
        <div className="cv-sheet-footer print-only"><span>Kush Rishi | Academic CV</span><span>1 / 2</span></div>
      </div>

      <div className="cv-sheet">
        <section aria-labelledby="cv-methods">
          <h2 id="cv-methods">Technical methods</h2>
          <p><strong>Imaging and ML:</strong> PyTorch, SimpleITK, NumPy, ONNX Runtime, CloudCompare; image registration and computer vision.</p>
          <p><strong>Spatial estimation:</strong> GNSS/PNT, least-squares estimation, Kalman filtering, statistical testing and numerical analysis.</p>
          <p><strong>Research software:</strong> Python, C++, Linux, Git/CI, FastAPI; reproducible evaluation and data validation.</p>
        </section>

        <section aria-labelledby="cv-additional-projects">
          <h2 id="cv-additional-projects">Additional research and engineering projects</h2>
          <article>
            <div className="cv-entry-heading"><h3>Model Regression Forensics · Classifier release evaluation</h3><p className="cv-date">2026</p></div>
            <ul>
              <li>Built a Python/HTML utility to compare classifier releases, inspect changed predictions and check proposed repairs against declared constraints.</li>
              <li>On two constructed Banking77 benchmarks, model-based attribution diagnostics did not improve top-1 localization over label-overlap baselines.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/model-regression-forensics/blob/main/research/M4_TECHNICAL_REPORT.md">Research report</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/model-regression-forensics">Code</a></p>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>Autonomy Simulation Lab · Localization and inference replay</h3><p className="cv-date">2026</p></div>
            <ul>
              <li>Built browser-based range estimation and Kalman filtering examples, plus C++/Python tools for comparing recorded inference outputs.</li>
              <li>Implemented crop-aware preprocessing with median paired reductions of 8.97% in whole-process runtime and 57.52% in preprocessing; three paired 108-frame trials (six executions) on one Linux host, with identical recorded model outputs.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/autonomy-simulation-lab/blob/main/native/CONTROLLED_REPLAY_CASE_STUDY.md">Performance study</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/autonomy-simulation-lab">Code</a></p>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>High Precision Network · Engineering capstone</h3><p className="cv-date">2025 – 2026</p></div>
            <p className="cv-context">Advisor: Matthew Sakatch, University of Calgary</p>
            <ul>
              <li>Led static-GNSS survey planning, network design and session analysis in a four-person team (grade: A).</li>
            </ul>
          </article>
        </section>

        <section aria-labelledby="cv-additional-experience">
          <h2 id="cv-additional-experience">Additional professional experience</h2>
          <article>
            <div className="cv-entry-heading"><h3>Survey Assistant · McElhanney</h3><p className="cv-date">May – Aug 2024</p></div>
            <ul>
              <li>Supported survey control, construction layout and as-built measurements for the Valley Line West LRT extension.</li>
            </ul>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>Software Application Developer · Hycroft Chiropractic &amp; Massage</h3><p className="cv-date">Sep 2021 – June 2022</p></div>
            <ul>
              <li>Worked on a Dart application for appointment-booking and exercise-plan workflows.</li>
            </ul>
          </article>
        </section>

        <section aria-labelledby="cv-leadership">
          <h2 id="cv-leadership">Leadership and university service</h2>
          <div className="cv-entry-heading"><h3>Geomatics Engineering Students’ Society</h3><p className="cv-date">2023 – 2026</p></div>
          <p>President (2025–26); Exposition Commissioner (2024–25); Events Officer (2023–24).</p>
          <p><strong>University service:</strong> Engineering Students’ Society board member (2025–26); Vice President, Hindu Students Council.</p>
          <p><strong>Student engineering:</strong> UCalgary Relectric Car Team (2023–26); spatial measurement and sensor geometry.</p>
        </section>

        <section aria-labelledby="cv-credentials">
          <h2 id="cv-credentials">Selected credentials</h2>
          <p>2026 | CBEPS Certificate of Completion of Academic Requirements for Professional Surveyors</p>
          <p>2025 | Engineering Leadership Certificate, University of Calgary</p>
          <p>2024 | Engineering Entrepreneurship Certificate, University of Calgary</p>
        </section>
        <div className="cv-sheet-footer print-only"><span>Kush Rishi | Academic CV</span><span>2 / 2</span></div>
      </div>
    </main>
  );
}
