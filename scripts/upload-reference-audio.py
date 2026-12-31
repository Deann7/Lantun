"""Publishes Kiki's voice clips to Supabase: files go to the public "reference-audio" bucket and
each clip gets a row in public.reference_audio, including who made it (human or AI), with which
service and voice, and when. The app then plays the published clips instead of the bundled ones.

Usage (PowerShell):
    $env:SUPABASE_URL = "https://<project>.supabase.co"
    $env:SUPABASE_SERVICE_ROLE_KEY = "<service role key>"     # Dashboard > Settings > API. Never commit it.
    python scripts/upload-reference-audio.py --dry-run        # shows what would be sent, sends nothing
    python scripts/upload-reference-audio.py                  # uploads and publishes

Run supabase/migrations/0004_journey_audio.sql first. Re-running is safe (files are replaced and
rows are updated in place). Needs ffprobe on PATH for durations.

Provenance recorded for the current clips:
  * phrases and prompts : AI, Azure Speech, id-ID-GadisNeural, rate -15 % (scripts/generate-azure-voice.py)
  * sung syllables      : AI, edge-tts,     id-ID-GadisNeural, rate -25 % (scripts/generate-kiki-voice.py)
Human recordings are added the same way with source "human" (no provider or voice needed).
"""

import argparse
import hashlib
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CLIP_DIR = ROOT / "public" / "voice" / "kiki"
MANIFEST = ROOT / "src" / "content" / "kiki-voice.json"
BUCKET = "reference-audio"
FOLDER = "kiki"
BATCH = 50


def phrase_texts() -> set[str]:
    phrases = json.loads((ROOT / "src/content/phrases.json").read_text(encoding="utf8"))
    return {p["text"].strip() for p in phrases}


def duration_ms(path: Path) -> int | None:
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
            capture_output=True, text=True, check=True,
        ).stdout.strip()
        return round(float(out) * 1000)
    except (subprocess.CalledProcessError, ValueError, FileNotFoundError):
        return None


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def generated_at(path: Path) -> str:
    return datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc).isoformat()


def build_rows(with_durations: bool) -> list[dict]:
    manifest = json.loads(MANIFEST.read_text(encoding="utf8"))
    spoken = phrase_texts()
    rows: list[dict] = []

    def row(key: str, kind: str, file: str, provider: str, settings: dict) -> dict:
        path = CLIP_DIR / file
        if not path.exists():
            raise SystemExit(f"Missing clip file: {path}")
        return {
            "content_key": key,
            "kind": kind,
            "language": "id-ID",
            "storage_path": f"{FOLDER}/{file}",
            "mime_type": "audio/mpeg",
            "duration_ms": None,
            "source": "ai",
            "provider": provider,
            "voice": manifest["voice"],
            "generation_settings": settings,
            "generated_at": generated_at(path),
            "content_sha256": sha256(path),
            "status": "published",
            "review_status": "unreviewed",
            "version": 1,
        }

    azure = {"rate": "-15%", "format": "audio-24khz-96kbitrate-mono-mp3", "trimmed_silence": True,
             "verified_with": "azure speech-to-text id-ID"}
    for text, file in manifest["clips"].items():
        rows.append(row(text, "speak" if text.strip() in spoken else "prompt", file, "azure-speech", azure))

    edge = {"rate": "-25%", "pitch_low": "+8Hz", "pitch_high": "+38Hz", "trimmed_silence": True}
    for syllable, pair in manifest["syllables"].items():
        rows.append(row(syllable, "syllable_low", pair["low"], "edge-tts", edge))
        rows.append(row(syllable, "syllable_high", pair["high"], "edge-tts", edge))

    if with_durations:
        with ThreadPoolExecutor(max_workers=8) as pool:
            durations = list(pool.map(lambda r: duration_ms(CLIP_DIR / Path(r["storage_path"]).name), rows))
        for r, d in zip(rows, durations):
            r["duration_ms"] = d
    return rows


def call(method: str, url: str, key: str, body: bytes | None, headers: dict[str, str]) -> None:
    request = urllib.request.Request(
        url, data=body, method=method,
        headers={"apikey": key, "Authorization": f"Bearer {key}", **headers},
    )
    try:
        urllib.request.urlopen(request, timeout=60).read()
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf8", "replace")[:300]
        raise SystemExit(f"Supabase returned HTTP {error.code} for {method} {url.split('?')[0]}: {detail}") from None


def main(dry_run: bool) -> int:
    rows = build_rows(with_durations=not dry_run)
    ai = sum(1 for r in rows if r["source"] == "ai")
    print(f"{len(rows)} clips ({ai} AI-generated, {len(rows) - ai} human) -> bucket '{BUCKET}' + table reference_audio")
    for sample in rows[:2]:
        print("  e.g.", {k: sample[k] for k in ("content_key", "kind", "storage_path", "source", "provider", "voice")})
    if dry_run:
        print("Dry run: nothing was sent.")
        return 0

    base = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not base or not key:
        print("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first (see the top of this file).")
        return 2

    for item in rows:
        path = CLIP_DIR / Path(item["storage_path"]).name
        call("POST", f"{base}/storage/v1/object/{BUCKET}/{item['storage_path']}", key, path.read_bytes(),
             {"Content-Type": item["mime_type"], "x-upsert": "true"})
    print(f"uploaded {len(rows)} files")

    for i in range(0, len(rows), BATCH):
        call("POST", f"{base}/rest/v1/reference_audio?on_conflict=content_key,kind,language,version", key,
             json.dumps(rows[i : i + BATCH]).encode("utf8"),
             {"Content-Type": "application/json", "Prefer": "resolution=merge-duplicates,return=minimal"})
    print(f"published {len(rows)} rows in public.reference_audio")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    sys.exit(main(parser.parse_args().dry_run))
