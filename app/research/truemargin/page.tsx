import { ProjectPage, projectMetadata } from "@/components/ProjectPage";

const repo = "https://github.com/Kushrishi/truemargin";
export const metadata = projectMetadata("truemargin");

export default function Page() {
  return (
    <ProjectPage
      id="truemargin"
      languages={["Python", "SimpleITK", "elastix", "uniGradICON", "scikit-learn"]}
      links={[
        { label: "Interactive explainer", href: "/notes/how-far-to-trust-an-alignment" },
        { label: "Technical report", href: `${repo}/blob/main/docs/technical_report.md` },
        { label: "Lung landmark result", href: `${repo}/blob/main/docs/open_lung_elastix_result.md` },
        { label: "AI registration result", href: `${repo}/blob/main/docs/open_lung_learned_result.md` },
        { label: "Abdomen and liver result", href: `${repo}/blob/main/docs/abdomen_liver_elastix_result.md` },
      ]}
      cite="Rishi, K. (2026). TrueMargin: does registration disagreement predict spatial error? (Version 0.1.0) [Software and technical report]. https://github.com/Kushrishi/truemargin"
      sections={[
        {
          id: "problem",
          title: "The problem",
          body: (
            <>
              <p>Image registration lines up two scans so the same tissue sits at the same coordinates, for example a scan before treatment and one after. It is used in radiotherapy planning and in tracking disease over time. The trouble is that a registration gives no error bar. It returns an answer even where that answer is wrong.</p>
              <p>A popular workaround is to run several reasonable registrations and see where they disagree, on the theory that disagreement marks the places to distrust. I wanted to know whether that works, and whether it beats a simpler check.</p>
            </>
          ),
        },
        {
          id: "built",
          title: "What I built",
          body: (
            <>
              <p>A test bench that warps real prostate MRI scans by a known amount, so the true error is known at every point. A fixed set of nine registrations then tries to undo the warp. At sampled points I compare the true error with four warning signs: disagreement between the nine registrations, a round-trip check (map a point forward, map it back and see how far it lands from where it started, using the same nine registrations run in each direction), the leftover image difference, and how much the tissue appears to stretch.</p>
              <p>I then moved to real lung CT scans with dense landmarks (marked with a registration-assisted pipeline, so agreeing with them means agreeing with that pipeline), where the error is measured rather than simulated. I ran that study three times: with my own simple registration, with a published lung setup in elastix, and with uniGradICON, a pretrained AI registration network. In the third run I also trained a random forest to predict landmark error from all four warning signs at once. Each protocol was fixed and published before any landmark error was computed.</p>
            </>
          ),
        },
        {
          id: "found",
          title: "What I found",
          body: (
            <>
              <p>With known warps on prostate MRI, disagreement ranked the true error with a median correlation of 0.68 (1 would be a perfect ranking). It also failed in a way that matters: at 39 of 1,500 sampled points the nine registrations agreed closely and were still far off.</p>
              <p>On real lung CT landmarks it works once the registration is good. With published elastix lung settings, disagreement was positively correlated with landmark error in all 29 lung CT pairs, with a median correlation of 0.61 (95% interval 0.56 to 0.70). The round-trip check scored 0.67, and no difference was established. With a pretrained AI registration, disagreement scored 0.66 and was 0.15 ahead of the round-trip check.</p>
              <p>The ranking held on abdomen and liver CT (0.67 and 0.46 with the lung settings unchanged) and on expert landmarks from another centre (DIR-Lab, all 9 cases, 0.57). Adding the round-trip check to disagreement was not shown to help, so disagreement alone stays the default.</p>
              <p>Against two error bars published in 2026 the result is mixed. Ruggieri et al.’s were better calibrated on abdomen and liver, while disagreement was better at ranking which landmarks within a case were most wrong (0.62 against 0.21 on lung; descriptive, since no test was set for ranking). Tian, Hu and Iglesias’s equivariance ensembles ranked error slightly better with 50 members against my 9 (0.70 against 0.66); with 50 members each, no difference was shown.</p>
              <p>Each result, with its interval, limits and evidence, is under <a href="#trust">Each result and its evidence</a>. The full account, test by test, is under <a href="#all-tests">Every test, in order</a>.</p>
            </>
          ),
        },
        {
          id: "limits",
          title: "What it does not show",
          body: (
            <ul>
              <li>The prostate results use synthetic warps, not real patient motion.</li>
              <li>The elastix run (median error 3.3 mm on Lung-DIR-QA) is not the most accurate published setup, and its two largest scans (one Lung-DIR-QA case, one POPI case) ran out of memory. The AI registration scored all 30 cases, but on the five paired POPI cases elastix was more accurate.</li>
              <li>The random-forest comparison with elastix was not blind: those results had been seen before the forest was designed.</li>
              <li>In a separate lung CT test with the AI registration, error radii set for 90% covered 94.3% of landmarks on average (median radius 3.9 mm), but the worst case covered only 80%, and no usable radius was found at 95%.</li>
              <li>On the prostate test, turning disagreement into an error radius in millimetres gave safe but often very wide bounds, up to 70.7 mm for one anatomy.</li>
              <li>Abdomen and liver are hard cases, not clinical-quality ones. Even the better settings left a held-out median error of 2.99 mm on liver and 3.63 mm on abdomen, with several cases far off. At a 90% target, an error radius fitted on lung covered 79% of abdominal landmarks with the lung settings, and 70% on abdomen and 77% on liver with the better ones, so it does not transfer.</li>
              <li>The technical report has not been peer reviewed.</li>
            </ul>
          ),
        },
        {
          id: "details",
          title: "Details",
          body: (
            <>
              <p>Ranking study: TCIA Prostate Fused-MRI-Pathology, 10 anatomies with 3 random B-spline deformations each and 50 random points per case. The ensemble is nine SimpleITK B-spline registrations that vary the mutual-information bins and the optimizer tolerance. Correlations are computed within each anatomy first, so the 1,500 points are not treated as independent.</p>
              <div className="table-wrap" role="region" aria-label="Median correlation with known error" tabIndex={0}>
                <table>
                  <thead><tr><th>Warning sign</th><th className="num">Prostate MRI, known warps (10 anatomies)</th><th className="num">Lung CT, first registration (30 cases)</th><th className="num">Lung CT, elastix (29 cases)</th><th className="num">Lung CT, uniGradICON (30 cases)</th></tr></thead>
                  <tbody>
                    <tr><td>Disagreement between registrations</td><td className="num">0.68</td><td className="num">0.32</td><td className="num">0.61</td><td className="num">0.66</td></tr>
                    <tr><td>Round-trip (inverse consistency)</td><td className="num">0.72</td><td className="num">0.45</td><td className="num">0.67</td><td className="num">0.51</td></tr>
                    <tr><td>Leftover image difference</td><td className="num">0.29</td><td className="num">0.23</td><td className="num">0.34</td><td className="num">0.35</td></tr>
                    <tr><td>Apparent stretching (Jacobian)</td><td className="num">0.17</td><td className="num">0.25</td><td className="num">0.25</td><td className="num">0.22</td></tr>
                  </tbody>
                </table>
              </div>
              <p>Median within-anatomy or within-case Spearman correlation with error. Paired intervals for disagreement minus round-trip include zero in the first three studies (−0.09 to 0.07 for prostate, −0.28 to 0.04 and −0.05 to 0.01 for the first two lung runs) and exclude it with uniGradICON (0.08 to 0.18). Lung data: Lung-DIR-QA (37,855 landmarks; 36,941 in the elastix run) and POPI (5 or 6 cases; medians 0.48, 0.50 and 0.47). The elastix run used the published Par0049 lung parameters with nine offset members. Calibration used the NCI-ISBI 2013 prostate data with 30 anatomies to fit and 30 to test; at a 90% target the bounds covered 97.7% and 99.7% of points in the two MRI sources.</p>
            </>
          ),
        },
        {
          id: "try",
          title: "Reproduce",
          body: <p>The saved study records can be checked without downloading images. The <a href={`${repo}/blob/main/docs/reproduction.md`}>reproduction guide</a> lists the commands, and the lung study runs end to end on GitHub Actions from the public datasets.</p>,
        },
        {
          id: "all-tests",
          title: "Every test, in order",
          body: (
            <>
              <p>With known warps, disagreement ranked the true error well in most anatomies, with a median correlation of 0.68 (1 would be a perfect ranking). In one anatomy it was close to zero. The round-trip check scored 0.72, and the study cannot say which is better. It is not a cheaper shortcut here: it reuses all nine registrations, run in both directions.</p>
              <p>The more useful finding is where disagreement fails. At 39 of 1,500 sampled points, the nine registrations agreed closely and were still far off. A reviewer who trusted agreement would have been confidently wrong there.</p>
              <p>On real lung CT landmarks, the answer depended on how good the registration was. With my first, coarse registration the link was weak: a median correlation of 0.32. With the stronger elastix setup, the median landmark error fell from 7.2 to 3.3 mm, and disagreement was positively correlated with landmark error in all 29 lung CT pairs, with a median correlation of 0.61 (95% interval 0.56 to 0.70). The round-trip check scored 0.67, a difference that was not established.</p>
              <p>The AI registration changed that. It was about as accurate as elastix (median error 2.5 mm) and its disagreement ranked the error best so far: a median of 0.66 (0.62 to 0.72), positive in all 30 cases and 0.15 ahead of the round-trip check (0.08 to 0.18). One caution: this network is trained to be consistent in both directions, which may make its round-trip check less informative. In an exploratory analysis that was not blind, the random forest beat both single signals with elastix, by about 0.05, but not disagreement with the AI registration.</p>
              <p>I then repeated the test on two new body regions, fixed in advance and run with the lung settings unchanged: 27 abdominal CT cases (Abdominal-DIR-QA) and 37 liver CT cases (Liver-DIR-QA). Six more cases failed to register on a standard cloud machine, again on a rerun, so they are counted as not assessable and the results hold for the cases that ran. Disagreement ranked the error again, with a median correlation of 0.67 (0.61 to 0.76) on abdomen, positive in 25 of 27 cases, and 0.46 (0.31 to 0.56) on liver. The round-trip check again scored close to it, with no difference established. An error model trained only on lung beat disagreement on both organs (by 0.05 and 0.12). A closure test borrowed from surveying, which flags landmarks whose round trip fails a statistical check, picked out landmarks with 1.84 times the error on abdomen (19 of 20 cases); on liver the effect was smaller and did not hold under every reading of the landmark files.</p>
              <p>Those lung settings aligned abdomen and liver poorly, so I chose better settings on separate tuning cases and then ran one held-out test per organ, each fixed in advance (<a href={`${repo}/blob/main/docs/abdomen_good_step2_result.md`}>liver</a>, <a href={`${repo}/blob/main/docs/abdomen_heldout_result.md`}>abdomen</a>). Disagreement ranked the error again: a median correlation of 0.66 (97.5% interval 0.46 to 0.77) on 21 liver cases, positive in 20, and 0.63 (0.49 to 0.78) on 15 abdomen cases, positive in 14. The registrations improved but were good (3 mm or less) in only 11 of 21 liver and 5 of 15 abdomen cases. Twelve of the abdomen cases are the same scan pairs as liver cases, so the two results are not independent, and the landmarks had been used in earlier tests. On abdomen, resampling the images with no shift ranked error almost as well (0.56), so the signal is that the method gives unstable answers where it is wrong, not the shift itself. The combined score was not shown to beat disagreement alone. The abdomen work ends here, as the plan set.</p>
              <p>The lung landmarks so far came from a registration-assisted pipeline, so I also tested on DIR-Lab (Castillo et al., 2009), whose lung 4DCT landmarks were placed by experts at another centre. With the plan fixed before the landmarks were read, and case 7 left out in advance, disagreement ranked the error in all 9 cases on 2,700 expert landmarks, with a median correlation of 0.57 (0.41 to 0.61). It was again no better than the round-trip check (0.45; the difference was not established), and 31 landmarks in 8 cases were among the largest errors yet had the lowest disagreement. The 90% radius fitted on the earlier lung data, applied unchanged, covered 95.6% of errors, more than the 90% it aimed for, so here it was wider than it needed to be (<a href={`${repo}/blob/main/docs/dirlab_elastix_result.md`}>result</a>).</p>
              <p>Next I tested a fixed mix of the two signals (40% disagreement, 60% round trip, weight set on the earlier lung data) on DIR-Lab COPDgene (Castillo et al., 2013): 10 patients with lung disease and 3,000 landmarks placed by experts. The registration was poor on these cases (mean error 11.5 mm, from 23.4 mm before it). The mix ranked error better than the round-trip check alone, by 0.088 (0.019 to 0.114), in 8 of 10 cases, but not better than disagreement alone (<a href={`${repo}/blob/main/docs/combined_ranker_result.md`}>result</a>). I then repeated the test, set in advance, on 15 fresh Lung250M-4B breath-hold pairs with a good registration (mean error 2.9 mm). The mix was not shown to rank error better than disagreement alone (−0.008, interval −0.020 to 0.033) or than the round trip alone (+0.031, −0.008 to 0.051), so adding the round trip, which doubles the registrations, was not shown to add to disagreement alone (<a href={`${repo}/blob/main/docs/lung250_result.md`}>result</a>). Disagreement alone stays the default.</p>
              <p>Last, I ran it against two error bars published in 2026, on the same cases, with their calibration measure, with a mixed result (<a href={`${repo}/blob/main/docs/ruggieri_head_to_head_result.md`}>first comparison</a>, <a href={`${repo}/blob/main/docs/open_lung_equivariance_result.md`}>second</a>). Ruggieri et al.’s closed-form error bars were better calibrated on abdomen and liver, and on lung neither theirs nor mine beat a constant error bar; but disagreement was better at ranking which landmarks within a case were most wrong (0.62 against 0.21 on lung; descriptive, since the plan set no test, and a use their paper does not claim). Tian, Hu and Iglesias’s equivariance ensembles, run on the same AI registration, ranked error slightly better when built from small shifts (0.70 against 0.66 with their 50 members against my 9, better in 27 of 30 cases). With 50 members each, on 70 abdomen and liver cases, no difference was shown (+0.014, interval −0.007 to 0.027); their main B-spline version did not, and it made the alignment itself less accurate (median error 4.25 against 2.45 mm). On a new organ and scanner type, 140 BraTS-Reg brain MRI pairs with expert landmarks, I gave both methods the same nine registrations per case under a plan fixed before the data were downloaded: TrueMargin’s combined score was not shown to rank error better than their translation ensemble (+0.057, interval 0.000 to 0.143), and with a median of 8 landmarks per pair the test had little power (<a href={`${repo}/blob/main/docs/bratsreg_equal_cost_result.md`}>result</a>).</p>
            </>
          ),
        },
      ]}
    />
  );
}
