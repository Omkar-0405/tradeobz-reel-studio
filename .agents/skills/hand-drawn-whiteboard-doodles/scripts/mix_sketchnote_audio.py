"""Mix synthesized sketchnote marker/paper SFX with Hinglish voiceover at -14 LUFS.

Usage:
  python mix_sketchnote_audio.py --project <slug>
"""

from __future__ import annotations

import argparse
import json
import math
import random
import shutil
import struct
import subprocess
import wave
from array import array
from pathlib import Path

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


def mix_add(buf: list[float], start_sec: float, samples: list[float], gain: float = 1.0) -> None:
    start_idx = int(round(start_sec * SAMPLE_RATE))
    n = len(buf)
    for i, val in enumerate(samples):
        idx = start_idx + i
        if 0 <= idx < n:
            buf[idx] += val * gain


def gen_marker_scratch(rng: random.Random, dur: float = 0.24, center_hz: float = 1400.0) -> list[float]:
    count = int(round(dur * SAMPLE_RATE))
    out: list[float] = []
    lp1 = 0.0
    lp2 = 0.0
    alpha = min(0.85, (2 * math.pi * center_hz) / SAMPLE_RATE)
    for i in range(count):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * (i / max(1, count - 1))) ** 1.4
        # Crisp dry marker micro-grit pulse
        grain = 0.65 + 0.35 * math.sin(2 * math.pi * 38.0 * t)
        white = rng.uniform(-1.0, 1.0)
        lp1 += alpha * (white - lp1)
        hp = white - lp1
        lp2 += 0.22 * (hp - lp2)
        out.append(lp2 * env * grain)
    return out


def gen_swipe_whoosh(rng: random.Random, dur: float = 0.30) -> list[float]:
    count = int(round(dur * SAMPLE_RATE))
    out: list[float] = []
    lp = 0.0
    for i in range(count):
        u = i / max(1, count - 1)
        env = math.sin(math.pi * u) ** 1.6
        cutoff = 0.04 + 0.14 * math.sin(math.pi * u)
        lp += cutoff * (rng.uniform(-1.0, 1.0) - lp)
        out.append(lp * env * 1.4)
    return out


def gen_pop(freq: float = 520.0, dur: float = 0.11) -> list[float]:
    count = int(round(dur * SAMPLE_RATE))
    out: list[float] = []
    for i in range(count):
        t = i / SAMPLE_RATE
        u = i / max(1, count - 1)
        f = freq * (1.0 + 0.35 * (1.0 - u))
        env = math.exp(-t * 28.0) * math.sin(math.pi * min(1.0, u * 4.0))
        out.append(math.sin(2 * math.pi * f * t) * env)
    return out


def gen_chime(freq: float = 880.0, dur: float = 0.42) -> list[float]:
    count = int(round(dur * SAMPLE_RATE))
    out: list[float] = []
    for i in range(count):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 7.5) * min(1.0, t / 0.015)
        sig = 0.7 * math.sin(2 * math.pi * freq * t) + 0.3 * math.sin(2 * math.pi * (freq * 1.5) * t)
        out.append(sig * env)
    return out


def gen_wood_tap(dur: float = 0.09) -> list[float]:
    count = int(round(dur * SAMPLE_RATE))
    out: list[float] = []
    for i in range(count):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 48.0) * min(1.0, t / 0.003)
        sig = 0.72 * math.sin(2 * math.pi * 290.0 * t) + 0.28 * math.sin(2 * math.pi * 760.0 * t)
        out.append(sig * env)
    return out


def gen_pluck(freq: float = 440.0, dur: float = 0.36) -> list[float]:
    count = int(round(dur * SAMPLE_RATE))
    out: list[float] = []
    for i in range(count):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 9.5) * min(1.0, t / 0.008)
        sig = (
            0.62 * math.sin(2 * math.pi * freq * t)
            + 0.26 * math.sin(2 * math.pi * freq * 2.0 * t)
            + 0.12 * math.sin(2 * math.pi * freq * 3.0 * t)
        )
        out.append(sig * env)
    return out


def build_sfx_bed(
    timings: dict,
    out_wav: Path,
    contact_intervals: list[dict] | None = None,
    strict_contact: bool = False,
    bg_bed: bool = False,
) -> None:
    dur = float(timings["duration"])
    total_samples = int(round(dur * SAMPLE_RATE))
    buf = [0.0] * total_samples
    rng = random.Random(20261216)

    # Optional subtle ~ -22dB lo-fi / tension bed when configured
    if bg_bed:
        chords = [
            (146.83, 220.00, 261.63, 329.63),
            (116.54, 174.61, 220.00, 293.66),
            (130.81, 196.00, 246.94, 329.63),
            (110.00, 164.81, 220.00, 277.18),
        ]
        bar_len = 2.1428
        beat_len = bar_len * 0.25
        for i in range(total_samples):
            t = i / SAMPLE_RATE
            fade_in = min(1.0, t / 0.6)
            fade_out = min(1.0, max(0.0, (dur - t) / 0.85))
            freqs = chords[int(t / bar_len) % len(chords)]
            pad = sum((0.34 if k == 0 else 0.20) * math.sin(2 * math.pi * f * t) for k, f in enumerate(freqs))
            bp = t % beat_len
            pulse = 0.26 * math.exp(-bp * 24.0) * math.sin(2 * math.pi * 92.0 * bp)
            buf[i] = (0.019 * pad + 0.021 * pulse) * fade_in * fade_out
    elif not strict_contact:
        lp = 0.0
        for i in range(total_samples):
            lp += 0.03 * (rng.uniform(-1.0, 1.0) - lp)
            buf[i] = lp * 0.008

    if contact_intervals:
        # Place subtle ~50% reduced felt-tip friction STRICTLY inside [start, end] active pen strokes
        for iv_idx, iv in enumerate(contact_intervals):
            s = max(0.0, float(iv["start"]))
            e = min(dur, float(iv["end"]))
            span = e - s
            if span < 0.08:
                continue
            cursor = s + 0.02
            sub_idx = 0
            while cursor + 0.09 < e - 0.02:
                stroke_dur = min(0.20, max(0.08, (e - 0.02) - cursor))
                center_hz = 1350.0 + ((iv_idx + sub_idx) % 4) * 140.0
                mix_add(buf, cursor, gen_marker_scratch(rng, stroke_dur, center_hz), 0.065)
                cursor += stroke_dur + 0.16
                sub_idx += 1

        # Optional sparse wooden/plucked semantic accents cleanly ducked under narration
        for beat in timings.get("beats", []):
            start = float(beat["start"])
            sfx_kind = beat.get("cue", {}).get("sfx", "none")
            if sfx_kind == "breakout":
                mix_add(buf, start + 0.03, gen_pluck(587.33, 0.32), 0.12)
            elif sfx_kind == "trap":
                mix_add(buf, start + 0.03, gen_pluck(261.63, 0.24), 0.11)
            elif sfx_kind in ("highlight", "tap"):
                mix_add(buf, start + 0.02, gen_wood_tap(0.09), 0.10)
    else:
        beats = timings.get("beats", [])
        for idx, beat in enumerate(beats):
            start = float(beat["start"])
            cue = beat.get("cue", {})
            sfx_kind = cue.get("sfx", "draw")

            if idx == 0:
                mix_add(buf, start + 0.04, gen_swipe_whoosh(rng, 0.28), 0.18)
            elif sfx_kind == "highlight":
                mix_add(buf, start + 0.02, gen_swipe_whoosh(rng, 0.32), 0.24)
            elif sfx_kind == "trap":
                mix_add(buf, start + 0.03, gen_pop(310.0, 0.16), 0.20)
            elif sfx_kind == "breakout":
                mix_add(buf, start + 0.03, gen_chime(880.0, 0.44), 0.16)
            else:
                mix_add(buf, start + 0.02, gen_pop(540.0, 0.09), 0.11)

            b_dur = float(beat["duration"])
            stroke_steps = min(3, max(1, int(b_dur // 1.4)))
            for s_idx in range(stroke_steps):
                st = start + 0.18 + s_idx * (b_dur / (stroke_steps + 0.3))
                mix_add(buf, st, gen_marker_scratch(rng, 0.22, 1300.0 + s_idx * 180.0), 0.17)

    # Convert to int16 PCM cleanly
    pcm = array("h", [max(-32767, min(32767, int(v * 32767))) for v in buf])
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project", required=True, help="Project slug inside whiteboard/projects/")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[4]
    proj_dir = repo_root / "whiteboard" / "projects" / args.project
    audio_dir = proj_dir / "audio"
    timings_path = audio_dir / "timings.json"
    narration_wav = audio_dir / "narration_raw.wav"
    config_path = proj_dir / "config.json"
    contact_path = audio_dir / "contact_intervals.json"

    if not timings_path.exists() or not narration_wav.exists():
        raise FileNotFoundError(f"Missing timings.json or narration_raw.wav inside {audio_dir}")

    timings = json.loads(timings_path.read_text(encoding="utf-8"))
    cfg = json.loads(config_path.read_text(encoding="utf-8")) if config_path.exists() else {}
    contact_intervals = (
        json.loads(contact_path.read_text(encoding="utf-8"))
        if contact_path.exists()
        else timings.get("contactIntervals")
    )
    strict_contact = bool(cfg.get("strictContact", True))
    bg_bed = bool(cfg.get("bgBed", True))

    bed_wav = audio_dir / "bed_sfx.wav"
    master_wav = audio_dir / "master.wav"
    master_m4a = audio_dir / "master.m4a"

    build_sfx_bed(
        timings,
        bed_wav,
        contact_intervals=contact_intervals,
        strict_contact=strict_contact,
        bg_bed=bg_bed,
    )
    ffmpeg_exe = find_ffmpeg()

    filter_graph = (
        "[0:a]aresample=48000,volume=1.0[v];"
        "[1:a]aresample=48000,volume=0.68[s];"
        "[v][s]amix=inputs=2:duration=first:normalize=0,"
        "loudnorm=I=-14:TP=-1.5:LRA=7:print_format=summary[out]"
    )
    cmd_wav = [
        ffmpeg_exe,
        "-y",
        "-i",
        str(narration_wav),
        "-i",
        str(bed_wav),
        "-filter_complex",
        filter_graph,
        "-map",
        "[out]",
        "-ar",
        str(SAMPLE_RATE),
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        str(master_wav),
    ]
    res = subprocess.run(cmd_wav, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    stderr_txt = res.stderr.decode(errors="ignore")
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg audio mix failed:\n{stderr_txt}")

    cmd_m4a = [
        ffmpeg_exe,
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
    ]
    res2 = subprocess.run(cmd_m4a, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    if res2.returncode != 0:
        raise RuntimeError(f"FFmpeg AAC encode failed:\n{res2.stderr.decode(errors='ignore')}")

    for line in stderr_txt.splitlines():
        if any(k in line for k in ("Input Integrated", "Output Integrated", "Output True Peak")):
            print(line.strip())
    print(f"Master audio normalized -> {master_m4a}")


if __name__ == "__main__":
    main()
