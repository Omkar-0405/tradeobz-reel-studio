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
  const beatAt = (i) => beats[i] || { start: i * 3.0, end: i * 3.0 + 3.0 };

  const b0 = beatAt(0);  // 0.00 -> 2.93: Why NIFTY 50 setups fail
  const b1 = beatAt(1);  // 2.93 -> 7.61: 15M breakout -> instant entry without confirm
  const b2 = beatAt(2);  // 7.61 -> 9.13: SL HIT!
  const b3 = beatAt(3);  // 9.13 -> 10.44: Wrong sequence (chart not wrong)
  const b4 = beatAt(4);  // 10.44 -> 15.14: 3 clean timeframes, zero indicators
  const b5 = beatAt(5);  // 15.14 -> 17.22: 1. 1H Bias first
  const b6 = beatAt(6);  // 17.22 -> 21.24: 2. 15M liquidity sweeps + key zones
  const b7 = beatAt(7);  // 21.24 -> 24.74: 3. Wait for 1M CHOCH / BOS
  const b8 = beatAt(8);  // 24.74 -> 26.24: Don't rush entries
  const b9 = beatAt(9);  // 26.24 -> 31.26: SL stays outside 15M zone
  const b10 = beatAt(10); // 31.26 -> 32.62: Patience = Edge, wait for structure
  const b11 = beatAt(11); // 32.62 -> 36.41: Save this 3-step rule

  const mergePrimitives = (items, penColor = INK) => {
    const segs = items.flatMap((it) => (it?.spans ? it.spans.map((sp) => sp.seg) : []));
    return buildStrokeGroup(segs, { penColor });
  };

  // =========================================================================
  // BOARD 1 (cx = 540) — WHY NIFTY 50 SETUPS FAIL (15M BREAKOUT TRAP -> SL HIT)
  // =========================================================================
  const b1Swipe = createHighlighterSwipe(150, 268, 780, 48, { color: HILIGHT, seed: 101 });

  const b1PreCandles = [
    { o: 25620, c: 25660, h: 25678, l: 25605 },
    { o: 25660, c: 25635, h: 25675, l: 25612 },
    { o: 25635, c: 25695, h: 25715, l: 25625 },
    { o: 25695, c: 25668, h: 25710, l: 25648 },
    { o: 25668, c: 25728, h: 25742, l: 25660 },
    { o: 25728, c: 25702, h: 25738, l: 25688 },
  ];
  const b1FakeCandle = [{ o: 25702, c: 25782, h: 25805, l: 25695 }];
  const b1SnapCandles = [
    { o: 25782, c: 25665, h: 25790, l: 25642 },
    { o: 25665, c: 25575, h: 25680, l: 25552 },
    { o: 25575, c: 25535, h: 25595, l: 25518 },
  ];

  const b1Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: 205,
    right: 936,
    top: 374,
    bottom: 970,
    priceRange: [25480, 25850],
    candles: [...b1PreCandles, ...b1FakeCandle, ...b1SnapCandles],
    totalSlots: 12.2,
    bodyWidth: 25,
    yTickCount: 5,
    keyLevels: [
      { price: 25745, label: "15M LID", color: BLUE, showFrom: 0, lineAlpha: 0.72 },
      { price: 25782, label: "BUY TRAP", color: INK, showFrom: b1.start + 1.0, lineAlpha: 0.45 },
      { price: 25565, label: "SL HIT", color: RED, showFrom: b2.start, lineAlpha: 0.72 },
    ],
    xLabels: [
      { slot: 1.0, text: "09:15" },
      { slot: 4.5, text: "15M RANGE" },
      { slot: 7.2, text: "FAKEOUT" },
      { slot: 10.4, text: "SL HIT!", highlight: true, color: RED },
    ],
  });

  const b1Axes = b1Chart.buildAxesLayer({ seed: 105 });
  const b1Hist = b1Chart.buildHistoricalCandles(b1PreCandles, { startSlot: 0.7, seed: 108 });
  const b1LidBand = b1Chart.buildZoneBand(25735, 25758, {
    kind: "hatched",
    color: BLUE,
    startSlot: 0.2,
    endSlot: 11.4,
    hatchGap: 15,
    seed: 112,
  });
  const b1TrapBar = b1Chart.buildProjectedCandles(6.7, 25702, [{ steps: 1, end: 25782, wick: 22 }], {
    color: GREEN,
    seed: 118,
  });
  const b1BuyRing = createSketchCircle(b1Chart.indexToX(6.7), b1Chart.priceToY(25782), 28, 28, {
    stroke: RED,
    strokeWidth: 3.6,
    seed: 122,
  });
  const b1DumpArrow = b1Chart.buildScenarioArrow(
    [
      [6.9, 25785],
      [8.3, 25690],
      [9.9, 25530],
    ],
    { color: RED, strokeWidth: 6.4, headSize: 20, seed: 126 }
  );
  const b1SlFlash = createSketchSparkles(b1Chart.indexToX(9.9), b1Chart.priceToY(25530), {
    stroke: RED,
    innerRadius: 11,
    outerRadius: 23,
    seed: 130,
  });
  const b1WrongCross = mergePrimitives(
    [
      createSketchLine(440, 1082, 920, 1172, { stroke: RED, strokeWidth: 5.5, seed: 134 }),
      createSketchRect(410, 1080, 526, 98, { stroke: RED, strokeWidth: 3.8, roughness: 1.0, seed: 136 }),
    ],
    RED
  );

  // =========================================================================
  // BOARD 2 (cx = 1620) — 3 TIMEFRAMES, ZERO INDICATORS -> 1. 1H BIAS FIRST
  // =========================================================================
  const b2Swipe = createHighlighterSwipe(1245, 268, 750, 48, { color: HILIGHT, seed: 201 });
  const spotB2All = CandlestickChart.spotlightAlpha((t) => t < b5.start || t >= b6.start, { inactiveAlpha: 0.30 });
  const spotB2Bias = CandlestickChart.spotlightAlpha((t) => t >= b5.start, { inactiveAlpha: 0.35 });

  // 3 Top Framework Columns (`1H` | `15M` | `1M`, strictly above lower mini chart & Stickman)
  const b2Col1H = createSketchRect(1138, 356, 286, 258, { stroke: BLUE, strokeWidth: 4.0, roughness: 1.0, seed: 205 });
  const b2Col15M = createSketchRect(1477, 356, 286, 258, { stroke: RED, strokeWidth: 4.0, roughness: 1.0, seed: 207 });
  const b2Col1M = createSketchRect(1816, 356, 286, 258, { stroke: GREEN, strokeWidth: 4.0, roughness: 1.0, seed: 209 });

  const b2Arrows = mergePrimitives(
    [
      createSketchCurveArrow([[1428, 485], [1450, 480], [1472, 485]], { stroke: INK, strokeWidth: 4.2, headSize: 13, seed: 213 }),
      createSketchCurveArrow([[1767, 485], [1789, 480], [1811, 485]], { stroke: INK, strokeWidth: 4.2, headSize: 13, seed: 215 }),
    ],
    INK
  );

  // Clean Lower-Right 1H NIFTY Bias Mini-Chart (`1380..2020, y: 690..1085` clears Stickman head on left!)
  const b2BiasOhlc = CandlestickChart.synthesizeSwings(25460, [
    { steps: 3, end: 25640, wick: 28 },
    { steps: 2, end: 25575, wick: 24 },
    { steps: 3, end: 25790, wick: 30 },
  ], 220);
  const b2BiasChart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 1,
    axisX: 1465,
    right: 2018,
    top: 692,
    bottom: 1085,
    priceRange: [25400, 25860],
    candles: b2BiasOhlc,
    totalSlots: 10.5,
    bodyWidth: 22,
    yTickCount: 4,
    keyLevels: [
      { price: 25790, label: "1H HIGH ↑", color: GREEN, showFrom: b5.start + 0.1 },
      { price: 25575, label: "1H HL", color: BLUE, showFrom: b4.start + 0.5 },
    ],
    xLabels: [
      { slot: 1.5, text: "1H OPEN" },
      { slot: 5.5, text: "HH / HL" },
      { slot: 9.0, text: "1H BIAS →", highlight: true, color: BLUE },
    ],
  });

  const b2BiasAxes = b2BiasChart.buildAxesLayer({ seed: 224 });
  const b2BiasCandles = b2BiasChart.buildHistoricalCandles(b2BiasOhlc, { startSlot: 0.7, seed: 226 });
  const b2BiasArrow = b2BiasChart.buildScenarioArrow(
    [
      [1.0, 25470],
      [4.5, 25595],
      [8.8, 25825],
    ],
    { color: BLUE, strokeWidth: 6.2, headSize: 20, seed: 230 }
  );

  // =========================================================================
  // BOARD 3 (cx = 2700) — 15M LIQUIDITY + ZONES -> 1M CHOCH -> SL OUTSIDE ZONE
  // =========================================================================
  const b3Swipe = createHighlighterSwipe(2335, 268, 730, 48, { color: HILIGHT, seed: 301 });
  const b3CandlesData = [
    { o: 25740, c: 25695, h: 25755, l: 25680 },
    { o: 25695, c: 25645, h: 25710, l: 25625 },
    { o: 25645, c: 25662, h: 25678, l: 25615 },
    { o: 25662, c: 25612, h: 25672, l: 25592 }, // 15M sweep wick into 15M Key Zone!
    { o: 25612, c: 25582, h: 25622, l: 25565 }, // Sweep wick bottom
    { o: 25582, c: 25632, h: 25646, l: 25575 },
    { o: 25632, c: 25685, h: 25698, l: 25624 }, // Breaks above 1M CHOCH line (25,665)
    { o: 25685, c: 25668, h: 25695, l: 25655 }, // Clean retest
  ];

  const b3Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 2,
    axisX: width * 2 + 205,
    right: width * 2 + 936,
    top: 374,
    bottom: 985,
    priceRange: [25500, 25840],
    candles: b3CandlesData,
    totalSlots: 12.2,
    bodyWidth: 24,
    yTickCount: 5,
    keyLevels: [
      { price: 25800, label: "TARGET ↑", color: GREEN, showFrom: b7.start + 1.8, lineAlpha: 0.45 },
      { price: 25665, label: "1M CHOCH", color: BLUE, showFrom: b7.start + 0.1, lineAlpha: 0.68 },
      { price: 25595, label: "15M ZONE", color: INK, showFrom: b6.start + 0.1, lineAlpha: 0.42 },
      { price: 25540, label: "SAFE SL", color: RED, showFrom: b9.start + 0.1, lineAlpha: 0.72 },
    ],
    xLabels: [
      { slot: 1.5, text: "15M" },
      { slot: 4.5, text: "SWEEP" },
      { slot: 7.4, text: "1M CHOCH" },
      { slot: 10.6, text: "ENTRY →", highlight: true, color: GREEN },
    ],
  });

  const b3Axes = b3Chart.buildAxesLayer({ seed: 304 });
  const b3Hist = b3Chart.buildHistoricalCandles(b3CandlesData.slice(0, 4), { startSlot: 0.7, seed: 308 });
  const b3Zone15m = b3Chart.buildZoneBand(25570, 25620, {
    kind: "bedrock",
    color: GREEN,
    startSlot: 1.5,
    endSlot: 11.4,
    seed: 312,
  });
  const b3SweepCandle = b3Chart.buildProjectedCandles(4.7, 25612, [{ steps: 1, end: 25582, wick: 18 }], {
    color: RED,
    seed: 316,
  });
  const b3ChochCandles = b3Chart.buildProjectedCandles(5.7, 25582, [
    { steps: 2, end: 25690, wick: 14 },
    { steps: 1, end: 25670, wick: 12 },
    { steps: 2, end: 25805, wick: 16 },
  ], { color: GREEN, seed: 320 });
  const b3ChochCircle = createSketchCircle(b3Chart.indexToX(6.9), b3Chart.priceToY(25675), 34, 24, {
    stroke: BLUE,
    strokeWidth: 3.4,
    seed: 324,
  });
  const b3EntryArrow = b3Chart.buildScenarioArrow(
    [
      [7.8, 25670],
      [9.4, 25735],
      [11.0, 25808],
    ],
    { color: GREEN, strokeWidth: 6.4, headSize: 20, seed: 328 }
  );
  const b3EntrySpark = createSketchSparkles(b3Chart.indexToX(11.1), b3Chart.priceToY(25820), {
    stroke: GREEN,
    innerRadius: 10,
    outerRadius: 21,
    seed: 332,
  });
  const b3SlBox = b3Chart.buildConsolidationBox(3.5, 9.8, 25518, 25558, {
    color: RED,
    strokeWidth: 3.4,
    dash: [10, 7],
    seed: 336,
  });
  const b3WaitPill = createSketchRect(2568, 1084, 536, 98, { stroke: RED, strokeWidth: 3.8, roughness: 1.0, seed: 340 });

  // =========================================================================
  // BOARD 4 (cx = 3780) — PATIENCE = EDGE + SAVE THIS 3-STEP RULE
  // =========================================================================
  const b4Swipe = createHighlighterSwipe(3360, 250, 500, 46, { color: HILIGHT, seed: 401 });
  const b4TrapTop = createHatchedBand(3318, 370, 848, 96, { stroke: RED, borderWidth: 3.6, hatchGap: 15, seed: 405 });
  const b4RuleCard = createSketchRect(3614, 515, 562, 540, { stroke: INK, strokeWidth: 4.0, roughness: 1.05, seed: 410 });
  const b4SaveHi = createHighlighterSwipe(3640, 1094, 510, 56, { color: HILIGHT, seed: 415 });
  const b4BrandCta = brand.createCtaStampItem(4066, 198, 148, { frameColor: HILIGHT, seed: 920 });

  // =========================================================================
  // PROGRESSIVE STROKES (2x Speed + Frame-1 Pre-Reveal)
  // =========================================================================
  stage
    // Board 1
    .addStrokeLayer({ id: "b1_sw", start: 0, end: 0.6, preReveal: true, zIndex: 2, item: b1Swipe })
    .addStrokeLayer({ id: "b1_ax", start: 0, end: 0.8, preReveal: true, zIndex: 3, item: b1Axes })
    .addStrokeLayer({ id: "b1_lb", start: 0, end: 0.85, preReveal: true, zIndex: 4, item: b1LidBand })
    .addStrokeLayer({ id: "b1_hs", start: 0, end: 0.95, preReveal: true, zIndex: 5, item: b1Hist })
    .addStrokeLayer({ id: "b1_tr", start: b1.start + 0.15, end: b1.start + 1.4, zIndex: 6, item: b1TrapBar })
    .addStrokeLayer({ id: "b1_rg", start: b1.start + 1.3, end: b1.start + 2.5, zIndex: 7, item: b1BuyRing })
    .addStrokeLayer({ id: "b1_da", start: b2.start + 0.05, end: b2.start + 0.95, zIndex: 8, item: b1DumpArrow })
    .addStrokeLayer({ id: "b1_sf", start: b2.start + 0.65, end: b2.end - 0.1, zIndex: 9, item: b1SlFlash })
    .addStrokeLayer({ id: "b1_wc", start: b3.start + 0.05, end: b3.end - 0.1, zIndex: 9, item: b1WrongCross })

    // Board 2
    .addStrokeLayer({ id: "b2_sw", start: b4.start + 0.25, end: b4.start + 0.85, zIndex: 2, item: b2Swipe })
    .addStrokeLayer({ id: "b2_c1", start: b4.start + 0.35, end: b4.start + 1.4, zIndex: 5, item: b2Col1H })
    .addStrokeLayer({ id: "b2_c2", start: b4.start + 1.2, end: b4.start + 2.2, zIndex: 5, item: b2Col15M, alphaFn: spotB2All })
    .addStrokeLayer({ id: "b2_c3", start: b4.start + 2.0, end: b4.start + 3.0, zIndex: 5, item: b2Col1M, alphaFn: spotB2All })
    .addStrokeLayer({ id: "b2_ar", start: b4.start + 2.8, end: b4.start + 3.8, zIndex: 6, item: b2Arrows, alphaFn: spotB2All })
    .addStrokeLayer({ id: "b2_ax", start: b5.start + 0.05, end: b5.start + 0.75, zIndex: 4, item: b2BiasAxes, alphaFn: spotB2Bias })
    .addStrokeLayer({ id: "b2_cd", start: b5.start + 0.35, end: b5.start + 1.3, zIndex: 5, item: b2BiasCandles, alphaFn: spotB2Bias })
    .addStrokeLayer({ id: "b2_ba", start: b5.start + 1.0, end: b5.end - 0.1, zIndex: 7, item: b2BiasArrow, alphaFn: spotB2Bias })

    // Board 3
    .addStrokeLayer({ id: "b3_sw", start: b6.start + 0.25, end: b6.start + 0.85, zIndex: 2, item: b3Swipe })
    .addStrokeLayer({ id: "b3_ax", start: b6.start + 0.20, end: b6.start + 0.95, zIndex: 3, item: b3Axes })
    .addStrokeLayer({ id: "b3_zn", start: b6.start + 0.65, end: b6.start + 1.8, zIndex: 4, item: b3Zone15m })
    .addStrokeLayer({ id: "b3_hs", start: b6.start + 0.50, end: b6.start + 1.6, zIndex: 5, item: b3Hist })
    .addStrokeLayer({ id: "b3_sp", start: b6.start + 1.6, end: b6.end - 0.2, zIndex: 6, item: b3SweepCandle })
    .addStrokeLayer({ id: "b3_ch", start: b7.start + 0.15, end: b7.start + 1.8, zIndex: 6, item: b3ChochCandles })
    .addStrokeLayer({ id: "b3_cc", start: b7.start + 1.0, end: b7.start + 2.2, zIndex: 7, item: b3ChochCircle })
    .addStrokeLayer({ id: "b3_ea", start: b7.start + 1.8, end: b7.end - 0.2, zIndex: 8, item: b3EntryArrow })
    .addStrokeLayer({ id: "b3_es", start: b7.end - 0.45, end: b7.end, zIndex: 9, item: b3EntrySpark })
    .addStrokeLayer({ id: "b3_wp", start: b8.start + 0.1, end: b8.end - 0.1, zIndex: 7, item: b3WaitPill })
    .addStrokeLayer({ id: "b3_sl", start: b9.start + 0.2, end: b9.start + 2.0, zIndex: 7, item: b3SlBox })

    // Board 4
    .addStrokeLayer({ id: "b4_sw", start: b10.start + 0.20, end: b10.start + 0.75, zIndex: 2, item: b4Swipe })
    .addStrokeLayer({ id: "b4_tp", start: b10.start + 0.30, end: b11.start + 0.4, zIndex: 4, item: b4TrapTop })
    .addStrokeLayer({ id: "b4_rc", start: b11.start + 0.20, end: b11.start + 1.9, zIndex: 6, item: b4RuleCard })
    .addStrokeLayer({ id: "b4_sh", start: b11.start + 1.9, end: b11.end - 0.4, zIndex: 7, item: b4SaveHi })
    .addStrokeLayer({ id: "b4_ct", start: b10.start + 0.45, end: b11.start + 1.4, zIndex: 11, item: b4BrandCta });

  // =========================================================================
  // ANCHOR-LOCKED CAMERA DIRECTOR
  // =========================================================================
  const camShots = [
    // Board 1: Hook 1.0x -> Breakout BUY Trap zoom -> SL Hit pan -> Wrong Sequence pull
    { t: 0, boardIndex: 0, focusX: 540, focusY: 960, zoom: 1.0 },
    { t: b1.start + 0.65, boardIndex: 0, focusX: 590, focusY: 575, sweetY: 790, zoom: 1.14, holdDrift: 0.015, transitionDur: 0.42, easing: "easeOutQuart" },
    { t: b2.start + 0.10, boardIndex: 0, focusX: 660, focusY: 750, sweetY: 880, zoom: 1.14, holdDrift: 0.014, transitionDur: 0.38, easing: "easeOutCubic" },

    // Board 2: 3 Timeframes Overview -> 1H Bias mini-chart focus
    { t: b4.start + 0.06, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.45, easing: "easeOutQuart" },
    { t: b5.start + 0.15, boardIndex: 1, focusX: 1690, focusY: 850, sweetY: 930, zoom: 1.12, holdDrift: 0.014, transitionDur: 0.40, easing: "easeOutCubic" },

    // Board 3: 15M Key Zone Sweep -> 1M CHOCH Shift -> Safe SL Box
    { t: b6.start + 0.06, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.45, easing: "easeOutQuart" },
    { t: b7.start + 0.20, boardIndex: 2, focusX: 2750, focusY: 640, sweetY: 825, zoom: 1.13, holdDrift: 0.015, transitionDur: 0.42, easing: "easeOutQuart" },
    { t: b9.start + 0.20, boardIndex: 2, focusX: 2720, focusY: 840, sweetY: 935, zoom: 1.12, holdDrift: 0.014, transitionDur: 0.42, easing: "easeOutCubic" },

    // Board 4: Clean 1.0x Save 3-Step Rule Overview
    { t: b10.start + 0.06, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.45, easing: "easeOutQuart" },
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
    { t: 0, x: 205, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 640, y: 520 } },
    { t: b1.start + 0.20, x: 205, y: 1438, scale: stickScale, pose: "THINKING", thought: "?", speech: "", pointTarget: { x: 615, y: 540 } },
    { t: b2.start + 0.10, x: 205, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 755, y: 830 } },
    { t: b4.start + 0.25, x: 1235, y: 1438, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 1620, y: 500 } },
    { t: b5.start + 0.15, x: 1235, y: 1438, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 1690, y: 850 } },
    { t: b6.start + 0.25, x: 2295, y: 1438, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 2700, y: 820 } },
    { t: b7.start + 0.20, x: 2295, y: 1438, scale: stickScale, pose: "THINKING", thought: "?", speech: "", pointTarget: { x: 2780, y: 630 } },
    { t: b8.start + 0.10, x: 2295, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 2820, y: 1085 } },
    { t: b10.start + 0.20, x: 3355, y: 1434, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 3840, y: 780 } },
    { t: b11.start + 0.15, x: 3355, y: 1434, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "1H → 15M\n→ 1M!" },
    { t: timings.duration || 36.41, x: 3355, y: 1434, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "1H → 15M\n→ 1M!" },
  ];

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // ---- BOARD 1: WHY NIFTY 50 SETUPS FAIL ----
    drawDisplayTitle(ctx, "WHY NIFTY 50 SETUPS FAIL", 540, 212, { size: 70 }, hFade);
    drawDisplayTitle(ctx, "15M BREAKOUT = INSTANT ENTRY?", 540, 294, { size: 42 }, hFade);

    b1Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: 1, skipYLabels: !forceComplete });

    drawLabel(ctx, "15M RESISTANCE LID", b1Chart.indexToX(3.6), b1Chart.priceToY(25765), { size: 32, color: BLUE }, 1);
    drawLabel(ctx, "RETAIL BUY ↑ (NO CONFIRM)", b1Chart.indexToX(6.9), b1Chart.priceToY(25828), { size: 32, color: RED }, rev(b1.start + 1.0, 0.35));
    drawLabel(ctx, "SL HIT! ✕", b1Chart.indexToX(9.7), b1Chart.priceToY(25505), { size: 36, color: RED }, rev(b2.start + 0.25, 0.3));
    drawLabel(ctx, "WRONG SEQUENCE! (NOT CHART)", 673, 1130, { size: 33, color: RED }, rev(b3.start + 0.1, 0.3));

    // ---- BOARD 2: 3 TIMEFRAMES, ZERO INDICATORS ----
    const fB2 = rev(b4.start + 0.25, 0.35);
    const fB2Hdr = fB2 * hFade;
    drawDisplayTitle(ctx, "3 TIMEFRAMES. ZERO INDICATORS.", 1620, 212, { size: 64 }, fB2Hdr);
    drawDisplayTitle(ctx, "CLEAN TOP-DOWN FRAMEWORK", 1620, 294, { size: 42 }, fB2Hdr);

    const aC1 = rev(b4.start + 0.45, 0.35);
    drawLabel(ctx, "STEP 1: 1H", 1281, 405, { size: 36, color: BLUE }, aC1);
    drawLabel(ctx, "Check BIAS", 1281, 472, { size: 32, color: INK }, aC1);
    drawLabel(ctx, "First ↑↓", 1281, 524, { size: 32, color: BLUE }, aC1);

    const aC2 = rev(b4.start + 1.3, 0.35) * spotB2All(t, forceComplete);
    drawLabel(ctx, "STEP 2: 15M", 1620, 405, { size: 36, color: RED }, aC2);
    drawLabel(ctx, "Mark Sweeps", 1620, 472, { size: 32, color: INK }, aC2);
    drawLabel(ctx, "& Key Zones", 1620, 524, { size: 32, color: RED }, aC2);

    const aC3 = rev(b4.start + 2.1, 0.35) * spotB2All(t, forceComplete);
    drawLabel(ctx, "STEP 3: 1M", 1959, 405, { size: 36, color: GREEN }, aC3);
    drawLabel(ctx, "Wait CHOCH", 1959, 472, { size: 32, color: INK }, aC3);
    drawLabel(ctx, "or BOS ✓", 1959, 524, { size: 32, color: GREEN }, aC3);

    const aB2Ch = rev(b5.start + 0.1, 0.3) * spotB2Bias(t, forceComplete);
    b2BiasChart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: aB2Ch, skipYLabels: true });
    drawLabel(ctx, "1H HIGHER-HIGH BIAS ↑", 1740, 668, { size: 32, color: BLUE }, aB2Ch);

    // ---- BOARD 3: 15M ZONES + 1M CHOCH + SAFE SL ----
    const fB3 = rev(b6.start + 0.25, 0.35);
    const fB3Hdr = fB3 * hFade;
    drawDisplayTitle(ctx, "15M ZONES + 1M CONFIRMATION", 2700, 212, { size: 64 }, fB3Hdr);
    drawDisplayTitle(ctx, "SWEEP -> CHOCH -> SAFE SL", 2700, 294, { size: 42 }, fB3Hdr);

    b3Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: fB3, skipYLabels: !forceComplete });

    drawLabel(ctx, "15M LIQUIDITY SWEEP", b3Chart.indexToX(4.4), b3Chart.priceToY(25628), { size: 32, color: RED }, rev(b6.start + 0.9, 0.35));
    drawLabel(ctx, "1M CHOCH / BOS ↑", b3Chart.indexToX(8.4), b3Chart.priceToY(25702), { size: 32, color: BLUE }, rev(b7.start + 0.6, 0.35));
    drawLabel(ctx, "SL OUTSIDE 15M ZONE", b3Chart.indexToX(6.6), b3Chart.priceToY(25538), { size: 32, color: RED }, rev(b9.start + 0.3, 0.35));
    drawLabel(ctx, "DON'T RUSH — WAIT FOR CLOSE!", 2836, 1133, { size: 32, color: RED }, rev(b8.start + 0.1, 0.3));

    // ---- BOARD 4: PATIENCE = EDGE + SAVE THIS 3-STEP RULE ----
    const fB4 = rev(b10.start + 0.20, 0.35);
    drawDisplayTitle(ctx, "SAVE THIS 3-STEP RULE", 3612, 206, { size: 58 }, fB4);
    drawDisplayTitle(ctx, "PATIENCE = EDGE • NIFTY 50", 3612, 272, { size: 40 }, fB4);

    drawLabel(ctx, "✕  NO BLIND 15M BREAKOUTS — WAIT FOR STRUCTURE!", 3742, 418, { size: 32, color: RED }, rev(b10.start + 0.35, 0.3));

    const fCk = rev(b11.start + 0.25, 0.3);
    drawLabel(ctx, "THE 3-TIMEFRAME CHECKLIST:", 3648, 575, { size: 35, color: INK, align: "left" }, fCk);
    drawLabel(ctx, "1. 1H Bias First (Direction)", 3648, 668, { size: 32, color: BLUE, align: "left" }, rev(b11.start + 0.5, 0.3));
    drawLabel(ctx, "2. 15M Liquidity & Key Zones", 3648, 756, { size: 32, color: RED, align: "left" }, rev(b11.start + 0.9, 0.3));
    drawLabel(ctx, "3. 1M CHOCH / BOS Confirmation", 3648, 844, { size: 32, color: GREEN, align: "left" }, rev(b11.start + 1.3, 0.3));
    drawLabel(ctx, "✓  SL Always Outside 15M Zone", 3648, 932, { size: 32, color: INK, align: "left" }, rev(b11.start + 1.7, 0.3));
    drawLabel(ctx, "Zero Indicators Needed!", 3648, 1006, { size: 30, color: BLUE, align: "left" }, rev(b11.start + 2.0, 0.3));

    drawLabel(ctx, "SAVE FOR YOUR NEXT NIFTY SETUP ↓", 3895, 1122, { size: 32, color: INK }, rev(b11.start + 2.1, 0.3));
    drawLabel(ctx, "Educational only • Not financial advice", 3895, 1202, { size: 28, minSize: 28, color: "rgba(24,24,24,0.65)" }, rev(b11.start + 2.3, 0.3));
  }

  return {
    getCamera: (t) => getCam(t),
    getStickman: (t, speechState) => ({
      ...Stickman2D.sampleKeyframes(stickKeyframes, t, speechState),
      speechState,
    }),
    getPinnedChart: (t) => {
      if (t < b4.start + 0.3) {
        return { chart: b1Chart, opacity: 1 - smoothstep(b4.start, b4.start + 0.3, t) };
      }
      if (t >= b6.start + 0.15 && t < b10.start + 0.3) {
        const enter = smoothstep(b6.start + 0.15, b6.start + 0.5, t);
        const exit = 1 - smoothstep(b10.start, b10.start + 0.3, t);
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
      speech: "1H → 15M\n→ 1M!",
    }),
  };
}
