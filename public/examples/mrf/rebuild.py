"""Rebuild this public snapshot from a clean, pinned MRF source checkout.

Python 3.12+, with MRF's base dependencies installed. The output must be new.
No model, training data download or network operation is performed by this script.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib.metadata
import json
import platform
import shutil
import subprocess
import sys
from pathlib import Path

COMMIT = "b2154ab00c677535679783c847542108996fe6c0"
REPOSITORY = "https://github.com/Kushrishi/prediction-diff"
FIXTURE_SHA256 = {
    "policy.json": "dd85b5a39066cb0028444c9dde2167ed94af226c008da0c7e1bebe793856e498",
    "predictions.csv": "7347170ba9d8e9be437d53a51a8c4ca1a1b76f506fa672fec6365ba9722a4426",
    "case_inputs.json": "ac31acb8792b4b50a82ab8d6b18e56e3fbeb4344a5cbc14565d0b4ee7a0c3dde",
}
ATTRIBUTION = (
    "Banking77 text: PolyAI; Casanueva et al. (2020), Efficient Intent Detection "
    "with Dual Sentence Encoders. Dataset: "
    "https://github.com/PolyAI-LDN/task-specific-datasets. "
    "Licence: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. "
    "Changes: selection of an existing training-partition development split, "
    "saved float32 and dynamic INT8 predictions, and report grouping. "
    "No official test examples are included. No model was executed to generate "
    "this snapshot. Original MRF software is MIT-licensed; dataset terms remain separate.\n"
)
SHARE_TAGS = "<meta name=\"description\" content=\"Worked Prediction Diff report: two model releases compared case by case, recomputed from saved predictions.\">\n<link rel=\"canonical\" href=\"https://kushrishi.com/examples/mrf/report.html\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:site_name\" content=\"Kush Rishi\">\n<meta property=\"og:title\" content=\"Prediction Diff \u00b7 Worked report\">\n<meta property=\"og:description\" content=\"Worked Prediction Diff report: two model releases compared case by case, recomputed from saved predictions.\">\n<meta property=\"og:url\" content=\"https://kushrishi.com/examples/mrf/report.html\">\n<meta property=\"og:image\" content=\"https://kushrishi.com/research/prediction-diff/opengraph-image.png\">\n<meta property=\"og:image:width\" content=\"1200\">\n<meta property=\"og:image:height\" content=\"630\">\n<meta name=\"twitter:card\" content=\"summary_large_image\">\n"

NOTICE = (
    '<nav aria-label="Sample report navigation"><p>'
    '<a href="https://kushrishi.com/research/prediction-diff">'
    "About Prediction Diff</a> · "
    f'<a href="{REPOSITORY}/blob/{COMMIT}/docs/deployment-comparison.md">'
    "Reproduce from source</a></p></nav>"
    '<aside aria-label="Snapshot scope"><p><strong>Public saved-prediction snapshot.</strong> '
    "Generated 14 December 2026 from the retained Banking77 example. "
    "Source integrity was checked during generation. This HTML is a snapshot, "
    "not a live integrity monitor. Filtering and case-ID export work offline; "
    "no model runs and no data is uploaded.</p></aside>"
)


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Clean MRF checkout at the pinned commit")
    parser.add_argument("output", type=Path, help="New snapshot output directory")
    args = parser.parse_args()
    source, output = args.source.resolve(), args.output.resolve()
    commit = subprocess.check_output(
        ["git", "rev-parse", "HEAD"], cwd=source, text=True
    ).strip()
    if commit != COMMIT:
        raise ValueError(f"Expected MRF commit {COMMIT}; found {commit}")
    subprocess.run(["git", "diff", "--exit-code", "HEAD"], cwd=source, check=True)
    fixture = source / "examples/deployment_comparison"
    for name, expected in FIXTURE_SHA256.items():
        if digest(fixture / name) != expected:
            raise ValueError(f"Fixture identity mismatch: {name}")
    if output.exists():
        raise FileExistsError("Use a new output directory")

    sys.path.insert(0, str(source / "src"))
    from model_forensics.import_predictions import import_predictions
    from model_forensics.investigation_report import render

    output.mkdir(parents=True)
    investigation = output / "investigation"
    import_predictions(fixture / "policy.json", fixture / "predictions.csv", investigation)
    shutil.copyfile(fixture / "case_inputs.json", investigation / "case_inputs.json")
    (investigation / "input_attribution.txt").write_text(ATTRIBUTION, encoding="utf-8")
    generated = output / "generated-report.html"
    render(investigation, generated)
    licence = (source / "LICENSE").read_text(encoding="utf-8")
    html = generated.read_text(encoding="utf-8")
    heading = "<h1>Model release investigation</h1>"
    if html.count(heading) != 1:
        raise ValueError("Expected exactly one report heading")
    html = html.replace(heading, NOTICE + heading, 1)
    html = html.replace(heading, "<main>\n" + heading, 1)
    title = "<title>Model release investigation</title>\n"
    html = html.replace(title, title + SHARE_TAGS, 1)
    last_script = html.rindex("<script>")
    html = html[:last_script] + "</main>\n" + html[last_script:]
    html = html.replace("color:#17212b}", "color:#17212b;overflow-wrap:anywhere}", 1)
    html = html.replace("<!doctype html>", "<!doctype html>\n<!--\n" + licence + "-->\n", 1)
    published = output / "report.html"
    published.write_text(html, encoding="utf-8")
    shutil.copyfile(source / "LICENSE", output / "LICENSE.txt")
    manifest = {
        "schema_version": "mrf-public-snapshot/1",
        "snapshot_date": "2026-12-14",
        "source": {"repository": REPOSITORY, "commit": COMMIT},
        "fixtures": {
            f"examples/deployment_comparison/{name}": {
                "sha256": expected,
                "bytes": (fixture / name).stat().st_size,
            }
            for name, expected in FIXTURE_SHA256.items()
        },
        "generator": {
            "path": "src/model_forensics/investigation_report.py",
            "sha256": digest(source / "src/model_forensics/investigation_report.py"),
            "generated_report_sha256": digest(generated),
            "published_report_sha256": digest(published),
            "published_report_bytes": published.stat().st_size,
            "modifications": [
                "Caller-supplied Banking77 attribution embedded by the existing renderer",
                "Added navigation and a visible saved-snapshot notice before the report heading",
                "Allowed long attribution URLs to wrap on narrow screens",
                "Embedded original MIT licence in an HTML comment",
                "Wrapped the report in a main landmark and added a description and share tags",
            ],
        },
        "reproduction_environment": {
            "python": platform.python_version(),
            "packages": {
                name: importlib.metadata.version(name)
                for name in ("pydantic", "pydantic-core", "PyYAML")
            },
        },
        "scope": {
            "model_execution": False,
            "training": False,
            "new_predictions": False,
            "public_fixture_replay": True,
            "integrity_checked_at_generation": True,
            "live_integrity_monitor": False,
            "repairs_evaluated": False,
            "independent_user_benefit_measured": False,
        },
        "attribution": ATTRIBUTION.strip(),
    }
    (output / "provenance.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(json.dumps(manifest["generator"], indent=2))


if __name__ == "__main__":
    main()
