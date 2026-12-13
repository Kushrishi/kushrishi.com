import { GuideLinks } from "@/components/GuideLinks";
import { JsonLd, cvGraph } from "@/components/structured-data";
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
      <a className="skip-link" href="#main">Skip to content</a><JsonLd data={cvGraph()} /><Header guideAnchor="cv.background" />
      <main id="main" className="cv-page">

      <div className="cv-sheet">
        <div className="cv-intro">
          <p className="ob-label web-only">Academic CV</p><h1>Kush <i>Rishi</i></h1>
          <p className="cv-interests">Research interests: Medical image analysis, biomedical signal processing, machine learning and spatial estimation.</p>
          <p className="cv-contact print-contact">
            <a href="mailto:kush.rishi@alumni.ucalgary.ca">kush.rishi@alumni.ucalgary.ca</a>
            <span aria-hidden="true"> | </span>
            <a href="https://kushrishi.com/">kushrishi.com</a>
            <span aria-hidden="true"> | </span>
            <a href="https://github.com/Kushrishi">GitHub</a>
            <span aria-hidden="true"> | </span>
            <a href="https://www.linkedin.com/in/kushrishi/">LinkedIn</a>
            <span aria-hidden="true"> | </span>
            <a href="https://orcid.org/0009-0005-5799-1268">ORCID 0009-0005-5799-1268</a>
          </p>
          <div className="cv-links web-only">
            <a className="button" href="/Kush-Rishi-Academic-CV.pdf" download>Download CV (PDF)</a>
            <a className="button" href="/Kush-Rishi-Engineering-Resume.pdf" download>Engineering résumé (PDF)</a>
          </div>
          <nav className="cv-contents web-only" aria-label="CV sections"><a href="#cv-professional-experience">Experience</a><a href="#cv-biomedical-research">Independent research</a><a href="#cv-outputs">Software and reports</a><a href="#cv-methods">Technical methods</a></nav>
        </div>

        <div className="web-only"><GuideLinks anchors={["cv.background"]} /></div>
        <section aria-labelledby="cv-education">
          <h2 id="cv-education">Education</h2>
          <article>
            <div className="cv-entry-heading"><h3>University of Calgary</h3><p className="cv-date">June 2026</p></div>
            <p>BSc, Geomatics Engineering (With Distinction)</p>
            <p><strong>GPA:</strong> Final 60 graded credits: 3.62/4.00; final term: 3.94/4.00.</p>
            <p><strong>Selected coursework:</strong> Digital Imaging &amp; Applications (A); Data Analysis in Engineering (A); Wireless Location (A); Estimation and Statistical Testing (A−).</p>
          </article>
        </section>

        <StudyDetails id="cv-supervised-research" title="Supervised research" showOnPhone={false}>
          <article>
            <div className="cv-entry-heading"><h3>Research Assistant · University of Calgary</h3><p className="cv-date">Dec 2025 – Apr 2026</p></div>
            <p className="cv-context">Geomatics Engineering · Professor Derek Lichti’s research group</p>
            <ul>
              <li>Processed LiDAR and photogrammetric point clouds in CloudCompare, calculated spatial quality measures and prepared datasets and figures for doctoral research.</li>
            </ul>
          </article>
        </StudyDetails>

        <StudyDetails id="cv-biomedical-research" title="Independent biomedical research" showOnPhone={false}>
          <article>
            <div className="cv-entry-heading"><h3>Capsule Review · Capsule endoscopy</h3><p className="cv-date">2026 – present</p></div>
            <ul>
              <li>Built a local Python/FastAPI viewer for bookmarking and annotating image sequences. Removed the original workspace and verified that a second workspace could reopen the generated images and their saved review.</li>
              <li>Compared frame selection by model score with uniform sampling on <strong>163,161 Galar images from ten examinations</strong>, using selection rules fixed before evaluation.</li>
              <li>At a 10% frame budget, mean recall of blood-positive annotation runs was 49.35% using scores within bins and 50.62% using uniform sampling across six examinations with positive runs. The 95% interval (−11.5 to +9.0 points) cannot separate the two, and runs are dataset labels, not confirmed lesions.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/capsule-review-public/blob/main/docs/SUPERVISOR_DEMO.md">Software demo</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/capsule-review-public/blob/main/docs/RESEARCH_COLLABORATION_BRIEF.md">Study overview</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/capsule-review-public/blob/main/research/docs/GALAR_UNSEEN_11_20_RESULTS.md">Evaluation results</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/capsule-review-public">Source code</a></p>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>TrueMargin · Deformable image registration</h3><p className="cv-date">2026</p></div>
            <ul>
              <li>Compared disagreement among nine registration settings with known spatial error in 30 synthetic-deformation cases across ten anatomies.</li>
              <li>Identified 39 of 1,500 sampled locations in 11 cases where registrations agreed closely despite high spatial error. Median anatomy-level Spearman correlations with error were 0.6841 for spread and 0.7203 for inverse consistency.</li>
              <li>Calibrated error bounds on 30 anatomies and evaluated them on a separate set of 30. The bounds were conservative; external landmark validation remains incomplete.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/truemargin/blob/main/docs/technical_report.md">Technical report</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/truemargin">Source code</a></p>
          </article>
        </StudyDetails>

        <section aria-labelledby="cv-outputs" className="web-only">
          <h2 id="cv-outputs">Research software and reports</h2>
          <ul className="cv-outputs">
            <li>Rishi, K. (2026). <em>Capsule Review</em>: capsule-endoscopy review software and frame-selection evaluation [Software]. <a href="https://github.com/Kushrishi/capsule-review-public">github.com/Kushrishi/capsule-review-public</a></li>
            <li>Rishi, K. (2026). <em>TrueMargin</em>: does registration disagreement predict spatial error? [Technical report and software]. <a href="https://github.com/Kushrishi/truemargin/blob/main/docs/technical_report.md">Technical report</a> · <a href="https://github.com/Kushrishi/truemargin">github.com/Kushrishi/truemargin</a></li>
            <li>Rishi, K. (2026). <em>BreathLens Modulation Lab</em> (Version 0.1.0rc2) [Software]. <a href="https://github.com/Kushrishi/breathlens/releases/tag/v0.1.0rc2">github.com/Kushrishi/breathlens</a></li>
            <li>Rishi, K. (2026). <em>Prediction Diff</em>: case-by-case comparison of classifier releases [Software]. <a href="https://github.com/Kushrishi/model-regression-forensics">github.com/Kushrishi/model-regression-forensics</a></li>
            <li>Rishi, K. (2026). <em>Navigation &amp; Replay</em> [Software]. <a href="https://github.com/Kushrishi/autonomy-simulation-lab">github.com/Kushrishi/autonomy-simulation-lab</a></li>
          </ul>
        </section>

        <section aria-labelledby="cv-professional-experience">
          <h2 id="cv-professional-experience">Professional experience</h2>
          <article>
            <div className="cv-entry-heading"><h3>GNSS Analyst · Xona Space Systems</h3><p className="cv-date">June 2026 – present</p></div>
            <ul>
              <li>Develop Python workflows on Linux to collect, monitor and validate GNSS measurements.</li>
              <li>Implement data-quality checks and support receiver integration and troubleshooting.</li>
            </ul>
          </article>
        </section>
        <div className="cv-sheet-footer print-only"><span>Kush Rishi | Academic CV</span><span>1 / 2</span></div>
      </div>

      <div className="cv-sheet">
        <StudyDetails id="cv-methods" title="Technical methods" showOnPhone={false}>
          <p><strong>Imaging and machine learning:</strong> PyTorch, SimpleITK, NumPy, ONNX Runtime; image registration and computer vision.</p>
          <p><strong>Spatial estimation:</strong> GNSS/PNT, least-squares estimation, Kalman filtering, statistical testing, numerical analysis, CloudCompare.</p>
          <p><strong>Research software:</strong> Python, C++, Linux, Git, CI, FastAPI; reproducible evaluation and data validation.</p>
        </StudyDetails>

        <StudyDetails id="cv-additional-projects" title="Additional research and engineering projects" showOnPhone={false}>
          <article>
            <div className="cv-entry-heading"><h3>Prediction Diff · Classifier release evaluation</h3><p className="cv-date">2026</p></div>
            <ul>
              <li>Built a Python comparison tool and HTML report that traced eight changed predictions to individual cases. Among 1,969 cases, three corrections offset three new errors. Two more switched between incorrect labels.</li>
              <li>In two constructed Banking77 benchmarks, a label-overlap baseline ranked the responsible change first more consistently than model-based attribution.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/model-regression-forensics/blob/main/research/M4_TECHNICAL_REPORT.md">Technical report</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/model-regression-forensics">Source code</a></p>
          </article>
          <article>
            <div className="cv-entry-heading"><h3>Navigation & Replay · Localization and inference replay</h3><p className="cv-date">2026</p></div>
            <ul>
              <li>Built browser-based range-estimation and Kalman filtering examples, plus C++/Python tools to compare recorded inference outputs.</li>
              <li>Changed the CPU replay tool to resize only the pixels inside the crop. On one Linux host, three paired 108-frame trials gave median reductions of 8.97% in total runtime and 57.52% in preprocessing time, with identical recorded outputs.</li>
            </ul>
            <p className="cv-evidence"><a href="https://github.com/Kushrishi/autonomy-simulation-lab/blob/main/native/CONTROLLED_REPLAY_CASE_STUDY.md">Performance study</a><span aria-hidden="true"> | </span><a href="https://github.com/Kushrishi/autonomy-simulation-lab">Source code</a></p>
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
          <p>President (2025–26), Exposition Commissioner (2024–25) and Events Officer (2023–24).</p>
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
