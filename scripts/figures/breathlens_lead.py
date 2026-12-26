"""Lead image of the BreathLens page: one real fingertip recording, minute by minute.

Usage: python3 scripts/figures/breathlens_lead.py BREATHLENS_DIR

Needs the breathlens package installed from that checkout (pip install -e).
Runs the shipped estimator and 90% range (range v1, the one the package ships)
on web/example-bidmc_01.csv, the BIDMC recording the repository ships as its
example, and reads the reference breathing rate from web/example-reference.json.

The recording was not picked by how well the method did on it: bidmc_01 is the
first record of the BIDMC PPG and Respiration Dataset (PhysioNet,
doi:10.13026/C2208R, ODC-BY 1.0), and BIDMC was development data, seen before
the method was fixed, so this is an illustration, not a test result.

Writes data/figures/breathlens-lead.json: the pulse signal as a min/max band
(one pair per bin, enough detail for a full-width image) and each minute's
estimate, range and reference.
"""
import csv
import json
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BINS = 1200


def main(bl: Path) -> None:
    src = bl / "web/example-bidmc_01.csv"
    ref = json.loads((bl / "web/example-reference.json").read_text())
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "run"
        subprocess.run(["breathlens-modulation", "ppg", str(src), "--fs", "125", "--column", "PLETH",
                        "--estimator", "hybrid", "--out", str(out)], check=True, capture_output=True)
        rec = json.loads(json.loads((out / "recording.json").read_text())["body"])
    with src.open() as f:
        rows = list(csv.reader(f))[1:]
    t = [float(r[0]) for r in rows]
    v = [float(r[1]) for r in rows]
    end = rec["intervals"][-1]["end"]
    n = sum(1 for x in t if x < end)
    per = n / BINS
    band = []
    for i in range(BINS):
        chunk = v[int(i * per):int((i + 1) * per)] or [v[int(i * per)]]
        band.append([round(min(chunk), 4), round(max(chunk), 4)])
    minutes = []
    for i, iv in enumerate(rec["intervals"]):
        r = iv["range"]
        reference = ref["per_minute"][i] if i < len(ref["per_minute"]) else None
        minutes.append({
            "start": iv["start"], "end": iv["end"],
            "estimate": round(r["value"], 2), "low": round(r["low"], 2), "high": round(r["high"], 2),
            "reference": None if reference is None else round(reference, 2),
            "held": None if reference is None else bool(r["low"] <= reference <= r["high"]),
        })
    commit = subprocess.run(["git", "-C", str(bl), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
    data = {
        "source": f"breathlens {commit}, web/example-bidmc_01.csv; {ref['source']}",
        "reference": ref["reference"],
        "estimator": rec["source"]["estimator"],
        "range": rec["source"]["range"],
        "seconds": end,
        "band": band,
        "minutes": minutes,
    }
    (ROOT / "data/figures/breathlens-lead.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    held = [m["held"] for m in minutes if m["held"] is not None]
    print(f"{len(minutes)} minutes; reference inside the range in {sum(held)} of {len(held)}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
