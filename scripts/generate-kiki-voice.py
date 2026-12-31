"""Generates Kiki's voice clips once, so the app plays audio files instead of calling a speech service.

Usage:  python scripts/generate-kiki-voice.py [--force]

Provider: edge-tts (pip install edge-tts), id-ID-GadisNeural with a slightly higher pitch and
slower rate for a cheerful, soft character. For production, regenerate with Azure Speech using the
same voice name so the licence is covered by your Azure agreement.
"""

import argparse
import asyncio
import hashlib
import json
import subprocess
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "voice" / "kiki"
MANIFEST = ROOT / "src" / "content" / "kiki-voice.json"

VOICE = "id-ID-GadisNeural"
RATE = "-12%"
PITCH = "+18Hz"

# Sung syllables: the high clip sits a minor third (3 semitones, about +40 Hz on this voice) above the low one.
SING_RATE = "-25%"
SING_PITCH = {"low": "+8Hz", "high": "+38Hz"}

TRIM = (
    "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
    "silenceremove=start_periods=1:start_threshold=-45dB,areverse"
)


def trim_silence(path: Path) -> None:
    """Cuts leading and trailing silence so a sung syllable starts exactly on its beat."""
    tmp = path.with_suffix(".trim.mp3")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-af", TRIM, str(tmp)],
        check=True,
    )
    tmp.replace(path)


def collect_texts() -> list[str]:
    phrases = json.loads((ROOT / "src/content/phrases.json").read_text(encoding="utf8"))
    messages = json.loads((ROOT / "src/i18n/messages/id.json").read_text(encoding="utf8"))
    texts = [p["text"] for p in phrases]
    texts += list(messages["training"]["question"].values())
    texts.append(messages["mood"]["question"])
    seen: dict[str, None] = {}
    for text in texts:
        seen[text.strip()] = None
    return list(seen)


def collect_syllables() -> list[str]:
    phrases = json.loads((ROOT / "src/content/phrases.json").read_text(encoding="utf8"))
    return sorted({s.lower() for p in phrases for word in p["words"] for s in word})


def clip_name(text: str) -> str:
    return hashlib.sha1(text.encode("utf8")).hexdigest()[:12] + ".mp3"


async def main(force: bool) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    clips: dict[str, str] = {}
    for text in collect_texts():
        name = clip_name(text)
        target = OUT_DIR / name
        if force or not target.exists():
            await edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH).save(str(target))
            print(f"generated {name}  {text}")
        clips[text] = name
    syllables: dict[str, dict[str, str]] = {}
    for syllable in collect_syllables():
        syllables[syllable] = {}
        for height, pitch in SING_PITCH.items():
            name = clip_name(f"sing:{height}:{syllable}")
            target = OUT_DIR / name
            if force or not target.exists():
                await edge_tts.Communicate(syllable, VOICE, rate=SING_RATE, pitch=pitch).save(
                    str(target)
                )
                trim_silence(target)
                print(f"generated {name}  {syllable} ({height})")
            syllables[syllable][height] = name
    MANIFEST.write_text(
        json.dumps(
            {"voice": VOICE, "clips": clips, "syllables": syllables},
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf8",
    )
    print(f"{len(clips)} clips, {len(syllables) * 2} sung syllables -> {MANIFEST.relative_to(ROOT)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true")
    asyncio.run(main(parser.parse_args().force))
