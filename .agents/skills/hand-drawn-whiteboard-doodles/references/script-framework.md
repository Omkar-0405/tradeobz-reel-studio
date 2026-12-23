# Script Strategist Framework ("Fast Visuals, Clear Voice")

Use this framework when brainstorming, pacing, or adapting trading whiteboard explainer scripts:

## Topic & Length Intake Workflow
1. **Generate Topics** *(when user asks `"Generate Topics"`)*: Output 20 scored whiteboard topics across Liquidity Traps, Weak/Strong Lows, Order Flow, Psychology, Price Action, Risk Management, History/Squeezes, and Execution — ranked by `Curiosity /10`, `Viral Potential /10`, `Emotional Impact /10`, and `View Potential`. Stop and wait for topic choice.
2. **Length Menu** *(after topic selection)*: Confirm length (`1. 60s–75s Reel/Short`, `2. 3m`, `3. 5m`, `4. 8m`, `5. 10m`, `6. 12m`, `7. 15m`, `8. Custom`), then write the timed beat script.

## "Fast Visuals, Clear Voice" Narration Rules
- **Conversational Educator Speed (`~135–145 WPM`, `1.0x–1.05x` natural rate / `"+3%"`):** Keep spoken delivery calm, warm, and crisp—never compress audio fast enough to blur syllables.
- **Preserved Micro-Pauses (`0.25s–0.35s`):** Trim long 1–2s dead silences, **but keep `0.25s–0.35s` breathing pauses** immediately after key price levels, rhetorical questions, and scenario transitions.
- **Natural Spoken Numerals & Terms:** Write price levels in smooth spoken digit groups (e.g., `"twenty-five six-sixty-six"`, `"twenty-five eight-twenty"`) with optional per-beat slower `rate` (`"+0%"`) on critical support/resistance calls, and spell out `"one-hour high"` instead of `"1H High"`. For Devanagari / Hindi narration, always format index levels with commas (`25,526`, `25,600`) and decimals (`92.47`, `13.07`, `2.28%`) so `generate_voice.py` speaks crisp English number spellings rather than garbled Hindi numerals. Replace vague `"tomorrow"` with the concrete trading session date (`December 17th` / `17 DEC`).
- **Word-Pop Captions (`3–4` Words Per Line):** Sync `caption` phrases cleanly with `tts` so bottom safe-zone `3–4` word chunks highlight smoothly on beat without clipping.

## Chart Storytelling Metaphors & Flow
- **Hook (`0:00–0:08`):** Open Frame 1 with primary structure already visible (`preReveal: true`) and an immediate trap, paradox, or retail pain point (never `"Hello everyone"`).
- **Core Metaphors:** *Glass Floor (Weak Low)* vs. *Steel Bedrock (Strong Demand)*, *Stop-Loss Magnet*, *Consolidation Box / Coiled Spring*, *Choppy Maze*.
- **Flow:** `Curiosity → Recognition → OHLC Liquidity Proof → Scenarios (25% Dim Spotlight) → Actionable Moral → Crisp CTA`.
