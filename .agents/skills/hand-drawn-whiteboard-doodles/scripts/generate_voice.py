"""Generate neural TTS audio per beat and word-aligned timings.json.

Supports ElevenLabs REST API (/with-timestamps) and edge-tts fallback.

Usage:
  python generate_voice.py --project <slug> [--provider auto|elevenlabs|edge]
  python generate_voice.py --list-elevenlabs-voices
"""

from __future__ import annotations

from array import array
import argparse
import asyncio
import base64
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

import edge_tts

ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1"

WINGET_FFMPEG = Path(
    r"C:\Users\omkar\AppData\Local\Microsoft\WinGet\Packages"
    r"\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe"
    r"\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
)
SAMPLE_RATE = 48000


def load_dotenv(env_path: Path) -> None:
    """Load simple KEY=VALUE pairs from .env without overriding shell env vars."""
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].strip()
        if "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if not key:
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        if key not in os.environ:
            os.environ[key] = value


def _parse_bool(value: object, default: bool) -> bool:
    if isinstance(value, bool):
        return value
    if value is None:
        return default
    text = str(value).strip().lower()
    if text in ("1", "true", "yes", "on"):
        return True
    if text in ("0", "false", "no", "off"):
        return False
    return default


def _parse_float(value: object, default: float) -> float:
    if value is None or str(value).strip() == "":
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def resolve_elevenlabs_settings(model_id: str, *sources: dict | None) -> dict:
    """Merge ElevenLabs voice_settings with energetic creator defaults."""
    is_v3 = model_id.strip().lower().startswith("eleven_v3")
    merged: dict[str, object] = {
        "stability": _parse_float(os.environ.get("ELEVENLABS_STABILITY"), 0.38),
        "similarity_boost": _parse_float(os.environ.get("ELEVENLABS_SIMILARITY"), 0.78),
    }
    explicit_keys: set[str] = set()
    if not is_v3:
        merged["style"] = _parse_float(os.environ.get("ELEVENLABS_STYLE"), 0.55)
        merged["use_speaker_boost"] = _parse_bool(os.environ.get("ELEVENLABS_SPEAKER_BOOST"), True)
    else:
        if os.environ.get("ELEVENLABS_STYLE", "").strip():
            merged["style"] = _parse_float(os.environ.get("ELEVENLABS_STYLE"), 0.55)
        if os.environ.get("ELEVENLABS_SPEAKER_BOOST", "").strip():
            merged["use_speaker_boost"] = _parse_bool(os.environ.get("ELEVENLABS_SPEAKER_BOOST"), True)

    for src in sources:
        if not isinstance(src, dict):
            continue
        for k, v in src.items():
            if v is not None:
                merged[k] = v
                explicit_keys.add(k)

    # Keep numeric fields typed cleanly without mutating explicit non-v2 options
    for num_key in ("stability", "similarity_boost", "style", "speed"):
        if num_key in merged:
            merged[num_key] = float(merged[num_key])
    if "use_speaker_boost" in merged:
        merged["use_speaker_boost"] = _parse_bool(merged["use_speaker_boost"], True)
    if is_v3:
        for opt_key in ("style", "use_speaker_boost"):
            if opt_key not in explicit_keys and not os.environ.get(
                "ELEVENLABS_STYLE" if opt_key == "style" else "ELEVENLABS_SPEAKER_BOOST", ""
            ).strip():
                merged.pop(opt_key, None)
    return merged


def _alignment_to_words(alignment: dict | None) -> list[dict]:
    """Convert ElevenLabs character-level alignment arrays into WordBoundary dicts."""
    if not isinstance(alignment, dict):
        return []
    chars = alignment.get("characters") or []
    starts = alignment.get("character_start_times_seconds") or []
    ends = alignment.get("character_end_times_seconds") or []
    n = min(len(chars), len(starts), len(ends))
    if n == 0:
        return []

    words: list[dict] = []
    cur_chars: list[str] = []
    cur_start: float | None = None
    cur_end: float = 0.0

    def flush() -> None:
        nonlocal cur_chars, cur_start, cur_end
        if not cur_chars or cur_start is None:
            cur_chars = []
            cur_start = None
            return
        tok = "".join(cur_chars).strip()
        ws = max(0.0, float(cur_start))
        we = max(ws + 0.04, float(cur_end))
        if tok and re.search(r"[\w\u0900-\u097F]", tok):
            words.append({"text": tok, "start": round(ws, 4), "end": round(we, 4)})
        elif tok and words:
            words[-1]["end"] = round(max(words[-1]["end"], we), 4)
        cur_chars = []
        cur_start = None

    for i in range(n):
        ch = str(chars[i])
        cs = float(starts[i])
        ce = float(ends[i])
        if ch.isspace():
            flush()
            continue
        if cur_start is None:
            cur_start = cs
        cur_chars.append(ch)
        cur_end = max(cur_end if len(cur_chars) > 1 else ce, ce)
    flush()
    return words


def _http_error_summary(err: urllib.error.HTTPError) -> str:
    try:
        body = err.read().decode("utf-8", errors="ignore").strip()
    except Exception:
        body = ""
    if len(body) > 300:
        body = body[:300] + "..."
    return f"HTTP {err.code} {err.reason}" + (f": {body}" if body else "")


def list_elevenlabs_voices(api_key: str) -> None:
    req = urllib.request.Request(
        f"{ELEVENLABS_API_BASE}/voices",
        headers={"xi-api-key": api_key, "Accept": "application/json"},
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        raise RuntimeError(f"ElevenLabs voices request failed ({_http_error_summary(err)})") from err
    except urllib.error.URLError as err:
        raise RuntimeError(f"ElevenLabs voices request failed ({err.reason})") from err

    voices = payload.get("voices") or []
    if not voices:
        print("No ElevenLabs voices returned for this account.")
        return

    print(f"Found {len(voices)} ElevenLabs voice(s):")
    for v in voices:
        vid = v.get("voice_id", "")
        name = v.get("name", "")
        category = v.get("category", "")
        labels = v.get("labels") or {}
        label_str = ", ".join(f"{k}={val}" for k, val in sorted(labels.items()) if val)
        suffix = f" | {label_str}" if label_str else ""
        print(f"  {vid}  {name} [{category}]{suffix}")


def _elevenlabs_tts_request(
    api_key: str,
    voice_id: str,
    model_id: str,
    text: str,
    voice_settings: dict,
) -> tuple[bytes, list[dict]]:
    url = f"{ELEVENLABS_API_BASE}/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128"
    body = json.dumps(
        {
            "text": text,
            "model_id": model_id,
            "voice_settings": voice_settings,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    last_err: Exception | None = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                break
        except urllib.error.HTTPError as err:
            last_err = err
            if err.code in (409, 429, 500, 502, 503) and attempt < 3:
                time.sleep(1.2 * (attempt + 1))
                continue
            raise RuntimeError(f"ElevenLabs TTS failed ({_http_error_summary(err)})") from err
        except urllib.error.URLError as err:
            raise RuntimeError(f"ElevenLabs TTS failed ({err.reason})") from err
    else:
        raise RuntimeError(f"ElevenLabs TTS failed ({_http_error_summary(last_err)})") from last_err

    audio_b64 = data.get("audio_base64")
    if not audio_b64:
        raise RuntimeError("ElevenLabs TTS response missing audio_base64 field.")
    audio_bytes = base64.b64decode(audio_b64)
    alignment = data.get("alignment") or data.get("normalized_alignment")
    events = _alignment_to_words(alignment)
    return audio_bytes, events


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
        return f"zero {_ONES[n]}" if n > 0 else ""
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
        mid = _two_digit_words(tail) if tail < 10 else f"zero {_two_digit_words(tail)}"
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


def _int_to_english(n: int) -> str:
    if n < 0:
        return "minus " + _int_to_english(-n)
    if n < 10:
        return _ONES[n]
    if n < 100:
        return _TENS[n] if n in _TENS else f"{_TENS[(n // 10) * 10]}-{_ONES[n % 10]}"
    if n < 1000:
        h, r = divmod(n, 100)
        return f"{_ONES[h]} hundred" if r == 0 else f"{_ONES[h]} hundred {_int_to_english(r)}"
    th, r = divmod(n, 1000)
    return f"{_int_to_english(th)} thousand" if r == 0 else f"{_int_to_english(th)} thousand {_int_to_english(r)}"


def _format_decimal_english(m: re.Match[str]) -> str:
    whole = _int_to_english(int(m.group(1)))
    frac_digits = " ".join(_ONES[int(ch)] for ch in m.group(2))
    return f"{whole} point {frac_digits}"


def normalize_tts_terms(text: str) -> str:
    # Ensure spoken terms, dates, times, dashes/colons, & numeric levels pronounce as crisp English words
    out = re.sub(r"\b1[hH]\s+[hH]igh\b", "one-hour high", text.strip())
    out = re.sub(r"\b1[hH]\b", "one-hour", out)
    out = re.sub(
        r"\b(\d{1,2})[-\s]*(minute|minutes|min|hour|hours|hr|hrs)\b",
        lambda m: f"{_int_to_english(int(m.group(1)))}-{m.group(2)}",
        out,
        flags=re.IGNORECASE,
    )
    out = re.sub(
        r"\b(\d{1,2}):(\d{2})\b",
        lambda m: f"{_int_to_english(int(m.group(1)))} {_two_digit_words(int(m.group(2)))}",
        out,
    )
    out = re.sub(
        r"\b(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December)\b",
        lambda m: f"{_int_to_english(int(m.group(1)))} {m.group(2)}",
        out,
        flags=re.IGNORECASE,
    )
    out = re.sub(
        r"\b(\d{2}),(\d)(\d{2})(?:\.(\d{1,2}))?(?:\s*(\+|-\s*plus\b))?",
        _format_index_level,
        out,
    )
    if re.search(r"[\u0900-\u097F]", out):
        # Expand 4+ digit numbers & decimals inside Hindi text to English word spellings so multilingual TTS never garbles them
        out = re.sub(r"\b(\d{1,3}),(\d{3})(?:\.(\d{1,2}))?\b", lambda m: _int_to_english(int(m.group(1) + m.group(2))) + ("" if not m.group(3) else " point " + " ".join(_ONES[int(c)] for c in m.group(3))), out)
        out = re.sub(r"\$(\d+(?:\.\d+)?)", lambda m: (_format_decimal_english(re.match(r"(\d+)\.(\d+)", m.group(1))) if "." in m.group(1) else _int_to_english(int(m.group(1)))) + " dollars", out)
        out = re.sub(r"\b(\d+)\.(\d+)\b", _format_decimal_english, out)
        out = re.sub(r"\b(\d{1,3})(?=\s*(?:%|प्रतिशत|डॉलर|रुपये|करोड़))", lambda m: _int_to_english(int(m.group(1))), out)
        out = re.sub(r"\b(\d{3,5})\b", lambda m: _int_to_english(int(m.group(1))), out)
        # Phonetic locks for English trading words/acronyms commonly misread in Hindi ElevenLabs voices
        out = re.sub(r"\bTradeOBz\b", "ट्रेड ऑब्ज़", out, flags=re.IGNORECASE)
        out = re.sub(r"\bPUT\b", "पुट", out)
        out = re.sub(r"\bCALL\b", "कॉल", out)
        out = re.sub(r"\bNIFTY\b", "निफ़्टी", out, flags=re.IGNORECASE)
    out = re.sub(r"\s*[—–]\s*", ", ", out)
    out = re.sub(r":\s+", ", ", out)
    out = re.sub(r",\s*,+", ", ", out)
    out = re.sub(r"\s+([,.!?%])", r"\1", out)
    out = re.sub(r"\s{2,}", " ", out)
    return out.strip()


async def synth_beat_edge(
    sem: asyncio.Semaphore,
    idx: int,
    beat: dict,
    voice: str,
    rate: str,
    pitch: str | None,
    mp3_path: Path,
) -> dict:
    tts_text = normalize_tts_terms(beat.get("tts") or beat.get("caption") or "")
    beat_rate = beat.get("rate") or rate
    beat_pitch = beat.get("pitch") or pitch
    async with sem:
        last_err: Exception | None = None
        for attempt in range(3):
            try:
                kwargs: dict[str, object] = {
                    "voice": voice,
                    "rate": beat_rate,
                    "boundary": "WordBoundary",
                }
                if beat_pitch:
                    kwargs["pitch"] = beat_pitch
                comm = edge_tts.Communicate(tts_text, **kwargs)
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
            except Exception as exc:
                last_err = exc
                await asyncio.sleep(0.8 * (attempt + 1))
        raise RuntimeError(f"edge-tts failed on beat {idx} ({tts_text[:40]}): {last_err}") from last_err


async def synth_beat_elevenlabs(
    sem: asyncio.Semaphore,
    idx: int,
    beat: dict,
    api_key: str,
    voice_id: str,
    model_id: str,
    voice_settings: dict,
    mp3_path: Path,
) -> dict:
    tts_text = normalize_tts_terms(beat.get("tts") or beat.get("caption") or "")
    cache_key = hashlib.sha256(
        json.dumps(
            {
                "v": 2,
                "provider": "elevenlabs",
                "voice_id": voice_id,
                "model_id": model_id,
                "voice_settings": voice_settings,
                "tts_text": tts_text,
            },
            sort_keys=True,
            ensure_ascii=False,
        ).encode("utf-8")
    ).hexdigest()
    meta_path = mp3_path.with_suffix(".meta.json")
    if mp3_path.exists() and meta_path.exists():
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
            if meta.get("hash") == cache_key and isinstance(meta.get("events"), list):
                return {"idx": idx, "mp3": mp3_path, "events": meta["events"], "cached": True}
        except (OSError, json.JSONDecodeError):
            pass

    async with sem:
        audio_bytes, events = await asyncio.to_thread(
            _elevenlabs_tts_request,
            api_key,
            voice_id,
            model_id,
            tts_text,
            voice_settings,
        )
        mp3_path.write_bytes(audio_bytes)
        meta_path.write_text(
            json.dumps({"hash": cache_key, "tts": tts_text, "events": events}, ensure_ascii=False),
            encoding="utf-8",
        )
        return {"idx": idx, "mp3": mp3_path, "events": events, "cached": False}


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

    def _token_weight(tok: str) -> float:
        # Match spoken syllable length when numerals (25,526 / 92.47 / 13.07) expand to English words in TTS
        if re.search(r"\d{2},\d{3}", tok) or re.search(r"\b\d{5}\b", tok):
            return 22.0
        if re.search(r"\d,\d{3}", tok) or re.search(r"\b\d{4}\b", tok):
            return 17.0
        if re.search(r"\d+\.\d+", tok):
            return 15.0
        if re.search(r"\d{2}", tok):
            return 9.0
        return max(1.5, float(len(re.sub(r"[^\w\u0900-\u097F]", "", tok))))

    weights = [_token_weight(t) for t in tokens]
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
    # Split cleanly at beat boundaries first so beat N text never bleeds into beat N+1
    groups: list[list[dict]] = []
    cur: list[dict] = []
    for w in words:
        is_end = bool(w.pop("beatEnd", False))
        cur.append(w)
        if is_end:
            groups.append(cur)
            cur = []
    if cur:
        groups.append(cur)

    for grp in groups:
        # Balanced chunking inside each beat so 5-word beats become [3, 2] instead of [4, 1]
        i = 0
        while i < len(grp):
            rem = len(grp) - i
            take = max_words
            if rem <= max_words:
                take = rem
            elif rem == max_words + 1 and max_words >= 3:
                take = max_words - 1
            sub = grp[i : i + take]
            chunks.append(
                {
                    "text": " ".join(x["text"] for x in sub),
                    "start": round(sub[0]["start"], 4),
                    "end": round(sub[-1]["end"] + 0.06, 4),
                }
            )
            i += take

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
    parser.add_argument("--project", default=None, help="Project slug inside projects root")
    parser.add_argument(
        "--project-dir",
        default=None,
        help="Optional explicit project directory path (e.g. darkdoc/projects/ep01-sebi-ipo-reality)",
    )
    parser.add_argument(
        "--provider",
        choices=["auto", "elevenlabs", "edge"],
        default=None,
        help="TTS provider: auto (default: elevenlabs if .env credentials exist, else edge)",
    )
    parser.add_argument("--voice", default=None, help="Override edge-tts voice (default hi-IN-MadhurNeural)")
    parser.add_argument("--voice-id", default=None, help="Override ElevenLabs voice ID")
    parser.add_argument("--model-id", default=None, help="Override ElevenLabs model ID (default eleven_multilingual_v2)")
    parser.add_argument("--rate", default=None, help="Override edge-tts speaking rate (default +3%% ~135-145 WPM)")
    parser.add_argument("--pitch", default=None, help="Optional edge-tts pitch override (e.g. +2Hz or -4Hz)")
    parser.add_argument(
        "--max-duration",
        type=float,
        default=None,
        help="Optional hard duration cap in seconds (warns above 1.05x to preserve unhurried clarity)",
    )
    parser.add_argument(
        "--list-elevenlabs-voices",
        action="store_true",
        help="List ElevenLabs voices available to ELEVENLABS_API_KEY and exit",
    )
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[4]
    load_dotenv(repo_root / ".env")

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if args.list_elevenlabs_voices:
        if not api_key:
            raise RuntimeError(
                "ELEVENLABS_API_KEY is not set. Add it to .env (see .env.example) before listing voices."
            )
        list_elevenlabs_voices(api_key)
        return

    if not args.project and not args.project_dir:
        parser.error("--project (or --project-dir) is required unless --list-elevenlabs-voices is specified.")

    if args.project_dir:
        raw_dir = Path(args.project_dir)
        proj_dir = raw_dir if raw_dir.is_absolute() else (repo_root / raw_dir)
        if not args.project:
            args.project = proj_dir.name
    else:
        proj_dir = repo_root / "whiteboard" / "projects" / args.project
    script_path = proj_dir / "script.json"
    config_path = proj_dir / "config.json"

    if not script_path.exists():
        raise FileNotFoundError(f"Missing {script_path}")

    script_data = json.loads(script_path.read_text(encoding="utf-8"))
    cfg = json.loads(config_path.read_text(encoding="utf-8")) if config_path.exists() else {}

    raw_provider = (
        args.provider
        or script_data.get("ttsProvider")
        or cfg.get("ttsProvider")
        or os.environ.get("TTS_PROVIDER")
        or "auto"
    ).strip().lower()
    if raw_provider not in ("auto", "elevenlabs", "edge"):
        raise ValueError(f"Invalid ttsProvider '{raw_provider}'. Use auto, elevenlabs, or edge.")

    voice = args.voice or script_data.get("voice") or cfg.get("voice") or "hi-IN-MadhurNeural"
    rate = args.rate or script_data.get("rate") or cfg.get("rate") or "+3%"
    pitch = args.pitch or script_data.get("pitch") or cfg.get("pitch") or None
    voice_id = (
        args.voice_id
        or script_data.get("elevenlabsVoiceId")
        or cfg.get("elevenlabsVoiceId")
        or os.environ.get("ELEVENLABS_VOICE_ID")
        or ""
    ).strip()
    model_id = (
        args.model_id
        or script_data.get("elevenlabsModelId")
        or cfg.get("elevenlabsModelId")
        or os.environ.get("ELEVENLABS_MODEL_ID")
        or "eleven_multilingual_v2"
    ).strip()

    if raw_provider == "auto":
        provider = "elevenlabs" if (api_key and voice_id) else "edge"
    else:
        provider = raw_provider

    if provider == "elevenlabs":
        if not api_key:
            raise RuntimeError(
                "ElevenLabs provider requested, but ELEVENLABS_API_KEY is not set. "
                "Add it to .env (see .env.example) or pass --provider edge."
            )
        if not voice_id:
            raise RuntimeError(
                "ElevenLabs provider requested, but no voice ID is set. "
                "Set ELEVENLABS_VOICE_ID in .env (run --list-elevenlabs-voices to browse) or pass --voice-id."
            )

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

    if provider == "elevenlabs":
        sem = asyncio.Semaphore(1)
        tasks = [
            synth_beat_elevenlabs(
                sem,
                idx,
                b,
                api_key,
                voice_id,
                model_id,
                resolve_elevenlabs_settings(
                    model_id,
                    cfg.get("voiceSettings"),
                    script_data.get("voiceSettings"),
                    b.get("voiceSettings"),
                ),
                beats_dir / f"{idx:02d}_{b['id']}.mp3",
            )
            for idx, b in enumerate(beats_in)
        ]
    else:
        sem = asyncio.Semaphore(2)
        tasks = [
            synth_beat_edge(
                sem,
                idx,
                b,
                voice,
                rate,
                pitch,
                beats_dir / f"{idx:02d}_{b['id']}.mp3",
            )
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

            # Trim dead leading & trailing silence while preserving natural attack/decay
            if res["events"]:
                orig_first = max(0.0, res["events"][0]["start"])
                orig_last = max(orig_first + 0.15, res["events"][-1]["end"])
                trim_start = max(0.0, orig_first - 0.035) if orig_first > 0.055 else 0.0
                start_frame = int(round(trim_start * SAMPLE_RATE))
                actual_trim_start = start_frame / float(SAMPLE_RATE)
                trim_end = min(raw_dur, max(actual_trim_start + 0.30, orig_last + 0.22))
                end_frame = max(start_frame + 1, int(round(trim_end * SAMPLE_RATE)))
                shifted_events = [
                    {
                        "text": e["text"],
                        "start": max(0.0, e["start"] - actual_trim_start),
                        "end": max(max(0.0, e["start"] - actual_trim_start) + 0.04, e["end"] - actual_trim_start),
                    }
                    for e in res["events"]
                ]
            else:
                start_frame = 0
                end_frame = max(1, int(round(raw_dur * SAMPLE_RATE)))
                shifted_events = []

            with wave.open(str(wav_path), "rb") as bw:
                total_bw_frames = bw.getnframes()
                clamped_start = min(start_frame, max(0, total_bw_frames - 1))
                clamped_end = min(end_frame, total_bw_frames)
                bw.setpos(clamped_start)
                pcm_bytes = bw.readframes(max(1, clamped_end - clamped_start))
            pcm_arr = array("h")
            pcm_arr.frombytes(pcm_bytes)
            fade_n = min(480, len(pcm_arr) // 6)
            if fade_n > 0:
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
                shifted_events,
                cursor,
                speech_end,
            )
            if beat_words:
                beat_words[-1]["beatEnd"] = True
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

    # Add tail room for natural closing decay / visual hold
    tail_sec = max(0.35, float(script_data.get("tailSilence", cfg.get("tailSilence", 0.35))))
    tail_frames = int(round(tail_sec * SAMPLE_RATE))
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
    active_voice = voice_id if provider == "elevenlabs" else voice
    timings: dict[str, object] = {
        "slug": args.project,
        "provider": provider,
        "voice": active_voice,
        "rate": rate,
        "duration": total_duration,
        "wordCount": len(all_words),
        "words": all_words,
        "captions": captions,
        "beats": beat_records,
    }
    if provider == "elevenlabs":
        timings["model"] = model_id
    elif pitch:
        timings["pitch"] = pitch
    timings_path = audio_dir / "timings.json"
    timings_path.write_text(json.dumps(timings, ensure_ascii=False, indent=2), encoding="utf-8")

    label = f"elevenlabs/{model_id} ({active_voice})" if provider == "elevenlabs" else f"edge/{active_voice}"
    print(
        f"Generated {len(beat_records)} beats ({total_duration:.2f}s, {len(all_words)} words, "
        f"{len(captions)} captions) via {label} -> {timings_path}"
    )


if __name__ == "__main__":
    asyncio.run(main_async())
