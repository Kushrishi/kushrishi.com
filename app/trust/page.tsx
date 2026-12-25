import type { Metadata } from "next";
import Link from "next/link";
import { Header, Footer } from "@/components/SiteChrome";
import { JsonLd, trustGraph } from "@/components/structured-data";
import { Overview } from "@/components/trust/Overview";
import { Ladder, StatusTag } from "@/components/trust/Trust";
import { LEVELS, rangeLabel, rangeText, trustById, valueText } from "@/lib/trust";
import { work } from "@/lib/work";
import notes from "@/components/notes/Notes.module.css";
import styles from "@/components/trust/Trust.module.css";

const title = "How far to trust a number | Kush Rishi";
const description = "Every project reports its results in the same five parts: the answer, the number, its uncertainty, the evidence it was checked on and what it does not show.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/trust" },
  openGraph: { title, description, url: "/trust", type: "website", images: [{ url: "/opengraph-image.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

const parts = [
  ["The answer", "The question in plain words, and one of four answers: criterion met, criterion not met, inconclusive, or reported with no pass mark. Inconclusive is a real answer: it means the data cannot tell. Reported is for a rank or a measured amount that had no pass mark, so it is neither met nor missed."],
  ["The number", "What exactly was measured, with its unit."],
  ["The uncertainty", "A 95% interval for a study result, or a 90% range for a single reading. When only the spread across cases is known, it is labelled as spread and drawn dashed, because it is not an uncertainty. When there is no range, the report says why."],
  ["What it was checked on", "One of five evidence levels, the data by name and size, and whether the plan was fixed before the result was seen."],
  ["What it does not show", "The limits, in the same place every time."],
];

const sources = [
  { name: "Guide to the Expression of Uncertainty in Measurement (JCGM 100:2008)", href: "https://doi.org/10.59161/JCGM100-2008E", use: "A result is incomplete without its uncertainty, the coverage it claims and how it was worked out." },
  { name: "TRIPOD+AI reporting guideline (BMJ, 2024)", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11025451/", use: "Report intervals, and keep development, held-out and external validation apart." },
  { name: "FDA, Assessing the Credibility of Computational Modeling and Simulation in Medical Device Submissions (2023)", href: "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/assessing-credibility-computational-modeling-and-simulation-medical-device-submissions", use: "How much evidence is enough depends on the question and on what happens if the answer is wrong." },
  { name: "Model Cards for Model Reporting (Mitchell et al., 2019)", href: "https://arxiv.org/abs/1810.03993", use: "State the intended use, the evaluation data and the known limits next to the numbers." },
];

export default function TrustPage() {
  const all = work.flatMap(p => trustById[p.id].claims.map(c => ({ p, c })));
  const fixed = all.filter(x => x.c.evidence.planFixedFirst).length;
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <JsonLd data={trustGraph()} />
      <Header />
      <main id="main" className={notes.page}>
        <p className={notes.label}>Method</p>
        <h1 className={notes.title}>How far to trust a number</h1>
        <p className={notes.deck}>Every project here reports its results the same way: the answer, the number, how uncertain it is, what it was checked on and what it does not show. A script in each repository reads every number from the result file that produced it, and the check runs with the tests, so a report cannot drift from its results.</p>

        <div className={notes.article}>
          <h2>Where each result stands</h2>
          <p>{all.length} results across five projects. {fixed} were checked under a plan fixed before the result was seen. None has yet been used by someone else on their own data, which is the next step for each project.</p>
          <Overview />

          <h2 id="how-i-work">How I work</h2>
          <p>I set the question for each project, fix the test plan and the held-out data in the repository before the main results are run, and decide what the results show, including when a method fails. AI tools were used to assist with software development and technical implementation, including code generation, debugging and refinement. I decide which changes are kept, and I am responsible for every result. Reporting each measurement with its uncertainty is a habit from my training in geomatics.</p>

          <h2>The five parts</h2>
          <ol>
            {parts.map(([name, text]) => <li key={name}><strong>{name}.</strong> {text}</li>)}
          </ol>

          <h2>Evidence levels</h2>
          <p>The same five levels in every project. They describe the data a result was checked on, not how good the result is: an &ldquo;inconclusive&rdquo; at level 4 says more than a &ldquo;criterion met&rdquo; at level 1.</p>
          <ol className={styles.levels}>
            {LEVELS.map(l => <li key={l.n}><Ladder level={l.n} /><strong>{l.name}.</strong> {l.text}</li>)}
          </ol>

          <h2>All results</h2>
          <p>Each project&rsquo;s results are folded under its name. The project page gives each one with its limits and evidence.</p>
          {work.map(p => (
            <section key={p.id} aria-labelledby={`all-${p.id}`}>
              <h3 id={`all-${p.id}`} className={styles.projectHead}><Link href={`${p.href}#trust`}>{p.title}</Link></h3>
              <details className={styles.fold}>
                <summary>Show its {trustById[p.id].claims.length} results</summary>
                <ul className={styles.compact}>
                {trustById[p.id].claims.map(c => (
                  <li key={c.id}>
                    <StatusTag status={c.status} />
                    <span>{c.question} <span className={styles.num}>{valueText(c)}{c.range ? `, ${rangeLabel(c).toLowerCase()} ${rangeText(c)}` : ""}.</span> Level {c.evidence.level}.</span>
                  </li>
                ))}
                </ul>
              </details>
            </section>
          ))}

          <h2>Where the format comes from</h2>
          <p>It is a plain-language summary of rules that metrology and clinical reporting already use. The evidence ladder is deliberately coarse so that one scale fits a breathing-rate tool and a speed benchmark alike.</p>
          <ul>
            {sources.map(s => <li key={s.name}><a href={s.href}>{s.name}</a>. {s.use}</li>)}
          </ul>
          <p>Each repository keeps its report in <code>trust/report.json</code>, with a readable <code>trust/README.md</code> and the checker <code>trust/check.py</code>. The format name is <code>trust-report/1</code>.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
