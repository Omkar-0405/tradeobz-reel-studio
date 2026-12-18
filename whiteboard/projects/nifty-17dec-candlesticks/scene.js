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
    createPerspectiveGlassSlab,
    createPerspectiveBedrockSlab,
    createTiltedMagnet,
  } = primitives;

  const INK = PALETTE.ink;
  const BLUE = PALETTE.blue;
  const RED = PALETTE.red;
  const GREEN = PALETTE.green;
  const HILIGHT = PALETTE.highlight;

  const beats = timings.beats || [];
  const beatAt = (i) => beats[i] || { start: i * 9.5, end: i * 9.5 + 9.5 };

  const b0 = beatAt(0);  // 0.00-7.44: 25,666.70 crossroads & wrong order
  const b1 = beatAt(1);  // 7.44-16.60: Tempting dip zone 25,628-25,467
  const b2 = beatAt(2);  // 16.60-22.12: Failed previous 1-hour high
  const b3 = beatAt(3);  // 22.12-31.02: Weak low / cracked glass + 25,547 magnet
  const b4 = beatAt(4);  // 31.02-44.30: Deeper Strong Support 25,467-25,347 (25,347.85 strong low)
  const b5 = beatAt(5);  // 44.30-52.55: 3 Paths -> higher targets 26,048 & 26,150+
  const b6 = beatAt(6);  // 52.55-60.14: Path 1 Fakeout push 25,820
  const b7 = beatAt(7);  // 60.14-70.83: Path 1 cuts 25,547 -> 25,400 -> launches 26,048
  const b8 = beatAt(8);  // 70.83-86.09: Path 2 Direct flush 25,400 -> retests 25,820 -> 26,150+
  const b9 = beatAt(9);  // 86.09-102.37: Path 3 Choppy maze 25,600-25,850 -> flush -> >26,150
  const b10 = beatAt(10); // 102.37-111.84: Same destination / avoid middle noise / 25,467-25,347
  const b11 = beatAt(11); // 111.84-116.73: CTA 1, 2, or 3?

  // =========================================================================
  // BOARD 1 (cx = 540) — CROSSROADS AT 25,666.70 + TEMPTING DIP (FRAME 1 LIVE!)
  // =========================================================================
  const b1Swipe = createHighlighterSwipe(195, 250, 690, 54, { color: HILIGHT, seed: 101 });
  const b1Ohlc = [
    { o: 25510, c: 25565, h: 25585, l: 25480 },
    { o: 25565, c: 25645, h: 25668, l: 25548 },
    { o: 25645, c: 25768, h: 25792, l: 25625 },
    { o: 25768, c: 25690, h: 25785, l: 25665 },
    { o: 25690, c: 25585, h: 25708, l: 25550 },
    { o: 25585, c: 25495, h: 25605, l: 25472 },
    { o: 25495, c: 25558, h: 25580, l: 25482 },
    { o: 25558, c: 25685, h: 25715, l: 25545 },
    { o: 25685, c: 25640, h: 25702, l: 25618 },
    { o: 25640, c: 25666.7, h: 25690, l: 25625 },
  ];
  const b1Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: 188,
    right: 938,
    top: 374,
    bottom: 948,
    priceRange: [25390, 25840],
    candles: b1Ohlc,
    totalSlots: 14,
    bodyWidth: 22,
    yTickCount: 5,
    keyLevels: [
      { price: 25666.7, label: "25,666.70", color: INK, showFrom: 0, lineAlpha: 0.7 },
      { price: 25628, label: "25,628", color: RED, showFrom: b1.start + 0.3, lineAlpha: 0.48 },
      { price: 25467, label: "25,467", color: RED, showFrom: b1.start + 0.5, lineAlpha: 0.48 },
    ],
    xLabels: [
      { slot: 0, text: "09:15" },
      { slot: 3.1, text: "11:30" },
      { slot: 6.2, text: "13:45" },
      { slot: 9.2, text: "15:30" },
      { slot: 12.1, text: "17 DEC →", highlight: true, color: BLUE },
    ],
  });
  const b1Axes = b1Chart.buildAxesLayer({ seed: 102 });
  const b1Candles = b1Chart.buildHistoricalCandles(b1Ohlc, { startSlot: 0, bullFill: "#5ca376", bearFill: "#c93b2b", strokeWidth: 1.7, wickWidth: 1.7, seed: 108 });
  const b1SpotCircle = createSketchCircle(b1Chart.indexToX(9), b1Chart.priceToY(25666.7), 28, 32, {
    stroke: BLUE,
    strokeWidth: 3.6,
    seed: 112,
  });
  const b1TemptBox = createSketchRect(
    b1Chart.indexToX(0) - 16,
    b1Chart.priceToY(25628),
    b1Chart.right - b1Chart.indexToX(0),
    b1Chart.priceToY(25467) - b1Chart.priceToY(25628),
    { stroke: RED, strokeWidth: 3.4, dash: [11, 9], seed: 116 }
  );
  const b1TeaseArrow = b1Chart.buildScenarioArrow(
    [
      [9.4, 25655],
      [11.0, 25555],
      [12.7, 25710],
    ],
    { color: BLUE, strokeWidth: 5.5, headSize: 18, seed: 120 }
  );

  // =========================================================================
  // BOARD 2 (cx = 1620) — FAILED 1H HIGH + CRACKED GLASS + MAGNET + STEEL BEDROCK
  // =========================================================================
  const b2Swipe = createHighlighterSwipe(1305, 178, 630, 50, { color: HILIGHT, seed: 201 });
  const b2Ohlc = [
    { o: 25525, c: 25595, h: 25618, l: 25495 },
    { o: 25595, c: 25705, h: 25732, l: 25575 },
    { o: 25705, c: 25795, h: 25812, l: 25688 },
    { o: 25795, c: 25710, h: 25804, l: 25682 },
    { o: 25710, c: 25595, h: 25725, l: 25565 },
    { o: 25595, c: 25492, h: 25612, l: 25470 },
    { o: 25492, c: 25548, h: 25572, l: 25475 },
    { o: 25548, c: 25495, h: 25562, l: 25467 },
    { o: 25495, c: 25612, h: 25638, l: 25482 },
    { o: 25612, c: 25715, h: 25740, l: 25592 },
    { o: 25715, c: 25655, h: 25728, l: 25630 },
    { o: 25655, c: 25678, h: 25698, l: 25640 },
  ];
  const b2Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 1,
    axisX: 1080 + 188,
    right: 1080 + 938,
    top: 340,
    bottom: 582,
    priceRange: [25450, 25855],
    candles: b2Ohlc,
    totalSlots: 13,
    bodyWidth: 21,
    yTickCount: 4,
    keyLevels: [
      { price: 25820, label: "25,820", color: INK, showFrom: b2.start + 0.7, dash: [13, 9], lineAlpha: 0.8 },
      { price: 25547, label: "25,547", color: RED, showFrom: b3.start + 0.25, lineAlpha: 0.48 },
    ],
    xLabels: [
      { slot: 0, text: "10:00" },
      { slot: 4, text: "12:15" },
      { slot: 8, text: "14:30" },
      { slot: 11.4, text: "WEAK →", highlight: true, color: RED },
    ],
  });
  const b2Axes = b2Chart.buildAxesLayer({ seed: 204 });
  const b2OneHrHigh = b2Chart.buildLevelLine(25820, { color: INK, strokeWidth: 3.2, dash: [14, 10], seed: 205 });
  const b2Candles = b2Chart.buildHistoricalCandles(b2Ohlc, { startSlot: 0, bullFill: "#5ca376", bearFill: "#c93b2b", strokeWidth: 1.7, wickWidth: 1.7, seed: 210 });
  const b2FailCircle = createSketchCircle(b2Chart.indexToX(9.2), b2Chart.priceToY(25748), 46, 30, {
    stroke: RED,
    strokeWidth: 3.4,
    seed: 214,
  });
  const b2Glass = createPerspectiveGlassSlab(1615, 650, 710, 38, { skew: 26, rim: 14, stroke: RED, seed: 220 });
  const b2Magnet = createTiltedMagnet(1480, 825, 48, -0.34, { stroke: RED, seed: 230 });
  const b2MagArr1 = createSketchCurveArrow(
    [[1438, 886], [1424, 932], [1416, 976]],
    { stroke: RED, strokeWidth: 4.5, headSize: 16, seed: 235 }
  );
  const b2MagArr2 = createSketchCurveArrow(
    [[1475, 890], [1470, 932], [1465, 976]],
    { stroke: RED, strokeWidth: 4.2, headSize: 15, seed: 236 }
  );
  const b2MagArr3 = createSketchCurveArrow(
    [[1590, 868], [1645, 918], [1672, 976]],
    { stroke: RED, strokeWidth: 4.5, headSize: 16, seed: 237 }
  );
  const b2Bedrock = createPerspectiveBedrockSlab(1615, 988, 700, 48, { skew: 26, rim: 28, stroke: GREEN, hatchGap: 14, seed: 245 });
  const b2DemandChart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 1,
    axisX: 1775,
    right: 1945,
    top: 892,
    bottom: 992,
    priceRange: [25340, 25560],
    totalSlots: 4,
    bodyWidth: 16,
  });
  const b2DemandCandles = b2DemandChart.buildProjectedCandles(0, 25410, [
    { steps: 1, end: 25352, wick: 10 },
    { steps: 3, end: 25525, wick: 18 },
  ], { color: GREEN, seed: 252 });

  // =========================================================================
  // BOARD 3 (cx = 2700) — HYBRID LEFT BASE CANDLES + 3 PATHS WITH 25% SPOTLIGHT
  // Right 12% strictly clear: all drawings bounded within x <= 3110 (950px)
  // =========================================================================
  const b3BaseOhlc = [
    { o: 25540, c: 25615, h: 25645, l: 25515 },
    { o: 25615, c: 25735, h: 25765, l: 25595 },
    { o: 25735, c: 25640, h: 25750, l: 25610 },
    { o: 25640, c: 25666.7, h: 25695, l: 25620 },
  ];
  const b3Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 2,
    axisX: 2160 + 188,
    right: 2160 + 938,
    top: 392,
    bottom: 1000,
    priceRange: [25335, 26245],
    candles: b3BaseOhlc,
    totalSlots: 18,
    bodyWidth: 16,
    yTickCount: 5,
    padLeft: 20,
    padRight: 14,
    keyLevels: [
      { price: 26150, label: "26,150+", color: GREEN, showFrom: b5.start + 0.65, lineAlpha: 0.55 },
      { price: 26048, label: "26,048", color: GREEN, showFrom: b7.start + 6.5, hideAfter: b8.start, lineAlpha: 0.45 },
      { price: 25820, label: "25,820", color: INK, showFrom: b5.start + 0.65, dash: [10, 10], lineAlpha: 0.68 },
      { price: 25666.7, label: "25,666", color: BLUE, showFrom: b5.start + 0.65, hideAfter: b7.start + 0.2, lineAlpha: 0.45 },
      { price: 25547, label: "25,547", color: RED, showFrom: b5.start + 0.65, dash: [9, 10], lineAlpha: 0.65 },
      { price: 25400, label: "25,400", color: GREEN, showFrom: b5.start + 0.65, lineAlpha: 0.52 },
    ],
    xLabels: [
      { slot: 1.4, text: "BASE" },
      { slot: 6.2, text: "PATH 1" },
      { slot: 10.8, text: "PATH 2" },
      { slot: 15.6, text: "17 DEC →", highlight: true, color: RED },
    ],
  });
  const b3Axes = b3Chart.buildAxesLayer({ seed: 300 });
  const b3BaseCandles = b3Chart.buildHistoricalCandles(b3BaseOhlc, { startSlot: 0, spacing: 26, bodyWidth: 15, bullFill: "#5ca376", bearFill: "#c93b2b", strokeWidth: 1.6, wickWidth: 1.6, seed: 301 });

  const yOf = (p) => b3Chart.priceToY(p);

  const b3Line25820 = createSketchLine(2352, yOf(25820), 3094, yOf(25820), { stroke: INK, strokeWidth: 2.3, dash: [10, 11], seed: 305 });
  const b3Line25547 = createSketchLine(2352, yOf(25547), 3094, yOf(25547), { stroke: RED, strokeWidth: 2.3, dash: [9, 10], seed: 306 });
  const b3SupportBar = createHatchedBand(2352, yOf(25467), 3094 - 2352, yOf(25347) - yOf(25467), {
    stroke: GREEN,
    borderWidth: 3.8,
    hatchGap: 14,
    seed: 310,
  });
  const b3ColDiv1 = createSketchLine(2635, 345, 2635, yOf(25467) - 4, { stroke: INK, strokeWidth: 2.2, dash: [10, 12], seed: 311 });
  const b3ColDiv2 = createSketchLine(2868, 345, 2868, yOf(25467) - 4, { stroke: INK, strokeWidth: 2.2, dash: [10, 12], seed: 312 });

  const spotC1 = CandlestickChart.spotlightAlpha((t) => t < b8.start);
  const spotC2 = CandlestickChart.spotlightAlpha((t) => t >= b8.start && t < b9.start);
  const spotC3 = CandlestickChart.spotlightAlpha((t) => t >= b9.start);
  const activeOnlyC1 = (t, force) => (force ? 0 : t >= b6.start && t < b8.start ? 1 : 0);
  const activeOnlyC2 = (t, force) => (force ? 0 : t >= b8.start && t < b9.start ? 1 : 0);
  const activeOnlyC3 = (t, force) => (force ? 0 : t >= b9.start && t < b10.start ? 1 : 0);

  // Col 1 (x: 2450..2620): Path 1 Fakeout Bounce
  const c1Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 2,
    axisX: 2455,
    right: 2622,
    top: 392,
    bottom: 1000,
    priceRange: [25335, 26245],
    totalSlots: 6,
    bodyWidth: 15,
    padLeft: 10,
    padRight: 10,
  });
  const c1UpCandles = c1Chart.buildProjectedCandles(0, 25666, [{ steps: 2, end: 25820, wick: 18 }], { color: BLUE, seed: 320 });
  const c1BlueArrow = createSketchCurveArrow(
    [[2462, yOf(25666)], [2494, yOf(25825)], [2520, yOf(25765)]],
    { stroke: BLUE, strokeWidth: 5.5, headSize: 16, seed: 321 }
  );
  const c1TrapOval = createSketchCircle(2494, yOf(25825), 34, 22, { stroke: RED, strokeWidth: 3.2, seed: 322 });
  const c1FlushCandles = c1Chart.buildProjectedCandles(2, 25765, [{ steps: 2, end: 25400, wick: 22 }], { color: RED, seed: 323 });
  const c1RedArrow = createSketchCurveArrow(
    [[2520, yOf(25765)], [2548, yOf(25400)]],
    { stroke: RED, strokeWidth: 5.5, headSize: 18, seed: 324 }
  );
  const c1LaunchCandles = c1Chart.buildProjectedCandles(4, 25400, [{ steps: 2, end: 26048, wick: 24 }], { color: GREEN, seed: 325 });
  const c1GreenArrow = createSketchCurveArrow(
    [[2548, yOf(25400)], [2598, yOf(26048)]],
    { stroke: GREEN, strokeWidth: 6.8, headSize: 21, seed: 326 }
  );
  const c1Sparks = createSketchSparkles(2610, yOf(26065), { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 327 });

  // Col 2 (x: 2652..2848): Path 2 Direct Flush
  const c2Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 2,
    axisX: 2654,
    right: 2848,
    top: 392,
    bottom: 1000,
    priceRange: [25335, 26245],
    totalSlots: 7,
    bodyWidth: 15,
    padLeft: 10,
    padRight: 10,
  });
  const c2FlushCandles = c2Chart.buildProjectedCandles(0, 25666, [{ steps: 2, end: 25400, wick: 20 }], { color: RED, seed: 330 });
  const c2RedArrow = createSketchCurveArrow(
    [[2660, yOf(25666)], [2702, yOf(25400)]],
    { stroke: RED, strokeWidth: 5.5, headSize: 18, seed: 331 }
  );
  const c2ReboundCandles = c2Chart.buildProjectedCandles(2, 25400, [
    { steps: 2, end: 25890, wick: 18 },
    { steps: 1, end: 25820, wick: 14 },
    { steps: 2, end: 26155, wick: 22 },
  ], { color: GREEN, seed: 332 });
  const c2GreenArrow = createSketchCurveArrow(
    [[2702, yOf(25400)], [2760, yOf(25885)], [2782, yOf(25818)], [2836, yOf(26155)]],
    { stroke: GREEN, strokeWidth: 6.8, headSize: 21, seed: 333 }
  );
  const c2RetestCircle = createSketchCircle(2782, yOf(25818), 22, 18, { stroke: BLUE, strokeWidth: 3.2, seed: 334 });
  const c2Sparks = createSketchSparkles(2848, yOf(26170), { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 335 });

  // Col 3 (x: 2882..3092): Path 3 Choppy Maze
  const c3Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 2,
    axisX: 2884,
    right: 3090,
    top: 392,
    bottom: 1000,
    priceRange: [25335, 26245],
    totalSlots: 8,
    bodyWidth: 11,
    padLeft: 10,
    padRight: 10,
  });
  const c3MazeBox = createSketchRect(2880, yOf(25850), 174, yOf(25600) - yOf(25850), {
    stroke: INK,
    strokeWidth: 2.6,
    dash: [8, 8],
    roughness: 0.9,
    seed: 340,
  });
  const c3MazeCandles = c3Chart.buildProjectedCandles(0, 25666, [
    { steps: 1, end: 25545, wick: 8 },
    { steps: 1, end: 25835, wick: 6 },
    { steps: 1, end: 25620, wick: 6 },
    { steps: 1, end: 25835, wick: 6 },
  ], { color: RED, seed: 341 });
  const c3MazeArrow = createSketchCurveArrow(
    [[2890, yOf(25666)], [2916, yOf(25545)], [2944, yOf(25835)], [2970, yOf(25620)], [2998, yOf(25835)]],
    { stroke: RED, strokeWidth: 3.6, headSize: 13, seed: 342 }
  );
  const c3FlushArrow = createSketchCurveArrow(
    [[2998, yOf(25835)], [3016, yOf(25615)], [3002, yOf(25400)]],
    { stroke: RED, strokeWidth: 5.2, headSize: 17, seed: 343 }
  );
  const c3BreakCandles = c3Chart.buildProjectedCandles(5, 25400, [{ steps: 3, end: 26175, wick: 18 }], { color: GREEN, seed: 344 });
  const c3GreenArrow = createSketchCurveArrow(
    [[3002, yOf(25400)], [3050, yOf(25790)], [3086, yOf(26175)]],
    { stroke: GREEN, strokeWidth: 6.8, headSize: 21, seed: 345 }
  );
  const c3Sparks = createSketchSparkles(3095, yOf(26190), { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 346 });

  // =========================================================================
  // BOARD 4 (cx = 3780) — CONVERGENCE, MORAL GAMEPLAN & 1-2-3 CTA (HERO COVER)
  // Keep right 12% (x <= 4190) and bottom 24% (y <= 1459) strictly clean!
  // =========================================================================
  const b4Swipe = createHighlighterSwipe(3300, 250, 565, 48, { color: HILIGHT, seed: 401 });
  const b4Glass = createPerspectiveGlassSlab(3785, 535, 610, 40, { skew: 28, rim: 15, stroke: RED, seed: 405 });
  const b4Magnet = createTiltedMagnet(3535, 642, 34, -0.35, { stroke: RED, seed: 410 });
  const b4SupportBar = createHatchedBand(3420, 725, 720, 56, {
    stroke: GREEN,
    borderWidth: 4.0,
    hatchGap: 13,
    seed: 415,
  });

  const conv1 = createSketchCurveArrow([[3625, 428], [3745, 755], [3855, 640], [3955, 486]], { stroke: BLUE, strokeWidth: 5.5, headSize: 19, seed: 420 });
  const conv2 = createSketchCurveArrow([[3700, 428], [3782, 755], [3895, 622], [4005, 486]], { stroke: RED, strokeWidth: 5.5, headSize: 19, seed: 421 });
  const conv3 = createSketchCurveArrow([[3775, 428], [3820, 755], [3935, 606], [4055, 486]], { stroke: GREEN, strokeWidth: 5.8, headSize: 19, seed: 422 });

  const b4TargetCircle = createSketchCircle(4005, 412, 165, 56, { stroke: GREEN, strokeWidth: 4.0, seed: 425 });
  const b4GameplanBox = createSketchRect(3650, 910, 520, 420, { stroke: INK, strokeWidth: 4.2, roughness: 1.1, seed: 430 });
  const b4BrandCta = brand.createCtaStampItem(4066, 206, 150, { frameColor: HILIGHT, seed: 912 });

  // =========================================================================
  // PROGRESSIVE WRITE-ON STROKES (2x speed via WhiteboardStage, preReveal Frame 1!)
  // =========================================================================
  stage
    // Board 1 (0 -> 16.60s)
    .addStrokeLayer({ id: "b1_sw", start: 0, end: 0.8, preReveal: true, zIndex: 2, item: b1Swipe })
    .addStrokeLayer({ id: "b1_ax", start: 0, end: 0.9, preReveal: true, zIndex: 3, item: b1Axes })
    .addStrokeLayer({ id: "b1_cd", start: 0, end: 1.2, preReveal: true, zIndex: 5, item: b1Candles })
    .addStrokeLayer({ id: "b1_sp", start: b0.start + 0.6, end: b0.start + 2.8, zIndex: 7, item: b1SpotCircle })
    .addStrokeLayer({ id: "b1_tb", start: b1.start + 0.3, end: b1.start + 3.2, zIndex: 6, item: b1TemptBox })
    .addStrokeLayer({ id: "b1_ta", start: b1.start + 3.8, end: b1.end - 0.8, zIndex: 8, item: b1TeaseArrow })

    // Board 2 (16.60 -> 44.30s)
    .addStrokeLayer({ id: "b2_sw", start: b2.start + 0.65, end: b2.start + 1.15, zIndex: 2, item: b2Swipe })
    .addStrokeLayer({ id: "b2_ax", start: b2.start + 0.65, end: b2.start + 1.35, zIndex: 3, item: b2Axes })
    .addStrokeLayer({ id: "b2_1hr", start: b2.start + 1.35, end: b2.start + 1.9, zIndex: 4, item: b2OneHrHigh })
    .addStrokeLayer({ id: "b2_cd", start: b2.start + 1.9, end: b2.start + 4.40, zIndex: 5, item: b2Candles })
    .addStrokeLayer({ id: "b2_fc", start: b2.start + 4.45, end: b2.end - 0.15, zIndex: 7, item: b2FailCircle })
    .addStrokeLayer({ id: "b2_gl", start: b3.start + 0.25, end: b3.start + 2.80, zIndex: 6, item: b2Glass })
    .addStrokeLayer({ id: "b2_mg", start: b3.start + 2.90, end: b3.start + 5.60, zIndex: 7, item: b2Magnet })
    .addStrokeLayer({ id: "b2_bd", start: b4.start + 0.25, end: b4.start + 3.40, zIndex: 6, item: b2Bedrock })
    .addStrokeLayer({ id: "b2_a1", start: b4.start + 3.50, end: b4.start + 4.40, zIndex: 7, item: b2MagArr1 })
    .addStrokeLayer({ id: "b2_a2", start: b4.start + 4.45, end: b4.start + 5.35, zIndex: 7, item: b2MagArr2 })
    .addStrokeLayer({ id: "b2_a3", start: b4.start + 5.40, end: b4.start + 6.30, zIndex: 7, item: b2MagArr3 })
    .addStrokeLayer({ id: "b2_dc", start: b4.start + 6.45, end: b4.start + 9.20, zIndex: 8, item: b2DemandCandles })

    // Board 3 Base Frame (44.30 -> 52.55s)
    .addStrokeLayer({ id: "b3_ax", start: b5.start + 0.55, end: b5.start + 1.35, zIndex: 3, item: b3Axes })
    .addStrokeLayer({ id: "b3_bs", start: b5.start + 1.15, end: b5.start + 2.6, zIndex: 5, item: b3BaseCandles })
    .addStrokeLayer({ id: "b3_l8", start: b5.start + 2.55, end: b5.start + 3.4, zIndex: 3, item: b3Line25820 })
    .addStrokeLayer({ id: "b3_l5", start: b5.start + 3.45, end: b5.start + 4.3, zIndex: 3, item: b3Line25547 })
    .addStrokeLayer({ id: "b3_d1", start: b5.start + 4.35, end: b5.start + 5.0, zIndex: 2, item: b3ColDiv1 })
    .addStrokeLayer({ id: "b3_d2", start: b5.start + 5.05, end: b5.start + 5.7, zIndex: 2, item: b3ColDiv2 })
    .addStrokeLayer({ id: "b3_sb", start: b5.start + 5.75, end: b5.end - 0.5, zIndex: 4, item: b3SupportBar })

    // Col 1: Path 1 Fakeout (52.55 -> 70.83s)
    .addStrokeLayer({ id: "c1_uc", start: b6.start + 0.3, end: b6.start + 2.4, zIndex: 7, item: c1UpCandles, alphaFn: activeOnlyC1 })
    .addStrokeLayer({ id: "c1_ba", start: b6.start + 2.5, end: b6.start + 4.8, zIndex: 8, item: c1BlueArrow, alphaFn: spotC1 })
    .addStrokeLayer({ id: "c1_to", start: b6.start + 4.9, end: b6.end - 0.5, zIndex: 9, item: c1TrapOval, alphaFn: spotC1 })
    .addStrokeLayer({ id: "c1_fc", start: b7.start + 0.3, end: b7.start + 2.6, zIndex: 7, item: c1FlushCandles, alphaFn: activeOnlyC1 })
    .addStrokeLayer({ id: "c1_ra", start: b7.start + 2.7, end: b7.start + 5.2, zIndex: 8, item: c1RedArrow, alphaFn: spotC1 })
    .addStrokeLayer({ id: "c1_lc", start: b7.start + 5.3, end: b7.start + 7.4, zIndex: 7, item: c1LaunchCandles, alphaFn: activeOnlyC1 })
    .addStrokeLayer({ id: "c1_ga", start: b7.start + 7.5, end: b7.end - 1.2, zIndex: 9, item: c1GreenArrow, alphaFn: spotC1 })
    .addStrokeLayer({ id: "c1_sp", start: b7.end - 1.1, end: b7.end - 0.3, zIndex: 10, item: c1Sparks, alphaFn: spotC1 })

    // Col 2: Path 2 Direct Flush (70.83 -> 86.09s)
    .addStrokeLayer({ id: "c2_fc", start: b8.start + 0.3, end: b8.start + 2.4, zIndex: 7, item: c2FlushCandles, alphaFn: activeOnlyC2 })
    .addStrokeLayer({ id: "c2_ra", start: b8.start + 2.5, end: b8.start + 4.8, zIndex: 8, item: c2RedArrow, alphaFn: spotC2 })
    .addStrokeLayer({ id: "c2_rc", start: b8.start + 4.9, end: b8.start + 7.8, zIndex: 7, item: c2ReboundCandles, alphaFn: activeOnlyC2 })
    .addStrokeLayer({ id: "c2_ga", start: b8.start + 7.9, end: b8.end - 3.6, zIndex: 9, item: c2GreenArrow, alphaFn: spotC2 })
    .addStrokeLayer({ id: "c2_ro", start: b8.end - 3.5, end: b8.end - 2.2, zIndex: 10, item: c2RetestCircle, alphaFn: spotC2 })
    .addStrokeLayer({ id: "c2_sp", start: b8.end - 2.1, end: b8.end - 1.1, zIndex: 10, item: c2Sparks, alphaFn: spotC2 })

    // Col 3: Path 3 Choppy Maze (86.09 -> 102.37s)
    .addStrokeLayer({ id: "c3_mb", start: b9.start + 0.3, end: b9.start + 2.0, zIndex: 4, item: c3MazeBox, alphaFn: spotC3 })
    .addStrokeLayer({ id: "c3_mc", start: b9.start + 2.1, end: b9.start + 5.4, zIndex: 7, item: c3MazeCandles, alphaFn: activeOnlyC3 })
    .addStrokeLayer({ id: "c3_ma", start: b9.start + 5.5, end: b9.start + 8.0, zIndex: 8, item: c3MazeArrow, alphaFn: spotC3 })
    .addStrokeLayer({ id: "c3_fa", start: b9.start + 8.1, end: b9.start + 10.4, zIndex: 8, item: c3FlushArrow, alphaFn: spotC3 })
    .addStrokeLayer({ id: "c3_bc", start: b9.start + 10.5, end: b9.start + 12.6, zIndex: 7, item: c3BreakCandles, alphaFn: activeOnlyC3 })
    .addStrokeLayer({ id: "c3_ga", start: b9.start + 12.7, end: b9.end - 1.4, zIndex: 9, item: c3GreenArrow, alphaFn: spotC3 })
    .addStrokeLayer({ id: "c3_sp", start: b9.end - 1.3, end: b9.end - 0.5, zIndex: 10, item: c3Sparks, alphaFn: spotC3 })

    // Board 4: Moral & Convergence (102.37 -> 116.73s)
    .addStrokeLayer({ id: "b4_sw", start: b10.start + 0.65, end: b10.start + 1.4, zIndex: 2, item: b4Swipe })
    .addStrokeLayer({ id: "b4_gl", start: b10.start + 1.45, end: b10.start + 2.8, zIndex: 5, item: b4Glass })
    .addStrokeLayer({ id: "b4_mg", start: b10.start + 2.85, end: b10.start + 3.9, zIndex: 6, item: b4Magnet })
    .addStrokeLayer({ id: "b4_sb", start: b10.start + 3.95, end: b10.start + 5.2, zIndex: 5, item: b4SupportBar })
    .addStrokeLayer({ id: "b4_c1", start: b10.start + 5.25, end: b10.start + 6.2, zIndex: 8, item: conv1 })
    .addStrokeLayer({ id: "b4_c2", start: b10.start + 6.25, end: b10.start + 7.2, zIndex: 8, item: conv2 })
    .addStrokeLayer({ id: "b4_c3", start: b10.start + 7.25, end: b10.start + 8.2, zIndex: 8, item: conv3 })
    .addStrokeLayer({ id: "b4_tc", start: b10.start + 8.25, end: b10.end - 0.3, zIndex: 9, item: b4TargetCircle })
    .addStrokeLayer({ id: "b4_gb", start: b11.start + 0.15, end: b11.start + 1.8, zIndex: 9, item: b4GameplanBox })
    .addStrokeLayer({ id: "b4_cta", start: b11.start + 0.4, end: b11.start + 2.1, zIndex: 11, item: b4BrandCta });

  // =========================================================================
  // ANCHOR-LOCKED SINGLE-ELEMENT CAMERA DIRECTOR (0.35-0.55s easeOut + <=2% drift)
  // =========================================================================
  const camShots = [
    // Board 1: Establish 1.0x -> Isolate 25,666 circle -> Isolate Tempting Dip box
    { t: 0, boardIndex: 0, focusX: 540, focusY: 960, zoom: 1.0 },
    { t: b0.start + 2.35, boardIndex: 0, focusX: 600, focusY: 660, sweetY: 760, zoom: 1.24, holdDrift: 0.014, transitionDur: 0.45, easing: "easeOutQuart" },
    { t: b1.start + 0.25, boardIndex: 0, focusX: 605, focusY: 760, sweetY: 745, zoom: 1.24, holdDrift: 0.015, transitionDur: 0.48, easing: "easeOutQuart" },

    // Board 2: Pan at 1.0x overview -> Failed 1H High -> Weak Glass & Magnet -> Steel Bedrock -> 1.0x Overview Pull
    { t: b2.start + 0.08, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.55, easing: "easeOutQuart" },
    { t: b2.start + 2.25, boardIndex: 1, focusX: 1665, focusY: 505, sweetY: 690, zoom: 1.26, holdDrift: 0.015, transitionDur: 0.45, easing: "easeOutQuart" },
    { t: b3.start + 0.25, boardIndex: 1, focusX: 1615, focusY: 760, sweetY: 735, zoom: 1.28, holdDrift: 0.015, transitionDur: 0.48, easing: "easeOutCubic" },
    { t: b4.start + 0.25, boardIndex: 1, focusX: 1660, focusY: 955, sweetY: 745, zoom: 1.26, holdDrift: 0.015, transitionDur: 0.48, easing: "easeOutQuart" },
    { t: b4.end - 1.80, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.45, easing: "easeOutQuart" },

    // Board 3: Base 1.0x -> Isolate Path 1 (Col 1) -> Path 2 (Col 2) -> Path 3 (Col 3) -> 1.0x Comparison Pull
    { t: b5.start + 0.08, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.55, easing: "easeOutQuart" },
    { t: b6.start + 0.25, boardIndex: 2, focusX: 2545, focusY: 660, sweetY: 710, zoom: 1.28, holdDrift: 0.014, transitionDur: 0.46, easing: "easeOutQuart" },
    { t: b7.start + 0.25, boardIndex: 2, focusX: 2555, focusY: 705, sweetY: 710, zoom: 1.24, holdDrift: 0.016, transitionDur: 0.45, easing: "easeOutCubic" },
    { t: b8.start + 0.20, boardIndex: 2, focusX: 2752, focusY: 700, sweetY: 710, zoom: 1.24, holdDrift: 0.015, transitionDur: 0.50, easing: "easeOutCubic" },
    { t: b9.start + 0.20, boardIndex: 2, focusX: 2978, focusY: 695, sweetY: 710, zoom: 1.25, holdDrift: 0.014, transitionDur: 0.48, easing: "easeOutQuart" },
    { t: b9.start + 9.20, boardIndex: 2, focusX: 2988, focusY: 705, sweetY: 715, zoom: 1.20, holdDrift: 0.014, transitionDur: 0.45, easing: "easeOutCubic" },
    { t: b9.end - 0.90, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.45, easing: "easeOutQuart" },

    // Board 4: Arrival 1.0x -> Convergence zoom -> Final 1.0x Overview + Gameplan + TRADEOBZ CTA
    { t: b10.start + 0.08, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.55, easing: "easeOutQuart" },
    { t: b10.start + 4.80, boardIndex: 3, focusX: 3820, focusY: 635, sweetY: 725, zoom: 1.18, holdDrift: 0.012, transitionDur: 0.48, easing: "easeOutQuart" },
    { t: b11.start - 0.35, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.48, easing: "easeOutQuart" },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(camShots, t, { width, height });
  const headerZoomFade = (t, force) => (force ? 1 : 1 - smoothstep(1.04, 1.16, getCam(t).zoom));

  b1Swipe._zoomFade = headerZoomFade;
  // Tie oversized Board 1 & 2 swipes to overview header visibility so zoom-ins stay crisp under TRADEOBZ bug
  const b1SwLayer = stage.layers.find((l) => l.id === "b1_sw");
  if (b1SwLayer) b1SwLayer.alphaFn = headerZoomFade;
  const b2SwLayer = stage.layers.find((l) => l.id === "b2_sw");
  if (b2SwLayer) b2SwLayer.alphaFn = headerZoomFade;

  // =========================================================================
  // 2D STICKMAN NARRATOR RIG (BOTTOM-LEFT SAFE CO-HOST @ ~19.5% HEIGHT, ABOVE 24% CAPTIONS)
  // Poses: EXPLAINING | THINKING (?) | WARNING (!) | ASKING_VIEWER ("1, 2, or 3?")
  // =========================================================================
  const stickScale = Number(((height * 0.195) / 350).toFixed(3)); // ~1.07 -> 374px tall (19.5% of 1920)
  const stickKeyframes = [
    { t: 0, x: 205, y: 1432, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 480, y: 740 } },
    { t: b1.start + 0.4, x: 205, y: 1432, scale: stickScale, pose: "THINKING", thought: "?", speech: "" },
    { t: b2.start + 0.62, x: 1235, y: 1434, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1620, y: 400 } },
    { t: b3.start + 0.4, x: 1235, y: 1434, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1570, y: 780 } },
    { t: b4.start + 0.4, x: 1235, y: 1434, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 1595, y: 1000 } },
    { t: b5.start + 0.62, x: 2320, y: 1434, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 2660, y: 650 } },
    { t: b6.start + 0.4, x: 2320, y: 1434, scale: stickScale, pose: "THINKING", thought: "?", speech: "" },
    { t: b7.start + 0.4, x: 2320, y: 1434, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 2505, y: 920 } },
    { t: b7.end - 2.6, x: 2320, y: 1434, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 2558, y: 520 } },
    { t: b8.start + 0.4, x: 2320, y: 1434, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 2678, y: 940 } },
    { t: b8.start + 6.5, x: 2320, y: 1434, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 2800, y: 460 } },
    { t: b9.start + 0.4, x: 2320, y: 1434, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 2960, y: 740 } },
    { t: b9.end - 2.8, x: 2320, y: 1434, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 3082, y: 440 } },
    { t: b10.start + 0.62, x: 3405, y: 1430, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 3780, y: 730 } },
    { t: b11.start + 0.15, x: 3405, y: 1430, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "1, 2,\nor 3?" },
    { t: timings.duration || 116.73, x: 3405, y: 1430, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "1, 2,\nor 3?" },
  ];

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // ---- BOARD 1 LABELS + X/Y AXIS OVERLAYS ----
    drawDisplayTitle(ctx, "NIFTY 50 • 17 DEC 2026", 540, 206, { size: 80 }, hFade);
    drawDisplayTitle(ctx, "LOOKING IN THE WRONG ORDER?", 540, 276, { size: 62 }, hFade);

    b1Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: 1, skipYLabels: true });
    drawLabel(ctx, "25,666.70 TODAY", b1Chart.indexToX(6.4), b1Chart.priceToY(25822), { size: 33, color: BLUE }, 1);
    drawLabel(ctx, "TEMPTING DIP: 25,628–25,467", 590, 1026, { size: 33, color: RED }, rev(b1.start + 0.6, 0.35));
    drawLabel(ctx, "Looks like support?", b1Chart.indexToX(11.3), b1Chart.priceToY(25745), { size: 32, color: BLUE }, rev(b1.start + 3.6, 0.35));

    // ---- BOARD 2 LABELS + X/Y AXIS OVERLAYS ----
    drawDisplayTitle(ctx, "WEAK GLASS vs REAL DEMAND", 1620, 204, { size: 66 }, rev(b2.start + 0.55, 0.35) * hFade);
    drawLabel(ctx, "PREVIOUS ONE-HOUR HIGH", 1620, 268, { size: 32, color: INK }, rev(b2.start + 0.9, 0.35) * hFade);
    b2Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: rev(b2.start + 0.65, 0.3), skipYLabels: true });
    drawLabel(ctx, "FAILED 1H HIGH!", 1810, 386, { size: 32, color: RED }, rev(b2.start + 2.8, 0.35));
    drawLabel(ctx, "WEAK LOW: 25,628 – 25,467", 1615, 728, { size: 34, color: RED }, rev(b3.start + 0.4, 0.35));

    const fMag = rev(b3.start + 3.8, 0.35);
    drawLabel(ctx, "RETAIL STOPS", 1775, 792, { size: 34, color: INK }, fMag);
    drawLabel(ctx, "25,547 MAGNET", 1775, 834, { size: 33, color: RED }, fMag);
    drawLabel(ctx, "$ $ $", 1540, 910, { size: 38, color: RED }, fMag);
    drawLabel(ctx, "SL   SL", 1540, 950, { size: 32, color: INK }, fMag);

    const fBed = rev(b4.start + 0.4, 0.35);
    drawLabel(ctx, "STRONG SUPPORT: 25,467 – 25,347", 1675, 1110, { size: 34, color: GREEN }, fBed);
    drawLabel(ctx, "Strong Low: 25,347.85", 1695, 1158, { size: 33, color: INK }, rev(b4.start + 3.2, 0.35));

    // ---- BOARD 3 LABELS + UNIFIED X/Y AXES (32PX HALO + 25% SPOTLIGHT + RIGHT 12% CLEAR!) ----
    const fB3 = rev(b5.start + 0.55, 0.35);
    const fB3Hdr = fB3 * hFade;
    if (fB3Hdr > 0.01) {
      ctx.save();
      ctx.globalAlpha *= fB3Hdr;
      ctx.fillStyle = "rgba(244, 180, 70, 0.72)";
      ctx.beginPath();
      ctx.roundRect(2270, 168, 825, 72, 34);
      ctx.fill();
      ctx.restore();
      drawDisplayTitle(ctx, "3 PATHS → HIGHER TARGETS", 2682, 204, { size: 68 }, fB3Hdr);
      drawLabel(ctx, "TARGETS: 26,048 → 26,150+", 2682, 274, { size: 36, color: GREEN }, fB3Hdr);
    }

    b3Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: rev(b5.start + 0.55, 0.3), skipYLabels: true });
    drawLabel(ctx, "STRONG SUPPORT: 25,467 – 25,347", 2722, yOf(25407), { size: 32, color: INK }, rev(b5.start + 5.7, 0.35));

    drawLabel(ctx, "1. FAKEOUT", 2538, 336, { size: 33, color: BLUE }, fB3 * spotC1(t, forceComplete));
    drawLabel(ctx, "2. FLUSH", 2750, 336, { size: 33, color: RED }, fB3 * spotC2(t, forceComplete));
    drawLabel(ctx, "3. MAZE", 2982, 336, { size: 33, color: INK }, fB3 * spotC3(t, forceComplete));

    // Col 1 callouts (placed safely below X-axis labels & clear of 26,150+ dashed line)
    const a1 = spotC1(t, forceComplete);
    drawLabel(ctx, "25,820", 2494, yOf(25885), { size: 32, color: BLUE }, rev(b6.start + 2.0, 0.3) * a1);
    drawLabel(ctx, "Sweep 25,400", 2536, 1074, { size: 32, color: RED }, rev(b7.start + 2.2, 0.3) * a1);
    drawLabel(ctx, "26,048", 2566, yOf(26082), { size: 34, color: GREEN }, rev(b7.start + 7.0, 0.3) * a1);

    // Col 2 callouts
    const a2 = spotC2(t, forceComplete);
    drawLabel(ctx, "Flush 25,400", 2758, 1074, { size: 32, color: RED }, rev(b8.start + 2.2, 0.3) * a2);
    drawLabel(ctx, "Retest", 2782, yOf(25740), { size: 32, color: BLUE }, rev(b8.start + 7.5, 0.3) * a2);
    drawLabel(ctx, "26,150+", 2800, yOf(26230), { size: 34, color: GREEN }, rev(b8.start + 9.0, 0.3) * a2);

    // Col 3 callouts
    const a3 = spotC3(t, forceComplete);
    drawLabel(ctx, "25,600–25,850", 2986, yOf(25925), { size: 32, color: RED }, rev(b9.start + 2.0, 0.3) * a3);
    drawLabel(ctx, "26,150+", 3032, yOf(26235), { size: 34, color: GREEN }, rev(b9.start + 12.2, 0.3) * a3);

    // ---- BOARD 4 LABELS (HERO COVER — ALL >= 32PX & INSIDE SAFE ZONES, CLEAR OF CTA STAMP!) ----
    drawDisplayTitle(ctx, "NIFTY 50 • 17 DEC 2026", 3304, 206, { size: 64, align: "left" }, rev(b10.start + 0.4, 0.3));
    drawDisplayTitle(ctx, "SAME DESTINATION", 3304, 274, { size: 58, align: "left" }, rev(b10.start + 0.55, 0.3));

    drawLabel(ctx, "WEAK FLOOR", 3440, 534, { size: 32, color: RED, align: "right" }, rev(b10.start + 1.5, 0.3));
    drawLabel(ctx, "25,547", 3465, 642, { size: 32, color: INK, align: "right" }, rev(b10.start + 2.9, 0.3));
    drawLabel(ctx, "STRONG SUPPORT: 25,467–25,347", 3765, 824, { size: 34, color: GREEN }, rev(b10.start + 4.1, 0.3));

    drawLabel(ctx, "1", 3625, 392, { size: 36, color: BLUE }, rev(b10.start + 5.2, 0.25));
    drawLabel(ctx, "2", 3700, 392, { size: 36, color: RED }, rev(b10.start + 6.2, 0.25));
    drawLabel(ctx, "3", 3775, 392, { size: 36, color: GREEN }, rev(b10.start + 7.2, 0.25));

    const fTarg = rev(b10.start + 8.0, 0.35);
    drawLabel(ctx, "Targets:", 4005, 390, { size: 32, color: INK }, fTarg);
    drawLabel(ctx, "26,048 → 26,150+", 4005, 432, { size: 32, color: GREEN }, fTarg);

    const fGp = rev(b11.start + 0.15, 0.35);
    drawLabel(ctx, "TODAY'S GAMEPLAN:", 3682, 968, { size: 36, color: INK, align: "left" }, fGp);
    drawLabel(ctx, "✕  Avoid Middle Noise", 3682, 1048, { size: 33, color: RED, align: "left" }, rev(b11.start + 0.5, 0.25));
    drawLabel(ctx, "    (25,550 – 25,820)", 3682, 1092, { size: 32, color: INK, align: "left" }, rev(b11.start + 0.5, 0.25));
    drawLabel(ctx, "✓  Watch Real Demand", 3682, 1164, { size: 33, color: GREEN, align: "left" }, rev(b11.start + 1.0, 0.25));
    drawLabel(ctx, "    25,467 – 25,347", 3682, 1206, { size: 32, color: GREEN, align: "left" }, rev(b11.start + 1.0, 0.25));
    drawLabel(ctx, "◯  26,048 → 26,150+", 3682, 1284, { size: 33, color: GREEN, align: "left" }, rev(b11.start + 1.5, 0.25));
  }

  return {
    getCamera: (t) => getCam(t),
    getStickman: (t, speechState) => Stickman2D.sampleKeyframes(stickKeyframes, t, speechState),
    getPinnedChart: (t) => {
      if (t < b2.start + 0.35) {
        return { chart: b1Chart, opacity: 1 - smoothstep(b2.start, b2.start + 0.35, t) };
      }
      if (t < b5.start + 0.35) {
        const enter = smoothstep(b2.start + 0.25, b2.start + 0.62, t);
        const exit = 1 - smoothstep(b5.start, b5.start + 0.35, t);
        return { chart: b2Chart, opacity: Math.min(enter, exit) };
      }
      if (t < b10.start + 0.35) {
        const enter = smoothstep(b5.start + 0.25, b5.start + 0.62, t);
        const exit = 1 - smoothstep(b10.start, b10.start + 0.35, t);
        return { chart: b3Chart, opacity: Math.min(enter, exit) };
      }
      return null;
    },
    renderBoardExtras,
    getCoverCamera: () => ({ x: 3780, y: 960, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 3405,
      y: 1430,
      scale: stickScale,
      pose: "ASKING_VIEWER",
      mouth: "smile",
      speech: "1, 2,\nor 3?",
    }),
  };
}
