# Sketch Grammar: Pure-2D Hand-Drawn Whiteboard Doodles

Visual specification implementing our **"Fast Visuals, Clear Voice"** system (**Zero 3D characters, zero extruded 3D tubes, zero bulbous 3D sculpted hands**).

## 1. Canvas & Locked Semantic Palette

- **Archival Cream Paper (`#F6F2E4`):** Warm matte archival whiteboard (`#F6F2E4` with deterministic `#F5F1E3`–`#F7F3E6` organic grain + soft paper fibers via `SketchPaper`). Never use stark `#FFFFFF` and never open Frame 1 empty (`preReveal: true` shows key structure cleanly from `t = 0`).
- **Primary Charcoal Ink:** `#181818` felt-tip pen (crisp `2.6–4.6px` lines, rounded joins/caps).
- **Hook Highlight Brush:** `#F4B446` warm amber brush swipe beneath hook titles (`createHighlighterSwipe`).
- **Locked Semantic Chart Accents (`PALETTE`):**
  - **Dip-and-Go / Bullish Pullback Blue (`#1D5BA6`):** Projected dip-and-reclaim paths & intermediate bullish candles.
  - **Trap / Liquidity Sweep / Weak Low Red (`#C82828`):** Liquidity sweep legs, fakeouts, fractured `Weak Low` slabs, warning `✕` rules, and stop-loss magnets.
  - **Strong Demand / Breakout Green (`#15803D`):** Breakout legs reaching upper targets, institutional `Steel Bedrock` slabs, `✓` rules, and circled targets.

## 2. Typography, Halo Masks & Safe Margins

- **Display Title Caps (`84–96px` at `1080×1920`):** Bold condensed uppercase display lettering (`"Oswald"`, `700`) via `drawDisplayTitle`.
- **Chart Levels & Secondary Labels (`>= 32px` Floor):** Hand-printed `"Kalam"` / `"Patrick Hand"` marker font rendered via `drawLabel` with an automatic **`6px` `#F6F2E4` cream halo** (`strokeText` at `12px` width) so candlesticks, wicks, or rays never slice through text.
- **Mobile `9:16` Safe Margins (`SAFE_ZONES`):**
  - Keep **bottom `24%`** (`y >= height * 0.76`) clear of chart candlesticks and labels for bold `3–4` word high-contrast `#181818` captions (`CaptionsOverlay`, hidden on cover PNGs).
  - Keep **right `12%`** (`x >= width * 0.88`) free of critical price numbers and zone labels.

## 3. Snappy `2x` Hand-Marker & Expressive 2D Stickman Narrator Rig

- **Fast `2x` `easeOutQuart` Strokes (`WhiteboardStage`):** Every stroke draws crisply at `2x` velocity (`easeOutQuart`), then `DrawingPen` (minimalist 2D ink hand gripping tilted marker with `#F4B446` collar) immediately zips top-right off-screen in `0.24s` so candles and price numbers are never covered.
- **Charismatic 2D Stickman Narrator Rig (`Stickman2D`):**
  - **Style & Anatomy:** Flat 2D `#181818` charcoal felt-tip contours (`3.5–4.5px`) + curved noodle-ink limbs on warm `#F6F2E4` cream canvas, oversized `#F6F2E4` round head, subtle ground-shadow scribbles under cartoon shoes, and 4-fingered comic hands (`openPalm`, `pointIndex`, `holdMarker`, `chin`, `hip`). Zero 3D shading.
  - **Expressive Face & Phoneme Lip-Sync:** Tall expressive eyes with deterministic blinks (`every 2.5–3.9s`), independent angled brows, subtle idle head nod/sway, and **5 phoneme mouth shapes (`closed`, `smile`, `open_AE`, `round_O`, `alert_open`)** synced directly to `timings.json` word boundaries (`Stickman2D.sampleSpeechState`).
  - **4 Mandatory Beat-Synced Poses (`easeOutQuart` blended via `Stickman2D.sampleKeyframes`):**
    1. `EXPLAINING` *(Default)*: Slight lean toward chart, open presenting palm + opposite hand holding black felt marker, actively speaking.
    2. `THINKING`: Hand on hip, hand on chin, furrowed brows looking up with scalloped `?` thought bubble.
    3. `WARNING`: Wide eyes, raised brows, leaning back and pointing sharply at weak low/trap with `!` exclamation callout.
    4. `ASKING_VIEWER`: Facing directly toward viewer with both open palms, warm smile, and speech bubble (e.g., `"1, 2, or 3?"`).
  - **Framing & Safe Zones:** Anchored cleanly via `Stickman2D.getSafeAnchor` in bottom-left safe area above the bottom `24%` caption bar at **`18%–22%` of frame height**, never overlapping candlesticks or Y-axis numbers.

## 4. Candlestick Charting, Hand-Drawn X/Y Axes & Two-Tier Levels (`CandlestickChart`)

- **Safe-Zone Chart Box & Mapping (`priceToY`, `indexToX`):** Keep every `CandlestickChart` container strictly within `x: 54..940px` (right `12%` clear) and `y: 340..1360px` (above bottom `24%` captions & narrator space) at `1080×1920`.
- **Hand-Drawn Y-Axis Spine & Screen Pinning:** Render a `3px` hand-inked vertical `#181818` spine (`axisX ~188px`) with left price gutter (`54..180px`), `12%` opacity horizontal dashed gridlines, **`32px` bold base scale numerals** (with `6px` cream halo), and highlighted rounded spine **Price Pills** (`#181818` Current Close, `#C82828` Trap/Weak Low, `#15803D` Strong Support/Targets) with dashed lines across the candles. Keep active Y-axes viewport-pinned across horizontal camera pans via `getPinnedChart`.
- **Hand-Drawn X-Axis Baseline:** Draw a `3px` horizontal `#181818` baseline with vertical ticks and `30px` (`85%` `#181818`) time/session labels plus highlighted session markers (e.g., `17 DEC →`).
- **OHLC Candlesticks & `25%` Progressive Spotlight:** Render historical candles (`close >= open` `#F6F2E4` fill + `2.5px` `#181818` outline, `close < open` solid `#181818` fill, upper/lower wicks mapped to `priceToY(high)`/`priceToY(low)`) with Frame-1 (`preReveal: true`) axes. Dim inactive scenario arrows/labels to **`25%` opacity** (`CandlestickChart.spotlightAlpha`) while explaining the active scenario at **`100%`**.

## 5. TRADEOBZ Brand Identity & Multiply Blending (`BrandWatermark`)

- **Asset Prep:** Store transparent background-stripped PNGs (`tradeobz_horizontal.png`, `tradeobz_mark.png`, `tradeobz_stacked.png`) under `whiteboard/assets/` and preload via `BrandWatermark.loadAssets()`.
- **1. Persistent Top-Left Header Bug (`0:00` to End):** Draw the compact horizontal `TOB` + `TRADEOBZ` badge (~`180px` wide) at top-left `(x: 54px, y: 110px)` in screen space via `multiply` blend at **`82%` opacity** on `#F6F2E4` paper so it sits like printed ink with zero box edges; keep main display headlines centered below (`y >= 200px`).
- **2. Subtle Center Anti-Crop Watermark:** Draw the `TOB` monogram icon only (~`320px` wide) centered behind chart coordinates (`width * 0.5, height * 0.48`) at **`4.5%` opacity** (`multiply` blend) so candles/arrows layer over it cleanly with zero contrast loss.
- **Closing CTA Brand Stamp (Final Beat + Cover):** Reveal the full stacked **TRADEOBZ** logo (`100%` opacity) in a dedicated clean spot near upper-right of the closing board, framed by a `2x` hand-drawn marker stamp ring & underline (`brand.createCtaStampItem`).

## 6. Anchor-Locked Camera Director (Single-Element Zoom-In / Zoom-Out)

- **Beat-Level Focus Targets (`WhiteboardStage.sampleCameraDirector`):** Author focus shots `{ t, boardIndex, focusX, focusY, normalized, zoom, transitionDur, easing, holdDrift }` isolating one focal element at a time (weak low, magnet cone, strong support slab, or single scenario arrow) in crisp upper-middle screen sweet spot (`sweetX ~ 0.535 * W`, `sweetY ~ 0.445 * H` on `9:16`).
- **Eased Transitions & `<= 2%` Hold Micro-Drift:** Interpolate zoom + pan smoothly over **`0.35s–0.55s`** (`easeOutQuart` or `easeOutCubic`, zero overshoot) and hold locked on target with subtle scale drift strictly **`<= 2%` (`|holdDrift| <= 0.02`)** so price levels remain effortless to read.
- **Overview Pulls (`1.0x`) & Progressive Spotlight:** Pull smoothly back to `1.0x` full-board overview before broad comparisons or multi-board transitions, and pair scenario zoom-ins with **`25%` opacity dimming** (`CandlestickChart.spotlightAlpha`) on inactive scenarios.
- **HUD & Axis Protection During Zoom:** Clip `drawPinnedYAxis` strictly inside HUD safe bounds (below header bug, above bottom `24%` captions & `Stickman2D` head), auto-lock zoomed `Stickman2D` cleanly bottom-left without zooming/bloating into captions, and verify `setTime(t)` pure forward & reverse seek determinism.
