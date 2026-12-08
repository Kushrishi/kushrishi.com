import type { Metadata } from "next";

import { StudyDetails } from "@/components/StudyDetails";
import { Header, Footer } from "@/components/SiteChrome";

const description = "Kush Rishi’s engineering experience, education and research in image analysis and spatial estimation. Download the academic CV or engineering résumé.";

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
    <>
      <a className="skip-link" href="#main">Skip to content</a><Header />
      <main id="main" className="cv-page">

      <div className="cv-sheet">
        <div className="cv-intro">
          <p className="ob-label web-only">Academic CV</p><h1>Kush <i>Rishi</i></h1>
          <p className="cv-interests">Research interests: image registration uncertainty, medical image sequence review and spatial estimation.</p>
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
            <a className="button" href="/Kush-Rishi-Academic-CV.pdf" download>Download CV (PDF)</a>
            <a className="button" href="/Kush-Rishi-Engineering-Resume.pdf" download>Engineering résumé (PDF)</a>
          </div>
          <nav className="cv-contents web-only" aria-label="CV sections"><a href="#cv-professional-experience">Experience</a><a href="#cv-biomedical-research">Independent research</a><a href="#cv-methods">Technical methods</a></nav>
        </div>

        <section aria-labelledby="cv-education">
          <h2 id="cv-education">Education</h2>
          <article>
            <div className="cv-entry-heading"><h3>University of Calgary</h3><p className="cv-date">June 2026</p></div>
            <p>BSc, Geomatics Engineering (With Distinction)</p>
            <p><strong>Selected-period GPAs:</strong> final 60 graded credits, 3.62/4.00 · final term, 3.94/4.00.</p>
            <p><strong>Selected coursework:</strong> Digital Imaging &amp; Applications (A); Data Analysis in Engineering (A); Wireless Location (A); Estimation and Statistical Testing (A−).</p>
          </article>
        </section>

        <StudyDetails id="cv-supervised-research" title="Supervised research" showOnPhone={false}>
          <article>
            <div className="cv-entry-heading"><h3>Research Assistant · University of Calgary</h3><p className="cv-date">Dec 2025 – Apr 2026</p></div>
            <p className="cv-context">Geomatics Engineering · Professor Derek Lichti’s research group</p>
            <ul>
              <li>Processed LiDAR and photogrammetric point clouds in CloudCompare for a doctoral project. Calculated spatial quality measures and prepared the datasets and figures used to examine the point clouds.</li>
            </ul>
          </article>
        </StudyDetails>

        <StudyDetails id="cv-biomedical-research" title="Independent biomedical research" showOnPhone={false}>
          <article>
            <div className="cv-entry-heading"><h3>Capsule Review · Capsule-endoscopy image selection</h3><p className="cv-date">2026 – present</p></div>
            <ul>
              <li>Built a local Python/FastAPI viewer with repeatable frame-selection policies, saved annotations and portable reviews. Verified that a second workspace could <a href="https://github.com/Kushrishi/capsule-review-public/blob/main/docs/SUPERVISOR_DEMO.md">reopen a complete review</a> of generated images after the original workspace was removed.</li>
              <li>Designed and ran a retrospective test of whether frame scores could improve on uniform sampling. Locked the selection rules before comparing them on <strong>163,161 Galar images from ten examinations</strong>.</li>
              <li>At a 10% frame budget, score-per-bin selection recovered 49.35% of blood-positive annotation runs on average, versus 50.62% for uniform sampling across the six examinations with positive runs. These labels do not establish lesion-level sensitivity.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/capsule-review-public/blob/main/docs/RESEARCH_COLLABORATION_BRIEF.md">Research synthesis</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/capsule-review-public/blob/main/research/docs/GALAR_UNSEEN_11_20_RESULTS.md">Locked evaluation</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/capsule-review-public">Code</a></p>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>TrueMargin · Deformable image registration</h3><p className="cv-date">2026</p></div>
            <ul>
              <li>Tested whether nine image registrations can agree on the wrong location. Applied known synthetic deformations in 30 cases across ten anatomies and compared disagreement with the imposed spatial error.</li>
              <li>Of 1,500 sampled locations, 39 had high error despite low spread. These failures occurred in 11 cases. Median anatomy-level Spearman correlation with error was 0.6841 for spread and 0.7203 for inverse consistency.</li>
              <li>Evaluated error bounds on 30 calibration and 30 separate evaluation anatomies. The bounds were conservative. Validation against external landmarks remains open.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/truemargin/blob/main/docs/technical_report.md">Technical report</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/truemargin">Code &amp; study records</a></p>
          </article>
        </StudyDetails>

        <section aria-labelledby="cv-professional-experience">
          <h2 id="cv-professional-experience">Professional experience</h2>
          <article>
            <div className="cv-entry-heading"><h3>GNSS Analyst · Xona Space Systems</h3><p className="cv-date">June 2026 – present</p></div>
            <ul>
              <li>Build Python workflows on Linux to collect, monitor and validate GNSS measurements. Implement data-quality checks used in receiver integration and troubleshooting.</li>
            </ul>
          </article>
        </section>
        <div className="cv-sheet-footer print-only"><span>Kush Rishi | Academic CV</span><span>1 / 2</span></div>
      </div>

      <div className="cv-sheet">
        <StudyDetails id="cv-methods" title="Technical methods" showOnPhone={false}>
          <p><strong>Imaging and ML:</strong> PyTorch, SimpleITK, NumPy, ONNX Runtime, CloudCompare; image registration and computer vision.</p>
          <p><strong>Spatial estimation:</strong> GNSS/PNT, least-squares estimation, Kalman filtering, statistical testing and numerical analysis.</p>
          <p><strong>Research software:</strong> Python, C++, Linux, Git/CI, FastAPI; reproducible evaluation and data validation.</p>
        </StudyDetails>

        <StudyDetails id="cv-additional-projects" title="Additional research and engineering projects" showOnPhone={false}>
          <article>
            <div className="cv-entry-heading"><h3>Prediction Diff · Classifier release evaluation</h3><p className="cv-date">2026</p></div>
            <ul>
              <li>Built a Python tool that compares saved classifier outputs and exports an interactive HTML report. It isolated eight changed labels among 1,969 predictions despite unchanged overall accuracy.</li>
              <li>On two constructed Banking77 benchmarks, model-based attribution did not improve top-1 localization over a label-overlap baseline.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/model-regression-forensics/blob/main/research/M4_TECHNICAL_REPORT.md">Research report</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/model-regression-forensics">Code</a></p>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>Navigation & Replay · Localization and inference replay</h3><p className="cv-date">2026</p></div>
            <ul>
              <li>Built browser-based range estimation and Kalman filtering examples, plus C++/Python tools for comparing recorded inference outputs.</li>
              <li>Implemented crop-aware preprocessing. Across three paired 108-frame trials on one Linux host, median paired whole-process time fell 8.97% and preprocessing time fell 57.52%. Recorded model outputs were identical.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/autonomy-simulation-lab/blob/main/native/CONTROLLED_REPLAY_CASE_STUDY.md">Performance study</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/autonomy-simulation-lab">Code</a></p>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>High Precision Network · Engineering capstone</h3><p className="cv-date">2025 – 2026</p></div>
            <p className="cv-context">Advisor: Matthew Sakatch, University of Calgary</p>
            <ul>
              <li>Led survey planning, network design and session analysis for a four-person static-GNSS capstone team. Project grade: A.</li>
            </ul>
          </article>
        </StudyDetails>

        <StudyDetails id="cv-additional-experience" title="Additional professional experience" showOnPhone={false}>
          <article>
            <div className="cv-entry-heading"><h3>Survey Assistant · McElhanney</h3><p className="cv-date">May – Aug 2024</p></div>
            <ul>
              <li>Collected control, layout and as-built measurements for the Valley Line West LRT extension using GNSS receivers, total stations and digital levels.</li>
            </ul>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>Software Application Developer · Hycroft Chiropractic &amp; Massage</h3><p className="cv-date">Sep 2021 – June 2022</p></div>
            <ul>
              <li>Built and tested appointment-booking and exercise-plan workflows in Dart for Stretch2Go.</li>
            </ul>
          </article>
        </StudyDetails>

        <StudyDetails id="cv-leadership" title="Leadership and university service" showOnPhone={false}>
          <div className="cv-entry-heading"><h3>Geomatics Engineering Students’ Society</h3><p className="cv-date">2023 – 2026</p></div>
          <p>Served as President (2025–26) after terms as Exposition Commissioner (2024–25) and Events Officer (2023–24).</p>
          <p><strong>University service:</strong> Engineering Students’ Society board member (2025–26); Vice President, Hindu Students Council.</p>
          <p><strong>Student engineering:</strong> UCalgary Relectric Car Team (2023–26). Documented GNSS, IMU and LiDAR measurements to support component placement.</p>
        </StudyDetails>

        <StudyDetails id="cv-credentials" title="Selected credentials" showOnPhone={false}>
          <p>2026 | CBEPS Certificate of Completion of Academic Requirements for Professional Surveyors</p>
          <p>2025 | Engineering Leadership Certificate, University of Calgary</p>
          <p>2024 | Engineering Entrepreneurship Certificate, University of Calgary</p>
        </StudyDetails>
        <div className="cv-sheet-footer print-only"><span>Kush Rishi | Academic CV</span><span>2 / 2</span></div>
      </div>
    </main><Footer />
    </>
  );
}
