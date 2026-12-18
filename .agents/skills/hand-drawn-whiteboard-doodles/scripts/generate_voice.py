"""Generate Hinglish neural TTS audio per beat and word-aligned timings.json.

Usage:
  python generate_voice.py --project <slug> [--voice hi-IN-MadhurNeural] [--rate +8%]
"""

from __future__ import annotations

from array import array
import argparse
import asyncio
import json
import os
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import edge_tts

WINGET_FFMPEG = Path(
    r"C:\Users\omkar\AppData\Local\Microsoft\WinGet\Packages"
    r"\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe"
    r"\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
)
SAMPLE_RATE = 48000


def find_ffmpeg() -> str:
    env_hit = shutil.which("ffmpeg")
    if env_hit:
        return env_hit
    if WINGET_FFMPEG.exists():
        return str(WINGET_FFMPEG)
    raise FileNotFoundError("ffmpeg executable not found on PATH or standard WinGet path.")


_ONES = {
    0: "zero", 1: "one", 2: "two", 3: "three", 4: "four",
    5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine",
}
_TENS = {
    10: "ten", 11: "eleven", 12: "twelve", 13: "thirteen", 14: "fourteen",
    15: "fifteen", 16: "sixteen", 17: "seventeen", 18: "eighteen", 19: "nineteen",
    20: "twenty", 30: "thirty", 40: "forty", 50: "fifty",
    60: "sixty", 70: "seventy", 80: "eighty", 90: "ninety",
}


def _two_digit_words(n: int) -> str:
    if n < 10:
        return f"oh {_ONES[n]}" if n > 0 else ""
    if n in _TENS:
        return _TENS[n]
    return f"{_TENS[(n // 10) * 10]}-{_ONES[n % 10]}"


def _format_index_level(m: re.Match[str]) -> str:
    prefix = _two_digit_words(int(m.group(1)))
    hundreds = int(m.group(2))
    tail = int(m.group(3))
    dec = m.group(4)
    plus = m.group(5)

    if tail == 0:
        mid = "thousand" if hundreds == 0 else f"{_ONES[hundreds]} hundred"
    elif hundreds == 0:
        mid = _two_digit_words(tail) if tail < 10 else f"oh {_two_digit_words(tail)}"
    else:
        mid = f"{_ONES[hundreds]} {_two_digit_words(tail)}"

    spoken = f"{prefix} {mid}".strip()
    if dec:
        if len(dec) == 2 and dec.endswith("0"):
            spoken += f" point {_ONES[int(dec[0])]}"
        else:
            spoken += " point " + " ".join(_ONES[int(ch)] for ch in dec)
    if plus:
        spoken += " plus"
    return spoken


def normalize_tts_terms(text: str) -> str:
    # Ensure spoken terms & 5-digit index levels pronounce smoothly in natural digit pairs/groups
    out = re.sub(r"\b1[hH]\s+[hH]igh\b", "one-hour high", text.strip())
    out = re.sub(r"\b1[hH]\b", "one-hour", out)
    out = re.sub(
        r"\b(\d{2}),(\d)(\d{2})(?:\.(\d{1,2}))?(?:\s*(\+|-\s*plus\b))?",
        _format_index_level,
        out,
    )
    return out


async def synth_beat(
    sem: asyncio.Semaphore,
    idx: int,
    beat: dict,
    voice: str,
    rate: str,
    mp3_path: Path,
) -> dict:
    async with sem:
        tts_text = normalize_tts_terms(beat.get("tts") or beat.get("caption") or "")
        beat_rate = beat.get("rate") or rate
        comm = edge_tts.Communicate(tts_text, voice=voice, rate=beat_rate, boundary="WordBoundary")
        events: list[dict] = []
        with mp3_path.open("wb") as f:
            async for chunk in comm.stream():
                ctype = chunk.get("type")
                if ctype == "audio":
                    f.write(chunk["data"])
                elif ctype == "WordBoundary":
                    start_s = chunk["offset"] / 10_000_000.0
                    dur_s = max(0.04, chunk["duration"] / 10_000_000.0)
                    events.append(
                        {
                            "text": chunk["text"],
                            "start": start_s,
                            "end": start_s + dur_s,
                        }
                    )
        return {"idx": idx, "mp3": mp3_path, "events": events}


def decode_to_pcm_wav(ffmpeg_exe: str, mp3_path: Path, wav_path: Path) -> float:
    cmd = [
        ffmpeg_exe,
        "-y",
        "-i",
        str(mp3_path),
        "-ar",
        str(SAMPLE_RATE),
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        str(wav_path),
    ]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg decode failed for {mp3_path}: {res.stderr.decode(errors='ignore')}")
    with wave.open(str(wav_path), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def align_caption_words(
    caption_text: str,
    events: list[dict],
    beat_start: float,
    speech_end: float,
) -> list[dict]:
    tokens = [tok for tok in caption_text.strip().split() if tok]
    if not tokens:
        return []

    speech_dur = max(0.25, speech_end - beat_start)
    # Trim dead silence estimate if WordBoundary exists
    if events:
        first_s = max(0.0, events[0]["start"])
        last_e = min(speech_dur, max(first_s + 0.15, events[-1]["end"]))
        span_start = beat_start + first_s
        span_dur = max(0.2, last_e - first_s)

        # If exact token count matches or nearly matches, map directly through cumulative event anchor points
        if len(events) == len(tokens):
            out = []
            for tok, ev in zip(tokens, events):
                ws = beat_start + min(ev["start"], speech_dur - 0.05)
                we = beat_start + min(max(ev["start"] + 0.05, ev["end"]), speech_dur)
                out.append({"text": tok, "start": round(ws, 4), "end": round(we, 4)})
            return out

        # Otherwise interpolate piecewise across character-weight anchors anchored to event boundaries
        ev_times = [(beat_start + e["start"], beat_start + min(speech_dur, e["end"])) for e in events]
    else:
        span_start = beat_start + 0.04
        span_dur = max(0.2, speech_dur - 0.08)
        ev_times = [(span_start, span_start + span_dur)]

    weights = [max(1.5, len(re.sub(r"[^A-Za-z0-9]", "", t))) for t in tokens]
    total_w = sum(weights)
    cursor = span_start
    total_span = (ev_times[-1][1] - ev_times[0][0]) if events else span_dur
    t0 = ev_times[0][0] if events else span_start

    out = []
    cum_w = 0.0
    for tok, w in zip(tokens, weights):
        f0 = cum_w / total_w
        cum_w += w
        f1 = cum_w / total_w
        ws = t0 + f0 * total_span
        we = t0 + f1 * total_span
        ws = max(cursor, ws)
        we = max(ws + 0.04, we)
        cursor = we
        out.append({"text": tok, "start": round(ws, 4), "end": round(we, 4)})
    return out


def chunk_captions(words: list[dict], max_words: int = 3) -> list[dict]:
    chunks: list[dict] = []
    buf: list[dict] = []

    def flush() -> None:
        nonlocal buf
        if not buf:
            return
        chunks.append(
            {
                "text": " ".join(w["text"] for w in buf),
                "start": round(buf[0]["start"], 4),
                "end": round(buf[-1]["end"] + 0.05, 4),
            }
        )
        buf = []

    for w in words:
        buf.append(w)
        ends_clause = bool(re.search(r"[.,!?;:—\-]$", w["text"]))
        if len(buf) >= max_words or ends_clause:
            flush()
    flush()

    # Prevent tiny overlaps between consecutive chunks
    for i in range(len(chunks) - 1):
        if chunks[i]["end"] > chunks[i + 1]["start"]:
            chunks[i]["end"] = round(chunks[i + 1]["start"], 4)
    return chunks


def infer_beat_pose(beat_in: dict, idx: int, total: int) -> str:
    explicit = beat_in.get("pose")
    if explicit:
        upper = str(explicit).strip().upper().replace("-", "_").replace(" ", "_")
        alias = {
            "TEACHING": "EXPLAINING",
            "DEFAULT": "EXPLAINING",
            "ALERT": "WARNING",
            "ASKING": "ASKING_VIEWER",
            "CTA": "ASKING_VIEWER",
            "QUESTION": "ASKING_VIEWER",
            "THINKING": "THINKING",
            "CURIOUS": "THINKING",
            "PANIC": "WARNING",
            "NERVOUS": "WARNING",
            "CELEBRATE": "ASKING_VIEWER",
            "POINTING": "EXPLAINING",
            "SMUG": "EXPLAINING",
        }
        if upper in ("EXPLAINING", "THINKING", "WARNING", "ASKING_VIEWER"):
            return upper
        return alias.get(upper, "EXPLAINING")

    text = f"{beat_in.get('id', '')} {beat_in.get('caption', '')}".lower()
    if idx == total - 1 or re.search(
        r"\b(which of the|one, two, or three|1, 2, or 3|what do you|comment|share it)\b", text
    ):
        return "ASKING_VIEWER"
    if re.search(
        r"\b(trap|weak low|cracked|failed|magnet|flush|whipsaw|choppy|hunting|warning|panic|punish|wrong order)\b",
        text,
    ):
        return "WARNING"
    if "?" in text or re.search(r"\b(tempting|looks like|look closely|why|wait|think|mystery|puzzle)\b", text):
        return "THINKING"
    return "EXPLAINING"


async def main_async() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project", required=True, help="Project slug inside whiteboard/projects/")
    parser.add_argument("--voice", default=None, help="Override edge-tts voice (default en-US-AndrewNeural)")
    parser.add_argument("--rate", default=None, help="Override natural speaking rate (default +3%% ~135-145 WPM)")
    parser.add_argument(
        "--max-duration",
        type=float,
        default=None,
        help="Optional hard duration cap in seconds (warns above 1.05x to preserve unhurried clarity)",
    )
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[4]
    proj_dir = repo_root / "whiteboard" / "projects" / args.project
    script_path = proj_dir / "script.json"
    config_path = proj_dir / "config.json"

    if not script_path.exists():
        raise FileNotFoundError(f"Missing {script_path}")

    script_data = json.loads(script_path.read_text(encoding="utf-8"))
    cfg = json.loads(config_path.read_text(encoding="utf-8")) if config_path.exists() else {}

    voice = args.voice or script_data.get("voice") or cfg.get("voice") or "en-US-AndrewNeural"
    rate = args.rate or script_data.get("rate") or cfg.get("rate") or "+3%"
    max_duration = (
        args.max_duration
        if args.max_duration is not None
        else (script_data.get("maxDuration") or cfg.get("maxDuration"))
    )
    beats_in = script_data["beats"]

    audio_dir = proj_dir / "audio"
    beats_dir = audio_dir / "beats"
    beats_dir.mkdir(parents=True, exist_ok=True)
    ffmpeg_exe = find_ffmpeg()

    sem = asyncio.Semaphore(4)
    tasks = [
        synth_beat(sem, idx, b, voice, rate, beats_dir / f"{idx:02d}_{b['id']}.mp3")
        for idx, b in enumerate(beats_in)
    ]
    results = await asyncio.gather(*tasks)

    all_words: list[dict] = []
    beat_records: list[dict] = []
    raw_wav_path = audio_dir / "narration_raw.wav"

    cursor = 0.0
    silence_cache: dict[int, bytes] = {}

    with wave.open(str(raw_wav_path), "wb") as out_wav:
        out_wav.setnchannels(1)
        out_wav.setsampwidth(2)
        out_wav.setframerate(SAMPLE_RATE)

        for idx, (beat_in, res) in enumerate(zip(beats_in, results)):
            wav_path = beats_dir / f"{idx:02d}_{beat_in['id']}.wav"
            raw_dur = decode_to_pcm_wav(ffmpeg_exe, res["mp3"], wav_path)

            # Trim dead trailing silence while preserving natural consonant decay (no cutoff/click)
            if res["events"]:
                trim_dur = min(raw_dur, max(0.30, res["events"][-1]["end"] + 0.14))
            else:
                trim_dur = raw_dur
            keep_frames = max(1, int(round(trim_dur * SAMPLE_RATE)))

            with wave.open(str(wav_path), "rb") as bw:
                pcm_bytes = bw.readframes(min(keep_frames, bw.getnframes()))
            pcm_arr = array("h")
            pcm_arr.frombytes(pcm_bytes)
            fade_n = min(480, len(pcm_arr) // 6)
            for k in range(fade_n):
                pcm_arr[k] = int(pcm_arr[k] * (k / fade_n))
                pcm_arr[-1 - k] = int(pcm_arr[-1 - k] * (k / fade_n))
            pcm_bytes = pcm_arr.tobytes()
            out_wav.writeframes(pcm_bytes)

            speech_dur = len(pcm_bytes) / float(SAMPLE_RATE * 2)
            # Trim long dead air while preserving 0.25s-0.35s micro-pauses after key levels/takeaways
            pause_s = min(0.45, max(0.18, float(beat_in.get("pauseAfter", 0.28))))
            pause_frames = max(0, int(round(pause_s * SAMPLE_RATE)))
            if pause_frames > 0:
                if pause_frames not in silence_cache:
                    silence_cache[pause_frames] = b"\x00\x00" * pause_frames
                out_wav.writeframes(silence_cache[pause_frames])

            actual_pause = pause_frames / float(SAMPLE_RATE)
            speech_end = cursor + speech_dur
            beat_end = speech_end + actual_pause

            beat_words = align_caption_words(
                beat_in["caption"],
                res["events"],
                cursor,
                speech_end,
            )
            all_words.extend(beat_words)

            beat_records.append(
                {
                    "id": beat_in["id"],
                    "start": round(cursor, 4),
                    "speechEnd": round(speech_end, 4),
                    "end": round(beat_end, 4),
                    "duration": round(beat_end - cursor, 4),
                    "pose": infer_beat_pose(beat_in, idx, len(beats_in)),
                    "caption": beat_in["caption"],
                    "cue": beat_in.get("cue", {}),
                }
            )
            cursor = beat_end

    # Add brief tail room for fade-out cleanly
    tail_frames = int(round(0.35 * SAMPLE_RATE))
    with wave.open(str(raw_wav_path), "rb") as chk:
        existing_frames = chk.getnframes()
        raw_bytes = chk.readframes(existing_frames)
    with wave.open(str(raw_wav_path), "wb") as out_wav:
        out_wav.setnchannels(1)
        out_wav.setsampwidth(2)
        out_wav.setframerate(SAMPLE_RATE)
        out_wav.writeframes(raw_bytes)
        out_wav.writeframes(b"\x00\x00" * tail_frames)

    total_duration = round((existing_frames + tail_frames) / float(SAMPLE_RATE), 4)
    if beat_records:
        beat_records[-1]["end"] = total_duration
        beat_records[-1]["duration"] = round(total_duration - beat_records[-1]["start"], 4)

    # Preserve natural 1.0x-1.05x voice clarity; cap aggressive speed-up unless explicitly forced
    if max_duration is not None and total_duration > float(max_duration):
        target_dur = max(5.0, float(max_duration) - 0.15)
        tempo = total_duration / target_dur
        if tempo > 1.06:
            print(
                f"Warning: {total_duration:.2f}s exceeds cap {max_duration:.1f}s by {tempo:.2f}x; "
                "capping atempo at 1.05x to keep voice calm and clear—trim script words if shorter runtime needed."
            )
            tempo = 1.05
        factors: list[float] = []
        rem = tempo
        while rem > 2.0:
            factors.append(2.0)
            rem /= 2.0
        factors.append(rem)
        atempo_filter = ",".join(f"atempo={f:.5f}" for f in factors)

        scaled_wav = audio_dir / "narration_scaled.wav"
        cmd_scale = [
            ffmpeg_exe,
            "-y",
            "-i",
            str(raw_wav_path),
            "-filter:a",
            atempo_filter,
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(scaled_wav),
        ]
        res_scale = subprocess.run(cmd_scale, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
        if res_scale.returncode != 0:
            raise RuntimeError(f"FFmpeg atempo failed: {res_scale.stderr.decode(errors='ignore')}")
        scaled_wav.replace(raw_wav_path)

        with wave.open(str(raw_wav_path), "rb") as wchk:
            new_total = round(wchk.getnframes() / float(wchk.getframerate()), 4)
        scale = new_total / total_duration
        total_duration = new_total

        for w in all_words:
            w["start"] = round(w["start"] * scale, 4)
            w["end"] = round(w["end"] * scale, 4)
        for b in beat_records:
            b["start"] = round(b["start"] * scale, 4)
            b["speechEnd"] = round(b["speechEnd"] * scale, 4)
            b["end"] = round(b["end"] * scale, 4)
            b["duration"] = round(b["end"] - b["start"], 4)
        if beat_records:
            beat_records[-1]["end"] = total_duration
            beat_records[-1]["duration"] = round(total_duration - beat_records[-1]["start"], 4)

    captions = chunk_captions(all_words, max_words=4)
    timings = {
        "slug": args.project,
        "voice": voice,
        "rate": rate,
        "duration": total_duration,
        "wordCount": len(all_words),
        "words": all_words,
        "captions": captions,
        "beats": beat_records,
    }
    timings_path = audio_dir / "timings.json"
    timings_path.write_text(json.dumps(timings, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        f"Generated {len(beat_records)} beats ({total_duration:.2f}s, {len(all_words)} words, "
        f"{len(captions)} captions) via {voice} -> {timings_path}"
    )


if __name__ == "__main__":
    asyncio.run(main_async())
