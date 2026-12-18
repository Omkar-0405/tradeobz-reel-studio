# tradeobz-reel-studio

Modular multi-style short-form video & reel engine. Turns structured scripts into `9:16`, `16:9`, and `1:1` reels and cover images across extensible visual styles (currently **Pure-2D Hand-Drawn Whiteboard Doodles & OHLC Candlestick Charts** plus **Three.js WebGL**), with word-synced neural TTS, anchor-locked camera direction, automated Playwright determinism QA, and fast WebCodecs H.264/FFmpeg export.

## Core Capabilities

- **Pure-2D Whiteboard & Candlestick Studio (`whiteboard/`):**
  - `CandlestickEngine`: Hand-drawn X/Y coordinate mapper (`priceToY`, `indexToX`), OHLC candlesticks, viewport-pinned Y-axis scale numerals & highlighted semantic price pills, and `25%` progressive scenario spotlighting.
  - `WhiteboardStage`: Deterministic layer scheduler (`2x` `easeOutQuart` write-on strokes) and anchor-locked single-element camera director (`sampleCameraDirector`) with `0.35s–0.55s` easing, `<= 2%` hold drift, and `1.0x` overview pulls.
  - `Stickman2D`: Expressive 2D felt-tip narrator rig with `timings.json` phoneme lip-sync (`closed`, `smile`, `open_AE`, `round_O`, `alert_open`), blinks, noodle-ink limbs, and 4 beat-synced poses (`EXPLAINING`, `THINKING`, `WARNING`, `ASKING_VIEWER`).
  - `BrandWatermark` & Mobile Safe Zones: Top-left `multiply` header bug, center watermark, closing CTA stamp, and bottom-24% / right-12% social UI safe guards.
- **Audio & Word-Boundary Sync (`.agents/skills/hand-drawn-whiteboard-doodles/scripts/`):**
  - `generate_voice.py`: Zero-dependency **ElevenLabs** REST integration (`/with-timestamps`, auto-selected from `.env`) plus **edge-tts** fallback (`hi-IN-MadhurNeural` default / optional regional voices), producing word-level timestamps (`audio/timings.json`).
  - `mix_sketchnote_audio.py`: Mixes active-contact marker SFX (`audio/contact_intervals.json`) and backing bed normalized with FFmpeg.
- **Automated Visual QA & Fast H.264 Export (`whiteboard/scripts/`):**
  - `qa_video.mjs`: Playwright headless Chrome audit checking every beat + cover preview, Stickman/caption overlaps, browser errors, and forward/reverse seek determinism.
  - `render_video.mjs`: Multi-worker WebCodecs H.264 encoder muxed cleanly with FFmpeg (`output/<slug>.mp4` + `output/<slug>_cover.png`).
- **3D WebGL Hybrid & Cinematic Skills (`src/`, `.agents/skills/`):**
  - Extensible architecture supporting Three.js 3D scenes (`src/scene/`, `src/timeline/DirectorTimeline.js`), `shot-director`, `still-to-film`, `rea-video`, `watch`, and `webapp-testing` workflows.

## Quick Start

### 1. Install Dependencies
```powershell
npm install
uv sync
```
Ensure **FFmpeg** and **Google Chrome / Playwright Chromium** are installed on the machine.

### 2. Optional: Configure ElevenLabs TTS
Copy `.env.example` to `.env` (gitignored) and add your `ELEVENLABS_API_KEY`. Browse available voices without exposing secrets:
```powershell
.\.venv\Scripts\python.exe .\.agents\skills\hand-drawn-whiteboard-doodles\scripts\generate_voice.py --list-elevenlabs-voices
```
Set `ELEVENLABS_VOICE_ID` in `.env` and `generate_voice.py` will automatically use ElevenLabs (`--provider auto`, default); override anytime with `--provider edge` or `--provider elevenlabs`.

### 3. Scaffold & Generate a Whiteboard Reel
```powershell
node whiteboard/scripts/create_project.mjs --slug my-reel --aspect 9:16 --title "NIFTY 50" --subtitle "KEY LEVELS"
.\.venv\Scripts\python.exe .\.agents\skills\hand-drawn-whiteboard-doodles\scripts\generate_voice.py --project my-reel
npx vite build --config whiteboard/vite.config.js
node whiteboard/scripts/qa_video.mjs --project my-reel
.\.venv\Scripts\python.exe .\.agents\skills\hand-drawn-whiteboard-doodles\scripts\mix_sketchnote_audio.py --project my-reel
node whiteboard/scripts/render_video.mjs --project my-reel
```

Rendered outputs are written to `output/<slug>.mp4` and `output/<slug>_cover.png`.
