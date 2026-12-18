"""Stage 2: Generate crisp ~54-58s American English Edge-TTS voiceover (<0.15s beat gaps)
and aligned word-level timestamps for Stage 3 Three.js / Whiteboard WebGL timeline.
"""

from __future__ import annotations

import asyncio
import json
import pathlib
import re
import shutil
import subprocess
import tempfile
import wave

import edge_tts

TICKS_PER_SECOND = 10_000_000.0
SAMPLE_RATE = 48_000
VOICE = "en-US-AndrewNeural"
RATE = "+20%"
MAX_DURATION = 57.5

# Each beat uses `{display|spoken}` tags so spoken TTS reads fast English digits/terms
# while visual captions keep clean formatted trading notation (e.g. 25,666, 1-hour, 15-minute).
# Inter-beat gaps are trimmed strictly < 0.15s (0.07s - 0.11s), hitting ~50-58s total.
BEATS = [
    {
        "id": "b01_hook_trap",
        "sfx": "ping_warn",
        "gapAfter": 0.08,
        "text": "Most traders buy NIFTY at {25,666|twenty five six sixty six} on {open—and|open, and} get trapped.",
    },
    {
        "id": "b02_hook_map",
        "sfx": "whoosh",
        "gapAfter": 0.10,
        "text": "Here’s how to map {15-minute|fifteen minute} liquidity for {December 17th.|December seventeenth.}",
    },
    {
        "id": "b03_weak_low",
        "sfx": "ping_alert",
        "gapAfter": 0.08,
        "text": "At {25,467,|twenty five four sixty seven,} that bounce failed the previous {1-hour|one hour} {high—it’s|high, it is} a weak low.",
    },
    {
        "id": "b04_magnet_zone",
        "sfx": "thud",
        "gapAfter": 0.11,
        "text": "Stops rest below it, pulling price into Strong Support from {25,347|twenty five three forty seven} to {25,467.|twenty five four sixty seven.}",
    },
    {
        "id": "b05_s1_trap_up",
        "sfx": "whoosh",
        "gapAfter": 0.07,
        "text": "Scenario {1:|one:} The Bull Trap. Price sweeps {25,820|twenty five eight twenty} first to trap breakout buyers,",
    },
    {
        "id": "b06_s1_flush_rally",
        "sfx": "ping_bull",
        "gapAfter": 0.11,
        "text": "{stair-steps|stair steps} through {25,547|twenty five five forty seven} after a bounce, flushes into Strong Support, and rips to {26,048.|twenty six zero forty eight.}",
    },
    {
        "id": "b07_s2_whip_sides",
        "sfx": "whoosh",
        "gapAfter": 0.07,
        "text": "Scenario {2:|two:} {Two-Sided|Two Sided} Whip. NIFTY sweeps {25,547|twenty five five forty seven} first, whips above {25,820|twenty five eight twenty} twice,",
    },
    {
        "id": "b08_s2_purge_break",
        "sfx": "ping_bull",
        "gapAfter": 0.11,
        "text": "then purges into {25,400,|twenty five four hundred,} retests {25,820,|twenty five eight twenty,} and breaks past {26,150.|twenty six one fifty.}",
    },
    {
        "id": "b09_s3_clean_flush",
        "sfx": "thud",
        "gapAfter": 0.07,
        "text": "Scenario {3:|three:} Clean Flush. No {games—price|games, price} drops straight into {25,400,|twenty five four hundred,}",
    },
    {
        "id": "b10_s3_hl_launch",
        "sfx": "boom_bull",
        "gapAfter": 0.11,
        "text": "prints a {15-minute|fifteen minute} higher low at {25,547,|twenty five five forty seven,} retests {25,820,|twenty five eight twenty,} and launches past {26,150.|twenty six one fifty.}",
    },
    {
        "id": "b11_takeaway_edge",
        "sfx": "ping_bull",
        "gapAfter": 0.09,
        "text": "Three paths, one destination. Wait for the {15-minute|fifteen minute} shift in Strong {Support—never|Support, never} chase the middle.",
    },
    {
        "id": "b12_cta_dec17",
        "sfx": "ping_cta",
        "gapAfter": 0.20,
        "text": "{What’s|What is} your NIFTY view for {December 17th?|December seventeenth?} Comment below.",
    },
]

TAG_RE = re.compile(r"\{([^|{}]+)\|([^{}]+)\}")


def find_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    winget_root = pathlib.Path.home() / "AppData/Local/Microsoft/WinGet/Packages"
    for exe in winget_root.glob("Gyan.FFmpeg*/**/ffmpeg.exe"):
        return str(exe)
    raise FileNotFoundError("ffmpeg executable not found")


def parse_tagged_text(text: str) -> tuple[str, list[tuple[str, int]]]:
    """Return spoken string for Edge-TTS and a list of (display_token, expected_spoken_word_count)."""
    display_map: list[tuple[str, int]] = []
    spoken_parts: list[str] = []
    pos = 0

    def push_plain(chunk: str) -> None:
        if not chunk:
            return
        spoken_parts.append(chunk)
        for tok in chunk.split():
            if not tok:
                continue
            words_in_tok = re.findall(r"[A-Za-z0-9']+", tok)
            display_map.append((tok, max(1, len(words_in_tok))))

    for m in TAG_RE.finditer(text):
        push_plain(text[pos:m.start()])
        disp, spoken = m.group(1), m.group(2)
        spoken_parts.append(spoken)
        disp_tokens = disp.split()
        spoken_words = re.findall(r"[A-Za-z0-9']+", spoken)
        if len(disp_tokens) == 1:
            display_map.append((disp_tokens[0], max(1, len(spoken_words))))
        else:
            # Split spoken words cleanly across multiple display tokens if ever present
            per = max(1, len(spoken_words) // len(disp_tokens))
            rem = max(0, len(spoken_words) - per * len(disp_tokens))
            for i, dtok in enumerate(disp_tokens):
                display_map.append((dtok, per + (1 if i == len(disp_tokens) - 1 else 0) * rem))
        pos = m.end()

    push_plain(text[pos:])
    spoken_str = re.sub(r"\s+", " ", " ".join(spoken_parts)).strip()
    return spoken_str, display_map


async def synth_beat(spoken_text: str, out_mp3: pathlib.Path) -> tuple[list[dict], float]:
    """Synthesize a single beat and return raw Edge-TTS word events."""
    communicate = edge_tts.Communicate(spoken_text, VOICE, rate=RATE, boundary="WordBoundary")
    words: list[dict] = []
    last_end = 0.0
    audio_bytes = bytearray()

    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_bytes.extend(chunk["data"])
        elif chunk["type"] == "WordBoundary":
            start = chunk["offset"] / TICKS_PER_SECOND
            dur = chunk["duration"] / TICKS_PER_SECOND
            end = start + dur
            last_end = max(last_end, end)
            words.append({"word": chunk["text"], "start": start, "end": end})

    out_mp3.write_bytes(bytes(audio_bytes))
    return words, last_end


def decode_and_trim_wav(ffmpeg: str, src_mp3: pathlib.Path, out_wav: pathlib.Path, tail_pad: float) -> float:
    """Decode MP3 beat to mono 48kHz PCM WAV and trim trailing silence accurately."""
    tmp_wav = out_wav.with_suffix(".raw.wav")
    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-i",
            str(src_mp3),
            "-af",
            "silenceremove=start_periods=1:start_duration=0.01:start_threshold=-45dB,"
            "areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,areverse",
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-sample_fmt",
            "s16",
            str(tmp_wav),
        ],
        check=True,
        capture_output=True,
    )
    with wave.open(str(tmp_wav), "rb") as rf:
        pcm = rf.readframes(rf.getnframes())
    tmp_wav.unlink(missing_ok=True)

    pad_frames = int(round(tail_pad * SAMPLE_RATE))
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm + (b"\x00\x00" * pad_frames))

    return (len(pcm) // 2 + pad_frames) / SAMPLE_RATE


def build_caption_chunks(display_words: list[dict]) -> list[dict]:
    """Group aligned display words into punchy 2-4 word pop-in chunks with per-word timings."""
    chunks: list[dict] = []
    buf: list[dict] = []

    for w in display_words:
        buf.append(w)
        txt = w["text"]
        ends_clause = bool(re.search(r"[.,!?;:—]$", txt))
        char_len = sum(len(x["text"]) for x in buf) + len(buf) - 1
        if len(buf) >= 3 or ends_clause or char_len >= 18:
            chunks.append(
                {
                    "text": " ".join(x["text"] for x in buf),
                    "start": round(buf[0]["start"], 4),
                    "end": round(buf[-1]["end"], 4),
                    "words": [{"text": x["text"], "start": round(x["start"], 4), "end": round(x["end"], 4)} for x in buf],
                }
            )
            buf = []

    if buf:
        chunks.append(
            {
                "text": " ".join(x["text"] for x in buf),
                "start": round(buf[0]["start"], 4),
                "end": round(buf[-1]["end"], 4),
                "words": [{"text": x["text"], "start": round(x["start"], 4), "end": round(x["end"], 4)} for x in buf],
            }
        )

    for i in range(len(chunks) - 1):
        nxt_start = chunks[i + 1]["start"]
        if nxt_start > chunks[i]["end"]:
            chunks[i]["end"] = round(min(nxt_start, chunks[i]["end"] + 0.14), 4)
    return chunks


async def main() -> None:
    audio_dir = pathlib.Path("audio")
    audio_dir.mkdir(parents=True, exist_ok=True)
    ffmpeg = find_ffmpeg()

    all_display_words: list[dict] = []
    all_raw_words: list[dict] = []
    beat_timings: list[dict] = []
    pcm_chunks: list[bytes] = []

    cursor = 0.0
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = pathlib.Path(tmpdir)
        for idx, b in enumerate(BEATS):
            spoken_str, display_map = parse_tagged_text(b["text"])
            mp3_path = tmp / f"{b['id']}.mp3"
            wav_path = tmp / f"{b['id']}.wav"

            raw_words, _ = await synth_beat(spoken_str, mp3_path)
            beat_dur = decode_and_trim_wav(ffmpeg, mp3_path, wav_path, float(b["gapAfter"]))

            with wave.open(str(wav_path), "rb") as rf:
                pcm_chunks.append(rf.readframes(rf.getnframes()))

            speech_window = max(0.2, beat_dur - float(b["gapAfter"]))
            raw_shift = raw_words[0]["start"] if raw_words else 0.0
            # Fit raw WordBoundary times strictly inside trimmed speech window
            raw_span = max(0.2, (raw_words[-1]["end"] - raw_shift) if raw_words else speech_window)
            time_scale = min(1.05, max(0.82, speech_window / raw_span))

            shifted_raw = []
            for rw in raw_words:
                s = cursor + max(0.0, (rw["start"] - raw_shift) * time_scale)
                e = cursor + max(0.02, (rw["end"] - raw_shift) * time_scale)
                shifted_raw.append({"word": rw["word"], "start": round(s, 4), "end": round(e, 4)})
            all_raw_words.extend(shifted_raw)

            # Map expected spoken word counts onto display tokens deterministically
            expected_total = sum(cnt for _, cnt in display_map)
            beat_display: list[dict] = []
            if len(shifted_raw) == expected_total and expected_total > 0:
                w_idx = 0
                for disp_tok, cnt in display_map:
                    slice_words = shifted_raw[w_idx : w_idx + cnt]
                    w_idx += cnt
                    beat_display.append(
                        {
                            "text": disp_tok,
                            "start": slice_words[0]["start"],
                            "end": slice_words[-1]["end"],
                        }
                    )
            else:
                # Proportional alignment fallback if TTS tokenization varies on punctuation
                cur_w = 0.0
                for disp_tok, cnt in display_map:
                    frac_s = cur_w / max(1, expected_total)
                    cur_w += cnt
                    frac_e = cur_w / max(1, expected_total)
                    beat_display.append(
                        {
                            "text": disp_tok,
                            "start": round(cursor + frac_s * speech_window, 4),
                            "end": round(cursor + frac_e * speech_window, 4),
                        }
                    )

            all_display_words.extend(beat_display)
            beat_timings.append(
                {
                    "index": idx,
                    "id": b["id"],
                    "sfx": b["sfx"],
                    "start": round(cursor, 4),
                    "end": round(cursor + beat_dur, 4),
                    "speechEnd": round(cursor + speech_window, 4),
                    "duration": round(beat_dur, 4),
                    "text": " ".join(tok for tok, _ in display_map),
                }
            )
            cursor += beat_dur

    raw_wav_path = audio_dir / "narration_raw.wav"
    with wave.open(str(raw_wav_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        for chunk in pcm_chunks:
            wf.writeframes(chunk)

    # Guarantee crisp <= 57.5s target window using gentle pitch-preserving atempo if slightly long
    if cursor > MAX_DURATION:
        tempo = min(1.30, max(1.01, (cursor + 0.05) / MAX_DURATION))
        scaled_wav = audio_dir / "narration_scaled.wav"
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(raw_wav_path),
                "-af",
                f"atempo={tempo:.5f}",
                "-ar",
                str(SAMPLE_RATE),
                "-ac",
                "1",
                "-sample_fmt",
                "s16",
                str(scaled_wav),
            ],
            check=True,
            capture_output=True,
        )
        with wave.open(str(scaled_wav), "rb") as rf:
            actual_dur = rf.getnframes() / rf.getframerate()
        scaled_wav.replace(raw_wav_path)
        ratio = actual_dur / cursor
        cursor = actual_dur
        for w in all_raw_words:
            w["start"] = round(w["start"] * ratio, 4)
            w["end"] = round(w["end"] * ratio, 4)
        for w in all_display_words:
            w["start"] = round(w["start"] * ratio, 4)
            w["end"] = round(w["end"] * ratio, 4)
        for b in beat_timings:
            b["start"] = round(b["start"] * ratio, 4)
            b["end"] = round(b["end"] * ratio, 4)
            b["speechEnd"] = round(b["speechEnd"] * ratio, 4)
            b["duration"] = round(b["end"] - b["start"], 4)
        print(f"Applied crisp atempo={tempo:.3f}x -> {cursor:.2f}s (target <= {MAX_DURATION:.1f}s)")

    captions = build_caption_chunks(all_display_words)
    payload = {
        "voice": VOICE,
        "rate": RATE,
        "duration": round(cursor, 4),
        "beats": beat_timings,
        "words": all_raw_words,
        "displayWords": all_display_words,
        "captions": captions,
    }
    (audio_dir / "timings.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")

    print(f"Generated {len(beat_timings)} beats ({cursor:.2f}s total, {len(all_display_words)} display words, {len(captions)} pop-in captions)")
    for b in beat_timings:
        print(f"  {b['id']:22s} [{b['start']:5.2f}s - {b['end']:5.2f}s] ({b['duration']:.2f}s) | {b['sfx']}")


if __name__ == "__main__":
    asyncio.run(main())
