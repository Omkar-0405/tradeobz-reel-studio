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
    buildStrokeGroup,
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
  const beatAt = (i) => beats[i] || { start: i * 6.0, end: (i + 1) * 6.0 };

  const b0 = beatAt(0); // Hook: 29 Dec expiry, 25,390 close double trap
  const b1 = beatAt(1); // 28 Dec intraday sweep 25,163 -> 25,390 (+110 pts)
  const b2 = beatAt(2); // Call above 25,500 -> 25,650 short covering
  const b3 = beatAt(3); // Put below 25,200 / 25,163 -> 25,000 Put OI base
  const b4 = beatAt(4); // 25,200 - 25,450 theta decay zone
  const b5 = beatAt(5); // 15M rule + CALL or PUT interactive CTA

  // =========================================================================
  // BOARD 1 (cx = 540) — 28 DEC SWEEP & RECOVERY (25,163 -> 25,390)
  // =========================================================================
  const b1Swipe = createHighlighterSwipe(180, 270, 720, 42, { color: HILIGHT, seed: 101 });
  const b1Ohlc = [
    { o: 25325, c: 25285, h: 25342, l: 25265 },
    { o: 25285, c: 25280, h: 25305, l: 25252 }, // Prev close 25,280.40
    { o: 25281, c: 25195, h: 25292, l: 25164 }, // Morning Dec 28 sweep low 25,163.55
    { o: 25195, c: 25265, h: 25282, l: 25178 },
    { o: 25265, c: 25335, h: 25348, l: 25245 },
    { o: 25335, c: 25391, h: 25391, l: 25312 }, // Dec 28 close 25,390.65
  ];

  const b1Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: 205,
    right: 936,
    top: 374,
    bottom: 918,
    priceRange: [25110, 25470],
    candles: b1Ohlc,
    totalSlots: 11.8,
    bodyWidth: 28,
    yTickCount: 5,
    keyLevels: [
      { price: 25391, label: "25,391", color: BLUE, showFrom: 0, lineAlpha: 0.72 },
      { price: 25280, label: "25,280", color: INK, showFrom: 0, lineAlpha: 0.44 },
      { price: 25164, label: "25,164", color: RED, showFrom: 0, lineAlpha: 0.72 },
    ],
    xLabels: [
      { slot: 2.2, text: "OPEN" },
      { slot: 5.0, text: "AM SWEEP" },
      { slot: 8.1, text: "PM RALLY" },
      { slot: 10.6, text: "29 DEC →", highlight: true, color: BLUE },
    ],
  });

  const b1Axes = b1Chart.buildAxesLayer({ seed: 105 });
  const b1Candles = b1Chart.buildHistoricalCandles(b1Ohlc, { startSlot: 1.0, seed: 108 });
  const b1SweepBand = b1Chart.buildZoneBand(25154, 25180, {
    kind: "hatched",
    color: RED,
    startSlot: 1.4,
    endSlot: 10.8,
    hatchGap: 15,
    seed: 112,
  });
  const b1RecoveryArrow = b1Chart.buildScenarioArrow(
    [
      [3.5, 25170],
      [6.2, 25295],
      [9.4, 25395],
    ],
    { color: GREEN, strokeWidth: 6.4, headSize: 20, seed: 116 }
  );
  const b1RecSpark = createSketchSparkles(b1Chart.indexToX(9.5), b1Chart.priceToY(25405), {
    stroke: GREEN,
    innerRadius: 10,
    outerRadius: 21,
    seed: 120,
  });
  const b1VixBadge = createSketchRect(408, 1080, 528, 98, { stroke: BLUE, strokeWidth: 3.8, roughness: 1.0, seed: 126 });

  // =========================================================================
  // BOARD 2 (cx = 1620) — 29 DEC EXPIRY LEVELS (CALL 25,500 vs PUT 25,200)
  // =========================================================================
  const b2Swipe = createHighlighterSwipe(1260, 270, 720, 42, { color: HILIGHT, seed: 201 });
  const spotB2Call = CandlestickChart.spotlightAlpha((t) => t < b3.start || t >= b4.start, { inactiveAlpha: 0.25 });
  const spotB2Put = CandlestickChart.spotlightAlpha((t) => t < b2.start || t >= b3.start, { inactiveAlpha: 0.25 });
  const spotB2Decay = CandlestickChart.spotlightAlpha((t) => t >= b4.start, { inactiveAlpha: 0.30 });

  const b2HistOhlc = [
    { o: 25285, c: 25200, h: 25295, l: 25164 },
    { o: 25200, c: 25270, h: 25290, l: 25185 },
    { o: 25270, c: 25340, h: 25352, l: 25252 },
    { o: 25340, c: 25391, h: 25391, l: 25315 },
  ];
  const b2Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 1,
    axisX: width + 205,
    right: width + 936,
    top: 374,
    bottom: 922,
    priceRange: [24940, 25710],
    candles: b2HistOhlc,
    totalSlots: 13.0,
    bodyWidth: 25,
    yTickCount: 5,
    keyLevels: [
      { price: 25650, label: "25,650", color: GREEN, showFrom: b2.start, lineAlpha: 0.48 },
      { price: 25500, label: "25,500", color: BLUE, showFrom: b2.start, lineAlpha: 0.72 },
      { price: 25391, label: "25,391", color: INK, showFrom: b2.start, lineAlpha: 0.55 },
      { price: 25200, label: "25,200", color: RED, showFrom: b2.start, lineAlpha: 0.72 },
      { price: 25000, label: "25,000", color: GREEN, showFrom: b3.start, lineAlpha: 0.65 },
    ],
    xLabels: [
      { slot: 2.2, text: "28 DEC" },
      { slot: 5.5, text: "CLOSE" },
      { slot: 8.8, text: "DECAY BOX" },
      { slot: 11.7, text: "29 DEC →", highlight: true, color: BLUE },
    ],
  });

  const b2Axes = b2Chart.buildAxesLayer({ seed: 205 });
  const b2Candles = b2Chart.buildHistoricalCandles(b2HistOhlc, { startSlot: 1.0, seed: 208 });
  const b2CallWall = b2Chart.buildZoneBand(25450, 25500, {
    kind: "hatched",
    color: RED,
    startSlot: 4.5,
    endSlot: 12.6,
    hatchGap: 15,
    seed: 212,
  });
  const b2PutBase = b2Chart.buildZoneBand(24990, 25025, {
    kind: "bedrock",
    color: GREEN,
    startSlot: 4.5,
    endSlot: 12.6,
    seed: 216,
  });
  const b2DecayBox = b2Chart.buildConsolidationBox(5.2, 12.4, 25200, 25450, {
    color: HILIGHT,
    strokeWidth: 4.0,
    dash: [12, 8],
    seed: 220,
  });
  const b2CallArrow = b2Chart.buildScenarioArrow(
    [
      [5.5, 25391],
      [8.2, 25515],
      [11.4, 25655],
    ],
    { color: GREEN, strokeWidth: 6.4, headSize: 20, seed: 224 }
  );
  const b2CallSpark = createSketchSparkles(b2Chart.indexToX(11.6), b2Chart.priceToY(25665), {
    stroke: GREEN,
    innerRadius: 10,
    outerRadius: 21,
    seed: 228,
  });
  const b2PutArrow = b2Chart.buildScenarioArrow(
    [
      [5.5, 25391],
      [8.2, 25180],
      [11.4, 25005],
    ],
    { color: RED, strokeWidth: 6.4, headSize: 20, seed: 232 }
  );
  const b2RuleBadge = createSketchRect(1488, 1080, 540, 98, { stroke: RED, strokeWidth: 3.8, roughness: 1.0, seed: 236 });

  // =========================================================================
  // BOARD 3 (cx = 2700) — 29 DEC GAMEPLAN CHECKLIST + INTERACTIVE CTA
  // =========================================================================
  const b3Swipe = createHighlighterSwipe(2306, 262, 448, 40, { color: HILIGHT, seed: 301 });
  const b3CallBar = createHatchedBand(2238, 366, 848, 96, { stroke: GREEN, borderWidth: 3.6, hatchGap: 15, seed: 306 });
  const b3PutBar = createHatchedBand(2238, 484, 848, 96, { stroke: RED, borderWidth: 3.6, hatchGap: 15, seed: 310 });
  const b3RulesCard = createSketchRect(2534, 622, 562, 536, { stroke: INK, strokeWidth: 4.0, roughness: 1.05, seed: 316 });
  const b3CtaHi = createHighlighterSwipe(2560, 1044, 510, 54, { color: HILIGHT, seed: 320 });
  const b3BrandCta = brand.createCtaStampItem(2986, 198, 144, { frameColor: HILIGHT, seed: 920 });

  // =========================================================================
  // PROGRESSIVE STROKES (2x Speed + Frame-1 Pre-Reveal)
  // =========================================================================
  stage
    // Board 1
    .addStrokeLayer({ id: "b1_sw", start: 0, end: 0.65, preReveal: true, zIndex: 2, item: b1Swipe })
    .addStrokeLayer({ id: "b1_ax", start: 0, end: 0.85, preReveal: true, zIndex: 3, item: b1Axes })
    .addStrokeLayer({ id: "b1_cd", start: 0, end: 1.0, preReveal: true, zIndex: 5, item: b1Candles })
    .addStrokeLayer({ id: "b1_sb", start: 0, end: 0.9, preReveal: true, zIndex: 4, item: b1SweepBand })
    .addStrokeLayer({ id: "b1_ra", start: b1.start + 0.15, end: b1.start + 2.2, zIndex: 8, item: b1RecoveryArrow })
    .addStrokeLayer({ id: "b1_rs", start: b1.start + 2.0, end: b1.start + 2.7, zIndex: 9, item: b1RecSpark })
    .addStrokeLayer({ id: "b1_vx", start: b1.start + 1.8, end: b1.end - 0.25, zIndex: 6, item: b1VixBadge })

    // Board 2
    .addStrokeLayer({ id: "b2_sw", start: b2.start + 0.20, end: b2.start + 0.75, zIndex: 2, item: b2Swipe })
    .addStrokeLayer({ id: "b2_ax", start: b2.start + 0.15, end: b2.start + 0.95, zIndex: 3, item: b2Axes })
    .addStrokeLayer({ id: "b2_cd", start: b2.start + 0.30, end: b2.start + 1.4, zIndex: 5, item: b2Candles })
    .addStrokeLayer({ id: "b2_cw", start: b2.start + 0.80, end: b2.start + 2.3, zIndex: 4, item: b2CallWall, alphaFn: spotB2Call })
    .addStrokeLayer({ id: "b2_ca", start: b2.start + 2.2, end: b2.end - 0.4, zIndex: 8, item: b2CallArrow, alphaFn: spotB2Call })
    .addStrokeLayer({ id: "b2_cs", start: b2.end - 0.65, end: b2.end - 0.15, zIndex: 9, item: b2CallSpark, alphaFn: spotB2Call })
    .addStrokeLayer({ id: "b2_pb", start: b3.start + 0.20, end: b3.start + 1.6, zIndex: 4, item: b2PutBase, alphaFn: spotB2Put })
    .addStrokeLayer({ id: "b2_pa", start: b3.start + 0.80, end: b3.end - 0.3, zIndex: 8, item: b2PutArrow, alphaFn: spotB2Put })
    .addStrokeLayer({ id: "b2_db", start: b4.start + 0.10, end: b4.start + 1.8, zIndex: 7, item: b2DecayBox, alphaFn: spotB2Decay })
    .addStrokeLayer({ id: "b2_rb", start: b4.start + 1.4, end: b4.end - 0.25, zIndex: 7, item: b2RuleBadge, alphaFn: spotB2Decay })

    // Board 3
    .addStrokeLayer({ id: "b3_sw", start: b5.start + 0.18, end: b5.start + 0.65, zIndex: 2, item: b3Swipe })
    .addStrokeLayer({ id: "b3_cb", start: b5.start + 0.25, end: b5.start + 1.2, zIndex: 4, item: b3CallBar })
    .addStrokeLayer({ id: "b3_pb", start: b5.start + 0.90, end: b5.start + 1.9, zIndex: 4, item: b3PutBar })
    .addStrokeLayer({ id: "b3_rc", start: b5.start + 1.6, end: b5.start + 3.2, zIndex: 6, item: b3RulesCard })
    .addStrokeLayer({ id: "b3_hi", start: b5.start + 3.0, end: b5.start + 4.1, zIndex: 7, item: b3CtaHi })
    .addStrokeLayer({ id: "b3_ct", start: b5.start + 0.35, end: b5.start + 1.7, zIndex: 11, item: b3BrandCta });

  // =========================================================================
  // ANCHOR-LOCKED CAMERA DIRECTOR
  // =========================================================================
  const camShots = [
    // Board 1: 1.0x Frame 1 -> Focus onto 25,163 sweep recovery
    { t: 0, boardIndex: 0, focusX: 540, focusY: 960, zoom: 1.0 },
    { t: b1.start + 0.20, boardIndex: 0, focusX: 565, focusY: 660, sweetY: 825, zoom: 1.11, holdDrift: 0.014, transitionDur: 0.42, easing: "easeOutQuart" },

    // Board 2: Overview 1.0x -> Call 25,500 zoom -> Put 25,000 zoom -> Decay overview
    { t: b2.start + 0.06, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.44, easing: "easeOutQuart" },
    { t: b2.start + 1.50, boardIndex: 1, focusX: 1645, focusY: 590, sweetY: 790, zoom: 1.11, holdDrift: 0.014, transitionDur: 0.40, easing: "easeOutQuart" },
    { t: b3.start + 0.30, boardIndex: 1, focusX: 1645, focusY: 770, sweetY: 880, zoom: 1.11, holdDrift: 0.014, transitionDur: 0.40, easing: "easeOutCubic" },
    { t: b4.start + 0.15, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.40, easing: "easeOutCubic" },

    // Board 3: Clean 1.0x Final Gameplan & Interactive Poll CTA
    { t: b5.start + 0.06, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.44, easing: "easeOutQuart" },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(camShots, t, { width, height });
  const headerZoomFade = (t, force) => (force ? 1 : 1 - smoothstep(1.03, 1.10, getCam(t).zoom));

  for (const id of ["b1_sw", "b2_sw", "b3_sw"]) {
    const lyr = stage.layers.find((l) => l.id === id);
    if (lyr) lyr.alphaFn = headerZoomFade;
  }

  // =========================================================================
  // INTERACTIVE 2D STICKMAN NARRATOR RIG
  // =========================================================================
  const stickScale = Number(((height * 0.175) / 350).toFixed(3));
  const stickKeyframes = [
    { t: 0, x: 205, y: 1466, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 650, y: 690 } },
    { t: b1.start + 0.25, x: 205, y: 1466, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 740, y: 540 } },
    { t: b2.start + 0.25, x: 1235, y: 1478, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 1740, y: 540 } },
    { t: b3.start + 0.25, x: 1235, y: 1478, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1740, y: 800 } },
    { t: b4.start + 0.20, x: 1235, y: 1478, scale: stickScale, pose: "THINKING", thought: "?", speech: "", pointTarget: { x: 1680, y: 690 } },
    { t: b5.start + 0.25, x: 2275, y: 1468, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "CALL\nor PUT?" },
    { t: timings.duration || 40.0, x: 2275, y: 1468, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "CALL\nor PUT?" },
  ];

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // ---- BOARD 1: 28 DEC SWEEP & RECOVERY ----
    drawDisplayTitle(ctx, "NIFTY 29 DEC EXPIRY", 540, 212, { size: 70 }, hFade);
    drawLabel(ctx, "25,163 SWEEP → 25,390 CLOSE", 540, 290, { family: '"Oswald", "Kalam", sans-serif', size: 42, color: INK }, hFade);

    b1Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: 1, skipYLabels: !forceComplete });

    drawLabel(ctx, "SWEEP LOW: 25,164", b1Chart.indexToX(5.2), b1Chart.priceToY(25142), { size: 32, color: RED }, 1);
    drawLabel(ctx, "+110 PTS RECOVERY ↑", b1Chart.indexToX(7.5), b1Chart.priceToY(25425), { size: 33, color: GREEN }, rev(b1.start + 0.6, 0.35));
    drawLabel(ctx, "VIX: 12.95 • BANK NIFTY: 63,392", 672, 1129, { size: 32, color: BLUE }, rev(b1.start + 1.8, 0.35));

    // ---- BOARD 2: EXPIRY GAMEPLAN (25,500 vs 25,200) ----
    const fB2 = rev(b2.start + 0.20, 0.35);
    const fB2Hdr = fB2 * hFade;
    drawDisplayTitle(ctx, "EXPIRY GAMEPLAN: 29 DEC", 1620, 212, { size: 68 }, fB2Hdr);
    drawLabel(ctx, "CALL > 25,500  vs  PUT < 25,200", 1620, 290, { family: '"Oswald", "Kalam", sans-serif', size: 42, color: INK }, fB2Hdr);

    b2Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: fB2, skipYLabels: !forceComplete });

    const aCall = rev(b2.start + 1.0, 0.35) * spotB2Call(t, forceComplete);
    drawLabel(ctx, "CALL OI WALL: 25,450–25,500", b2Chart.indexToX(8.6), b2Chart.priceToY(25530), { size: 32, color: RED }, aCall);
    drawLabel(ctx, "SHORT COVER → 25,650 ↑", b2Chart.indexToX(10.0), b2Chart.priceToY(25675), { size: 33, color: GREEN }, rev(b2.start + 2.6, 0.35) * spotB2Call(t, forceComplete));

    const aPut = rev(b3.start + 0.6, 0.35) * spotB2Put(t, forceComplete);
    drawLabel(ctx, "PUT BREAK < 25,200 → 25,000 ↓", b2Chart.indexToX(9.2), b2Chart.priceToY(25055), { size: 32, color: RED }, aPut);

    const aDec = rev(b4.start + 0.4, 0.35) * spotB2Decay(t, forceComplete);
    drawLabel(ctx, "THETA DECAY BOX", b2Chart.indexToX(8.8), b2Chart.priceToY(25325), { size: 34, color: INK }, aDec);
    drawLabel(ctx, "25,200–25,450 = OPTION BUYER TRAP!", 1758, 1129, { size: 32, color: RED }, rev(b4.start + 1.2, 0.3));

    // ---- BOARD 3: 29 DEC CHECKLIST & INTERACTIVE CTA ----
    const fB3 = rev(b5.start + 0.18, 0.35);
    drawLabel(ctx, "29 DEC EXPIRY PLAN", 2530, 218, { family: '"Oswald", "Kalam", sans-serif', size: 56, color: INK }, fB3);
    drawLabel(ctx, "EXPIRY TRAP OR SHORT COVER?", 2530, 282, { family: '"Oswald", "Kalam", sans-serif', size: 36, color: INK }, fB3);

    drawLabel(ctx, "CALL: 15M > 25,500 → 25,650 ↑", 2662, 414, { size: 33, color: GREEN }, rev(b5.start + 0.35, 0.35));
    drawLabel(ctx, "PUT: BREAK < 25,200 / 25,163 → 25,000 ↓", 2662, 532, { size: 32, color: RED }, rev(b5.start + 0.95, 0.35));

    const fCk = rev(b5.start + 1.5, 0.35);
    drawLabel(ctx, "29 DEC EXPIRY RULES:", 2566, 682, { size: 35, color: INK, align: "left" }, fCk);
    drawLabel(ctx, "1. Skip 9:15 AM 1st Candle", 2566, 764, { size: 32, color: RED, align: "left" }, rev(b5.start + 1.8, 0.3));
    drawLabel(ctx, "2. Avoid 25,200–25,450 Decay Box", 2566, 844, { size: 32, color: BLUE, align: "left" }, rev(b5.start + 2.2, 0.3));
    drawLabel(ctx, "3. Enter Only On 15M Confirm", 2566, 924, { size: 32, color: GREEN, align: "left" }, rev(b5.start + 2.6, 0.3));
    drawLabel(ctx, "VIX: 12.95  |  BANK: 63,392", 2566, 996, { size: 30, color: INK, align: "left" }, rev(b5.start + 2.9, 0.3));
    drawLabel(ctx, "CALL OR PUT? COMMENT BELOW ↓", 2815, 1072, { size: 32, color: INK }, rev(b5.start + 3.1, 0.3));
    drawLabel(ctx, "Educational only • Not financial advice", 2815, 1132, { size: 26, minSize: 26, color: "rgba(24,24,24,0.68)" }, rev(b5.start + 3.3, 0.3));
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
