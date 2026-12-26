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
    createSketchLine,
    createSketchRect,
    createSketchCircle,
    createHighlighterSwipe,
    createHatchedBand,
    createSketchCurveArrow,
    createSketchSparkles,
  } = primitives;

  const INK = PALETTE.ink;
  const BLUE = PALETTE.blue;
  const RED = PALETTE.red;
  const GREEN = PALETTE.green;
  const HILIGHT = PALETTE.highlight;

  const beats = timings.beats || [];
  const beatAt = (i) => beats[i] || { start: i * 8.0, end: i * 8.0 + 8.0 };

  const b0 = beatAt(0); // 0.00 -> 5.25: Broke 4-week 25,500 support range -> 500-pt open
  const b1 = beatAt(1); // 5.25 -> 12.13: -245 pts dump to 25,280 | 42/50 stocks red heatmap
  const b2 = beatAt(2); // 12.13 -> 19.24: Sticky US inflation, INR ~93, Crude $81
  const b3 = beatAt(3); // 19.24 -> 29.28: Below 25,200 -> 25,000 & 24,600 floor
  const b4 = beatAt(4); // 29.28 -> 38.42: Bulls reclaim 25,500-25,600 -> 25,750 bounce
  const b5 = beatAt(5); // 38.42 -> 47.83: Watch GIFT Nifty before 9:15 AM, skip 1st candle, CTA

  const mergePrimitives = (items, penColor = INK) => {
    const segs = items.flatMap((it) => (it?.spans ? it.spans.map((sp) => sp.seg) : []));
    return buildStrokeGroup(segs, { penColor });
  };

  // =========================================================================
  // BOARD 1 (cx = 540) — NIFTY BROKE 4-WEEK 25,500 RANGE BOX
  // =========================================================================
  const b1Swipe = createHighlighterSwipe(152, 272, 776, 48, { color: HILIGHT, seed: 101 });
  const b1Ohlc = [
    { o: 25560, c: 25645, h: 25675, l: 25535 },
    { o: 25645, c: 25595, h: 25668, l: 25560 },
    { o: 25595, c: 25710, h: 25742, l: 25580 },
    { o: 25710, c: 25620, h: 25728, l: 25555 },
    { o: 25620, c: 25695, h: 25730, l: 25590 },
    { o: 25695, c: 25545, h: 25712, l: 25515 },
    { o: 25545, c: 25610, h: 25638, l: 25518 },
    { o: 25610, c: 25280, h: 25622, l: 25252 }, // Breakdown candle snapping below 25,500!
  ];

  const b1Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: 205,
    right: 936,
    top: 374,
    bottom: 965,
    priceRange: [25140, 25820],
    candles: b1Ohlc,
    totalSlots: 13.0,
    bodyWidth: 25,
    yTickCount: 5,
    keyLevels: [
      { price: 25750, label: "25,750", color: INK, showFrom: 0, lineAlpha: 0.42 },
      { price: 25500, label: "25,500", color: BLUE, showFrom: 0, lineAlpha: 0.72 },
      { price: 25280, label: "25,280", color: RED, showFrom: 0, lineAlpha: 0.65 },
    ],
    xLabels: [
      { slot: 1.5, text: "WK 1–2" },
      { slot: 4.9, text: "WK 3–4" },
      { slot: 8.1, text: "BREAK" },
      { slot: 11.4, text: "28 DEC →", highlight: true, color: RED },
    ],
  });

  const b1Axes = b1Chart.buildAxesLayer({ seed: 105 });
  const b1Candles = b1Chart.buildHistoricalCandles(b1Ohlc, { startSlot: 0.7, seed: 108 });
  const b1RangeBox = b1Chart.buildConsolidationBox(0.3, 7.2, 25500, 25750, {
    color: BLUE,
    strokeWidth: 3.4,
    dash: [11, 9],
    seed: 114,
  });
  const b1BreakArrow = b1Chart.buildScenarioArrow(
    [
      [7.7, 25500],
      [9.1, 25365],
      [10.8, 25195],
    ],
    { color: RED, strokeWidth: 6.4, headSize: 20, seed: 120 }
  );
  const b1BreakSpark = createSketchSparkles(b1Chart.indexToX(8.0), b1Chart.priceToY(25492), {
    stroke: RED,
    innerRadius: 10,
    outerRadius: 21,
    seed: 124,
  });
  const b1HookBadge = createSketchRect(410, 1082, 526, 104, {
    stroke: RED,
    strokeWidth: 3.8,
    roughness: 1.0,
    seed: 128,
  });

  // =========================================================================
  // BOARD 2 (cx = 1620) — 42/50 RED HEAT MAP (-245 PTS) + MACRO HEADWINDS
  // =========================================================================
  const b2Swipe = createHighlighterSwipe(1245, 272, 750, 48, { color: HILIGHT, seed: 201 });
  const spotB2Heat = CandlestickChart.spotlightAlpha((t) => t < b2.start || t >= b3.start, { inactiveAlpha: 0.30 });
  const spotB2Macro = CandlestickChart.spotlightAlpha((t) => t >= b2.start, { inactiveAlpha: 0.30 });

  // Top Breadth Heat Map Card (1144..2018, y: 354..626)
  const b2HeatCard = createSketchRect(1144, 354, 874, 274, { stroke: RED, strokeWidth: 4.0, roughness: 1.0, seed: 205 });

  // Visual 10x5 (50-stock) Heat Map grid: 42 Red + 8 Green sketched tiles!
  const heatTiles = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 10; c++) {
      const idx = r * 10 + c;
      const isGreen = idx >= 42;
      const tx = 1172 + c * 41;
      const ty = 422 + r * 36;
      heatTiles.push(
        createHatchedBand(tx, ty, 33, 28, {
          stroke: isGreen ? GREEN : RED,
          borderWidth: 2.2,
          hatchGap: 8,
          seed: 220 + idx,
        })
      );
    }
  }
  const b2HeatGrid = mergePrimitives(heatTiles, RED);
  const b2DumpBox = createHatchedBand(1616, 422, 374, 182, { stroke: RED, borderWidth: 3.4, hatchGap: 16, seed: 280 });

  // Lower 3 Macro Pressure Cards strictly above Stickman + ? cloud (y: 656..944, gap > 80px above head/cloud!)
  const b2MacFed = createSketchRect(1144, 656, 278, 288, { stroke: RED, strokeWidth: 3.8, roughness: 1.0, seed: 284 });
  const b2MacInr = createSketchRect(1442, 656, 278, 288, { stroke: BLUE, strokeWidth: 3.8, roughness: 1.0, seed: 286 });
  const b2MacOil = createSketchRect(1740, 656, 278, 288, { stroke: RED, strokeWidth: 3.8, roughness: 1.0, seed: 288 });

  const b2MacIcons = mergePrimitives(
    [
      // US Inflation downward Santa cancellation cross
      createSketchCircle(1283, 768, 38, 38, { stroke: RED, strokeWidth: 3.2, seed: 290 }),
      createSketchLine(1254, 740, 1312, 796, { stroke: RED, strokeWidth: 4.5, seed: 291 }),
      // Rupee rising curve (92.5 -> 93)
      createSketchCurveArrow(
        [
          [1495, 796],
          [1578, 778],
          [1665, 738],
        ],
        { stroke: RED, strokeWidth: 5.0, headSize: 15, seed: 293 }
      ),
      // Crude oil rising pressure arrow ($81)
      createSketchCurveArrow(
        [
          [1805, 798],
          [1878, 774],
          [1945, 736],
        ],
        { stroke: RED, strokeWidth: 5.0, headSize: 15, seed: 295 }
      ),
    ],
    RED
  );
  const b2MacroBadge = createSketchRect(1490, 1072, 528, 104, { stroke: INK, strokeWidth: 3.8, roughness: 1.0, seed: 298 });

  // =========================================================================
  // BOARD 3 (cx = 2700) — MONDAY GAMEPLAN: BEAR SLIDE vs BULL RECLAIM
  // =========================================================================
  const b3Swipe = createHighlighterSwipe(2335, 272, 730, 48, { color: HILIGHT, seed: 301 });
  const b3Ohlc = [
    { o: 25620, c: 25570, h: 25655, l: 25535 },
    { o: 25570, c: 25610, h: 25635, l: 25540 },
    { o: 25610, c: 25510, h: 25628, l: 25480 },
    { o: 25510, c: 25435, h: 25525, l: 25405 },
    { o: 25435, c: 25365, h: 25455, l: 25335 },
    { o: 25365, c: 25320, h: 25385, l: 25290 },
    { o: 25320, c: 25280, h: 25345, l: 25248 },
  ];

  const b3Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 2,
    axisX: width * 2 + 205,
    right: width * 2 + 936,
    top: 374,
    bottom: 985,
    priceRange: [24500, 25850],
    candles: b3Ohlc,
    totalSlots: 13.5,
    bodyWidth: 23,
    yTickCount: 5,
    keyLevels: [
      { price: 25750, label: "25,750", color: GREEN, showFrom: b4.start + 3.2, lineAlpha: 0.48 },
      { price: 25550, label: "25,550", color: BLUE, showFrom: b4.start + 0.1, lineAlpha: 0.56 },
      { price: 25280, label: "25,280", color: INK, showFrom: b3.start + 0.1, lineAlpha: 0.68 },
      { price: 25200, label: "25,200", color: RED, showFrom: b3.start + 0.8, lineAlpha: 0.56 },
      { price: 25000, label: "25,000", color: RED, showFrom: b3.start + 2.4, lineAlpha: 0.56 },
      { price: 24600, label: "24,600", color: RED, showFrom: b3.start + 4.8, lineAlpha: 0.56 },
    ],
    xLabels: [
      { slot: 1.5, text: "DUMP" },
      { slot: 4.8, text: "25,280" },
      { slot: 8.4, text: "TRIGGER" },
      { slot: 12.0, text: "28 DEC →", highlight: true, color: BLUE },
    ],
  });

  const spotB3Bear = CandlestickChart.spotlightAlpha((t) => t < b4.start, { inactiveAlpha: 0.25 });
  const spotB3Bull = CandlestickChart.spotlightAlpha((t) => t >= b4.start, { inactiveAlpha: 0.25 });

  const b3Axes = b3Chart.buildAxesLayer({ seed: 304 });
  const b3Candles = b3Chart.buildHistoricalCandles(b3Ohlc, { startSlot: 0.7, seed: 308 });
  const b3ReclaimBand = b3Chart.buildZoneBand(25500, 25600, {
    kind: "hatched",
    color: BLUE,
    startSlot: 3.0,
    endSlot: 13.0,
    hatchGap: 15,
    seed: 312,
  });
  const b3FloorBand = b3Chart.buildZoneBand(24540, 24640, {
    kind: "bedrock",
    color: RED,
    startSlot: 2.0,
    endSlot: 13.0,
    seed: 318,
  });

  // Bearish Path (below 25,200 -> 25,000 -> dashed deeper 24,600)
  const b3BearArrow = b3Chart.buildScenarioArrow(
    [
      [7.1, 25280],
      [8.3, 25175],
      [10.2, 24985],
    ],
    { color: RED, strokeWidth: 6.4, headSize: 20, seed: 324 }
  );
  const b3BearDeep = b3Chart.buildScenarioArrow(
    [
      [10.2, 24985],
      [11.3, 24790],
      [12.3, 24615],
    ],
    { color: RED, strokeWidth: 5.2, headSize: 18, dash: [13, 8], seed: 328 }
  );

  // Bullish Reclaim Path (reclaim 25,500-25,600 -> relief bounce 25,750)
  const b3BullArrow = b3Chart.buildScenarioArrow(
    [
      [7.1, 25280],
      [9.2, 25535],
      [10.6, 25610],
      [12.3, 25760],
    ],
    { color: GREEN, strokeWidth: 6.4, headSize: 20, seed: 334 }
  );
  const b3BullSparks = createSketchSparkles(b3Chart.indexToX(12.4), b3Chart.priceToY(25772), {
    stroke: GREEN,
    innerRadius: 10,
    outerRadius: 21,
    seed: 338,
  });
  const b3PlanBadge = createSketchRect(2570, 1084, 536, 104, { stroke: BLUE, strokeWidth: 3.8, roughness: 1.0, seed: 342 });

  // =========================================================================
  // BOARD 4 (cx = 3780) — MONDAY 9:15 AM SUMMARY & CTA COVER
  // =========================================================================
  const b4Swipe = createHighlighterSwipe(3358, 250, 505, 46, { color: HILIGHT, seed: 401 });
  const b4BearBar = createHatchedBand(3318, 374, 848, 102, { stroke: RED, borderWidth: 3.6, hatchGap: 15, seed: 406 });
  const b4BullBar = createHatchedBand(3318, 498, 848, 102, { stroke: GREEN, borderWidth: 3.6, hatchGap: 15, seed: 410 });
  const b4RulesCard = createSketchRect(3614, 646, 562, 558, { stroke: INK, strokeWidth: 4.0, roughness: 1.05, seed: 416 });
  const b4CtaHi = createHighlighterSwipe(3642, 1110, 506, 56, { color: HILIGHT, seed: 420 });
  const b4BrandCta = brand.createCtaStampItem(4066, 198, 148, { frameColor: HILIGHT, seed: 920 });

  // =========================================================================
  // PROGRESSIVE STROKES (2x Speed + Frame-1 Pre-Reveal)
  // =========================================================================
  stage
    // Board 1 (0 -> 5.25s)
    .addStrokeLayer({ id: "b1_sw", start: 0, end: 0.65, preReveal: true, zIndex: 2, item: b1Swipe })
    .addStrokeLayer({ id: "b1_ax", start: 0, end: 0.85, preReveal: true, zIndex: 3, item: b1Axes })
    .addStrokeLayer({ id: "b1_cd", start: 0, end: 1.0, preReveal: true, zIndex: 5, item: b1Candles })
    .addStrokeLayer({ id: "b1_rb", start: 0, end: 0.9, preReveal: true, zIndex: 6, item: b1RangeBox })
    .addStrokeLayer({ id: "b1_ba", start: 1.2, end: 3.3, zIndex: 8, item: b1BreakArrow })
    .addStrokeLayer({ id: "b1_bs", start: 2.0, end: 2.9, zIndex: 9, item: b1BreakSpark })
    .addStrokeLayer({ id: "b1_hb", start: 3.1, end: 4.7, zIndex: 6, item: b1HookBadge })

    // Board 2 (5.25 -> 19.24s)
    .addStrokeLayer({ id: "b2_sw", start: b1.start + 0.30, end: b1.start + 0.85, zIndex: 2, item: b2Swipe })
    .addStrokeLayer({ id: "b2_hc", start: b1.start + 0.35, end: b1.start + 1.3, zIndex: 5, item: b2HeatCard, alphaFn: spotB2Heat })
    .addStrokeLayer({ id: "b2_hg", start: b1.start + 1.1, end: b1.start + 3.2, zIndex: 6, item: b2HeatGrid, alphaFn: spotB2Heat })
    .addStrokeLayer({ id: "b2_db", start: b1.start + 1.9, end: b1.start + 4.1, zIndex: 6, item: b2DumpBox, alphaFn: spotB2Heat })
    .addStrokeLayer({ id: "b2_mf", start: b2.start + 0.25, end: b2.start + 1.9, zIndex: 5, item: b2MacFed, alphaFn: spotB2Macro })
    .addStrokeLayer({ id: "b2_mi", start: b2.start + 1.7, end: b2.start + 3.2, zIndex: 5, item: b2MacInr, alphaFn: spotB2Macro })
    .addStrokeLayer({ id: "b2_mo", start: b2.start + 3.0, end: b2.start + 4.5, zIndex: 5, item: b2MacOil, alphaFn: spotB2Macro })
    .addStrokeLayer({ id: "b2_mc", start: b2.start + 2.2, end: b2.start + 5.5, zIndex: 7, item: b2MacIcons, alphaFn: spotB2Macro })
    .addStrokeLayer({ id: "b2_mb", start: b2.start + 5.2, end: b2.end - 0.5, zIndex: 6, item: b2MacroBadge })

    // Board 3 (19.24 -> 38.42s)
    .addStrokeLayer({ id: "b3_sw", start: b3.start + 0.30, end: b3.start + 0.85, zIndex: 2, item: b3Swipe })
    .addStrokeLayer({ id: "b3_ax", start: b3.start + 0.25, end: b3.start + 1.2, zIndex: 3, item: b3Axes })
    .addStrokeLayer({ id: "b3_cd", start: b3.start + 0.45, end: b3.start + 2.0, zIndex: 5, item: b3Candles })
    .addStrokeLayer({ id: "b3_br", start: b3.start + 2.2, end: b3.start + 4.8, zIndex: 8, item: b3BearArrow, alphaFn: spotB3Bear })
    .addStrokeLayer({ id: "b3_fb", start: b3.start + 4.6, end: b3.start + 7.2, zIndex: 4, item: b3FloorBand, alphaFn: spotB3Bear })
    .addStrokeLayer({ id: "b3_bd", start: b3.start + 5.4, end: b3.start + 8.3, zIndex: 8, item: b3BearDeep, alphaFn: spotB3Bear })
    .addStrokeLayer({ id: "b3_rz", start: b4.start + 0.3, end: b4.start + 2.8, zIndex: 4, item: b3ReclaimBand, alphaFn: spotB3Bull })
    .addStrokeLayer({ id: "b3_bu", start: b4.start + 2.6, end: b4.start + 6.4, zIndex: 9, item: b3BullArrow, alphaFn: spotB3Bull })
    .addStrokeLayer({ id: "b3_bs", start: b4.start + 5.8, end: b4.start + 7.0, zIndex: 10, item: b3BullSparks, alphaFn: spotB3Bull })
    .addStrokeLayer({ id: "b3_pb", start: b4.start + 6.2, end: b4.end - 0.5, zIndex: 6, item: b3PlanBadge })

    // Board 4 (38.42 -> 47.83s)
    .addStrokeLayer({ id: "b4_sw", start: b5.start + 0.30, end: b5.start + 0.85, zIndex: 2, item: b4Swipe })
    .addStrokeLayer({ id: "b4_bb", start: b5.start + 0.45, end: b5.start + 1.8, zIndex: 4, item: b4BearBar })
    .addStrokeLayer({ id: "b4_bu", start: b5.start + 1.7, end: b5.start + 3.0, zIndex: 4, item: b4BullBar })
    .addStrokeLayer({ id: "b4_rc", start: b5.start + 2.8, end: b5.start + 5.3, zIndex: 6, item: b4RulesCard })
    .addStrokeLayer({ id: "b4_hi", start: b5.start + 5.6, end: b5.start + 7.3, zIndex: 7, item: b4CtaHi })
    .addStrokeLayer({ id: "b4_ct", start: b5.start + 0.6, end: b5.start + 2.1, zIndex: 11, item: b4BrandCta });

  // =========================================================================
  // ANCHOR-LOCKED CAMERA DIRECTOR (Crisp headers below 182px scrim!)
  // =========================================================================
  const camShots = [
    // Board 1: 1.0x Frame 1 -> focus onto 25,500 breakdown candle
    { t: 0, boardIndex: 0, focusX: 540, focusY: 960, zoom: 1.0 },
    { t: 1.65, boardIndex: 0, focusX: 585, focusY: 720, sweetY: 855, zoom: 1.13, holdDrift: 0.015, transitionDur: 0.42, easing: "easeOutQuart" },

    // Board 2: Heat Map focus -> clean Macro Pressure Trio (zero Stickman overlap!)
    { t: b1.start + 0.06, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.46, easing: "easeOutQuart" },
    { t: b1.start + 1.40, boardIndex: 1, focusX: 1620, focusY: 640, sweetY: 805, zoom: 1.08, holdDrift: 0.012, transitionDur: 0.44, easing: "easeOutQuart" },
    { t: b2.start + 0.20, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.44, easing: "easeOutCubic" },

    // Board 3: Bearish 25,200->25,000->24,600 focus -> Bullish 25,500->25,750 Reclaim
    { t: b3.start + 0.06, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.46, easing: "easeOutQuart" },
    { t: b3.start + 2.20, boardIndex: 2, focusX: 2720, focusY: 790, sweetY: 915, zoom: 1.12, holdDrift: 0.014, transitionDur: 0.44, easing: "easeOutQuart" },
    { t: b4.start + 0.20, boardIndex: 2, focusX: 2720, focusY: 675, sweetY: 825, zoom: 1.12, holdDrift: 0.014, transitionDur: 0.44, easing: "easeOutCubic" },

    // Board 4: Clean 1.0x Final Overview & CTA
    { t: b5.start + 0.06, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.46, easing: "easeOutQuart" },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(camShots, t, { width, height });
  const headerZoomFade = (t, force) => (force ? 1 : 1 - smoothstep(1.20, 1.30, getCam(t).zoom));

  for (const id of ["b1_sw", "b2_sw", "b3_sw", "b4_sw"]) {
    const lyr = stage.layers.find((l) => l.id === id);
    if (lyr) lyr.alphaFn = headerZoomFade;
  }

  // =========================================================================
  // INTERACTIVE 2D STICKMAN NARRATOR RIG
  // =========================================================================
  const stickScale = Number(((height * 0.185) / 350).toFixed(3));
  const stickKeyframes = [
    { t: 0, x: 205, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 750, y: 690 } },
    { t: b1.start + 0.30, x: 1235, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1750, y: 520 } },
    { t: b2.start + 0.25, x: 1235, y: 1438, scale: stickScale, pose: "THINKING", thought: "?", speech: "", pointTarget: { x: 1580, y: 840 } },
    { t: b3.start + 0.30, x: 2295, y: 1440, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 2805, y: 780 } },
    { t: b4.start + 0.25, x: 2295, y: 1440, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 2820, y: 590 } },
    { t: b5.start + 0.25, x: 3355, y: 1434, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "BULLISH\nor BEARISH?" },
    { t: timings.duration || 47.83, x: 3355, y: 1434, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "BULLISH\nor BEARISH?" },
  ];

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // ---- BOARD 1: NIFTY MONDAY ALERT (25,500 BREAKDOWN) ----
    drawDisplayTitle(ctx, "NIFTY MONDAY ALERT!", 540, 212, { size: 74 }, hFade);
    drawDisplayTitle(ctx, "28 DEC 2026 • 500-PT MOVE", 540, 294, { size: 46 }, hFade);

    b1Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: 1, skipYLabels: !forceComplete });

    drawLabel(ctx, "4-WK RANGE (25,500–25,750)", b1Chart.indexToX(4.3), b1Chart.priceToY(25775), { size: 32, color: BLUE }, 1);
    drawLabel(ctx, "RANGE BROKEN! ↓", b1Chart.indexToX(9.2), b1Chart.priceToY(25385), { size: 33, color: RED }, rev(1.3, 0.35));
    drawLabel(ctx, "MONDAY OPEN = NEXT 500 PTS", 673, 1134, { size: 33, color: RED }, rev(3.2, 0.35));

    // ---- BOARD 2: 25,280 CLOSE HEATMAP + MACRO HEADWINDS ----
    const fB2 = rev(b1.start + 0.30, 0.35);
    const fB2Hdr = fB2 * hFade;
    drawDisplayTitle(ctx, "25,280 CLOSE | 42/50 RED", 1620, 212, { size: 72 }, fB2Hdr);
    drawDisplayTitle(ctx, "US INFLATION + RUPEE PRESSURE", 1620, 294, { size: 42 }, fB2Hdr);

    const aHeat = rev(b1.start + 0.5, 0.35) * spotB2Heat(t, forceComplete);
    drawLabel(ctx, "NIFTY 50 BREADTH HEATMAP (PRE-HOLIDAY DUMP):", 1581, 388, { size: 32, color: RED }, aHeat);
    drawLabel(ctx, "-245 PTS", 1803, 466, { size: 44, color: RED }, rev(b1.start + 1.9, 0.35) * spotB2Heat(t, forceComplete));
    drawLabel(ctx, "CLOSE: 25,280", 1803, 520, { size: 33, color: INK }, rev(b1.start + 2.3, 0.35) * spotB2Heat(t, forceComplete));
    drawLabel(ctx, "42 / 50 STOCKS RED", 1803, 572, { size: 33, color: RED }, rev(b1.start + 2.7, 0.35) * spotB2Heat(t, forceComplete));

    const aMac = spotB2Macro(t, forceComplete);
    drawLabel(ctx, "1. US INFLATION", 1283, 695, { size: 32, color: RED }, rev(b2.start + 0.4, 0.35) * aMac);
    drawLabel(ctx, "No Santa Rally!", 1283, 855, { size: 32, color: INK }, rev(b2.start + 1.0, 0.35) * aMac);
    drawLabel(ctx, "Sticky Fed Rate", 1283, 905, { size: 30, color: RED }, rev(b2.start + 1.4, 0.35) * aMac);

    drawLabel(ctx, "2. USD / INR", 1581, 695, { size: 32, color: BLUE }, rev(b2.start + 1.8, 0.35) * aMac);
    drawLabel(ctx, "92.5 – 93.0", 1581, 855, { size: 34, color: RED }, rev(b2.start + 2.4, 0.35) * aMac);
    drawLabel(ctx, "Rupee Pressure ↑", 1581, 905, { size: 30, color: INK }, rev(b2.start + 2.8, 0.35) * aMac);

    drawLabel(ctx, "3. CRUDE OIL", 1879, 695, { size: 32, color: RED }, rev(b2.start + 3.1, 0.35) * aMac);
    drawLabel(ctx, "$81 / bbl", 1879, 855, { size: 34, color: RED }, rev(b2.start + 3.7, 0.35) * aMac);
    drawLabel(ctx, "Costs Elevated", 1879, 905, { size: 30, color: INK }, rev(b2.start + 4.1, 0.35) * aMac);

    drawLabel(ctx, "GLOBAL PRESSURE BUILDING ↓", 1754, 1124, { size: 33, color: RED }, rev(b2.start + 5.2, 0.35));

    // ---- BOARD 3: MONDAY GAMEPLAN CANDLESTICK CHART ----
    const fB3 = rev(b3.start + 0.30, 0.35);
    const fB3Hdr = fB3 * hFade;
    drawDisplayTitle(ctx, "MONDAY GAMEPLAN LEVELS", 2700, 212, { size: 72 }, fB3Hdr);
    drawDisplayTitle(ctx, "BELOW 25,200 vs ABOVE 25,500", 2700, 294, { size: 42 }, fB3Hdr);

    b3Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: fB3, skipYLabels: !forceComplete });

    const aBear = rev(b3.start + 2.3, 0.35) * spotB3Bear(t, forceComplete);
    drawLabel(ctx, "SLIPS < 25,200 → FAST TO 25,000", b3Chart.indexToX(8.6), b3Chart.priceToY(25120), { size: 32, color: RED }, aBear);
    drawLabel(ctx, "24,600 DEEPER FLOOR", b3Chart.indexToX(8.3), b3Chart.priceToY(24600), { size: 32, color: RED }, rev(b3.start + 4.9, 0.35) * spotB3Bear(t, forceComplete));

    const aBull = rev(b4.start + 0.5, 0.35) * spotB3Bull(t, forceComplete);
    drawLabel(ctx, "RECLAIM 25,500–25,600", b3Chart.indexToX(8.2), b3Chart.priceToY(25550), { size: 32, color: BLUE }, aBull);
    drawLabel(ctx, "RELIEF BOUNCE → 25,750 ↑", b3Chart.indexToX(9.7), b3Chart.priceToY(25792), { size: 33, color: GREEN }, rev(b4.start + 3.6, 0.35) * spotB3Bull(t, forceComplete));
    drawLabel(ctx, "WAIT FOR TRIGGER BREAK ✓", 2838, 1136, { size: 33, color: BLUE }, rev(b4.start + 6.3, 0.35));

    // ---- BOARD 4: SAVE FOR MONDAY 9:15 AM + CTA COVER ----
    const fB4 = rev(b5.start + 0.30, 0.35);
    drawDisplayTitle(ctx, "SAVE FOR MONDAY 9:15 AM", 3612, 206, { size: 52 }, fB4);
    drawDisplayTitle(ctx, "28 DEC 2026 • KEY LEVELS", 3612, 272, { size: 39 }, fB4);

    drawLabel(ctx, "BEARISH:  < 25,200 → 25,000  |  FLOOR: 24,600", 3742, 425, { size: 32, color: RED }, rev(b5.start + 0.6, 0.35));
    drawLabel(ctx, "BULLISH:  RECLAIM 25,500–600 → 25,750 ↑", 3742, 549, { size: 32, color: GREEN }, rev(b5.start + 1.8, 0.35));

    const fCk = rev(b5.start + 2.8, 0.35);
    drawLabel(ctx, "MONDAY 9:15 AM CHECKLIST:", 3648, 705, { size: 35, color: INK, align: "left" }, fCk);
    drawLabel(ctx, "✓  Watch GIFT NIFTY before 9:15", 3648, 788, { size: 32, color: BLUE, align: "left" }, rev(b5.start + 3.2, 0.3));
    drawLabel(ctx, "✕  Don't chase the 1st candle!", 3648, 868, { size: 32, color: RED, align: "left" }, rev(b5.start + 3.7, 0.3));
    drawLabel(ctx, "✓  Let 25,200 or 25,500 confirm", 3648, 948, { size: 32, color: GREEN, align: "left" }, rev(b5.start + 4.3, 0.3));
    drawLabel(ctx, "✓  Save levels for Monday open", 3648, 1028, { size: 32, color: INK, align: "left" }, rev(b5.start + 4.9, 0.3));
    drawLabel(ctx, "DROP BULLISH OR BEARISH ↓", 3895, 1138, { size: 32, color: INK }, rev(b5.start + 5.6, 0.3));
  }

  return {
    getCamera: (t) => getCam(t),
    getStickman: (t, speechState) => ({
      ...Stickman2D.sampleKeyframes(stickKeyframes, t, speechState),
      speechState,
    }),
    getPinnedChart: (t) => {
      if (t < b1.start + 0.35) {
        return { chart: b1Chart, opacity: 1 - smoothstep(b1.start, b1.start + 0.35, t) };
      }
      if (t >= b3.start + 0.15 && t < b5.start + 0.35) {
        const enter = smoothstep(b3.start + 0.15, b3.start + 0.55, t);
        const exit = 1 - smoothstep(b5.start, b5.start + 0.35, t);
        return { chart: b3Chart, opacity: Math.min(enter, exit) };
      }
      return null;
    },
    renderBoardExtras,
    getCoverCamera: () => ({ x: 3780, y: 960, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 3355,
      y: 1434,
      scale: stickScale,
      pose: "ASKING_VIEWER",
      mouth: "smile",
      speech: "BULLISH\nor BEARISH?",
    }),
  };
}
