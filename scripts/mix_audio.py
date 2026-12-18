"""Mix Edge-TTS narration with strict stroke-synced marker SFX (-50% gain),
subtle UI/level pings, and -22dB tension/lo-fi background bed, normalized to -14 LUFS.
"""

from __future__ import annotations

import json
import math
import pathlib
import random
import shutil
import struct
import subprocess
import wave

SAMPLE_RATE = 48_000


def find_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    winget_root = pathlib.Path.home() / "AppData/Local/Microsoft/WinGet/Packages"
    for exe in winget_root.glob("Gyan.FFmpeg*/**/ffmpeg.exe"):
        return str(exe)
    raise FileNotFoundError("ffmpeg executable not found")


def synth_level_cue(kind: str, rng: random.Random) -> list[float]:
    """Subtle clean UI / level-trigger micro-SFX."""
    if kind == "ping_warn":
        n = int(0.18 * SAMPLE_RATE)
        return [
            0.095 * math.exp(-t * 16.0) * (0.7 * math.sin(2 * math.pi * 659.25 * t) + 0.3 * math.sin(2 * math.pi * 987.77 * t))
            for i in range(n)
            for t in [i / SAMPLE_RATE]
        ]
    if kind == "ping_alert":
        n = int(0.24 * SAMPLE_RATE)
        return [
            0.10 * math.exp(-t * 13.0) * (0.65 * math.sin(2 * math.pi * 880.0 * t) + 0.35 * math.sin(2 * math.pi * 1318.5 * t))
            for i in range(n)
            for t in [i / SAMPLE_RATE]
        ]
    if kind in ("ping_bull", "ping_cta"):
        n = int(0.32 * SAMPLE_RATE)
        return [
            0.095 * math.exp(-t * 10.5) * (0.72 * math.sin(2 * math.pi * 1046.5 * t) + 0.28 * math.sin(2 * math.pi * 1567.98 * t))
            for i in range(n)
            for t in [i / SAMPLE_RATE]
        ]
    if kind == "thud":
        n = int(0.16 * SAMPLE_RATE)
        return [
            0.14 * math.exp(-t * 22.0) * math.sin(2 * math.pi * (120.0 - 65.0 * (t / 0.16)) * t)
            for i in range(n)
            for t in [i / SAMPLE_RATE]
        ]
    if kind == "boom_bull":
        n = int(0.38 * SAMPLE_RATE)
        out = []
        lp = 0.0
        for i in range(n):
            t = i / SAMPLE_RATE
            sub = math.sin(2 * math.pi * (92.0 - 50.0 * min(1.0, t / 0.30)) * t) * math.exp(-t * 8.5)
            ping = 0.22 * math.exp(-t * 11.0) * math.sin(2 * math.pi * 1174.66 * t)
            lp = 0.88 * lp + 0.12 * rng.uniform(-1.0, 1.0)
            out.append(0.14 * (0.65 * sub + 0.20 * lp * math.exp(-t * 10.0)) + ping)
        return out
    # Crisp soft whoosh (~0.18s)
    dur = 0.18
    n = int(dur * SAMPLE_RATE)
    out = []
    lp = 0.0
    prev = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * (t / dur)) ** 1.5
        lp = 0.74 * lp + 0.26 * rng.uniform(-1.0, 1.0)
        hp = lp - prev
        prev = lp
        out.append(0.085 * env * (0.55 * lp + 0.45 * hp))
    return out


def synth_marker_stroke(dur: float, rng: random.Random) -> list[float]:
    """Subtle dry-erase marker texture synced strictly to one active stroke (~50% reduced gain)."""
    n = max(1, int(round(dur * SAMPLE_RATE)))
    out = []
    lp = 0.0
    prev = 0.0
    fade_s = min(0.04, dur * 0.22)
    for i in range(n):
        t = i / SAMPLE_RATE
        env_in = min(1.0, t / max(0.001, fade_s))
        env_out = min(1.0, max(0.0, (dur - t) / max(0.001, fade_s)))
        env = math.sin(env_in * math.pi * 0.5) * math.sin(env_out * math.pi * 0.5)
        raw = rng.uniform(-1.0, 1.0)
        lp = 0.62 * lp + 0.38 * raw
        bp = lp - 0.88 * prev
        prev = lp
        # Gentle rhythmic squeak wobble + reduced 50% dry-erase gain (0.048 peak)
        mod = 0.82 + 0.18 * math.sin(2 * math.pi * 14.0 * t)
        out.append(0.048 * env * mod * bp)
    return out


def build_bed_and_sfx(beats: list[dict], strokes: list[dict], duration: float, out_wav: pathlib.Path) -> None:
    total_samples = int(math.ceil(duration * SAMPLE_RATE))
    buf_l = [0.0] * total_samples
    buf_r = [0.0] * total_samples
    rng = random.Random(20261217)

    # 1. Low-volume Lo-Fi / Tension background bed calibrated cleanly at ~ -22dB under voiceover
    # (voiceover RMS is ~0.16, -22dB -> ~0.0127 RMS / ~0.025 peak, gentle Dm9 -> Bbmaj7 -> A7 tension loop)
    chords = [
        (146.83, 220.00, 261.63, 329.63), # Dm9
        (116.54, 174.61, 220.00, 293.66), # Bbmaj7
        (130.81, 196.00, 246.94, 329.63), # Cmaj7
        (110.00, 164.81, 220.00, 277.18), # A7sus/E
    ]
    bar_len = 2.1428  # ~112 BPM 4-beat chord cycle
    beat_len = bar_len * 0.25

    for i in range(total_samples):
        t = i / SAMPLE_RATE
        fade_in = min(1.0, t / 0.65)
        fade_out = min(1.0, max(0.0, (duration - t) / 0.90))

        chord_idx = int(t / bar_len) % len(chords)
        freqs = chords[chord_idx]
        pad = 0.0
        for fi, f in enumerate(freqs):
            w = 0.34 if fi == 0 else (0.22 if fi < 3 else 0.14)
            pad += w * math.sin(2 * math.pi * f * t)

        # Subtle lo-fi soft-tick pulse every quarter beat (~112 BPM)
        bp = t % beat_len
        sub_pulse = 0.28 * math.exp(-bp * 24.0) * math.sin(2 * math.pi * 92.0 * bp)
        hat_tick = 0.06 * math.exp(-bp * 55.0) * math.sin(2 * math.pi * 1240.0 * bp)

        bed_val = (0.021 * pad + 0.024 * (sub_pulse + hat_tick)) * fade_in * fade_out
        buf_l[i] = bed_val
        buf_r[i] = bed_val * 0.97

    # 2. Strict stroke-synced Marker Friction SFX (ZERO continuous rubbing between strokes!)
    for idx, st in enumerate(strokes):
        s_t = max(0.0, float(st["start"]))
        e_t = min(duration, float(st["end"]))
        dur = max(0.05, e_t - s_t)
        samples = synth_marker_stroke(dur, rng)
        start_idx = int(s_t * SAMPLE_RATE)
        pan = 0.92 if (idx % 2 == 0) else 1.08
        for j, val in enumerate(samples):
            pos = start_idx + j
            if pos < total_samples:
                buf_l[pos] += val * pan
                buf_r[pos] += val * (2.0 - pan)

    # 3. Beat UI / Level Pings & Tension Cues
    for idx, beat in enumerate(beats):
        samples = synth_level_cue(beat.get("sfx", "ping_bull"), rng)
        start_idx = max(0, int((float(beat["start"]) - (0.0 if idx == 0 else 0.03)) * SAMPLE_RATE))
        pan = 0.95 if (idx % 2 == 0) else 1.05
        for j, val in enumerate(samples):
            pos = start_idx + j
            if pos < total_samples:
                buf_l[pos] += val * pan
                buf_r[pos] += val * (2.0 - pan)

    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for lv, rv in zip(buf_l, buf_r):
            li = max(-32767, min(32767, int(lv * 32767)))
            ri = max(-32767, min(32767, int(rv * 32767)))
            frames.extend(struct.pack("<hh", li, ri))
        wf.writeframes(bytes(frames))


def mix_and_normalize() -> None:
    audio_dir = pathlib.Path("audio")
    timings = json.loads((audio_dir / "timings.json").read_text(encoding="utf-8"))
    strokes_path = audio_dir / "stroke_intervals.json"
    strokes = json.loads(strokes_path.read_text(encoding="utf-8")) if strokes_path.exists() else []
    duration = float(timings["duration"])

    narration_wav = audio_dir / "narration_raw.wav"
    if not narration_wav.exists():
        narration_wav = audio_dir / "narration_raw.mp3"

    bed_wav = audio_dir / "bed_sfx.wav"
    master_wav = audio_dir / "master.wav"
    master_m4a = audio_dir / "master.m4a"

    build_bed_and_sfx(timings["beats"], strokes, duration, bed_wav)

    ffmpeg = find_ffmpeg()
    filter_graph = (
        f"[0:a]aresample={SAMPLE_RATE},apad=whole_dur={duration:.4f}[vox];"
        f"[1:a]aresample={SAMPLE_RATE}[bed];"
        "[vox][bed]amix=inputs=2:duration=first:normalize=0,"
        "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=summary[out]"
    )
    res = subprocess.run(
        [
            ffmpeg,
            "-y",
            "-i",
            str(narration_wav),
            "-i",
            str(bed_wav),
            "-filter_complex",
            filter_graph,
            "-map",
            "[out]",
            "-c:a",
            "pcm_s16le",
            "-ar",
            str(SAMPLE_RATE),
            str(master_wav),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    for line in res.stderr.splitlines():
        if any(k in line for k in ["Input Integrated", "Output Integrated", "Output True Peak"]):
            print(line)

    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-i",
            str(master_wav),
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-ar",
            str(SAMPLE_RATE),
            str(master_m4a),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    print(f"Mixed {len(strokes)} stroke-synced SFX + -22dB bed -> {master_m4a}")


if __name__ == "__main__":
    mix_and_normalize()
