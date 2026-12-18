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
  SAFE_ZONES,
  PALETTE,
  drawLabel,
  drawDisplayTitle,
}) {
  const { width, height } = config;
  const {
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
  const beatAt = (i) => beats[i] || { start: i * 8.5, end: i * 8.5 + 8.5 };

  const b0 = beatAt(0); // 0.00->5.32: Proof Hook — Scenario 2 followed to the dot
  const b1 = beatAt(1); // 5.32->8.92: How to trade Friday Dec 18 @ 25,706 pivot
  const b2 = beatAt(2); // 8.92->20.89: Plan A PUT Setup — Sweep > 25,706 + instant reversal
  const b3 = beatAt(3); // 20.89->30.15: Plan A Targets 25,547 / 25,467 Strong Support + SL
  const b4 = beatAt(4); // 30.15->41.39: Plan B CALL Setup — Strong candle > 25,706 + wait 25,726 pullback
  const b5 = beatAt(5); // 41.39->49.40: Plan B Targets 25,785 / 25,820 + SL < 25,706
  const b6 = beatAt(6); // 49.40->57.82: Weak bounce logic — sellers control < 25,706
  const b7 = beatAt(7); // 57.82->69.57: 15m rule + Save for 18 Dec + CALL or PUT?

  // =========================================================================
  // BOARD 1 (cx = 540) — SCENARIO 2 REPLAY PROOF + 25,706 MAKE-OR-BREAK PIVOT
  // =========================================================================
  const b1Swipe = createHighlighterSwipe(175, 250, 730, 54, { color: HILIGHT, seed: 101 });
  const b1Ohlc = [
    { o: 25620, c: 25540, h: 25635, l: 25515 },
    { o: 25540, c: 25465, h: 25555, l: 25440 },
    { o: 25465, c: 25395, h: 25480, l: 25372 },
    { o: 25395, c: 25475, h: 25495, l: 25380 },
    { o: 25475, c: 25545, h: 25568, l: 25462 },
    { o: 25545, c: 25510, h: 25560, l: 25490 },
    { o: 25510, c: 25585, h: 25605, l: 25500 },
    { o: 25585, c: 25635, h: 25655, l: 25570 },
    { o: 25635, c: 25618, h: 25650, l: 25602 },
    { o: 25618, c: 25660.25, h: 25678, l: 25610 },
  ];
  const b1Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: 188,
    right: 938,
    top: 374,
    bottom: 965,
    priceRange: [25335, 25765],
    candles: b1Ohlc,
    totalSlots: 14,
    bodyWidth: 22,
    yTickCount: 5,
    keyLevels: [
      { price: 25706, label: "25,706", color: BLUE, showFrom: b1.start + 0.15, dash: [13, 9], lineAlpha: 0.8 },
      { price: 25660.25, label: "25,660.25", color: INK, showFrom: 0, lineAlpha: 0.65 },
      { price: 25456, label: "25,456", color: GREEN, showFrom: 0, lineAlpha: 0.45 },
    ],
    xLabels: [
      { slot: 0, text: "17 DEC" },
      { slot: 2.8, text: "FLUSH" },
      { slot: 6.2, text: "BOUNCE" },
      { slot: 9.2, text: "15:30" },
      { slot: 12.1, text: "18 DEC →", highlight: true, color: BLUE },
    ],
  });
  const b1Axes = b1Chart.buildAxesLayer({ seed: 102 });
  const b1SupportBand = b1Chart.buildZoneBand(25347, 25467, { color: GREEN, hatchGap: 13, seed: 105 });
  const b1Candles = b1Chart.buildHistoricalCandles(b1Ohlc, { startSlot: 0, seed: 108 });
  const b1ReplayArrow = b1Chart.buildScenarioArrow(
    [
      [2.1, 25392],
      [5.5, 25575],
      [9.2, 25660],
    ],
    { color: GREEN, strokeWidth: 5.5, headSize: 18, seed: 112 }
  );
  const b1CloseCircle = createSketchCircle(b1Chart.indexToX(9.0), b1Chart.priceToY(25660.25), 28, 28, {
    stroke: BLUE,
    strokeWidth: 3.4,
    seed: 115,
  });
  const b1SessionSplit = createSketchLine(
    b1Chart.indexToX(9.75),
    b1Chart.top + 8,
    b1Chart.indexToX(9.75),
    b1Chart.bottom,
    { stroke: INK, strokeWidth: 2.6, dash: [10, 10], seed: 117 }
  );
  const b1PivotLine = b1Chart.buildLevelLine(25706, { startSlot: 9.75, color: BLUE, strokeWidth: 3.8, dash: [13, 9], seed: 118 });
  const b1PivotOval = createSketchCircle(b1Chart.indexToX(11.6), b1Chart.priceToY(25706), 92, 28, {
    stroke: BLUE,
    strokeWidth: 3.4,
    seed: 121,
  });

  // =========================================================================
  // BOARD 2 (cx = 1620) — PLAN A: PUT SETUP (SWEEP > 25,706 -> 25,547 -> 25,467)
  // =========================================================================
  const b2Swipe = createHighlighterSwipe(1265, 178, 705, 50, { color: HILIGHT, seed: 201 });
  const b2BaseOhlc = [
    { o: 25560, c: 25610, h: 25632, l: 25548 },
    { o: 25610, c: 25648, h: 25665, l: 25595 },
    { o: 25648, c: 25632, h: 25662, l: 25615 },
    { o: 25632, c: 25660.25, h: 25678, l: 25618 },
  ];
  const b2Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 1,
    axisX: 1080 + 188,
    right: 1080 + 938,
    top: 374,
    bottom: 992,
    priceRange: [25335, 25805],
    candles: b2BaseOhlc,
    totalSlots: 14,
    bodyWidth: 22,
    yTickCount: 5,
    keyLevels: [
      { price: 25762, label: "SL HIGH", color: RED, showFrom: b3.start + 3.2, dash: [8, 8], lineAlpha: 0.72 },
      { price: 25706, label: "25,706", color: INK, showFrom: b2.start + 0.55, dash: [13, 9], lineAlpha: 0.85 },
      { price: 25547, label: "T1: 25,547", color: RED, showFrom: b3.start + 0.35, lineAlpha: 0.65 },
      { price: 25467, label: "T2: 25,467", color: GREEN, showFrom: b3.start + 1.8, lineAlpha: 0.70 },
    ],
    xLabels: [
      { slot: 0.5, text: "17 DEC" },
      { slot: 4.5, text: "SWEEP ↑" },
      { slot: 8.5, text: "SELL ↓" },
      { slot: 12.0, text: "18 DEC →", highlight: true, color: RED },
    ],
  });
  const b2Axes = b2Chart.buildAxesLayer({ seed: 204 });
  const b2SupportBand = b2Chart.buildZoneBand(25347, 25467, { color: GREEN, hatchGap: 13, seed: 206 });
  const b2PivotLine = b2Chart.buildLevelLine(25706, { color: INK, strokeWidth: 3.4, dash: [13, 9], seed: 208 });
  const b2BaseCandles = b2Chart.buildHistoricalCandles(b2BaseOhlc, { startSlot: 0, seed: 210 });

  const b2SweepCandles = b2Chart.buildProjectedCandles(
    4,
    25660,
    [
      { steps: 2, end: 25754, wick: 12 },
      { steps: 2, end: 25668, wick: 14 },
    ],
    { color: RED, seed: 216 }
  );
  const b2SweepArrow = b2Chart.buildScenarioArrow(
    [
      [3.6, 25662],
      [5.1, 25756],
      [6.9, 25664],
    ],
    { color: RED, strokeWidth: 5.8, headSize: 18, seed: 220 }
  );
  const b2TrapOval = createSketchCircle(b2Chart.indexToX(5.0), b2Chart.priceToY(25748), 52, 26, {
    stroke: RED,
    strokeWidth: 3.4,
    seed: 224,
  });
  const b2SlLine = b2Chart.buildLevelLine(25762, { startSlot: 3.8, endSlot: 9.2, color: RED, strokeWidth: 2.8, dash: [8, 8], seed: 226 });

  const b2FlushCandles = b2Chart.buildProjectedCandles(
    8,
    25664,
    [
      { steps: 2, end: 25547, wick: 14 },
      { steps: 3, end: 25455, wick: 14 },
    ],
    { color: RED, seed: 230 }
  );
  const b2FlushArrow = b2Chart.buildScenarioArrow(
    [
      [7.1, 25662],
      [9.4, 25547],
      [12.2, 25458],
    ],
    { color: RED, strokeWidth: 6.4, headSize: 20, seed: 234 }
  );
  const b2T1Circle = createSketchCircle(b2Chart.indexToX(9.4), b2Chart.priceToY(25547), 34, 22, {
    stroke: RED,
    strokeWidth: 3.2,
    seed: 236,
  });
  const b2T2Sparks = createSketchSparkles(b2Chart.indexToX(12.3), b2Chart.priceToY(25445), {
    stroke: GREEN,
    innerRadius: 9,
    outerRadius: 20,
    seed: 240,
  });

  // =========================================================================
  // BOARD 3 (cx = 2700) — PLAN B: CALL SETUP (>25,706 STRONG -> 25,726 -> 25,820)
  // =========================================================================
  const b3Swipe = createHighlighterSwipe(2345, 178, 705, 50, { color: HILIGHT, seed: 301 });
  const b3BaseOhlc = [
    { o: 25655, c: 25680, h: 25692, l: 25645 },
    { o: 25680, c: 25662, h: 25690, l: 25648 },
    { o: 25662, c: 25694, h: 25702, l: 25652 },
    { o: 25694, c: 25660.25, h: 25698, l: 25650 },
  ];
  const b3Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 2,
    axisX: 2160 + 188,
    right: 2160 + 938,
    top: 374,
    bottom: 992,
    priceRange: [25635, 25855],
    candles: b3BaseOhlc,
    totalSlots: 14,
    bodyWidth: 22,
    yTickCount: 5,
    keyLevels: [
      { price: 25820, label: "T2: 25,820", color: GREEN, showFrom: b5.start + 1.5, lineAlpha: 0.72 },
      { price: 25785, label: "T1: 25,785", color: GREEN, showFrom: b5.start + 0.3, lineAlpha: 0.65 },
      { price: 25726, label: "25,726 BUY", color: BLUE, showFrom: b4.start + 2.5, lineAlpha: 0.70 },
      { price: 25706, label: "25,706 SL", color: RED, showFrom: b4.start + 0.6, dash: [12, 9], lineAlpha: 0.85 },
    ],
    xLabels: [
      { slot: 0.5, text: "BASE" },
      { slot: 4.5, text: "BREAK ↑" },
      { slot: 7.5, text: "PULLBACK" },
      { slot: 11.8, text: "18 DEC →", highlight: true, color: GREEN },
    ],
  });
  const b3Axes = b3Chart.buildAxesLayer({ seed: 304 });
  const b3PivotLine = b3Chart.buildLevelLine(25706, { color: RED, strokeWidth: 3.4, dash: [12, 9], seed: 306 });
  const b3BaseCandles = b3Chart.buildHistoricalCandles(b3BaseOhlc, { startSlot: 0, seed: 308 });

  const b3BreakCandles = b3Chart.buildProjectedCandles(
    4,
    25665,
    [
      { steps: 2, end: 25768, wick: 8 },
      { steps: 2, end: 25726, wick: 6 },
    ],
    { color: BLUE, seed: 312 }
  );
  const b3PullArrow = b3Chart.buildScenarioArrow(
    [
      [3.6, 25668],
      [5.0, 25768],
      [7.1, 25726],
    ],
    { color: BLUE, strokeWidth: 5.8, headSize: 18, seed: 316 }
  );
  const b3EntryCircle = createSketchCircle(b3Chart.indexToX(7.1), b3Chart.priceToY(25726), 44, 24, {
    stroke: BLUE,
    strokeWidth: 3.6,
    seed: 320,
  });

  const b3RallyCandles = b3Chart.buildProjectedCandles(
    8,
    25726,
    [
      { steps: 2, end: 25785, wick: 7 },
      { steps: 3, end: 25824, wick: 8 },
    ],
    { color: GREEN, seed: 324 }
  );
  const b3RallyArrow = b3Chart.buildScenarioArrow(
    [
      [7.2, 25726],
      [9.5, 25785],
      [12.3, 25822],
    ],
    { color: GREEN, strokeWidth: 6.4, headSize: 20, seed: 328 }
  );
  const b3T2Sparks = createSketchSparkles(b3Chart.indexToX(12.5), b3Chart.priceToY(25828), {
    stroke: GREEN,
    innerRadius: 9,
    outerRadius: 20,
    seed: 332,
  });

  // =========================================================================
  // BOARD 4 (cx = 3780) — WEAK BOUNCE LOGIC + 18 DEC GAMEPLAN + CTA COVER
  // Keep right 12% (x <= 4190) and bottom 24% (y <= 1459) strictly clean!
  // =========================================================================
  const b4Swipe = createHighlighterSwipe(3300, 250, 565, 48, { color: HILIGHT, seed: 401 });
  const b4ControlLine = createSketchLine(3400, 505, 4155, 505, { stroke: INK, strokeWidth: 4.0, dash: [14, 10], seed: 404 });
  const b4SupportSlab = createHatchedBand(3410, 725, 735, 54, {
    stroke: GREEN,
    borderWidth: 3.8,
    hatchGap: 14,
    seed: 408,
  });
  const b4WeakBounce = createSketchCurveArrow(
    [
      [3450, 722],
      [3555, 650],
      [3615, 678],
      [3710, 580],
    ],
    { stroke: BLUE, strokeWidth: 4.8, headSize: 16, dash: [10, 8], seed: 412 }
  );
  const b4SellerPush = createSketchCurveArrow(
    [
      [3860, 445],
      [3920, 505],
      [3990, 665],
    ],
    { stroke: RED, strokeWidth: 5.8, headSize: 19, seed: 416 }
  );
  const b4BuyerProve = createSketchCurveArrow(
    [
      [3950, 505],
      [4025, 435],
      [4105, 392],
    ],
    { stroke: GREEN, strokeWidth: 5.8, headSize: 19, seed: 420 }
  );
  const b4GameplanBox = createSketchRect(3635, 860, 535, 470, {
    stroke: INK,
    strokeWidth: 4.0,
    roughness: 1.05,
    seed: 425,
  });
  const b4BrandCta = brand.createCtaStampItem(4066, 206, 150, { frameColor: HILIGHT, seed: 912 });

  // =========================================================================
  // PROGRESSIVE STROKES (2x EaseOutQuart Speed + Pre-Revealed Frame 1)
  // =========================================================================
  stage
    // Board 1 (0 -> 8.92s)
    .addStrokeLayer({ id: "b1_sw", start: 0, end: 0.7, preReveal: true, zIndex: 2, item: b1Swipe })
    .addStrokeLayer({ id: "b1_ax", start: 0, end: 0.9, preReveal: true, zIndex: 3, item: b1Axes })
    .addStrokeLayer({ id: "b1_sb", start: 0, end: 0.9, preReveal: true, zIndex: 4, item: b1SupportBand })
    .addStrokeLayer({ id: "b1_cd", start: 0, end: 1.1, preReveal: true, zIndex: 5, item: b1Candles })
    .addStrokeLayer({ id: "b1_sp", start: 0, end: 0.9, preReveal: true, zIndex: 5, item: b1SessionSplit })
    .addStrokeLayer({ id: "b1_ra", start: b0.start + 0.75, end: b0.start + 3.2, zIndex: 7, item: b1ReplayArrow })
    .addStrokeLayer({ id: "b1_cc", start: b0.start + 3.25, end: b0.end - 0.35, zIndex: 8, item: b1CloseCircle })
    .addStrokeLayer({ id: "b1_pl", start: b1.start + 0.2, end: b1.start + 1.5, zIndex: 6, item: b1PivotLine })
    .addStrokeLayer({ id: "b1_po", start: b1.start + 1.55, end: b1.end - 0.3, zIndex: 9, item: b1PivotOval })

    // Board 2 (8.92 -> 30.15s): Plan A PUT Setup
    .addStrokeLayer({ id: "b2_sw", start: b2.start + 0.55, end: b2.start + 1.1, zIndex: 2, item: b2Swipe })
    .addStrokeLayer({ id: "b2_ax", start: b2.start + 0.55, end: b2.start + 1.3, zIndex: 3, item: b2Axes })
    .addStrokeLayer({ id: "b2_sb", start: b2.start + 0.75, end: b2.start + 1.6, zIndex: 4, item: b2SupportBand })
    .addStrokeLayer({ id: "b2_pl", start: b2.start + 0.9, end: b2.start + 1.8, zIndex: 4, item: b2PivotLine })
    .addStrokeLayer({ id: "b2_bc", start: b2.start + 1.1, end: b2.start + 2.4, zIndex: 5, item: b2BaseCandles })
    .addStrokeLayer({ id: "b2_sc", start: b2.start + 2.5, end: b2.start + 5.6, zIndex: 7, item: b2SweepCandles })
    .addStrokeLayer({ id: "b2_sa", start: b2.start + 5.65, end: b2.start + 8.4, zIndex: 8, item: b2SweepArrow })
    .addStrokeLayer({ id: "b2_to", start: b2.start + 8.45, end: b2.end - 0.4, zIndex: 9, item: b2TrapOval })
    .addStrokeLayer({ id: "b2_sl", start: b3.start + 0.2, end: b3.start + 1.6, zIndex: 6, item: b2SlLine })
    .addStrokeLayer({ id: "b2_fc", start: b3.start + 1.65, end: b3.start + 4.4, zIndex: 7, item: b2FlushCandles })
    .addStrokeLayer({ id: "b2_fa", start: b3.start + 4.45, end: b3.start + 7.1, zIndex: 8, item: b2FlushArrow })
    .addStrokeLayer({ id: "b2_t1", start: b3.start + 7.15, end: b3.start + 8.2, zIndex: 9, item: b2T1Circle })
    .addStrokeLayer({ id: "b2_sp", start: b3.start + 8.25, end: b3.end - 0.25, zIndex: 10, item: b2T2Sparks })

    // Board 3 (30.15 -> 49.40s): Plan B CALL Setup
    .addStrokeLayer({ id: "b3_sw", start: b4.start + 0.55, end: b4.start + 1.1, zIndex: 2, item: b3Swipe })
    .addStrokeLayer({ id: "b3_ax", start: b4.start + 0.55, end: b4.start + 1.3, zIndex: 3, item: b3Axes })
    .addStrokeLayer({ id: "b3_pl", start: b4.start + 0.85, end: b4.start + 1.7, zIndex: 4, item: b3PivotLine })
    .addStrokeLayer({ id: "b3_bc", start: b4.start + 1.1, end: b4.start + 2.4, zIndex: 5, item: b3BaseCandles })
    .addStrokeLayer({ id: "b3_bk", start: b4.start + 2.55, end: b4.start + 5.6, zIndex: 7, item: b3BreakCandles })
    .addStrokeLayer({ id: "b3_pa", start: b4.start + 5.65, end: b4.start + 8.5, zIndex: 8, item: b3PullArrow })
    .addStrokeLayer({ id: "b3_ec", start: b4.start + 8.55, end: b4.end - 0.35, zIndex: 9, item: b3EntryCircle })
    .addStrokeLayer({ id: "b3_rc", start: b5.start + 0.2, end: b5.start + 3.2, zIndex: 7, item: b3RallyCandles })
    .addStrokeLayer({ id: "b3_ra", start: b5.start + 3.25, end: b5.start + 6.4, zIndex: 8, item: b3RallyArrow })
    .addStrokeLayer({ id: "b3_sp", start: b5.start + 6.45, end: b5.end - 0.25, zIndex: 10, item: b3T2Sparks })

    // Board 4 (49.40 -> 69.57s): Weak Logic + 18 Dec Gameplan + CTA
    .addStrokeLayer({ id: "b4_sw", start: b6.start + 0.55, end: b6.start + 1.2, zIndex: 2, item: b4Swipe })
    .addStrokeLayer({ id: "b4_sb", start: b6.start + 0.65, end: b6.start + 1.8, zIndex: 4, item: b4SupportSlab })
    .addStrokeLayer({ id: "b4_wb", start: b6.start + 1.85, end: b6.start + 3.6, zIndex: 6, item: b4WeakBounce })
    .addStrokeLayer({ id: "b4_cl", start: b6.start + 3.65, end: b6.start + 4.9, zIndex: 5, item: b4ControlLine })
    .addStrokeLayer({ id: "b4_sp", start: b6.start + 4.95, end: b6.start + 6.4, zIndex: 7, item: b4SellerPush })
    .addStrokeLayer({ id: "b4_bp", start: b6.start + 6.45, end: b6.end - 0.35, zIndex: 7, item: b4BuyerProve })
    .addStrokeLayer({ id: "b4_gb", start: b7.start + 0.2, end: b7.start + 2.4, zIndex: 8, item: b4GameplanBox })
    .addStrokeLayer({ id: "b4_cta", start: b7.start + 0.5, end: b7.start + 2.8, zIndex: 11, item: b4BrandCta });

  // =========================================================================
  // ANCHOR-LOCKED SINGLE-ELEMENT CAMERA DIRECTOR (0.35-0.55s easeOut + <=2% drift)
  // =========================================================================
  const camShots = [
    // Board 1: 1.0x Frame 1 overview -> Isolate 25,706 Pivot
    { t: 0, boardIndex: 0, focusX: 540, focusY: 960, zoom: 1.0 },
    { t: b1.start + 0.15, boardIndex: 0, focusX: 655, focusY: 505, sweetY: 615, zoom: 1.24, holdDrift: 0.015, transitionDur: 0.45, easing: "easeOutQuart" },

    // Board 2: 1.0x Plan A Overview -> Sweep > 25,706 Reversal -> Flush to 25,547 / 25,467 Support
    { t: b2.start + 0.08, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.55, easing: "easeOutQuart" },
    { t: b2.start + 2.35, boardIndex: 1, focusX: 1675, focusY: 515, sweetY: 625, zoom: 1.24, holdDrift: 0.015, transitionDur: 0.45, easing: "easeOutQuart" },
    { t: b3.start + 0.25, boardIndex: 1, focusX: 1735, focusY: 735, sweetY: 695, zoom: 1.22, holdDrift: 0.015, transitionDur: 0.48, easing: "easeOutCubic" },

    // Board 3: 1.0x Plan B Overview -> Strong Candle + 25,726 Pullback -> T1 25,785 / T2 25,820 Rally
    { t: b4.start + 0.08, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.55, easing: "easeOutQuart" },
    { t: b4.start + 2.40, boardIndex: 2, focusX: 2720, focusY: 695, sweetY: 660, zoom: 1.20, holdDrift: 0.015, transitionDur: 0.45, easing: "easeOutQuart" },
    { t: b5.start + 0.25, boardIndex: 2, focusX: 2805, focusY: 590, sweetY: 630, zoom: 1.22, holdDrift: 0.015, transitionDur: 0.48, easing: "easeOutCubic" },

    // Board 4: 1.0x Arrival -> Weak Bounce Logic Zoom -> 1.0x Full Gameplan & Closing CTA Pull
    { t: b6.start + 0.08, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.55, easing: "easeOutQuart" },
    { t: b6.start + 1.45, boardIndex: 3, focusX: 3785, focusY: 580, sweetY: 650, zoom: 1.22, holdDrift: 0.014, transitionDur: 0.48, easing: "easeOutQuart" },
    { t: b7.start - 0.15, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.48, easing: "easeOutQuart" },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(camShots, t, { width, height });
  const headerZoomFade = (t, force) => (force ? 1 : 1 - smoothstep(1.04, 1.16, getCam(t).zoom));

  for (const id of ["b1_sw", "b2_sw", "b3_sw", "b4_sw"]) {
    const lyr = stage.layers.find((l) => l.id === id);
    if (lyr) lyr.alphaFn = headerZoomFade;
  }

  // =========================================================================
  // 2D STICKMAN NARRATOR RIG (EXPLAINING | THINKING | WARNING | ASKING_VIEWER)
  // =========================================================================
  const stickScale = Number(((height * 0.195) / 350).toFixed(3));
  const stickKeyframes = [
    { t: 0, x: 205, y: 1432, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 640, y: 520 } },
    { t: b1.start + 0.15, x: 205, y: 1432, scale: stickScale, pose: "THINKING", thought: "?", speech: "" },
    { t: b2.start + 0.55, x: 1235, y: 1434, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1620, y: 470 } },
    { t: b3.start + 0.25, x: 1235, y: 1434, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1750, y: 800 } },
    { t: b4.start + 0.55, x: 2320, y: 1434, scale: stickScale, pose: "THINKING", thought: "?", speech: "" },
    { t: b5.start + 0.25, x: 2320, y: 1434, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 2820, y: 470 } },
    { t: b6.start + 0.55, x: 3405, y: 1430, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 3760, y: 505 } },
    { t: b7.start + 0.15, x: 3405, y: 1430, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "CALL or\nPUT?" },
    { t: timings.duration || 69.57, x: 3405, y: 1430, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "CALL or\nPUT?" },
  ];

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // ---- BOARD 1 LABELS ----
    drawDisplayTitle(ctx, "NIFTY 50 • 18 DEC 2026 PLAN", 540, 206, { size: 74 }, hFade);
    drawDisplayTitle(ctx, "17 DEC RECAP: SCENARIO 2 HIT!", 540, 276, { size: 54 }, hFade);
    b1Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: 1, skipYLabels: true });
    drawLabel(ctx, "STRONG SUPPORT: 25,347–25,467", 615, b1Chart.priceToY(25407), { size: 32, color: INK }, 1);
    drawLabel(ctx, "✓ 17 DEC RESULT", b1Chart.indexToX(4.3), b1Chart.priceToY(25734), { size: 32, color: GREEN }, rev(b0.start + 0.8, 0.35));
    drawLabel(ctx, "17 DEC CLOSE: 25,660.25", b1Chart.indexToX(6.1), b1Chart.priceToY(25688), { size: 32, color: BLUE }, rev(b0.start + 2.5, 0.3));
    drawLabel(ctx, "18 DEC: 25,706 PIVOT", b1Chart.indexToX(11.3), b1Chart.priceToY(25734), { size: 32, color: BLUE }, rev(b1.start + 0.25, 0.35));
    drawLabel(ctx, "CALL vs PUT?", b1Chart.indexToX(11.6), b1Chart.priceToY(25655), { size: 32, color: RED }, rev(b1.start + 1.1, 0.35));

    // ---- BOARD 2 LABELS (PLAN A: PUT SETUP) ----
    drawDisplayTitle(ctx, "PLAN A • PUT OPTION SETUP", 1620, 204, { size: 68 }, rev(b2.start + 0.55, 0.35) * hFade);
    drawLabel(ctx, "BREAK ABOVE 25,706 → INSTANT REVERSAL", 1620, 268, { size: 32, color: RED }, rev(b2.start + 0.85, 0.35) * hFade);
    b2Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: rev(b2.start + 0.55, 0.3), skipYLabels: true });
    drawLabel(ctx, "STRONG SUPPORT: 25,347–25,467", 1715, b2Chart.priceToY(25407), { size: 32, color: INK }, rev(b2.start + 0.8, 0.35));
    drawLabel(ctx, "FAKEOUT!", b2Chart.indexToX(4.1), b2Chart.priceToY(25792), { size: 32, color: RED }, rev(b2.start + 4.0, 0.35));
    drawLabel(ctx, "SL > REVERSAL HIGH", b2Chart.indexToX(10.1), b2Chart.priceToY(25786), { size: 32, color: RED }, rev(b3.start + 0.4, 0.35));
    drawLabel(ctx, "PUT SELL", b2Chart.indexToX(7.5), b2Chart.priceToY(25620), { size: 33, color: RED }, rev(b2.start + 6.5, 0.35));
    drawLabel(ctx, "T1: 25,547", b2Chart.indexToX(10.8), b2Chart.priceToY(25565), { size: 33, color: RED }, rev(b3.start + 2.0, 0.35));
    drawLabel(ctx, "T2: 25,467", b2Chart.indexToX(12.2), b2Chart.priceToY(25492), { size: 34, color: GREEN }, rev(b3.start + 5.0, 0.35));

    // ---- BOARD 3 LABELS (PLAN B: CALL SETUP) ----
    drawDisplayTitle(ctx, "PLAN B • CALL OPTION SETUP", 2700, 204, { size: 68 }, rev(b4.start + 0.55, 0.35) * hFade);
    drawLabel(ctx, "STRONG BREAKOUT → WAIT 25,726 PULLBACK", 2700, 268, { size: 32, color: GREEN }, rev(b4.start + 0.85, 0.35) * hFade);
    b3Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: rev(b4.start + 0.55, 0.3), skipYLabels: true });
    drawLabel(ctx, "✗ DON'T CHASE!", b3Chart.indexToX(4.8), b3Chart.priceToY(25790), { size: 32, color: RED }, rev(b4.start + 3.8, 0.35));
    drawLabel(ctx, "PULLBACK: 25,726", b3Chart.indexToX(7.1), b3Chart.priceToY(25748), { size: 33, color: BLUE }, rev(b4.start + 6.5, 0.35));
    drawLabel(ctx, "SL BELOW 25,706", b3Chart.indexToX(7.2), b3Chart.priceToY(25684), { size: 32, color: RED }, rev(b5.start + 4.5, 0.35));
    drawLabel(ctx, "T1: 25,785", b3Chart.indexToX(10.0), b3Chart.priceToY(25772), { size: 33, color: GREEN }, rev(b5.start + 1.0, 0.35));
    drawLabel(ctx, "T2: 25,820", b3Chart.indexToX(12.2), b3Chart.priceToY(25842), { size: 34, color: GREEN }, rev(b5.start + 3.5, 0.35));

    // ---- BOARD 4 LABELS (WEAK LOGIC + 18 DEC GAMEPLAN + CTA STAMP) ----
    drawDisplayTitle(ctx, "NIFTY 50 • 18 DEC 2026", 3304, 206, { size: 64, align: "left" }, rev(b6.start + 0.4, 0.3) * hFade);
    drawDisplayTitle(ctx, "CALL vs PUT @ 25,706", 3304, 274, { size: 58, align: "left" }, rev(b6.start + 0.55, 0.3) * hFade);

    drawLabel(ctx, "SELLERS IN CONTROL < 25,706", 3765, 415, { size: 33, color: RED }, rev(b6.start + 3.7, 0.35));
    drawLabel(ctx, "25,706 PIVOT CEILING", 3615, 480, { size: 32, color: INK }, rev(b6.start + 3.7, 0.35));
    drawLabel(ctx, "BUYERS PROVE > 25,706", 4035, 360, { size: 32, color: GREEN }, rev(b6.start + 6.5, 0.35));
    drawLabel(ctx, "WEAK BOUNCE", 3560, 622, { size: 32, color: BLUE }, rev(b6.start + 2.0, 0.35));
    drawLabel(ctx, "STRONG SUPPORT: 25,456–25,660", 3775, 752, { size: 32, color: INK }, rev(b6.start + 0.7, 0.35));

    const fBox = rev(b7.start + 0.3, 0.35);
    if (fBox > 0.01) {
      drawLabel(ctx, "18 DEC • GAMEPLAN:", 3668, 902, { size: 34, color: INK, align: "left" }, fBox);
      drawLabel(ctx, "✓ Rule: Only 15m candle close", 3665, 962, { size: 32, color: INK, align: "left" }, fBox);
      drawLabel(ctx, "✕ PUT < 25,706 Reversal", 3665, 1024, { size: 32, color: RED, align: "left" }, fBox);
      drawLabel(ctx, "   Targets: 25,547 → 25,467", 3665, 1068, { size: 32, color: INK, align: "left" }, fBox);
      drawLabel(ctx, "✓ CALL @ 25,726 Pullback", 3665, 1134, { size: 32, color: GREEN, align: "left" }, fBox);
      drawLabel(ctx, "   Targets: 25,785 → 25,820", 3665, 1178, { size: 32, color: INK, align: "left" }, fBox);

      ctx.save();
      ctx.globalAlpha *= fBox;
      ctx.fillStyle = "rgba(244, 180, 70, 0.35)";
      ctx.beginPath();
      ctx.roundRect(3665, 1236, 468, 56, 12);
      ctx.fill();
      ctx.restore();
      drawLabel(ctx, "SAVE LEVELS FOR 18 DEC!", 3898, 1264, { size: 32, color: INK }, fBox);
    }
  }

  return {
    getCamera: (t) => getCam(t),
    getStickman: (t, speechState) => ({
      ...Stickman2D.sampleKeyframes(stickKeyframes, t),
      speechState,
    }),
    getPinnedChart: (t) => {
      if (t < b2.start + 0.3) return { chart: b1Chart, opacity: 1 - smoothstep(b2.start - 0.15, b2.start + 0.3, t) };
      if (t < b4.start + 0.3) {
        return {
          chart: b2Chart,
          opacity: smoothstep(b2.start + 0.2, b2.start + 0.65, t) * (1 - smoothstep(b4.start - 0.15, b4.start + 0.3, t)),
        };
      }
      if (t < b6.start + 0.35) {
        return {
          chart: b3Chart,
          opacity: smoothstep(b4.start + 0.2, b4.start + 0.65, t) * (1 - smoothstep(b6.start - 0.1, b6.start + 0.35, t)),
        };
      }
      return null;
    },
    getCoverPinnedChart: () => null,
    renderBoardExtras,
    getCoverCamera: () => ({ x: 3780, y: 960, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 3405,
      y: 1430,
      scale: stickScale,
      pose: "ASKING_VIEWER",
      mouth: "smile",
      speech: "CALL or\nPUT?",
      speechState: { mouth: "smile", openAmount: 0, isSpeaking: false, wordIndex: -1, beatPose: "ASKING_VIEWER" },
      phase: 66.0,
    }),
  };
}
