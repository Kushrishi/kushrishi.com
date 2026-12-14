# Prediction Diff example report

[Open report](https://kushrishi.com/examples/mrf/report.html) · [Project](https://kushrishi.com/research/model-regression-forensics) · [Provenance](https://kushrishi.com/examples/mrf/provenance.json)

The report compares two classifier releases on the same 1,969 Banking77 messages.
The messages come from the development selection rather than the official Banking77 test split.
Overall accuracy stayed the same. Three corrections offset three new errors,
and two messages changed between incorrect labels. Choose **Correct → incorrect**
to inspect the three regressions. The candidate passed the example release
policy on observed accuracy. Simultaneous 95% confidence intervals show the
all-case limit met, but leave all 77 per-intent limits inconclusive: with 7 to 37
cases per intent, the data cannot confirm a 5-point limit. The example did not
evaluate repairs.

The HTML works offline with saved predictions. It runs no model and uploads no
data. Source hashes were checked when the report was generated. Opening the
saved HTML does not authenticate the original producer or recheck the source files.
The original software and its package use the name Model Regression Forensics.

## Source and reproduction

MRF source: [b2154ab00c677535679783c847542108996fe6c0](https://github.com/Kushrishi/model-regression-forensics/tree/b2154ab00c677535679783c847542108996fe6c0).
The [upstream walkthrough](https://github.com/Kushrishi/model-regression-forensics/blob/b2154ab00c677535679783c847542108996fe6c0/docs/deployment-comparison.md)
rebuilds the report using the existing importer and renderer.

To reproduce this website snapshot, download `rebuild.py` from this directory.
Using Python 3.12 or later, create an environment and install the base package
from that clean pinned checkout. For the recorded dependency versions:

```sh
python -m venv mrf-env
. mrf-env/bin/activate
python -m pip install /absolute/path/to/model-regression-forensics pydantic==2.14.4 pydantic-core==2.50.5 PyYAML==6.0.4
python /absolute/path/to/rebuild.py /absolute/path/to/model-regression-forensics /absolute/path/to/new-snapshot
```

The script checks the Git commit, clean tracked source and all three fixture
hashes before generating the report. The output directory must be new. It
retains the complete imported investigation, the renderer's original HTML and
the published HTML. `provenance.json` records both HTML hashes, source and
fixture identities, installed versions and the exact presentation changes.
Only `report.html`, the provenance and these reproduction/licence files are
served by the website; the fixture remains available at its pinned source.

The original generator, predictions and assessment are unchanged. Website
adaptations add navigation and a snapshot notice, allow long attribution URLs
to wrap on narrow screens, and include the MIT licence in an HTML comment so
it accompanies a standalone download.

## Attribution and scope

Banking77 text: PolyAI; Casanueva et al. (2020), *Efficient Intent Detection with
Dual Sentence Encoders*. [Creator repository](https://github.com/PolyAI-LDN/task-specific-datasets),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Presentation changes
include the existing development-case selection, saved predictions and grouping.
The report retains the dataset attribution. Original MRF software is covered by
the accompanying [MIT licence](LICENSE.txt); dataset terms remain separate.

A direct comparison of the saved predictions with the same policy reaches the
same decision. The report shows which predictions changed. The changes alone
cannot identify their cause.
