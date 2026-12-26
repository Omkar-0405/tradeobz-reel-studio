"""Mix dark documentary sub-drone, ticking clock, and impact hits with voiceover at -15 LUFS.

Usage:
  python mix_doc_audio.py --project <slug>
"""

from __future__ import annotations

import argparse
import json
import math
import random
import shutil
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
    hit = shutil.which("ffmpeg")
    if hit:
        return hit
    if WINGET_FFMPEG.exists():
        return str(WINGET_FFMPEG)
    raise FileNotFoundError("ffmpeg not found.")


def mix_add(buf: list[float], start_sec: float, samples: list[float], gain: float = 1.0) -> None:
    start_idx = int(round(start_sec * SAMPLE_RATE))
    n = len(buf)
    for i, val in enumerate(samples):
        idx = start_idx + i
        if 0 <= idx < n:
            buf[idx] += val * gain


def gen_sub_boom(dur: float = 0.72) -> list[float]:
    count = int(round(dur * SAMPLE_RATE))
    out: list[float] = []
    for i in range(count):
        t = i / SAMPLE_RATE
        f = 82.0 * math.exp(-t * 2.2) + 36.0
        env = math.exp(-t * 4.2) * min(1.0, t / 0.012)
        out.append(math.sin(2 * math.pi * f * t) * env)
    return out


def gen_clock_tick(rng: random.Random, accent: bool = False) -> list[float]:
    dur = 0.055
    count = int(round(dur * SAMPLE_RATE))
    out: list[float] = []
    f = 2400.0 if accent else 1750.0
    for i in range(count):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 95.0)
        tone = math.sin(2 * math.pi * f * t) * 0.7 + rng.uniform(-0.18, 0.18)
        out.append(tone * env)
    return out


def gen_riser_whoosh(rng: random.Random, dur: float = 0.36) -> list[float]:
    count = int(round(dur * SAMPLE_RATE))
    out: list[float] = []
    lp = 0.0
    for i in range(count):
        u = i / max(1, count - 1)
        env = math.sin(math.pi * u) ** 1.4
        cutoff = 0.03 + 0.18 * u
        lp += cutoff * (rng.uniform(-1.0, 1.0) - lp)
        out.append(lp * env * 1.25)
    return out


def build_doc_bed(timings: dict, out_wav: Path, cfg: dict) -> None:
    dur = float(timings["duration"])
    total = int(round(dur * SAMPLE_RATE))
    buf = [0.0] * total
    rng = random.Random(20261227)

    # Dark obsidian tension sub-pad (D minor / F / A dark intervals)
    chords = [
        (73.42, 110.00, 146.83),
        (65.41, 98.00, 130.81),
        (58.27, 87.31, 116.54),
        (55.00, 82.41, 110.00),
    ]
    bar_len = 3.2
    for i in range(total):
        t = i / SAMPLE_RATE
        fade_in = min(1.0, t / 0.5)
        fade_out = min(1.0, max(0.0, (dur - t) / 0.8))
        freqs = chords[int(t / bar_len) % len(chords)]
        pad = 0.42 * math.sin(2 * math.pi * freqs[0] * t) + 0.25 * math.sin(2 * math.pi * freqs[1] * t) + 0.15 * math.sin(2 * math.pi * freqs[2] * t)
        pulse = 0.5 + 0.5 * math.sin(2 * math.pi * 0.4 * t)
        buf[i] = pad * (0.018 + 0.008 * pulse) * fade_in * fade_out

    # Quiet ticking pulse every 0.5s when tension enabled
    if cfg.get("tickClock", True):
        t_cur = 0.0
        idx = 0
        while t_cur < dur - 0.5:
            mix_add(buf, t_cur, gen_clock_tick(rng, accent=(idx % 4 == 0)), 0.055 if (idx % 4 == 0) else 0.032)
            t_cur += 0.5
            idx += 1

    # Impact booms & whooshes cleanly locked to beat starts
    for b_idx, beat in enumerate(timings.get("beats", [])):
        st = float(beat["start"])
        sfx = beat.get("cue", {}).get("sfx", "none")
        if b_idx == 0 or sfx == "impact":
            mix_add(buf, max(0.0, st), gen_sub_boom(0.68), 0.16)
        elif sfx in ("reveal", "transition", "whoosh"):
            mix_add(buf, max(0.0, st - 0.08), gen_riser_whoosh(rng, 0.34), 0.14)
        elif sfx == "stamp":
            mix_add(buf, max(0.0, st + 0.05), gen_sub_boom(0.45), 0.18)

    pcm = array("h", [max(-32767, min(32767, int(v * 32767))) for v in buf])
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project", required=True, help="Episode slug inside darkdoc/projects/")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[2]
    proj_dir = repo_root / "darkdoc" / "projects" / args.project
    audio_dir = proj_dir / "audio"
    timings_path = audio_dir / "timings.json"
    narration_wav = audio_dir / "narration_raw.wav"
    config_path = proj_dir / "config.json"

    if not timings_path.exists() or not narration_wav.exists():
        raise FileNotFoundError(f"Missing timings.json or narration_raw.wav inside {audio_dir}")

    timings = json.loads(timings_path.read_text(encoding="utf-8"))
    cfg = json.loads(config_path.read_text(encoding="utf-8")) if config_path.exists() else {}

    bed_wav = audio_dir / "bed_sfx.wav"
    master_wav = audio_dir / "master.wav"
    master_m4a = audio_dir / "master.m4a"

    build_doc_bed(timings, bed_wav, cfg)
    ffmpeg_exe = find_ffmpeg()

    filter_graph = (
        "[0:a]aresample=48000,volume=1.0[v];"
        "[1:a]aresample=48000,volume=0.82[s];"
        "[v][s]amix=inputs=2:duration=first:normalize=0,"
        "loudnorm=I=-15:TP=-1.5:LRA=7:print_format=summary[out]"
    )
    res = subprocess.run(
        [
            ffmpeg_exe, "-y", "-i", str(narration_wav), "-i", str(bed_wav),
            "-filter_complex", filter_graph, "-map", "[out]",
            "-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", str(master_wav),
        ],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False,
    )
    stderr_txt = res.stderr.decode(errors="ignore")
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg audio mix failed:\n{stderr_txt}")

    res2 = subprocess.run(
        [
            ffmpeg_exe, "-y", "-i", str(master_wav),
            "-c:a", "aac", "-b:a", "192k", "-ar", str(SAMPLE_RATE), str(master_m4a),
        ],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False,
    )
    if res2.returncode != 0:
        raise RuntimeError(f"FFmpeg AAC failed:\n{res2.stderr.decode(errors='ignore')}")

    for line in stderr_txt.splitlines():
        if any(k in line for k in ("Input Integrated", "Output Integrated", "Output True Peak")):
            print(line.strip())
    print(f"DarkDoc master audio normalized -> {master_m4a}")


if __name__ == "__main__":
    main()
