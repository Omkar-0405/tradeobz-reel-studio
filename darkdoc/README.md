# DarkDoc — Standalone Dark Documentary & 2.5D Motion Graphics Studio

Parallel to `whiteboard/`, built for high-reach, sponsor-ready Hinglish finance & business mini-documentaries under `@blackledger.in` (see [BRAND_KIT.md](./BRAND_KIT.md) and [DAILY_WEEKLY_PLAN.md](./DAILY_WEEKLY_PLAN.md)).

## Quick Command Pipeline per Episode
1. **Scaffold:**
   ```powershell
   node darkdoc/scripts/create_episode.mjs --slug <slug> --title "<TITLE>"
   ```
2. **Generate Voiceover + Timings (ElevenLabs / Edge fallback):**
   ```powershell
   .\.venv\Scripts\python.exe .\.agents\skills\hand-drawn-whiteboard-doodles\scripts\generate_voice.py --project-dir darkdoc/projects/<slug>
   ```
3. **Mix Cinematic Drone + Ticking Clock + Impacts (`-15 LUFS`):**
   ```powershell
   .\.venv\Scripts\python.exe darkdoc/scripts/mix_doc_audio.py --project <slug>
   ```
4. **Build + Deterministic Playwright QA:**
   ```powershell
   npx vite build --config darkdoc/vite.config.js
   node darkdoc/scripts/qa_doc.mjs --project <slug>
   ```
5. **Export Self-Contained Output Bundle (`output/darkdoc/<slug>/`):**
   ```powershell
   node darkdoc/scripts/export_bundle.mjs --project <slug>
   ```
   Outputs `video.mp4`, `cover.png`, `caption.txt`, `youtube.txt`, `script_and_beats.md`, `engagement_kit.md`, and `metadata.json`.
