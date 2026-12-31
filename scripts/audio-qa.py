"""Checks recorded Lantun guide audio before it is added to the app.

Usage:
    python scripts/audio-qa.py <folder-or-file> [...]

File names: <phraseId>__<variant>.<wav|mp3|m4a|webm>, variant = sing | rhythm | speak
    e.g. a-minum__sing.wav, b-mau-minum__rhythm.wav, a-halo__speak.wav

Needs ffmpeg on PATH and numpy (pip install numpy). Reads src/content/phrases.json.

sing / rhythm files must have exactly two silent beats first (count-in), then one syllable per
beat at the level tempo (A 60, B 80, C 100 BPM). Pitch is judged in semitones relative to the
singer's own median, so any comfortable key works. Results: PASS, WARN (listen again) or FAIL.
Exit code is 1 if any file fails.
"""

import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 16000
BPM = {"A": 60, "B": 80, "C": 100}
LEAD_IN_BEATS = 2
INTERVAL_MIN_ST, INTERVAL_MAX_ST = 2.0, 4.0
EXTENSIONS = {".wav", ".mp3", ".m4a", ".webm", ".ogg"}


def load_phrases() -> dict:
    items = json.loads((ROOT / "src/content/phrases.json").read_text(encoding="utf8"))
    return {p["id"]: p for p in items}


def stressed_indices(words: list[list[str]]) -> set[int]:
    result, offset = set(), 0
    for word in words:
        result.add(offset + (len(word) - 2 if len(word) >= 2 else 0))
        offset += len(word)
    return result


def decode(path: Path) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32)


def envelope(x: np.ndarray, hop: int = 160, win: int = 480) -> np.ndarray:
    n = max(0, (len(x) - win) // hop)
    return np.array([np.sqrt(np.mean(x[i * hop : i * hop + win] ** 2)) for i in range(n)])


def f0(frame: np.ndarray) -> float | None:
    frame = frame - frame.mean()
    if np.sqrt(np.mean(frame**2)) < 0.01:
        return None
    ac = np.correlate(frame, frame, "full")[len(frame) - 1 :]
    if ac[0] <= 0:
        return None
    lo, hi = int(SR / 500), int(SR / 70)
    k = lo + int(np.argmax(ac[lo:hi]))
    return SR / k if ac[k] / ac[0] > 0.5 else None


def median_f0(x: np.ndarray, start: float, end: float) -> float | None:
    values = []
    a, b = int(start * SR), int(end * SR)
    for i in range(a, max(a, b - 1024), 256):
        v = f0(x[i : i + 1024])
        if v:
            values.append(v)
    return float(np.median(values)) if len(values) >= 3 else None


def check(path: Path, phrases: dict) -> tuple[str, list[str]]:
    notes: list[str] = []
    status = "PASS"

    def warn(msg: str) -> None:
        nonlocal status
        notes.append("WARN " + msg)
        if status == "PASS":
            status = "WARN"

    def fail(msg: str) -> None:
        nonlocal status
        notes.append("FAIL " + msg)
        status = "FAIL"

    phrase_id, _, variant = path.stem.partition("__")
    phrase = phrases.get(phrase_id)
    if phrase is None or variant not in {"sing", "rhythm", "speak"}:
        return "FAIL", [f"FAIL name must be <phraseId>__<sing|rhythm|speak>, got '{path.name}'"]

    x = decode(path)
    duration = len(x) / SR
    peak = float(np.max(np.abs(x))) if len(x) else 0.0
    if peak >= 0.99:
        fail("clipping (peak at 0 dBFS); record quieter")
    elif peak < 0.1:
        warn(f"very quiet (peak {20 * np.log10(max(peak, 1e-6)):.1f} dBFS); aim for about -6 dBFS")

    env = envelope(x)
    if len(env) == 0:
        return "FAIL", ["FAIL file is empty"]
    floor = float(np.percentile(env, 10))
    if floor > 0.02:
        warn("noisy background; record in a quieter room")
    threshold = max(0.02, floor * 4, float(np.max(env)) * 0.15)
    voiced = np.where(env > threshold)[0]
    if len(voiced) == 0:
        return "FAIL", ["FAIL no speech found"]
    first_voiced_s = voiced[0] * 0.01
    notes.append(f"duration {duration:.2f}s, starts at {first_voiced_s:.2f}s, peak {20 * np.log10(peak):.1f} dBFS")

    if variant == "speak":
        if first_voiced_s > 0.6:
            warn("long silence before speech; trim to about 0.2s")
        return status, notes

    beat = 60.0 / BPM[phrase["level"]]
    syllables = [s for w in phrase["words"] for s in w]
    high = stressed_indices(phrase["words"])
    expected_start = LEAD_IN_BEATS * beat
    if abs(first_voiced_s - expected_start) > 0.4 * beat:
        warn(f"first syllable at {first_voiced_s:.2f}s, expected near {expected_start:.2f}s (2 silent beats at {BPM[phrase['level']]} BPM)")

    above = env > threshold
    onsets = [i * 0.01 for i in range(1, len(above)) if above[i] and not above[i - 1]]
    if len(onsets) != len(syllables):
        warn(f"found {len(onsets)} separate sounds, expected {len(syllables)} syllables (legato is fine; check by ear)")
    offsets = [t - (expected_start + k * beat) for k, t in enumerate(onsets[: len(syllables)])]
    if offsets:
        worst = max(abs(o) for o in offsets)
        notes.append(f"worst onset offset {worst * 1000:.0f} ms ({worst / beat:.0%} of a beat)")
        if worst > 0.3 * beat:
            warn("syllables drift from the beat grid by more than 30% of a beat")

    pitches = [
        median_f0(x, expected_start + k * beat, expected_start + k * beat + 0.8 * beat)
        for k in range(len(syllables))
    ]
    measured = [p for p in pitches if p]
    if len(measured) < max(2, len(syllables) - 1):
        warn("pitch could not be tracked on most syllables")
        return status, notes

    ref = float(np.median(measured))
    semis = [12 * np.log2(p / ref) if p else None for p in pitches]
    if variant == "rhythm":
        spread = max(semis_ for semis_ in semis if semis_ is not None) - min(s for s in semis if s is not None)
        notes.append(f"pitch spread {spread:.1f} st (monotone should stay under 1.5)")
        if spread > 1.5:
            warn("not monotone enough; keep every syllable on one note")
        return status, notes

    highs = [s for i, s in enumerate(semis) if i in high and s is not None]
    lows = [s for i, s in enumerate(semis) if i not in high and s is not None]
    if not highs or not lows:
        warn("need both high and low syllables to judge the interval")
        return status, notes
    interval = float(np.median(highs) - np.median(lows))
    notes.append(f"high-low interval {interval:.1f} st (target 3)")
    if not INTERVAL_MIN_ST <= interval <= INTERVAL_MAX_ST:
        fail(f"interval should be {INTERVAL_MIN_ST:.0f}-{INTERVAL_MAX_ST:.0f} semitones")
    wrong = [
        syllables[i]
        for i, s in enumerate(semis)
        if s is not None and ((i in high) != (s > (np.median(highs) + np.median(lows)) / 2))
    ]
    if wrong:
        warn("syllables on the wrong note: " + ", ".join(wrong))
    return status, notes


def main(args: list[str]) -> int:
    if not args:
        print(__doc__)
        return 2
    files: list[Path] = []
    for arg in args:
        path = Path(arg)
        files += sorted(p for p in path.rglob("*") if p.suffix.lower() in EXTENSIONS) if path.is_dir() else [path]
    phrases = load_phrases()
    failed = False
    for file in files:
        status, notes = check(file, phrases)
        failed = failed or status == "FAIL"
        print(f"[{status}] {file.name}")
        for note in notes:
            print("   ", note)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
