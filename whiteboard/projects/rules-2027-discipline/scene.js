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
    createMagnet,
  } = primitives;

  const INK = PALETTE.ink;
  const BLUE = PALETTE.blue;
  const RED = PALETTE.red;
  const GREEN = PALETTE.green;
  const HILIGHT = PALETTE.highlight;

  const beats = timings.beats || [];
  const beatAt = (i) => beats[i] || { start: i * 10.0, end: i * 10.0 + 10.0 };

  const b0 = beatAt(0); // 0.00 -> 9.01: 1 week left in 2026 + 3 rules for 2027
  const b1 = beatAt(1); // 9.01 -> 19.25: Rule 1 - No liquidity sweep, no entry (MSS)
  const b2 = beatAt(2); // 19.25 -> 29.58: Rule 2 - Hard daily loss cap (2 losses = terminal off)
  const b3 = beatAt(3); // 29.58 -> 39.71: Rule 3 - Backtest 20 setups instead of Telegram tips
  const b4 = beatAt(4); // 39.71 -> 50.66: Save before Monday + Comment '2027' CTA

  const mergePrimitives = (items, penColor = INK) => {
    const segs = items.flatMap((it) => (it?.spans ? it.spans.map((sp) => sp.seg) : []));
    return buildStrokeGroup(segs, { penColor });
  };

  // =========================================================================
  // BOARD 1 (cx = 540) — 2026 END COUNTDOWN: BLOWN ACCOUNT vs 3 RULES
  // =========================================================================
  const b1Swipe = createHighlighterSwipe(152, 272, 776, 48, { color: HILIGHT, seed: 101 });
  const b1SpotBad = CandlestickChart.spotlightAlpha((t) => t < 4.7 || t >= 8.9, { inactiveAlpha: 0.34 });
  const b1SpotRules = CandlestickChart.spotlightAlpha((t) => t >= 4.7, { inactiveAlpha: 0.38 });

  const b1CrashCard = createSketchRect(88, 360, 846, 276, {
    stroke: RED,
    strokeWidth: 4.0,
    roughness: 1.0,
    seed: 105,
  });
  const b1CrashChart = mergePrimitives(
    [
      createSketchLine(130, 444, 130, 608, { stroke: INK, strokeWidth: 3.0, seed: 108 }),
      createSketchLine(124, 608, 495, 608, { stroke: INK, strokeWidth: 3.0, seed: 109 }),
      createSketchCurveArrow(
        [
          [156, 470],
          [245, 452],
          [320, 520],
          [400, 492],
          [468, 594],
        ],
        { stroke: RED, strokeWidth: 5.5, headSize: 18, seed: 112 }
      ),
      createSketchSparkles(472, 596, { stroke: RED, innerRadius: 10, outerRadius: 21, seed: 115 }),
    ],
    RED
  );

  const b1PlaybookCard = createSketchRect(88, 666, 846, 364, {
    stroke: GREEN,
    strokeWidth: 4.2,
    roughness: 1.0,
    seed: 120,
  });
  const b1PlaybookAccents = mergePrimitives(
    [
      createHatchedBand(112, 742, 798, 74, { stroke: BLUE, borderWidth: 3.0, hatchGap: 18, seed: 124 }),
      createHatchedBand(112, 834, 798, 74, { stroke: RED, borderWidth: 3.0, hatchGap: 18, seed: 126 }),
      createHatchedBand(112, 926, 798, 74, { stroke: GREEN, borderWidth: 3.0, hatchGap: 18, seed: 128 }),
    ],
    GREEN
  );
  const b1Badge = createSketchRect(410, 1082, 526, 104, {
    stroke: BLUE,
    strokeWidth: 3.8,
    roughness: 1.0,
    seed: 132,
  });

  // =========================================================================
  // BOARD 2 (cx = 1620) — RULE 1: NO LIQUIDITY SWEEP, NO ENTRY (CANDLESTICKS)
  // =========================================================================
  const b2Swipe = createHighlighterSwipe(1242, 272, 756, 48, { color: HILIGHT, seed: 201 });
  const b2Ohlc = [
    { o: 25040, c: 25115, h: 25145, l: 25015 },
    { o: 25115, c: 25065, h: 25135, l: 25035 },
    { o: 25065, c: 25165, h: 25192, l: 25050 },
    { o: 25165, c: 25085, h: 25180, l: 25025 },
    { o: 25085, c: 25150, h: 25178, l: 25045 },
    { o: 25150, c: 25045, h: 25165, l: 25010 },
    { o: 25045, c: 25120, h: 25142, l: 25018 },
    { o: 25120, c: 25145, h: 25168, l: 25085 },
  ];

  const b2Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 1,
    axisX: width + 205,
    right: width + 936,
    top: 374,
    bottom: 975,
    priceRange: [24820, 25360],
    candles: b2Ohlc,
    totalSlots: 13.5,
    bodyWidth: 24,
    yTickCount: 5,
    keyLevels: [
      { price: 25300, label: "TARGET", color: GREEN, showFrom: b1.start + 6.4, lineAlpha: 0.45 },
      { price: 25200, label: "FAKEOUT", color: RED, showFrom: b1.start + 0.1, lineAlpha: 0.55 },
      { price: 25010, label: "SL POOL", color: RED, showFrom: b1.start + 0.35, lineAlpha: 0.65 },
      { price: 24915, label: "SWEEP ✓", color: GREEN, showFrom: b1.start + 4.8, lineAlpha: 0.60 },
    ],
    xLabels: [
      { slot: 1.5, text: "RANGE" },
      { slot: 5.3, text: "WEAK LOW" },
      { slot: 9.2, text: "SL HUNT" },
      { slot: 12.1, text: "SHIFT →", highlight: true, color: GREEN },
    ],
  });

  const spotB2Trap = CandlestickChart.spotlightAlpha((t) => t < b1.start + 5.1, { inactiveAlpha: 0.25 });
  const spotB2Entry = CandlestickChart.spotlightAlpha((t) => t >= b1.start + 4.7, { inactiveAlpha: 0.25 });

  const b2Axes = b2Chart.buildAxesLayer({ seed: 205 });
  const b2Candles = b2Chart.buildHistoricalCandles(b2Ohlc, { startSlot: 0.7, seed: 208 });
  const b2SlPoolBand = b2Chart.buildZoneBand(24965, 25015, {
    kind: "hatched",
    color: RED,
    startSlot: 1.2,
    endSlot: 12.8,
    hatchGap: 16,
    seed: 214,
  });
  const b2DemandSlab = b2Chart.buildZoneBand(24845, 24930, {
    kind: "bedrock",
    color: GREEN,
    startSlot: 2.0,
    endSlot: 13.0,
    seed: 218,
  });
  const b2Magnet = createMagnet(b2Chart.indexToX(7.0), b2Chart.priceToY(24952), 36, { stroke: RED, seed: 222 });

  const b2TrapArrow = b2Chart.buildScenarioArrow(
    [
      [8.2, 25145],
      [9.4, 25252],
      [10.4, 24960],
    ],
    { color: RED, strokeWidth: 5.8, headSize: 19, seed: 228 }
  );
  const b2TrapSpark = createSketchSparkles(b2Chart.indexToX(9.4), b2Chart.priceToY(25265), {
    stroke: RED,
    innerRadius: 9,
    outerRadius: 19,
    seed: 230,
  });
  const b2ShiftArrow = b2Chart.buildScenarioArrow(
    [
      [8.2, 25145],
      [10.0, 24895],
      [11.2, 25060],
      [12.5, 25315],
    ],
    { color: GREEN, strokeWidth: 6.4, headSize: 20, seed: 235 }
  );
  const b2BottomBox = createSketchRect(width + 412, 1082, 524, 106, {
    stroke: GREEN,
    strokeWidth: 3.8,
    roughness: 1.0,
    seed: 240,
  });

  // =========================================================================
  // BOARD 3 (cx = 2700) — RULE 2: HARD DAILY LOSS CAP (KILL SWITCH vs REVENGE)
  // =========================================================================
  const b3Swipe = createHighlighterSwipe(2320, 272, 760, 48, { color: HILIGHT, seed: 301 });
  const spotB3Top = CandlestickChart.spotlightAlpha((t) => t < b2.start + 5.1 || t >= b3.start, { inactiveAlpha: 0.34 });
  const spotB3Bot = CandlestickChart.spotlightAlpha((t) => t >= b2.start + 4.2, { inactiveAlpha: 0.34 });

  const b3CapCard = createSketchRect(2216, 360, 892, 294, { stroke: BLUE, strokeWidth: 4.0, roughness: 1.0, seed: 306 });
  const b3CapInside = mergePrimitives(
    [
      createSketchRect(2248, 434, 212, 96, { stroke: RED, strokeWidth: 3.4, seed: 308 }),
      createSketchCurveArrow([[2470, 482], [2512, 482]], { stroke: INK, strokeWidth: 4.4, headSize: 14, seed: 310 }),
      createSketchRect(2522, 434, 212, 96, { stroke: RED, strokeWidth: 3.4, seed: 312 }),
      createSketchCurveArrow([[2744, 482], [2788, 482]], { stroke: INK, strokeWidth: 4.4, headSize: 14, seed: 314 }),
      createHatchedBand(2798, 430, 278, 104, { stroke: RED, borderWidth: 4.0, hatchGap: 14, seed: 316 }),
    ],
    RED
  );

  const b3RevCard = createSketchRect(2216, 690, 892, 356, { stroke: RED, strokeWidth: 4.2, roughness: 1.0, seed: 320 });
  const b3RevVisual = mergePrimitives(
    [
      // 3 Weeks climbing discipline staircase (x >= 2410 clears Stickman/! completely) -> 1 massive red revenge dump!
      createSketchRect(2410, 938, 102, 56, { stroke: GREEN, strokeWidth: 3.2, seed: 322 }),
      createSketchRect(2534, 882, 102, 112, { stroke: GREEN, strokeWidth: 3.2, seed: 324 }),
      createSketchRect(2658, 816, 102, 178, { stroke: GREEN, strokeWidth: 3.4, seed: 326 }),
      createSketchCurveArrow(
        [
          [2774, 812],
          [2910, 842],
          [3015, 990],
        ],
        { stroke: RED, strokeWidth: 6.4, headSize: 20, seed: 330 }
      ),
      createSketchSparkles(3022, 996, { stroke: RED, innerRadius: 10, outerRadius: 21, seed: 332 }),
    ],
    INK
  );
  const b3RuleBadge = createSketchRect(2574, 1084, 534, 104, { stroke: GREEN, strokeWidth: 3.8, roughness: 1.0, seed: 336 });

  // =========================================================================
  // BOARD 4 (cx = 3780) — RULE 3: BACKTEST 20 SETUPS OVER TELEGRAM TIPS
  // =========================================================================
  const b4Swipe = createHighlighterSwipe(3405, 272, 750, 48, { color: HILIGHT, seed: 401 });
  const spotB4Tips = CandlestickChart.spotlightAlpha((t) => t < b3.start + 4.0 || t >= b4.start, { inactiveAlpha: 0.28 });
  const spotB4Data = CandlestickChart.spotlightAlpha((t) => t >= b3.start + 4.0, { inactiveAlpha: 0.28 });

  const b4TipsCard = createSketchRect(3298, 360, 434, 428, { stroke: RED, strokeWidth: 4.0, roughness: 1.0, seed: 405 });
  const b4TipsIcons = mergePrimitives(
    [
      // Hand-drawn phone silhouette crossed out in Red
      createSketchRect(3444, 446, 142, 224, { stroke: INK, strokeWidth: 3.4, seed: 408 }),
      createSketchLine(3464, 496, 3566, 496, { stroke: BLUE, strokeWidth: 3.0, seed: 410 }),
      createSketchLine(3464, 540, 3566, 540, { stroke: BLUE, strokeWidth: 3.0, seed: 411 }),
      createSketchLine(3396, 448, 3632, 672, { stroke: RED, strokeWidth: 6.0, seed: 414 }),
      createSketchLine(3632, 448, 3396, 672, { stroke: RED, strokeWidth: 6.0, seed: 415 }),
    ],
    RED
  );

  const b4DataCard = createSketchRect(3750, 360, 434, 428, { stroke: GREEN, strokeWidth: 4.2, roughness: 1.0, seed: 420 });
  const b4DataChart = mergePrimitives(
    [
      createSketchLine(3810, 668, 4126, 668, { stroke: INK, strokeWidth: 3.0, seed: 422 }),
      createSketchLine(3810, 468, 3810, 668, { stroke: INK, strokeWidth: 3.0, seed: 423 }),
      createSketchCurveArrow(
        [
          [3826, 646],
          [3910, 598],
          [3985, 558],
          [4105, 466],
        ],
        { stroke: GREEN, strokeWidth: 5.8, headSize: 18, seed: 426 }
      ),
    ],
    GREEN
  );

  // Verdict card strictly on right side (x: 3632..4184) leaving Stickman space clear!
  const b4EdgeCard = createSketchRect(3632, 818, 552, 366, { stroke: BLUE, strokeWidth: 4.0, roughness: 1.0, seed: 430 });

  // =========================================================================
  // BOARD 5 (cx = 4860) — MONDAY CHECKLIST & COMMENT '2027' CTA COVER
  // =========================================================================
  const b5Swipe = createHighlighterSwipe(4435, 250, 505, 46, { color: HILIGHT, seed: 501 });
  const b5Bar1 = createHatchedBand(4398, 376, 848, 92, { stroke: BLUE, borderWidth: 3.4, hatchGap: 16, seed: 505 });
  const b5Bar2 = createHatchedBand(4398, 488, 848, 92, { stroke: RED, borderWidth: 3.4, hatchGap: 16, seed: 508 });
  const b5Bar3 = createHatchedBand(4398, 600, 848, 92, { stroke: GREEN, borderWidth: 3.6, hatchGap: 15, seed: 511 });

  const b5CheckCard = createSketchRect(4694, 738, 562, 542, { stroke: INK, strokeWidth: 4.0, roughness: 1.05, seed: 516 });
  const b5CtaHi = createHighlighterSwipe(4722, 1188, 506, 56, { color: HILIGHT, seed: 520 });
  const b5BrandCta = brand.createCtaStampItem(5146, 198, 148, { frameColor: HILIGHT, seed: 915 });

  // =========================================================================
  // PROGRESSIVE STROKES (2x Speed + Frame-1 Pre-Reveal)
  // =========================================================================
  stage
    // Board 1 (0 -> 9.01s)
    .addStrokeLayer({ id: "b1_sw", start: 0, end: 0.7, preReveal: true, zIndex: 2, item: b1Swipe })
    .addStrokeLayer({ id: "b1_cc", start: 0, end: 0.9, preReveal: true, zIndex: 5, item: b1CrashCard, alphaFn: b1SpotBad })
    .addStrokeLayer({ id: "b1_ch", start: 0.4, end: 2.8, zIndex: 7, item: b1CrashChart, alphaFn: b1SpotBad })
    .addStrokeLayer({ id: "b1_pc", start: 4.3, end: 6.2, zIndex: 5, item: b1PlaybookCard, alphaFn: b1SpotRules })
    .addStrokeLayer({ id: "b1_pa", start: 5.1, end: 7.4, zIndex: 6, item: b1PlaybookAccents, alphaFn: b1SpotRules })
    .addStrokeLayer({ id: "b1_bg", start: 7.2, end: 8.6, zIndex: 6, item: b1Badge })

    // Board 2 (9.01 -> 19.25s)
    .addStrokeLayer({ id: "b2_sw", start: b1.start + 0.35, end: b1.start + 0.9, zIndex: 2, item: b2Swipe })
    .addStrokeLayer({ id: "b2_ax", start: b1.start + 0.25, end: b1.start + 1.15, zIndex: 3, item: b2Axes })
    .addStrokeLayer({ id: "b2_cd", start: b1.start + 0.45, end: b1.start + 1.9, zIndex: 5, item: b2Candles })
    .addStrokeLayer({ id: "b2_sp", start: b1.start + 1.5, end: b1.start + 3.0, zIndex: 4, item: b2SlPoolBand })
    .addStrokeLayer({ id: "b2_ta", start: b1.start + 2.2, end: b1.start + 4.3, zIndex: 7, item: b2TrapArrow, alphaFn: spotB2Trap })
    .addStrokeLayer({ id: "b2_ts", start: b1.start + 2.9, end: b1.start + 3.8, zIndex: 8, item: b2TrapSpark, alphaFn: spotB2Trap })
    .addStrokeLayer({ id: "b2_mg", start: b1.start + 4.4, end: b1.start + 5.9, zIndex: 8, item: b2Magnet })
    .addStrokeLayer({ id: "b2_ds", start: b1.start + 4.9, end: b1.start + 6.9, zIndex: 4, item: b2DemandSlab, alphaFn: spotB2Entry })
    .addStrokeLayer({ id: "b2_sa", start: b1.start + 6.0, end: b1.start + 9.1, zIndex: 9, item: b2ShiftArrow, alphaFn: spotB2Entry })
    .addStrokeLayer({ id: "b2_bb", start: b1.start + 7.4, end: b1.end - 0.6, zIndex: 6, item: b2BottomBox })

    // Board 3 (19.25 -> 29.58s)
    .addStrokeLayer({ id: "b3_sw", start: b2.start + 0.35, end: b2.start + 0.9, zIndex: 2, item: b3Swipe })
    .addStrokeLayer({ id: "b3_cc", start: b2.start + 0.4, end: b2.start + 1.6, zIndex: 5, item: b3CapCard, alphaFn: spotB3Top })
    .addStrokeLayer({ id: "b3_ci", start: b2.start + 1.4, end: b2.start + 3.6, zIndex: 7, item: b3CapInside, alphaFn: spotB3Top })
    .addStrokeLayer({ id: "b3_rc", start: b2.start + 3.8, end: b2.start + 5.0, zIndex: 5, item: b3RevCard, alphaFn: spotB3Bot })
    .addStrokeLayer({ id: "b3_rv", start: b2.start + 4.5, end: b2.start + 7.5, zIndex: 7, item: b3RevVisual, alphaFn: spotB3Bot })
    .addStrokeLayer({ id: "b3_rb", start: b2.start + 7.4, end: b2.end - 0.5, zIndex: 6, item: b3RuleBadge })

    // Board 4 (29.58 -> 39.71s)
    .addStrokeLayer({ id: "b4_sw", start: b3.start + 0.35, end: b3.start + 0.9, zIndex: 2, item: b4Swipe })
    .addStrokeLayer({ id: "b4_tc", start: b3.start + 0.45, end: b3.start + 1.8, zIndex: 5, item: b4TipsCard, alphaFn: spotB4Tips })
    .addStrokeLayer({ id: "b4_ti", start: b3.start + 1.5, end: b3.start + 3.5, zIndex: 7, item: b4TipsIcons, alphaFn: spotB4Tips })
    .addStrokeLayer({ id: "b4_dc", start: b3.start + 3.5, end: b3.start + 4.7, zIndex: 5, item: b4DataCard, alphaFn: spotB4Data })
    .addStrokeLayer({ id: "b4_dh", start: b3.start + 4.3, end: b3.start + 6.5, zIndex: 7, item: b4DataChart, alphaFn: spotB4Data })
    .addStrokeLayer({ id: "b4_ec", start: b3.start + 6.6, end: b3.end - 0.6, zIndex: 6, item: b4EdgeCard })

    // Board 5 (39.71 -> 50.66s)
    .addStrokeLayer({ id: "b5_sw", start: b4.start + 0.35, end: b4.start + 0.9, zIndex: 2, item: b5Swipe })
    .addStrokeLayer({ id: "b5_b1", start: b4.start + 0.5, end: b4.start + 1.6, zIndex: 4, item: b5Bar1 })
    .addStrokeLayer({ id: "b5_b2", start: b4.start + 1.4, end: b4.start + 2.5, zIndex: 4, item: b5Bar2 })
    .addStrokeLayer({ id: "b5_b3", start: b4.start + 2.3, end: b4.start + 3.4, zIndex: 4, item: b5Bar3 })
    .addStrokeLayer({ id: "b5_ck", start: b4.start + 3.2, end: b4.start + 5.2, zIndex: 6, item: b5CheckCard })
    .addStrokeLayer({ id: "b5_hi", start: b4.start + 6.0, end: b4.start + 7.6, zIndex: 7, item: b5CtaHi })
    .addStrokeLayer({ id: "b5_ct", start: b4.start + 0.6, end: b4.start + 2.1, zIndex: 11, item: b5BrandCta });

  // =========================================================================
  // ANCHOR-LOCKED CAMERA DIRECTOR (1-Element Zoom-Ins & 1.0x Overview Pulls)
  // =========================================================================
  const camShots = [
    // Board 1: 1.0x -> gentle zoom keeping header cleanly below top scrim
    { t: 0, boardIndex: 0, focusX: 540, focusY: 960, zoom: 1.0 },
    { t: 4.85, boardIndex: 0, focusX: 540, focusY: 840, sweetY: 950, zoom: 1.09, holdDrift: 0.014, transitionDur: 0.44, easing: "easeOutQuart" },

    // Board 2: Pan to Candlestick Chart -> focus Fakeout -> pan Sweep + Shift (headers stay crisp!)
    { t: b1.start + 0.06, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.48, easing: "easeOutQuart" },
    { t: b1.start + 2.35, boardIndex: 1, focusX: 1635, focusY: 690, sweetY: 830, zoom: 1.12, holdDrift: 0.012, transitionDur: 0.44, easing: "easeOutQuart" },
    { t: b1.start + 5.10, boardIndex: 1, focusX: 1635, focusY: 750, sweetY: 875, zoom: 1.12, holdDrift: 0.012, transitionDur: 0.44, easing: "easeOutCubic" },

    // Board 3: 2 Losses Terminal Off -> Revenge Crash (keep top header clearly visible)
    { t: b2.start + 0.06, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.48, easing: "easeOutQuart" },
    { t: b2.start + 1.40, boardIndex: 2, focusX: 2700, focusY: 700, sweetY: 855, zoom: 1.09, holdDrift: 0.012, transitionDur: 0.44, easing: "easeOutQuart" },
    { t: b2.start + 4.70, boardIndex: 2, focusX: 2700, focusY: 820, sweetY: 940, zoom: 1.09, holdDrift: 0.012, transitionDur: 0.44, easing: "easeOutCubic" },

    // Board 4: Telegram Noise vs 20 Backtest Data (keep header cleanly visible)
    { t: b3.start + 0.06, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.48, easing: "easeOutQuart" },
    { t: b3.start + 4.10, boardIndex: 3, focusX: 3795, focusY: 780, sweetY: 910, zoom: 1.08, holdDrift: 0.012, transitionDur: 0.45, easing: "easeOutQuart" },

    // Board 5: Clean 1.0x Final Overview & CTA
    { t: b4.start + 0.06, boardIndex: 4, focusX: 4860, focusY: 960, zoom: 1.0, transitionDur: 0.48, easing: "easeOutQuart" },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(camShots, t, { width, height });
  const headerZoomFade = (t, force) => (force ? 1 : 1 - smoothstep(1.20, 1.30, getCam(t).zoom));

  for (const id of ["b1_sw", "b2_sw", "b3_sw", "b4_sw", "b5_sw"]) {
    const lyr = stage.layers.find((l) => l.id === id);
    if (lyr) lyr.alphaFn = headerZoomFade;
  }

  // =========================================================================
  // INTERACTIVE 2D STICKMAN NARRATOR RIG (EXPLAINING | THINKING | WARNING | ASKING_VIEWER)
  // =========================================================================
  const stickScale = Number(((height * 0.185) / 350).toFixed(3));
  const stickKeyframes = [
    { t: 0, x: 205, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 470, y: 550 } },
    { t: 4.80, x: 205, y: 1438, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 520, y: 840 } },
    { t: b1.start + 0.30, x: 1235, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1715, y: 540 } },
    { t: b1.start + 5.00, x: 1235, y: 1438, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 1720, y: 820 } },
    { t: b2.start + 0.30, x: 2295, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 2790, y: 510 } },
    { t: b2.start + 4.70, x: 2295, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 2840, y: 885 } },
    { t: b3.start + 0.30, x: 3365, y: 1438, scale: stickScale, pose: "THINKING", thought: "?", speech: "", pointTarget: { x: 3520, y: 560 } },
    { t: b3.start + 4.10, x: 3365, y: 1438, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 3920, y: 620 } },
    { t: b4.start + 0.25, x: 4435, y: 1434, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "COMMENT\n'2027'!" },
    { t: timings.duration || 50.66, x: 4435, y: 1434, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "COMMENT\n'2027'!" },
  ];

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // ---- BOARD 1: 2027 PLAYBOOK HOOK ----
    drawDisplayTitle(ctx, "2027 TRADING PLAYBOOK", 540, 212, { size: 74 }, hFade);
    drawDisplayTitle(ctx, "3 RULES BEFORE 2026 ENDS!", 540, 294, { size: 46 }, hFade);

    const aCrash = b1SpotBad(t, forceComplete);
    drawLabel(ctx, "STILL BLOWING ACCOUNTS IN 2026?", 510, 404, { size: 34, color: RED }, aCrash);
    drawLabel(ctx, "BLOWN", 720, 496, { size: 38, color: RED }, rev(1.1, 0.35) * aCrash);
    drawLabel(ctx, "ACCOUNT ✕", 720, 548, { size: 38, color: RED }, rev(1.4, 0.35) * aCrash);

    const aRules = rev(4.4, 0.35) * b1SpotRules(t, forceComplete);
    drawLabel(ctx, "WRITE THESE 3 RULES FOR 2027:", 510, 706, { size: 34, color: GREEN }, aRules);
    drawLabel(ctx, "1.  NO LIQUIDITY SWEEP = NO ENTRY", 510, 779, { size: 32, color: BLUE }, rev(5.1, 0.35) * b1SpotRules(t, forceComplete));
    drawLabel(ctx, "2.  2 LOSSES = TERMINAL CLOSED", 510, 871, { size: 32, color: RED }, rev(5.9, 0.35) * b1SpotRules(t, forceComplete));
    drawLabel(ctx, "3.  20 BACKTESTS EVERY WEEKEND", 510, 963, { size: 32, color: GREEN }, rev(6.7, 0.35) * b1SpotRules(t, forceComplete));
    drawLabel(ctx, "SAVE & FOLLOW FOR 2027 →", 673, 1134, { size: 34, color: BLUE }, rev(7.3, 0.35));

    // ---- BOARD 2: RULE 1 CANDLESTICK CHART ----
    const fB2 = rev(b1.start + 0.35, 0.35);
    const fB2Hdr = fB2 * hFade;
    drawDisplayTitle(ctx, "RULE 1: SWEEP BEFORE ENTRY", 1620, 212, { size: 70 }, fB2Hdr);
    drawDisplayTitle(ctx, "NO LIQUIDITY SWEEP = NO TRADE", 1620, 294, { size: 42 }, fB2Hdr);

    b2Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: fB2, skipYLabels: !forceComplete });

    const aTrap = rev(b1.start + 2.3, 0.35) * spotB2Trap(t, forceComplete);
    drawLabel(ctx, "RANDOM BREAKOUT TRAP ✕", b2Chart.indexToX(8.4), b2Chart.priceToY(25312), { size: 32, color: RED }, aTrap);
    drawLabel(ctx, "RETAIL SL POOL", b2Chart.indexToX(6.4), b2Chart.priceToY(24992), { size: 32, color: RED }, rev(b1.start + 1.6, 0.35));

    const aShift = rev(b1.start + 5.1, 0.35) * spotB2Entry(t, forceComplete);
    drawLabel(ctx, "SL SWEEP + DEMAND", b2Chart.indexToX(7.5), b2Chart.priceToY(24872), { size: 32, color: GREEN }, aShift);
    drawLabel(ctx, "ENTER ON MSS SHIFT ↑", b2Chart.indexToX(10.8), b2Chart.priceToY(25115), { size: 32, color: GREEN }, rev(b1.start + 6.4, 0.35) * spotB2Entry(t, forceComplete));
    drawLabel(ctx, "HUNT FIRST, ENTER SECOND ✓", width + 674, 1136, { size: 33, color: GREEN }, rev(b1.start + 7.5, 0.35));

    // ---- BOARD 3: RULE 2 HARD DAILY LOSS CAP ----
    const fB3 = rev(b2.start + 0.35, 0.35);
    const fB3Hdr = fB3 * hFade;
    drawDisplayTitle(ctx, "RULE 2: HARD DAILY LOSS CAP", 2700, 212, { size: 70 }, fB3Hdr);
    drawDisplayTitle(ctx, "2 LOSSES = TERMINAL CLOSED!", 2700, 294, { size: 44 }, fB3Hdr);

    const aCap = rev(b2.start + 0.6, 0.35) * spotB3Top(t, forceComplete);
    drawLabel(ctx, "THE 2-STRIKE CIRCUIT BREAKER:", 2662, 396, { size: 33, color: BLUE }, aCap);
    drawLabel(ctx, "LOSS #1", 2354, 482, { size: 33, color: RED }, rev(b2.start + 1.6, 0.3) * spotB3Top(t, forceComplete));
    drawLabel(ctx, "LOSS #2", 2628, 482, { size: 33, color: RED }, rev(b2.start + 2.2, 0.3) * spotB3Top(t, forceComplete));
    drawLabel(ctx, "TERMINAL OFF!", 2937, 482, { size: 33, color: RED }, rev(b2.start + 2.9, 0.3) * spotB3Top(t, forceComplete));
    drawLabel(ctx, "WALK AWAY & PROTECT CAPITAL ✓", 2662, 606, { size: 33, color: INK }, rev(b2.start + 3.4, 0.3) * spotB3Top(t, forceComplete));

    const aRev = rev(b2.start + 3.9, 0.35) * spotB3Bot(t, forceComplete);
    drawLabel(ctx, "1 REVENGE TRADE WIPES 3 WEEKS:", 2662, 734, { size: 34, color: RED }, aRev);
    drawLabel(ctx, "WK 1", 2461, 966, { size: 32, color: GREEN }, rev(b2.start + 4.7, 0.3) * spotB3Bot(t, forceComplete));
    drawLabel(ctx, "WK 2", 2585, 938, { size: 32, color: GREEN }, rev(b2.start + 5.1, 0.3) * spotB3Bot(t, forceComplete));
    drawLabel(ctx, "WK 3", 2709, 898, { size: 32, color: GREEN }, rev(b2.start + 5.5, 0.3) * spotB3Bot(t, forceComplete));
    drawLabel(ctx, "BLOWN!", 2975, 796, { size: 35, color: RED }, rev(b2.start + 6.1, 0.3) * spotB3Bot(t, forceComplete));
    drawLabel(ctx, "3 WEEKS GONE ✕", 2895, 1020, { size: 32, color: RED }, rev(b2.start + 6.5, 0.3) * spotB3Bot(t, forceComplete));
    drawLabel(ctx, "STOP AFTER 2 RED TRADES ✓", 2841, 1136, { size: 33, color: GREEN }, rev(b2.start + 7.5, 0.3));

    // ---- BOARD 4: RULE 3 BACKTEST 20 SETUPS ----
    const fB4 = rev(b3.start + 0.35, 0.35);
    const fB4Hdr = fB4 * hFade;
    drawDisplayTitle(ctx, "RULE 3: DATA OVER TIPS", 3780, 212, { size: 70 }, fB4Hdr);
    drawDisplayTitle(ctx, "20 BACKTESTS EVERY WEEKEND", 3780, 294, { size: 42 }, fB4Hdr);

    const aTips = rev(b3.start + 0.6, 0.35) * spotB4Tips(t, forceComplete);
    drawLabel(ctx, "✕ TELEGRAM TIPS", 3515, 404, { size: 34, color: RED }, aTips);
    drawLabel(ctx, "BUY FAST!", 3515, 586, { size: 32, color: BLUE }, rev(b3.start + 1.8, 0.3) * spotB4Tips(t, forceComplete));
    drawLabel(ctx, "RANDOM CALLS = FEAR", 3515, 738, { size: 32, color: RED }, rev(b3.start + 2.6, 0.3) * spotB4Tips(t, forceComplete));

    const aData = rev(b3.start + 3.5, 0.35) * spotB4Data(t, forceComplete);
    drawLabel(ctx, "✓ 20 SETUPS BACKTEST", 3967, 404, { size: 34, color: GREEN }, aData);
    drawLabel(ctx, "EDGE ↑", 4050, 585, { size: 33, color: GREEN }, rev(b3.start + 4.4, 0.3) * spotB4Data(t, forceComplete));
    drawLabel(ctx, "REAL DATA CONFIDENCE", 3967, 738, { size: 32, color: GREEN }, rev(b3.start + 5.1, 0.3) * spotB4Data(t, forceComplete));

    const aEdge = rev(b3.start + 7.1, 0.35);
    drawLabel(ctx, "WEEKEND CHECKLIST:", 3908, 868, { size: 34, color: BLUE }, aEdge);
    drawLabel(ctx, "✓  Replay 20 Past Charts", 3668, 954, { size: 32, color: INK, align: "left" }, rev(b3.start + 7.5, 0.3));
    drawLabel(ctx, "✓  Verify Your Own Win Rate", 3668, 1028, { size: 32, color: GREEN, align: "left" }, rev(b3.start + 8.0, 0.3));
    drawLabel(ctx, "✕  Mute Tip Groups On Weekend", 3668, 1102, { size: 32, color: RED, align: "left" }, rev(b3.start + 8.5, 0.3));

    // ---- BOARD 5: MONDAY CHECKLIST & '2027' CTA ----
    const fB5 = rev(b4.start + 0.35, 0.35);
    drawDisplayTitle(ctx, "2027 TRADER RULES", 4688, 206, { size: 62 }, fB5);
    drawDisplayTitle(ctx, "SAVE BEFORE MONDAY!", 4688, 272, { size: 42 }, fB5);

    drawLabel(ctx, "1.  NO LIQUIDITY SWEEP → NO ENTRY", 4822, 422, { size: 33, color: BLUE }, rev(b4.start + 0.6, 0.3));
    drawLabel(ctx, "2.  2 LOSSES HIT → TERMINAL CLOSED", 4822, 534, { size: 33, color: RED }, rev(b4.start + 1.5, 0.3));
    drawLabel(ctx, "3.  WEEKEND → 20 BACKTESTED SETUPS", 4822, 646, { size: 33, color: GREEN }, rev(b4.start + 2.4, 0.3));

    const fCk = rev(b4.start + 3.3, 0.35);
    drawLabel(ctx, "2027 EXECUTION PLEDGE:", 4728, 796, { size: 35, color: INK, align: "left" }, fCk);
    drawLabel(ctx, "✓  Wait For Retail SL Hunt", 4728, 876, { size: 32, color: BLUE, align: "left" }, rev(b4.start + 3.9, 0.3));
    drawLabel(ctx, "✓  Guard 3-Week Discipline", 4728, 954, { size: 32, color: GREEN, align: "left" }, rev(b4.start + 4.5, 0.3));
    drawLabel(ctx, "✓  Trust Data Over Tips", 4728, 1032, { size: 32, color: INK, align: "left" }, rev(b4.start + 5.1, 0.3));
    drawLabel(ctx, "✓  Save This Reel Before Monday", 4728, 1110, { size: 32, color: BLUE, align: "left" }, rev(b4.start + 5.7, 0.3));
    drawLabel(ctx, "COMMENT '2027' & FOLLOW! →", 4975, 1216, { size: 33, color: INK }, rev(b4.start + 6.3, 0.3));
  }

  return {
    getCamera: (t) => getCam(t),
    getStickman: (t, speechState) => ({
      ...Stickman2D.sampleKeyframes(stickKeyframes, t, speechState),
      speechState,
    }),
    getPinnedChart: (t) => {
      if (t >= b1.start + 0.15 && t < b2.start + 0.35) {
        const enter = smoothstep(b1.start + 0.15, b1.start + 0.55, t);
        const exit = 1 - smoothstep(b2.start, b2.start + 0.35, t);
        return { chart: b2Chart, opacity: Math.min(enter, exit) };
      }
      return null;
    },
    renderBoardExtras,
    getCoverCamera: () => ({ x: 4860, y: 960, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 4435,
      y: 1434,
      scale: stickScale,
      pose: "ASKING_VIEWER",
      mouth: "smile",
      speech: "COMMENT\n'2027'!",
    }),
  };
}
