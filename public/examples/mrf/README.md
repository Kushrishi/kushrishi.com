# MRF public saved-prediction example

[Open report](https://kushrishi.com/examples/mrf/report.html) · [Project](https://kushrishi.com/research/model-regression-forensics) · [Provenance](https://kushrishi.com/examples/mrf/provenance.json)

This is the actual standalone HTML produced by Model Regression Forensics from
its public Banking77 deployment-comparison fixture. It contains 1,969 cases and
eight changed predictions: three new errors, three corrections and two changes
between incorrect labels. The candidate passes the declared policy; repairs
are unevaluated. No model was run and no new predictions were generated for this
snapshot. These development examples are not the official Banking77 test split.

Filtering, search and case-ID export work without a server or network connection.
Download `report.html` and open it locally. Source hashes and record agreement
were checked by MRF during generation. An existing HTML file is a snapshot, not
a live integrity check or an authenticated record of the original producer.

## Source and reproduction

MRF source: [8d72cc3afd07e93d5e3fb6906900c5b1b26078de](https://github.com/Kushrishi/model-regression-forensics/tree/8d72cc3afd07e93d5e3fb6906900c5b1b26078de).
The [upstream walkthrough](https://github.com/Kushrishi/model-regression-forensics/blob/8d72cc3afd07e93d5e3fb6906900c5b1b26078de/docs/deployment-comparison.md)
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

A complete ordinary prediction diff with the same policy reaches the same
decision. This sample demonstrates the inspection workflow; it does not
establish causal identification, clinical use, statistical significance,
production safety or independent-user benefit.
