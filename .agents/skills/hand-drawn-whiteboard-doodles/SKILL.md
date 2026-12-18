---
name: hand-drawn-whiteboard-doodles
description: >-
  Hand-Drawn Whiteboard Doodles — MinutePhysics & After Skool style pure-2D explainer video and
  cover image production pipeline. Use whenever creating MinutePhysics-style sketchnotes, pure-2D
  hand-drawn whiteboard doodle Shorts/Reels/videos (NO 3D characters or meshes), ink stickman
  explainers with an animated 2D drawing pen & hand, OHLC candlestick chart explainers, multi-board
  panning visual metaphors, or generating caption-free sketchnote cover images across 9:16, 16:9,
  and 1:1 formats.
---

# Hand-Drawn Whiteboard Doodles — Pure 2D Sketchnote & Candlestick Studio

Produce deterministic, fast-rendered **100% pure-2D hand-drawn whiteboard sketchnotes & OHLC candlestick charts** implementing the **"Fast Visuals, Clear Voice"** system: calm, unhurried educator narration (`135–145 WPM`) paired with **snappy `2x` `easeOutQuart` strokes**, **2D hand-and-marker off-screen exits**, **OHLC candlesticks + projected scenarios with `25%` dim spotlighting**, **warm matte archival cream `#F6F2E4` canvas**, **`6px` cream text halos**, **stroke-synced marker SFX + `-22dB` bed (`-14 LUFS`)**, and a **caption-free hero cover image** (`output/<slug>_cover.png`).

Read [references/sketch-grammar.md](./references/sketch-grammar.md) for the locked pure-2D visual & candlestick grammar, [references/script-framework.md](./references/script-framework.md) for conversational pacing & micro-pause rules, and [references/project-schema.md](./references/project-schema.md) for the reusable folder schema.

## Core Rules (Enforced Every Run)

1. **Audio & Narration Pacing ("Fast Visuals, Clear Voice"):**
   - **Calm Conversational Rate (`~135–145 WPM`, `1.0x–1.05x` natural rate / `"+3%"` default):** Supports **ElevenLabs** (`/with-timestamps` via `.env`, auto-selected when `ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_ID` are set; browse voices with `--list-elevenlabs-voices`) or **`edge-tts`** fallback (`hi-IN-MadhurNeural` default; optional `en-US-AndrewNeural`, `--pitch`). Never speed up TTS so words blur together.
   - **Preserve `0.25s–0.35s` Micro-Pauses:** Trim excessive 1–2s dead air, but keep brief `0.25s–0.35s` pauses right after critical support/resistance numbers, rhetorical questions, and scenario transitions.
   - **Clean Number & Term Pronunciation:** Write natural spoken digit phrasing in `tts` (e.g., `"twenty-five six-sixty-six"`), use optional slower per-beat `rate` (`"+0%"` or `"-2%"`) on key levels, and spell out `"one-hour high"` instead of `"1H High"`.
   - **Subtle Sound Mix:** Keep active-contact marker SFX ~50% lower (`strictContact: true`, silent when pen exits), background bed ducked at `-22dB` (`bgBed: true`), and master audio normalized to **`-14 LUFS`**.

2. **Visual Identity, Palette & Typography (Archival Reference-Matched):**
   - **Matte Archival Cream Whiteboard:** `#F6F2E4` base with subtle `#F5F1E3`–`#F7F3E6` paper grain (`SketchPaper`)—never stark `#FFFFFF` and never open Frame 1 blank (`preReveal: true` shows key structure cleanly from `t = 0`).
   - **Ink & Semantic Accents:** `#181818` charcoal felt-tip ink, `#F4B446` brush highlight behind key hook phrases, `#1D5BA6` (Blue) for dip-and-go / intermediate bullish paths, `#C82828` (Red) for traps / sweeps / weak lows, and `#15803D` (Green) for strong demand / breakouts.
   - **Typography & `6px` Cream Halo:** Condensed bold display caps for titles (`84–96px` `"Oswald"` via `drawDisplayTitle`), hand-printed marker labels (`>= 32px` floor enforced via `drawLabel`), and an automatic **`6px` `#F6F2E4` cream halo** behind every label so lines/wicks never slice through text.

3. **Snappy `2x` Hand-Marker & Charismatic 2D Stickman Narrator Rig (`Stickman2D`):**
   - **Strict 2D Flat Line-Art (ZERO 3D Characters/Meshes/Hands):** Pure `Canvas2D` + seeded `roughjs` + flat 2D `DrawingPen` hand grip + expressive `Stickman2D` Narrator Rig (`#181818` variable-weight strokes, oversized round `#F6F2E4` head, subtle scribble shoe shadow, zero 3D shading).
   - **Phoneme Lip-Sync, Blinks & Noodle-Ink Limbs:** Drive **5 mouth shapes** (`closed`, `smile`, `open_AE`, `round_O`, `alert_open`) deterministically from `timings.json` word boundaries (`Stickman2D.sampleSpeechState`), periodic natural blinks (`every 2.5–3.9s`), curved noodle limbs, 4-fingered cartoon hands (`openPalm`, `pointIndex`, `holdMarker`, `chin`, `hip`), subtle idle nod/sway, and `easeOutQuart` pose transitions (`Stickman2D.sampleKeyframes`).
   - **4 Mandatory Narrative Poses (`EXPLAINING`, `THINKING`, `WARNING`, `ASKING_VIEWER`):** Automatically mapped from `script.json` beats (or `pose: "auto"`), anchored in the bottom-left safe area above the bottom-24% caption zone at **`18%–22%` of frame height** (`Stickman2D.getSafeAnchor`) with zero chart/Y-axis overlap.
   - **Fast `2x` `easeOutQuart` Strokes + Instant Exit:** Traces rapidly at `2x` speed via `WhiteboardStage` (`speed: 2.0`), then immediately exits top-right off-screen (`#resolvePenState`) in `0.24s` so text and candles stay unobstructed.

4. **Candlestick Charting with Hand-Drawn X/Y Coordinate Axes (`CandlestickChart`), Spotlight & Safe Zones:**
   - **Full X/Y Axis Coordinate System (`priceToY` & `indexToX`):** Every `CandlestickChart` accepts `candles[]`, `priceRange`, `keyLevels[]`, and `xLabels[]` inside `9:16` safe bounds (`x: 54..940`, `y: 340..1360`), rendering Frame-1 (`preReveal: true`) `3px` hand-inked Y-axis spine (`axisX ~188px` with `54–180px` left price gutter), `3px` X-axis baseline with time/session labels + highlighted `17 DEC →` projection pill, and `12%` opacity horizontal dashed gridlines.
   - **Two-Tier Price Levels & Screen Pinning:** Render `32px` `#181818` base scale numerals (auto-hiding ticks within `±35px` of pills) + rounded hand-drawn spine price pills (`#181818`, `#C82828`, `#15803D`, `#1D5BA6` with `#F6F2E4` text and dashed candle lines). Keep the Y-axis gutter pinned in viewport space via `getPinnedChart` during horizontal camera pans.
   - **OHLC Candlesticks (`2.5px` Outline) & `25%` Progressive Spotlight:** Draw historical candles as hollow `#F6F2E4` bullish / solid `#181818` bearish bodies with exact `priceToY(high)`/`priceToY(low)` wicks, and dim inactive scenarios to **`25%` opacity** (`CandlestickChart.spotlightAlpha`) while explaining the active scenario at **`100%`**.
   - **Structured `chartConfig` Trade-Setup Mode (`CandlestickChart.fromChartConfig`, `paper_sketch`):** When explaining a concrete trade setup (trendline, BOS, liquidity grab, Supply/Demand, FVG, Entry/SL/TP), output a strict `chartConfig` JSON (validated via `node whiteboard/scripts/validate_chart_config.mjs --file <chart.json>`) instead of vague descriptions:
     1. **25–45 Physical OHLC Candles:** Generate realistic `[o, h, l, c]` objects that physically form the narrative (higher highs for uptrend, long upper wick for liquidity grab, large displacement candle creating an FVG, retest pullback, and drop/rally to TP).
     2. **Bind Every Pattern to `triggerCandleIndex`:** Every `trendline`, `bos`, `circle_callout`, and `zone` (`supply`/`demand`/`fvg`) must set `triggerCandleIndex` so strokes (`12–15` frames) and spring zone expansions trigger when price forms them.
     3. **Sequential Numbering:** Prefix all labels (`1. UPTREND`, `2. BOS`, `3. LIQUIDITY GRAB`, `4. SUPPLY / RESISTANCE`, `5. FVG`, `6. ENTRY`, `7. SL`, `8. TP`) so viewers build a step-by-step checklist.
     4. **Risk-to-Reward Box Rule & 5-Layer Z-Order:** Always include `tradeSetup` (`direction`, `entryIndex`, `exitIndex`, `entryPrice`, `slPrice`, `tpPrice`, `labels`) with a `15`-frame Entry pause (`ENTRY` → `SL` → `TP` box) and render strictly bottom-to-top: `L1 Axes (10)` → `L2 Zones & R/R Boxes (20)` → `L3 Structure Lines (30)` → `L4 OHLC Candlesticks (#5ca376 / #c93b2b, 1.5px #1a1a1a outline) (40)` → `L5 Callouts & Labels (50)`, paired with `buildSetupCameraShots()`.
   - **Mobile `9:16` Safe Margins:** Keep the **bottom `24%`** (`y >= height * 0.76`) clear for bold, high-contrast `3–4` word captions (`CaptionsOverlay`, hidden on covers) and keep the **right `12%`** (`x >= width * 0.88`) clear of critical price numbers (`SAFE_ZONES`).
   - **TRADEOBZ Brand Integration (`BrandWatermark` + `whiteboard/assets/`):**
     - **Persistent Top-Left Brand Bug (`0:00` to End):** Compact horizontal `TOB + TRADEOBZ` badge (~`180px` wide) at top-left safe area (`x: 54px, y: 110px`), blended via `multiply` at **`82%` opacity** on `#F6F2E4` (headlines placed cleanly below at `y >= 200px`, zero rectangular box edges).
     - **Subtle Center Anti-Crop Watermark:** `TOB` monogram icon only (~`320px` wide) centered behind the chart canvas at **`4.5%` opacity** (`multiply` blend).
     - **Closing CTA Brand Stamp:** On the final CTA beat + cover PNG, reveal the full stacked **TRADEOBZ** logo (`100%` opacity) in a dedicated clean upper-right spot framed by a quick `2x` hand-drawn marker underline or stamp ring (`brand.createCtaStampItem`).
   - **Deterministic QA Gate:** Every timeline runs deterministically via `setTime(t)` (`Reverse-seek determinism: PASS`, `0` console/WebGL errors), inspected across every beat + cover PNG via `read_file`, then verified on the encoded MP4 with `ffprobe` and `/watch`.

5. **Single-Element Anchor-Locked Camera Director (`WhiteboardStage.sampleCameraDirector`):**
   - **Beat-Level Focus Targets & Smooth Easing (`0.35s–0.55s`):** Support `{ t, boardIndex, focusX, focusY, normalized, zoom, transitionDur, easing, holdDrift }` cleanly driven by `setTime(t)`. Interpolate zoom + pan using `easeOutQuart` / `easeOutCubic` over `0.35s–0.55s` with zero overshoot so single features (weak low, liquidity magnet, strong support, or one scenario arrow) ease into the uncluttered focal sweet spot.
   - **Bounded Hold Drift (`<= 2%`) & `1.0x` Overview Pulls:** Limit post-zoom hold drift strictly to `<= 2%` scale change (`|holdDrift| <= 0.02`), pull back cleanly to `1.0x` overview before broad comparisons or board switches, and pair scenario zooms with `25%` dim spotlighting (`CandlestickChart.spotlightAlpha`).
   - **HUD, Axis & Determinism Protection:** Keep pinned Y-axis price pills clipped inside HUD bounds (`drawPinnedYAxis`), top-left TRADEOBZ bug, bottom `24%` captions, and bloat-free bottom-left `Stickman2D` clear of right `12%` social UI margins, ensuring identical forward & reverse seek outputs.

## Workflow

### Step 1: Intake & Project Scaffold (Wait for Topic/Format Confirmation)
Confirm **Aspect Ratio** (`9:16` default, `16:9`, `1:1`), **Voice** (`auto`: ElevenLabs when `.env` credentials are configured, else `edge-tts` `hi-IN-MadhurNeural` `"+3%"`; force with `--provider elevenlabs|edge`), and **Topic / Custom Script** (substituting the concrete session date in place of `"tomorrow"` when applicable):
```powershell
node whiteboard/scripts/create_project.mjs --slug <slug> --aspect 9:16 --title "<Title>" --max-duration 75
```

### Step 2: Voiceover, Timings & Mixed Audio (`-14 LUFS`)
Author `whiteboard/projects/<slug>/script.json` (`tts`, `caption`, `0.25s–0.35s` `pauseAfter`), synthesize speech + word timings, build + run QA to export `audio/contact_intervals.json`, and mix contact-synced SFX + `-22dB` bed:
```powershell
.\.venv\Scripts\python.exe .\.agents\skills\hand-drawn-whiteboard-doodles\scripts\generate_voice.py --project <slug>
# Optional: --list-elevenlabs-voices | --provider elevenlabs | --provider edge --voice-id <id> --model-id eleven_multilingual_v2
npx vite build --config whiteboard/vite.config.js
node whiteboard/scripts/qa_video.mjs --project <slug>
.\.venv\Scripts\python.exe .\.agents\skills\hand-drawn-whiteboard-doodles\scripts\mix_sketchnote_audio.py --project <slug>
```

### Step 3: Candlestick & Panoramic 2D Scene (`scene.js`)
Compose `whiteboard/projects/<slug>/scene.js` using `CandlestickEngine`, `WhiteboardStage.sampleCameraDirector` (beat-level single-element zoom-ins with `0.35s–0.55s` `easeOutQuart`/`easeOutCubic` + `<= 2%` hold drift + `1.0x` overview pulls), `drawDisplayTitle`, `drawLabel` (`>= 32px`, `6px` cream halo), `PALETTE`, `SAFE_ZONES`, `preReveal: true` on Frame 1 structure, and `CandlestickEngine.spotlightAlpha` (`0.25` dim). Set `getCoverCamera` / `getCoverStickman` so `renderCover()` captures cleanly without captions.

### Step 4: QA Inspection & Fast WebCodecs Render
```powershell
npx vite build --config whiteboard/vite.config.js
node whiteboard/scripts/qa_video.mjs --project <slug>
node whiteboard/scripts/render_video.mjs --project <slug>
```
Inspect extracted `/watch` MP4 frames and `output/<slug>_cover.png`, verify `ffprobe`, remove temporary scratch dirs, and reveal `output/<slug>.mp4` in File Explorer.
