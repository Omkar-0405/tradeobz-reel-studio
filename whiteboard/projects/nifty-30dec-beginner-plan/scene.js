function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / Math.max(0.0001, b - a));
  return t * t * (3 - 2 * t);
}

export function createScene({
  timings,
  config,
  stage,
  Stickman2D,
  brand,
  primitives,
  CandlestickChart,
  WhiteboardStage,
  PALETTE,
  drawLabel,
  drawDisplayTitle,
}) {
  const { width, height } = config;
  const {
    createSketchRect,
    createHighlighterSwipe,
    createHatchedBand,
    createSketchSparkles,
  } = primitives;

  const INK = PALETTE.ink;
  const BLUE = PALETTE.blue;
  const RED = PALETTE.red;
  const GREEN = PALETTE.green;
  const HILIGHT = PALETTE.highlight;

  const beats = timings.beats || [];
  const beatAt = (i) => beats[i] || { start: i * 8.0, end: (i + 1) * 8.0 };

  const b0 = beatAt(0); // Hook: Watch 25,503!
  const b1 = beatAt(1); // Context: 29 Dec Close 25,390 -> Decision Zone
  const b2 = beatAt(2); // Scenario 1: Gap-up + sustain > 25,503 -> 25,730, 25,800
  const b3 = beatAt(3); // Scenario 2: Strong rejection @ 25,503 -> sideways 25,154-25,503
  const b4 = beatAt(4); // Scenario 3: Bearish support 25,132 -> breakdown 24,790-24,660
  const b5 = beatAt(5); // Golden Rule + CALL ya PUT CTA

  // =========================================================================
  // BOARD 1 (cx = 540) — DECISION ZONE OVERVIEW (25,390 CLOSE -> WATCH 25,503)
  // =========================================================================
  const b1Swipe = createHighlighterSwipe(176, 270, 728, 42, { color: HILIGHT, seed: 101 });
  const b1Ohlc = [
    { o: 25360, c: 25280, h: 25380, l: 25245 },
    { o: 25280, c: 25195, h: 25295, l: 25150 },
    { o: 25195, c: 25265, h: 25282, l: 25175 },
    { o: 25265, c: 25345, h: 25362, l: 25250 },
    { o: 25345, c: 25390, h: 25410, l: 25325 }, // 29 Dec close 25,390
  ];

  const b1Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: 205,
    right: 936,
    top: 374,
    bottom: 918,
    priceRange: [25080, 25620],
    candles: b1Ohlc,
    totalSlots: 11.4,
    bodyWidth: 30,
    yTickCount: 5,
    keyLevels: [
      { price: 25503, label: "25,503", color: BLUE, showFrom: 0, lineAlpha: 0.85 },
      { price: 25390, label: "25,390", color: INK, showFrom: 0, lineAlpha: 0.72 },
    ],
    xLabels: [
      { slot: 2.2, text: "29 DEC" },
      { slot: 5.5, text: "CLOSE 25,390" },
      { slot: 9.8, text: "30 DEC →", highlight: true, color: BLUE },
    ],
  });

  const b1Axes = b1Chart.buildAxesLayer({ seed: 105 });
  const b1Candles = b1Chart.buildHistoricalCandles(b1Ohlc, { startSlot: 1.0, seed: 108 });
  const b1DecisionBox = b1Chart.buildConsolidationBox(4.4, 10.6, 25350, 25503, {
    color: HILIGHT,
    strokeWidth: 4.2,
    dash: [12, 8],
    seed: 114,
  });
  const b1HookSpark = createSketchSparkles(b1Chart.indexToX(8.6), b1Chart.priceToY(25515), {
    stroke: BLUE,
    innerRadius: 10,
    outerRadius: 22,
    seed: 120,
  });
  const b1SummaryPill = createSketchRect(380, 1076, 580, 104, { stroke: BLUE, strokeWidth: 3.8, roughness: 1.0, seed: 126 });

  // =========================================================================
  // BOARD 2 (cx = 1620) — 3 CLEAR SCENARIOS FOR BEGINNERS (30 DEC)
  // =========================================================================
  const b2Swipe = createHighlighterSwipe(1260, 270, 720, 42, { color: HILIGHT, seed: 201 });
  const spotB2Sc1 = CandlestickChart.spotlightAlpha((t) => t < b3.start, { inactiveAlpha: 0.25 });
  const spotB2Sc2 = CandlestickChart.spotlightAlpha((t) => t >= b3.start && t < b4.start, { inactiveAlpha: 0.25 });
  const spotB2Sc3 = CandlestickChart.spotlightAlpha((t) => t >= b4.start, { inactiveAlpha: 0.25 });

  const b2HistOhlc = [
    { o: 25280, c: 25195, h: 25295, l: 25150 },
    { o: 25195, c: 25290, h: 25310, l: 25180 },
    { o: 25290, c: 25390, h: 25410, l: 25275 },
  ];
  const b2Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 1,
    axisX: width + 205,
    right: width + 936,
    top: 368,
    bottom: 928,
    priceRange: [24540, 25900],
    candles: b2HistOhlc,
    totalSlots: 13.0,
    bodyWidth: 26,
    yTickCount: 5,
    keyLevels: [
      { price: 25800, label: "25,800", color: GREEN, showFrom: b2.start, lineAlpha: 0.58 },
      { price: 25503, label: "25,503", color: BLUE, showFrom: b2.start, lineAlpha: 0.82 },
      { price: 25390, label: "25,390", color: INK, showFrom: b2.start, lineAlpha: 0.45 },
      { price: 25132, label: "25,132", color: RED, showFrom: b3.start, lineAlpha: 0.72 },
      { price: 24660, label: "24,660", color: RED, showFrom: b4.start, lineAlpha: 0.65 },
    ],
    xLabels: [
      { slot: 2.0, text: "29 DEC" },
      { slot: 5.2, text: "25,390" },
      { slot: 8.6, text: "3 SCENARIOS" },
      { slot: 11.7, text: "30 DEC →", highlight: true, color: BLUE },
    ],
  });

  const b2Axes = b2Chart.buildAxesLayer({ seed: 205 });
  const b2Candles = b2Chart.buildHistoricalCandles(b2HistOhlc, { startSlot: 1.0, seed: 208 });
  const b2TargetZone = b2Chart.buildZoneBand(25730, 25800, {
    kind: "hatched",
    color: GREEN,
    startSlot: 5.0,
    endSlot: 12.6,
    hatchGap: 14,
    seed: 212,
  });
  const b2BullArrow = b2Chart.buildScenarioArrow(
    [
      [4.2, 25390],
      [7.2, 25540],
      [11.0, 25765],
    ],
    { color: GREEN, strokeWidth: 6.4, headSize: 20, seed: 216 }
  );
  const b2BullSpark = createSketchSparkles(b2Chart.indexToX(11.2), b2Chart.priceToY(25780), {
    stroke: GREEN,
    innerRadius: 10,
    outerRadius: 21,
    seed: 220,
  });
  const b2SidewaysBox = b2Chart.buildConsolidationBox(5.2, 12.4, 25154, 25503, {
    color: HILIGHT,
    strokeWidth: 4.2,
    dash: [12, 8],
    seed: 224,
  });
  const b2RejectArrow = b2Chart.buildScenarioArrow(
    [
      [5.4, 25495],
      [8.0, 25230],
      [11.4, 25380],
    ],
    { color: HILIGHT, strokeWidth: 5.8, headSize: 18, seed: 228 }
  );
  const b2SellZone = b2Chart.buildZoneBand(24660, 24790, {
    kind: "hatched",
    color: RED,
    startSlot: 5.0,
    endSlot: 12.6,
    hatchGap: 14,
    seed: 232,
  });
  const b2BearArrow = b2Chart.buildScenarioArrow(
    [
      [6.2, 25132],
      [8.9, 24880],
      [11.4, 24695],
    ],
    { color: RED, strokeWidth: 6.4, headSize: 20, seed: 236 }
  );
  const b2ScBadge = createSketchRect(1426, 1076, 636, 104, { stroke: INK, strokeWidth: 3.8, roughness: 1.0, seed: 240 });

  // =========================================================================
  // BOARD 3 (cx = 2700) — SIMPLE 3-STEP BEGINNER PLAN + GOLDEN RULE + CTA
  // =========================================================================
  const b3Swipe = createHighlighterSwipe(2270, 260, 560, 40, { color: HILIGHT, seed: 301 });
  const b3Sc1Bar = createHatchedBand(2228, 350, 854, 86, { stroke: GREEN, borderWidth: 3.6, hatchGap: 15, seed: 306 });
  const b3Sc2Bar = createHatchedBand(2228, 452, 854, 86, { stroke: HILIGHT, borderWidth: 3.6, hatchGap: 15, seed: 310 });
  const b3Sc3Bar = createHatchedBand(2228, 554, 854, 86, { stroke: RED, borderWidth: 3.6, hatchGap: 15, seed: 314 });
  const b3RulesCard = createSketchRect(2534, 672, 552, 488, { stroke: INK, strokeWidth: 4.0, roughness: 1.05, seed: 318 });
  const b3CtaHi = createHighlighterSwipe(2560, 1020, 500, 54, { color: HILIGHT, seed: 322 });
  const b3BrandCta = brand.createCtaStampItem(2986, 198, 144, { frameColor: HILIGHT, seed: 920 });

  // =========================================================================
  // PROGRESSIVE STROKES (2x Speed + Frame-1 Pre-Reveal)
  // =========================================================================
  stage
    // Board 1
    .addStrokeLayer({ id: "b1_sw", start: 0, end: 0.65, preReveal: true, zIndex: 2, item: b1Swipe })
    .addStrokeLayer({ id: "b1_ax", start: 0, end: 0.85, preReveal: true, zIndex: 3, item: b1Axes })
    .addStrokeLayer({ id: "b1_cd", start: 0, end: 1.0, preReveal: true, zIndex: 5, item: b1Candles })
    .addStrokeLayer({ id: "b1_hk", start: 0.3, end: 1.5, preReveal: true, zIndex: 9, item: b1HookSpark })
    .addStrokeLayer({ id: "b1_db", start: b1.start + 0.30, end: b1.start + 2.2, zIndex: 6, item: b1DecisionBox })
    .addStrokeLayer({ id: "b1_sp", start: b1.start + 1.8, end: b1.end - 0.30, zIndex: 6, item: b1SummaryPill })

    // Board 2
    .addStrokeLayer({ id: "b2_sw", start: b2.start + 0.18, end: b2.start + 0.72, zIndex: 2, item: b2Swipe })
    .addStrokeLayer({ id: "b2_ax", start: b2.start + 0.15, end: b2.start + 0.95, zIndex: 3, item: b2Axes })
    .addStrokeLayer({ id: "b2_cd", start: b2.start + 0.30, end: b2.start + 1.35, zIndex: 5, item: b2Candles })
    .addStrokeLayer({ id: "b2_tz", start: b2.start + 1.00, end: b2.start + 2.40, zIndex: 4, item: b2TargetZone, alphaFn: spotB2Sc1 })
    .addStrokeLayer({ id: "b2_ba", start: b2.start + 2.10, end: b2.end - 0.40, zIndex: 8, item: b2BullArrow, alphaFn: spotB2Sc1 })
    .addStrokeLayer({ id: "b2_bs", start: b2.end - 0.60, end: b2.end - 0.15, zIndex: 9, item: b2BullSpark, alphaFn: spotB2Sc1 })
    .addStrokeLayer({ id: "b2_sb", start: b3.start + 0.30, end: b3.start + 1.80, zIndex: 6, item: b2SidewaysBox, alphaFn: spotB2Sc2 })
    .addStrokeLayer({ id: "b2_ra", start: b3.start + 1.40, end: b3.end - 0.35, zIndex: 8, item: b2RejectArrow, alphaFn: spotB2Sc2 })
    .addStrokeLayer({ id: "b2_sz", start: b4.start + 0.25, end: b4.start + 1.75, zIndex: 4, item: b2SellZone, alphaFn: spotB2Sc3 })
    .addStrokeLayer({ id: "b2_br", start: b4.start + 0.90, end: b4.end - 0.35, zIndex: 8, item: b2BearArrow, alphaFn: spotB2Sc3 })
    .addStrokeLayer({ id: "b2_bg", start: b2.start + 1.50, end: b2.start + 2.80, zIndex: 7, item: b2ScBadge })

    // Board 3
    .addStrokeLayer({ id: "b3_sw", start: b5.start + 0.18, end: b5.start + 0.65, zIndex: 2, item: b3Swipe })
    .addStrokeLayer({ id: "b3_s1", start: b5.start + 0.20, end: b5.start + 1.00, zIndex: 4, item: b3Sc1Bar })
    .addStrokeLayer({ id: "b3_s2", start: b5.start + 0.70, end: b5.start + 1.50, zIndex: 4, item: b3Sc2Bar })
    .addStrokeLayer({ id: "b3_s3", start: b5.start + 1.20, end: b5.start + 2.00, zIndex: 4, item: b3Sc3Bar })
    .addStrokeLayer({ id: "b3_rc", start: b5.start + 1.80, end: b5.start + 3.20, zIndex: 6, item: b3RulesCard })
    .addStrokeLayer({ id: "b3_hi", start: b5.start + 3.10, end: b5.start + 4.20, zIndex: 7, item: b3CtaHi })
    .addStrokeLayer({ id: "b3_ct", start: b5.start + 0.35, end: b5.start + 1.70, zIndex: 11, item: b3BrandCta });

  // =========================================================================
  // ANCHOR-LOCKED CAMERA DIRECTOR
  // =========================================================================
  const camShots = [
    // Board 1: Clean 1.0x hook -> slight zoom into 25,390 - 25,503 decision zone
    { t: 0, boardIndex: 0, focusX: 540, focusY: 960, zoom: 1.0 },
    { t: b1.start + 0.25, boardIndex: 0, focusX: 565, focusY: 620, sweetY: 805, zoom: 1.10, holdDrift: 0.012, transitionDur: 0.45, easing: "easeOutQuart" },

    // Board 2: Overview -> Scenario 1 zoom -> Scenario 2 zoom -> Scenario 3 zoom
    { t: b2.start + 0.06, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.45, easing: "easeOutQuart" },
    { t: b2.start + 1.60, boardIndex: 1, focusX: 1645, focusY: 530, sweetY: 785, zoom: 1.10, holdDrift: 0.012, transitionDur: 0.42, easing: "easeOutQuart" },
    { t: b3.start + 0.30, boardIndex: 1, focusX: 1645, focusY: 640, sweetY: 825, zoom: 1.10, holdDrift: 0.012, transitionDur: 0.42, easing: "easeOutCubic" },
    { t: b4.start + 0.30, boardIndex: 1, focusX: 1645, focusY: 790, sweetY: 880, zoom: 1.10, holdDrift: 0.012, transitionDur: 0.42, easing: "easeOutCubic" },

    // Board 3: Full 1.0x Beginner 3-Step Checklist & Interactive Poll CTA
    { t: b5.start + 0.06, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.45, easing: "easeOutQuart" },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(camShots, t, { width, height });
  const headerZoomFade = (t, force) => (force ? 1 : 1 - smoothstep(1.02, 1.07, getCam(t).zoom));

  for (const id of ["b1_sw", "b2_sw", "b3_sw"]) {
    const lyr = stage.layers.find((l) => l.id === id);
    if (lyr) lyr.alphaFn = headerZoomFade;
  }

  // =========================================================================
  // INTERACTIVE 2D STICKMAN NARRATOR RIG
  // =========================================================================
  const stickScale = Number(((height * 0.175) / 350).toFixed(3));
  const stickKeyframes = [
    { t: 0, x: 205, y: 1466, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 650, y: 490 } },
    { t: b1.start + 0.25, x: 205, y: 1466, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 740, y: 580 } },
    { t: b2.start + 0.25, x: 1235, y: 1478, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 1740, y: 470 } },
    { t: b3.start + 0.25, x: 1235, y: 1478, scale: stickScale, pose: "THINKING", thought: "?", speech: "", pointTarget: { x: 1740, y: 630 } },
    { t: b4.start + 0.25, x: 1235, y: 1478, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1740, y: 840 } },
    { t: b5.start + 0.25, x: 2275, y: 1468, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "CALL\nor PUT?" },
    { t: timings.duration || 50.0, x: 2275, y: 1468, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "CALL\nor PUT?" },
  ];

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // ---- BOARD 1: KEY LEVEL 25,503 & 29 DEC CLOSE 25,390 ----
    drawDisplayTitle(ctx, "NIFTY • 30 DEC PLAN", 540, 212, { size: 70 }, hFade);
    drawLabel(ctx, "15-MIN TF  •  WATCH KEY LEVEL: 25,503", 540, 290, { family: '"Oswald", "Kalam", sans-serif', size: 39, color: INK }, hFade);

    b1Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: 1, skipYLabels: !forceComplete });

    drawLabel(ctx, "KEY LEVEL: 25,503", b1Chart.indexToX(7.5), b1Chart.priceToY(25548), { size: 33, color: BLUE }, 1);
    drawLabel(ctx, "DECISION ZONE (15-MIN TF)", b1Chart.indexToX(7.5), b1Chart.priceToY(25425), { size: 31, color: INK }, rev(b1.start + 0.5, 0.35));
    drawLabel(ctx, "29 DEC CLOSE: 25,390  •  15-MIN TF", 670, 1128, { size: 30, color: BLUE }, rev(b1.start + 1.8, 0.35));

    // ---- BOARD 2: 3 BEGINNER SCENARIOS FOR TOMORROW ----
    const fB2 = rev(b2.start + 0.18, 0.35);
    const fB2Hdr = fB2 * hFade;
    drawDisplayTitle(ctx, "3 SCENARIOS: 30 DEC", 1620, 212, { size: 70 }, fB2Hdr);
    drawLabel(ctx, "15-MIN TF: > 25,503 CALL  |  < 25,132 PUT", 1620, 290, { family: '"Oswald", "Kalam", sans-serif', size: 37, color: INK }, fB2Hdr);

    b2Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: fB2, skipYLabels: !forceComplete });

    const aSc1 = rev(b2.start + 1.2, 0.35) * spotB2Sc1(t, forceComplete);
    drawLabel(ctx, "1. 15M HOLD > 25,503 → 25,730 → 25,800 ↑", b2Chart.indexToX(7.6), b2Chart.priceToY(25828), { size: 29, color: GREEN }, aSc1);

    const aSc2 = rev(b3.start + 0.4, 0.35) * spotB2Sc2(t, forceComplete);
    drawLabel(ctx, "2. REJECT → 25,154–25,503 SIDEWAYS", b2Chart.indexToX(7.2), b2Chart.priceToY(25325), { size: 27, color: INK }, aSc2);

    const aSc3 = rev(b4.start + 0.4, 0.35) * spotB2Sc3(t, forceComplete);
    drawLabel(ctx, "3. BREAK < 25,132 → 24,790–24,660 ↓", b2Chart.indexToX(7.6), b2Chart.priceToY(24915), { size: 30, color: RED }, aSc3);
    drawLabel(ctx, "SELLING ZONE: 24,790–24,660", b2Chart.indexToX(8.0), b2Chart.priceToY(24622), { size: 28, color: RED }, aSc3);

    // Clear active scenario footer pill below chart
    if (forceComplete || t >= b4.start) {
      drawLabel(ctx, "15-MIN TF: < 25,132 = SELLING ZONE", 1744, 1128, { size: 30, color: RED }, rev(b4.start + 0.3, 0.3));
    } else if (t >= b3.start) {
      drawLabel(ctx, "15-MIN TF: REJECT → SIDEWAYS RANGE", 1744, 1128, { size: 30, color: INK }, rev(b3.start + 0.3, 0.3));
    } else {
      drawLabel(ctx, "15-MIN TF: > 25,503 = BULLISH CALL", 1744, 1128, { size: 30, color: GREEN }, rev(b2.start + 1.5, 0.3));
    }

    // ---- BOARD 3: SIMPLE 3-STEP BEGINNER PLAN + GOLDEN RULE + CTA ----
    const fB3 = rev(b5.start + 0.18, 0.35);
    drawLabel(ctx, "TOMORROW'S PLAN (15-MIN TF)", 2530, 214, { family: '"Oswald", "Kalam", sans-serif', size: 50, color: INK }, fB3);
    drawLabel(ctx, "NO CONFIRMATION = NO ENTRY!", 2530, 280, { family: '"Oswald", "Kalam", sans-serif', size: 36, color: RED }, fB3);

    drawLabel(ctx, "1. BULLISH (CALL): Hold > 25,503 → 25,730 / 25,800 ↑", 2655, 393, { size: 30, color: GREEN }, rev(b5.start + 0.25, 0.35));
    drawLabel(ctx, "2. SIDEWAYS (WAIT): Reject 25,503 → 25,154–25,503", 2655, 495, { size: 30, color: INK }, rev(b5.start + 0.75, 0.35));
    drawLabel(ctx, "3. BEARISH (PUT): Break < 25,132 → 24,790–24,660 ↓", 2655, 597, { size: 30, color: RED }, rev(b5.start + 1.25, 0.35));

    const fCk = rev(b5.start + 1.7, 0.35);
    drawLabel(ctx, "BEGINNER ENTRY RULE (15M TF):", 2564, 730, { size: 33, color: INK, align: "left" }, fCk);
    drawLabel(ctx, "✕ Don't Enter Without Confirmation", 2564, 808, { size: 30, color: RED, align: "left" }, rev(b5.start + 2.0, 0.3));
    drawLabel(ctx, "✓ Wait For 15-Min Breakout Close", 2564, 884, { size: 30, color: GREEN, align: "left" }, rev(b5.start + 2.4, 0.3));
    drawLabel(ctx, "✓ 15-Min TF | Close: 25,390 | 25,503", 2564, 956, { size: 29, color: BLUE, align: "left" }, rev(b5.start + 2.75, 0.3));
    drawLabel(ctx, "CALL YA PUT? COMMENT BELOW ↓", 2810, 1047, { size: 31, color: INK }, rev(b5.start + 3.05, 0.3));
    drawLabel(ctx, "Educational only • Not financial advice", 2810, 1114, { size: 26, minSize: 26, color: "rgba(24,24,24,0.68)" }, rev(b5.start + 3.25, 0.3));
  }

  return {
    getCamera: (t) => getCam(t),
    getStickman: (t, speechState) => ({
      ...Stickman2D.sampleKeyframes(stickKeyframes, t, speechState),
      speechState,
    }),
    getPinnedChart: (t) => {
      if (t < b2.start + 0.30) {
        return { chart: b1Chart, opacity: 1 - smoothstep(b2.start, b2.start + 0.30, t) };
      }
      if (t >= b2.start + 0.15 && t < b5.start + 0.30) {
        const enter = smoothstep(b2.start + 0.15, b2.start + 0.50, t);
        const exit = 1 - smoothstep(b5.start, b5.start + 0.30, t);
        return { chart: b2Chart, opacity: Math.min(enter, exit) };
      }
      return null;
    },
    renderBoardExtras,
    getCoverCamera: () => ({ x: 2700, y: 960, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 2275,
      y: 1468,
      scale: stickScale,
      pose: "ASKING_VIEWER",
      mouth: "smile",
      speech: "CALL\nor PUT?",
    }),
  };
}
