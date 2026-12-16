// "How far to trust an alignment": the interactive TrueMargin explainer.
// Every number in the text is computed here from data/figures/truemargin-landmarks.json,
// which scripts/figures/truemargin_landmarks.py writes from the truemargin
// repository and checks against the study's published summary.

import { readFileSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import index from "@/data/figures/truemargin-landmarks.json";
import { CaseProvider } from "./data";
import type { CaseData } from "./data";
import { BreathingFigure, NineAnswersFigure } from "./Drawings";
import { ErrorFigure, MarginFigure, ScatterFigure, TriageFigure } from "./DataFigures";

const repo = "https://github.com/Kushrishi/truemargin";
const int = (n: number) => n.toLocaleString("en-US");
const f = (v: number, d: number) => v.toFixed(d);
// Signed, with a real minus sign, for interval ends that can fall below zero.
const fs = (v: number) => (v < 0 ? `−${Math.abs(v).toFixed(2)}` : v.toFixed(2));
const med = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// The pair whose disagreement correlation is the median of the 29 opens every figure.
const middle = [...index.cases].sort((a, b) => a.published.elastix.spread.rho - b.published.elastix.spread.rho)[index.cases.length >> 1];

export const facts = {
  pairs: index.cases.length,
  landmarks: index.landmarks,
  minPoints: Math.min(...index.cases.map(c => c.landmarks)),
  maxPoints: Math.max(...index.cases.map(c => c.landmarks)),
  before: med(index.cases.map(c => c.mean_error_mm.before)),
  after: med(index.cases.map(c => c.mean_error_mm.after)),
  pairsWithCentimetreMiss: index.cases.filter(c => c.points_10mm_or_more_after > 0).length,
  coarseNegative: index.cases.filter(c => c.published.coarse.spread.rho < 0).length,
};

export function Explainer() {
  const initial = JSON.parse(readFileSync(path.join(process.cwd(), "public", "data", "truemargin", `${middle.id}.json`), "utf8")) as CaseData;
  const m = index.median_rho;
  const cal = index.calibration_spread["90"];
  const u = index.unigradicon;
  const forest = index.forest;
  return (
    <CaseProvider initial={initial}>
      <p>Doctors often compare two scans of the same person: one before treatment and one after, or one this year and one the next. The body does not hold still in between. The patient lies a little differently, the heart beats, and the lungs fill and empty.</p>
      <p>To compare the two scans point by point, you first have to line them up. One shift or turn is not enough, because tissue does not move as one block. Each point needs its own small move. Finding those moves is called deformable image registration. Its answer is a field of arrows, one for every point in the first scan, saying where that tissue sits in the second.</p>

      <BreathingFigure />

      <p>A registration always returns a full field of arrows. It has no way to say that some of them are guesses. The arrows in a smooth, featureless patch of lung look exactly as confident as the ones at a sharp vessel branch. That is the problem this note is about.</p>

      <h2>Measuring the miss</h2>
      <p>To know whether an arrow is wrong, you need the right answer at that point. Lung-DIR-QA, a public dataset of lung CT scan pairs, gives that at many points. Where a blood vessel branches, the same branch is marked in both scans of a pair. In the {facts.pairs} pairs I could score there are between {int(facts.minPoints)} and {int(facts.maxPoints)} marked points per pair, {int(facts.landmarks)} in all. The marks were found by an automated, registration-assisted pipeline, so they carry small errors of their own.</p>
      <p>I lined up each pair with a published lung setup for elastix, an open-source registration toolkit, and measured how far each arrow landed from the marked partner point.</p>

      <ErrorFigure />

      <p>Registration helps a great deal. Take each pair’s average distance: across the {facts.pairs} pairs, the median fell from {f(facts.before, 1)} mm before registration to {f(facts.after, 1)} mm after. But look past the peak. In {facts.pairsWithCentimetreMiss} of the {facts.pairs} pairs, some points are still a centimetre or more off, and nothing in the arrow field marks them out from the rest.</p>

      <h2>Asking nine times</h2>
      <p>If you cannot see the error, maybe you can see doubt. The idea is simple and widely used: run the registration several times with small, reasonable changes, and look where the answers drift apart. Where every run agrees, trust the arrow. Where they scatter, check it.</p>
      <p>My version runs elastix nine times on each pair. Each run starts from a slightly different position, up to 2 mm away along each axis, and samples the image with a different random seed. At each point, the spread of the nine answers, in millimetres, is the disagreement.</p>
      <p>There is a cheaper check, which needs no extra runs at all. Map a point from the first scan to the second, then map it back with a registration run the other way. If the two directions are consistent, the point comes home. The distance by which it misses home is the round-trip error.</p>

      <NineAnswersFigure />

      <p>Point C is the one that worries me. Both checks look for inconsistency, and a mistake that every run makes in the same way is perfectly consistent. In an <Link href="/notes/agreement-is-not-accuracy">earlier test with simulated warps</Link>, where the true answer was known everywhere, 39 of 1,500 sampled points looked just like C.</p>

      <h2>Does disagreement find the errors?</h2>
      <p>Below is every marked point in one lung pair, its warning against its real error. It opens on the middle pair. Use the strip above it to move through all {facts.pairs}, and switch between three registrations and the two warning signs.</p>

      <ScatterFigure />

      <p>The score I use is a rank correlation within each pair: 1 if the points with the loudest warnings are always the ones with the largest errors, 0 if the warning tells you nothing. With my first, simpler registration, disagreement was a weak guide. The median pair scored {f(m.coarse_spread, 2)}, and {facts.coarseNegative} of the {facts.pairs} pairs scored below zero.</p>
      <p>With the elastix setup, the median rose to {f(m.elastix_spread, 2)} (95% interval {f(index.spread_median_rho_95[0], 2)} to {f(index.spread_median_rho_95[1], 2)}), above zero in all {index.spread_positive_cases} pairs. It is tempting to say that a better registration also has better doubt, but this comparison cannot show that. The first registration’s nine runs varied its settings, while the elastix runs varied the starting position, so two things changed at once.</p>
      <p>With elastix, the round trip did just as well: a median of {f(m.elastix_ice, 2)}, and no established difference between the two. Both have blind spots. Out of {int(index.landmarks)} points, {index.blind_spots.elastix_spread} had a large error and little disagreement, and {index.blind_spots.elastix_ice} had a large error and a small round-trip miss.</p>
      <p>A third registration changed that picture. uniGradICON is a neural network trained in advance to align many kinds of medical scans, run here as it comes, with the same nine starting offsets. On all {u.cases} pairs its typical error was {f(u.median_error_mm, 2)} mm, with no established difference in accuracy from elastix. Its disagreement ranked error at a median of {f(u.spread_median_rho, 2)} ({f(u.spread_median_rho_95[0], 2)} to {f(u.spread_median_rho_95[1], 2)}), but its round trip fell to {f(u.ice_median_rho, 2)}, and disagreement beat it by {f(u.spread_minus_ice, 2)} ({f(u.spread_minus_ice_95[0], 2)} to {f(u.spread_minus_ice_95[1], 2)}). My best guess, which the study did not test, is that the network is trained to be consistent in both directions, so its round trip stays small wherever it is confident, right or wrong. That is point C again, built in.</p>

      <h2>If you can only check a few</h2>
      <p>A correlation is abstract. A more practical question: if someone can only review some of the points, does starting with the most doubtful ones help?</p>

      <TriageFigure />

      <p>In almost every pair, both curves climb faster than chance and stay well short of perfect. The study’s own summary of this idea, the normalized area under the risk-coverage curve, gives a median of {f(index.normalized_aurc.elastix_spread, 2)} for disagreement and {f(index.normalized_aurc.elastix_ice, 2)} for the round trip across pairs, where 0 is perfect and 1 is no better than chance.</p>

      <h2>From a warning to a margin</h2>
      <p>A ranking says where to look. Planning a treatment needs something else: a distance, as in “this point is within so many millimetres of where the software put it”. I tried turning disagreement into that kind of margin, calibrated on some pairs and tested on others.</p>

      <MarginFigure />

      <p>At a 90% target the margin held on average and nearly held in the worst pair, but its median radius was {f(cal.median_of_case_median_radius_mm!, 1)} mm, close to three times the typical error. At 95% it gave no finite answer at all. With uniGradICON the median radius shrank to {f(u.calibration_90.median_radius_mm, 1)} mm, but coverage in its worst pair fell to {(u.calibration_90.min_coverage * 100).toFixed(1)}%. Neither margin is ready to plan around.</p>

      <h2>What I take from this</h2>
      <ul>
        <li>Disagreement between registrations carries real information about where they fail, on real scans. It is not a guarantee.</li>
        <li>Across three registrations, the more accurate ones had the better warnings. That is a pattern over three, with a change of method mixed in, not a tested rule.</li>
        <li>Whether the cheap round trip is good enough depends on the registration: as good as disagreement with elastix, clearly worse with a network trained to be consistent. Any new uncertainty estimate should be compared with it, registration by registration.</li>
        <li>Both checks miss errors that every run makes the same way. The points to inspect are not only the doubtful ones.</li>
      </ul>

      <h2>Update, 16 December 2026</h2>
      <p>Two later tests, each with its plan fixed before any landmark error was read, asked whether this holds beyond these lung pairs. On abdominal and liver CT, disagreement ranked error again (median within-case correlation 0.67 and 0.46). The lung 90% margin, applied unchanged, covered 79% of errors in the abdomen, short of its aim, and held in the liver. An error model trained only on lung ranked error better than disagreement on both organs (<a href={`${repo}/blob/main/docs/abdomen_liver_elastix_result.md`}>result</a>).</p>
      <p>The second test answers the first limit below. On DIR-Lab (Castillo et al., 2009), whose lung 4DCT landmarks were placed by experts at another centre, disagreement ranked error in all 9 cases on 2,700 landmarks, with a median correlation of 0.57 (0.41 to 0.61). It was again no better than the round trip (0.45; the difference was not established), and the lung margin covered 95.6% of errors, wider than it needed to be (<a href={`${repo}/blob/main/docs/dirlab_elastix_result.md`}>result</a>).</p>

      <h2>What this does not show</h2>
      <p>The marked points in the figures come from a registration-assisted pipeline, so agreeing with them means agreeing with that pipeline, not with a person; the DIR-Lab test above is the check against expert landmarks. The analysis used a 2 mm grid, and the two largest scans in the study ran out of memory and could not be scored. Nothing here has been tested in a clinical task, and the work has not been peer reviewed.</p>
      <p>I also trained a small model (a random forest) to combine the warning signs, on the odd-numbered pairs, and tested it on the even ones. With elastix it ranked error a little better than disagreement alone, by {f(forest.elastix.minus_spread, 2)} ({f(forest.elastix.minus_spread_95[0], 2)} to {f(forest.elastix.minus_spread_95[1], 2)}), and its estimates in millimetres beat a constant guess ({f(forest.elastix.mae_mm, 1)} against {f(forest.elastix.constant_mae_mm, 1)} mm typical miss). But I had already seen the elastix results when I designed it. With uniGradICON, the one test run blind, no gain over disagreement was established ({f(forest.unigradicon.minus_spread, 2)}, {fs(forest.unigradicon.minus_spread_95[0])} to {f(forest.unigradicon.minus_spread_95[1], 2)}).</p>

      <h2>About the figures</h2>
      <p>Figures 1 and 3 are drawings. Every dot, bar and curve in figures 2, 4, 5 and 6 is drawn in your browser from the per-point records of the TrueMargin lung studies (<a href={`${repo}/tree/${index.source.commit}/results`}>commit {index.source.commit.slice(0, 7)}</a>). The correlations and blind-spot counts are copied from the studies’ summary files; the build checks that the drawn data reproduces them. The <Link href="/research/truemargin">project page</Link> has the full study, and the result documents for <a href={`${repo}/blob/main/docs/open_lung_elastix_result.md`}>elastix</a> and for <a href={`${repo}/blob/main/docs/open_lung_learned_result.md`}>uniGradICON and the forest</a> have every table. The figures draw the {facts.pairs} pairs that all three registrations scored.</p>
    </CaseProvider>
  );
}
