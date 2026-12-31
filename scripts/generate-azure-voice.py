"""Generates Kiki's spoken clips (phrases and prompts) with Azure Speech, then verifies each clip.

Usage (PowerShell):
    $env:AZURE_SPEECH_KEY = az cognitiveservices account keys list -g rg-lantun -n speech-lantun-deann7 --query key1 -o tsv
    python scripts/generate-azure-voice.py [--force]

Optional: AZURE_SPEECH_REGION (default southeastasia). Needs ffmpeg on PATH.

What it does
  1. Synthesises every phrase and prompt with SSML at a slow, even rate.
  2. Trims leading/trailing silence (Azure pads every clip to about 1.8 s).
  3. Transcribes the final MP3 with Azure Speech-to-Text (id-ID) and compares it with the text.
  4. Rewrites only the "clips" part of src/content/kiki-voice.json and removes clips it replaced.

Sung syllables ("syllables") are left alone: speech synthesis cannot sing a stable melody.
The key is read from the environment and never printed or written to disk.
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "voice" / "kiki"
MANIFEST = ROOT / "src" / "content" / "kiki-voice.json"

VOICE = "id-ID-GadisNeural"
RATE = "-15%"
OUTPUT_FORMAT = "audio-24khz-96kbitrate-mono-mp3"

TRIM = (
    "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
    "silenceremove=start_periods=1:start_threshold=-45dB,areverse"
)


def collect_texts() -> list[str]:
    phrases = json.loads((ROOT / "src/content/phrases.json").read_text(encoding="utf8"))
    messages = json.loads((ROOT / "src/i18n/messages/id.json").read_text(encoding="utf8"))
    texts = [p["text"] for p in phrases]
    texts += list(messages["training"]["question"].values())
    texts.append(messages["mood"]["question"])
    return list(dict.fromkeys(t.strip() for t in texts))


def clip_name(text: str) -> str:
    # Voice and rate are part of the hash, so changing them produces new URLs and
    # browsers or the service worker never replay an outdated cached clip.
    return hashlib.sha1(f"azure:{VOICE}:{RATE}:{text}".encode("utf8")).hexdigest()[:12] + ".mp3"


def request(url: str, key: str, data: bytes, headers: dict[str, str]) -> bytes:
    req = urllib.request.Request(
        url, data=data, headers={"Ocp-Apim-Subscription-Key": key, **headers}, method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as response:
            return response.read()
    except urllib.error.HTTPError as error:
        raise SystemExit(f"Azure Speech returned HTTP {error.code} {error.reason}") from None


def synthesize(text: str, key: str, region: str) -> bytes:
    ssml = (
        "<speak version='1.0' xml:lang='id-ID' xmlns='http://www.w3.org/2001/10/synthesis'>"
        f"<voice name='{VOICE}'><prosody rate='{RATE}'>{escape(text)}</prosody></voice></speak>"
    )
    return request(
        f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1",
        key,
        ssml.encode("utf8"),
        {
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": OUTPUT_FORMAT,
            "User-Agent": "lantun-voice",
        },
    )


def trim_silence(path: Path) -> None:
    tmp = path.with_suffix(".trim.mp3")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-af", TRIM, str(tmp)],
        check=True,
    )
    tmp.replace(path)


def transcribe(path: Path, key: str, region: str) -> str:
    # Speech-to-Text needs a little silence around very short words, so pad a copy for the check only.
    wav = subprocess.run(
        [
            "ffmpeg", "-loglevel", "error", "-i", str(path),
            "-af", "adelay=300:all=1,apad=pad_dur=0.4",
            "-f", "wav", "-ac", "1", "-ar", "16000", "-",
        ],
        capture_output=True,
        check=True,
    ).stdout
    body = request(
        f"https://{region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1"
        "?language=id-ID&format=simple",
        key,
        wav,
        {"Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000"},
    )
    return json.loads(body).get("DisplayText", "")


def normalize(text: str) -> str:
    return re.sub(r"[^a-z0-9 ]", "", text.lower()).strip()


def main(force: bool) -> int:
    key = os.environ.get("AZURE_SPEECH_KEY")
    if not key:
        print("Set AZURE_SPEECH_KEY first (see the usage at the top of this file).")
        return 2
    region = os.environ.get("AZURE_SPEECH_REGION", "southeastasia")

    manifest = json.loads(MANIFEST.read_text(encoding="utf8"))
    old_clips: dict[str, str] = manifest["clips"]
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    clips: dict[str, str] = {}
    mismatches: list[str] = []
    for text in collect_texts():
        name = clip_name(text)
        target = OUT_DIR / name
        if force or not target.exists():
            target.write_bytes(synthesize(text, key, region))
            trim_silence(target)
            heard = transcribe(target, key, region)
            ok = normalize(heard) == normalize(text)
            print(f"{'ok      ' if ok else 'MISMATCH'} {name}  '{text}'" + ("" if ok else f"  heard '{heard}'"))
            if not ok:
                mismatches.append(text)
        clips[text] = name

    manifest["clips"] = clips
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf8")

    in_use = set(clips.values())
    for pair in manifest["syllables"].values():
        in_use.update(pair.values())
    removed = 0
    for name in set(old_clips.values()) - in_use:
        (OUT_DIR / name).unlink(missing_ok=True)
        removed += 1

    print(f"{len(clips)} clips -> {MANIFEST.relative_to(ROOT)} (removed {removed} replaced files)")
    if mismatches:
        print(f"{len(mismatches)} clip(s) did not transcribe as written; listen to them: {mismatches}")
    return 1 if mismatches else 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true")
    sys.exit(main(parser.parse_args().force))
