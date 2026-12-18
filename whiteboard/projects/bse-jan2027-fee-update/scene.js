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
  const beatAt = (i) => beats[i] || { start: i * 9.0, end: i * 9.0 + 9.0 };

  const b0 = beatAt(0); // 0.00->7.68: BSE stock jumped +8% + charges changing Jan 1, 2027
  const b1 = beatAt(1); // 7.68->22.09: Cash market fees slashed 20% (₹375 -> ₹300/cr)
  const b2 = beatAt(2); // 22.09->37.93: F&O SENSEX/BANKEX hiked +9.2% (₹3,250 -> ₹3,550 = NSE)
  const b3 = beatAt(3); // 37.93->43.35: Why rally? Options = ~2/3 of BSE revenue
  const b4 = beatAt(4); // 43.35->54.99: +6% revenue boost + Motilal ₹5,100 & HDFC ₹5,050 targets
  const b5 = beatAt(5); // 54.99->61.97: Cheaper cash vs pricier options — holding or hurting?
  const b6 = beatAt(6); // 61.97->65.47: Drop a comment & follow

  // Helper to combine multiple RoughPrimitives objects into one progressive pen stroke group
  const mergePrimitives = (items, penColor = INK) => {
    const segs = items.flatMap((it) => (it?.spans ? it.spans.map((sp) => sp.seg) : []));
    return buildStrokeGroup(segs, { penColor });
  };

  // =========================================================================
  // BOARD 1 (cx = 540) — BSE STOCK +8.5% BREAKOUT CHART + JAN 1 FEE SPLIT
  // =========================================================================
  const b1Swipe = createHighlighterSwipe(175, 250, 730, 54, { color: HILIGHT, seed: 101 });
  const b1Ohlc = [
    { o: 4255, c: 4290, h: 4312, l: 4235 },
    { o: 4290, c: 4270, h: 4315, l: 4245 },
    { o: 4270, c: 4305, h: 4328, l: 4258 },
    { o: 4305, c: 4285, h: 4322, l: 4265 },
    { o: 4285, c: 4318, h: 4338, l: 4275 },
    { o: 4318, c: 4312, h: 4345, l: 4290 },
    { o: 4312, c: 4445, h: 4465, l: 4305 },
    { o: 4445, c: 4575, h: 4595, l: 4430 },
    { o: 4575, c: 4688, h: 4722, l: 4555 },
  ];
  const b1Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: 188,
    right: 938,
    top: 374,
    bottom: 965,
    priceRange: [4180, 4790],
    candles: b1Ohlc,
    totalSlots: 13,
    bodyWidth: 24,
    yTickCount: 5,
    keyLevels: [
      { price: 4688, label: "₹4,688", color: GREEN, showFrom: b0.start + 0.3, lineAlpha: 0.72 },
      { price: 4320, label: "₹4,320", color: INK, showFrom: 0, lineAlpha: 0.55 },
    ],
    xLabels: [
      { slot: 0, text: "DEC 15" },
      { slot: 3.4, text: "BASE" },
      { slot: 7.4, text: "SURGE +8%", highlight: true, color: GREEN },
      { slot: 11.3, text: "JAN 1 →", highlight: true, color: RED },
    ],
  });
  const b1Axes = b1Chart.buildAxesLayer({ seed: 102 });
  const b1Candles = b1Chart.buildHistoricalCandles(b1Ohlc, { startSlot: 0, seed: 106 });
  const b1SessionSplit = createSketchLine(
    b1Chart.indexToX(9.2),
    b1Chart.top + 8,
    b1Chart.indexToX(9.2),
    b1Chart.bottom,
    { stroke: RED, strokeWidth: 2.8, dash: [11, 9], seed: 110 }
  );
  const b1SurgeArrow = b1Chart.buildScenarioArrow(
    [
      [5.4, 4325],
      [7.1, 4520],
      [8.6, 4695],
    ],
    { color: GREEN, strokeWidth: 6.2, headSize: 20, seed: 114 }
  );
  const b1Sparks = createSketchSparkles(b1Chart.indexToX(8.6), b1Chart.priceToY(4730), {
    stroke: GREEN,
    innerRadius: 10,
    outerRadius: 22,
    seed: 116,
  });
  const b1JanBox = createSketchRect(
    b1Chart.indexToX(9.45),
    b1Chart.priceToY(4575),
    b1Chart.right - b1Chart.indexToX(9.45) - 6,
    158,
    { stroke: RED, strokeWidth: 3.6, roughness: 1.0, seed: 120 }
  );

  // =========================================================================
  // BOARD 2 (cx = 1620) — STACKED COMPARISON CARDS (CASH -20% vs F&O +9.2%)
  // =========================================================================
  const b2Swipe = createHighlighterSwipe(1265, 178, 705, 50, { color: HILIGHT, seed: 201 });
  const spotB2Top = CandlestickChart.spotlightAlpha((t) => t < b2.start + 0.15);
  const spotB2Bot = CandlestickChart.spotlightAlpha((t) => t >= b2.start + 0.15);

  const b2CashCard = createSketchRect(1235, 360, 770, 325, { stroke: GREEN, strokeWidth: 4.2, roughness: 1.05, seed: 205 });
  const b2CashBars = mergePrimitives(
    [
      createHatchedBand(1335, 492, 108, 134, { stroke: INK, borderWidth: 3.0, hatchGap: 14, seed: 210 }),
      createSketchLine(1322, 622, 1456, 496, { stroke: RED, strokeWidth: 4.2, seed: 212 }), // cross out old ₹375
      createSketchCurveArrow([[1465, 540], [1545, 548], [1605, 568]], { stroke: GREEN, strokeWidth: 6.2, headSize: 19, seed: 214 }),
      createHatchedBand(1625, 534, 108, 92, { stroke: GREEN, borderWidth: 3.4, hatchGap: 12, seed: 216 }),
      createSketchCircle(1875, 535, 86, 52, { stroke: GREEN, strokeWidth: 3.6, seed: 218 }),
    ],
    GREEN
  );

  const b2OptCard = createSketchRect(1235, 735, 770, 345, { stroke: RED, strokeWidth: 4.2, roughness: 1.05, seed: 225 });
  const b2OptBars = mergePrimitives(
    [
      createSketchLine(1275, 848, 1795, 848, { stroke: INK, strokeWidth: 2.8, dash: [10, 10], seed: 230 }), // NSE parity ceiling
      createHatchedBand(1335, 902, 108, 114, { stroke: INK, borderWidth: 3.0, hatchGap: 14, seed: 232 }),
      createSketchCurveArrow([[1465, 945], [1545, 908], [1612, 875]], { stroke: RED, strokeWidth: 6.2, headSize: 19, seed: 234 }),
      createHatchedBand(1625, 848, 108, 168, { stroke: RED, borderWidth: 3.6, hatchGap: 12, seed: 236 }),
      createSketchCircle(1880, 912, 86, 52, { stroke: RED, strokeWidth: 3.6, seed: 238 }),
    ],
    RED
  );

  // =========================================================================
  // BOARD 3 (cx = 2700) — PIE CHART (~2/3 REVENUE) + +6% BOOST + ₹5,100 TARGETS
  // =========================================================================
  const b3Swipe = createHighlighterSwipe(2345, 178, 705, 50, { color: HILIGHT, seed: 301 });
  const spotB3Top = CandlestickChart.spotlightAlpha((t) => t < b4.start + 0.15);
  const spotB3Bot = CandlestickChart.spotlightAlpha((t) => t >= b4.start + 0.15);

  // Hand-drawn 2/3 Pie Chart at (2460, 540, r = 128)
  const px = 2460;
  const py = 540;
  const pr = 126;
  const pieHatchSegs = [createSketchCircle(px, py, pr, pr, { stroke: INK, strokeWidth: 4.0, seed: 305 })];
  pieHatchSegs.push(
    createSketchLine(px, py, px, py - pr, { stroke: INK, strokeWidth: 3.4, seed: 306 }),
    createSketchLine(px, py, px - pr * Math.cos(Math.PI / 6), py + pr * Math.sin(Math.PI / 6), {
      stroke: INK,
      strokeWidth: 3.4,
      seed: 307,
    })
  );
  // Diagonal green hatch strokes strictly inside the 240-deg clockwise sector (from -90° around right/bottom to +150°)
  for (let i = -8; i <= 8; i++) {
    const a = (-Math.PI / 2) + ((i + 8) / 16) * ((4 * Math.PI) / 3);
    const ex = px + Math.cos(a) * (pr - 8);
    const ey = py + Math.sin(a) * (pr - 8);
    const ix = px + Math.cos(a) * 16;
    const iy = py + Math.sin(a) * 16;
    pieHatchSegs.push(createSketchLine(ix, iy, ex, ey, { stroke: GREEN, strokeWidth: 2.2, roughness: 0.7, seed: 310 + i }));
  }
  const b3Pie = mergePrimitives(pieHatchSegs, GREEN);
  const b3RevArrow = createSketchCurveArrow(
    [
      [2598, 535],
      [2665, 520],
      [2722, 535],
    ],
    { stroke: GREEN, strokeWidth: 6.0, headSize: 19, seed: 330 }
  );
  const b3BoostCard = createSketchRect(2735, 430, 325, 210, { stroke: GREEN, strokeWidth: 4.2, roughness: 1.05, seed: 334 });
  const b3BoostBar = createHighlighterSwipe(2775, 534, 245, 46, { color: HILIGHT, seed: 336 });
  const b3BoostSparks = createSketchSparkles(3045, 425, { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 338 });

  const b3MotilalCard = createSketchRect(2305, 800, 375, 285, { stroke: GREEN, strokeWidth: 4.0, roughness: 1.05, seed: 342 });
  const b3HdfcCard = createSketchRect(2720, 800, 375, 285, { stroke: BLUE, strokeWidth: 4.0, roughness: 1.05, seed: 346 });
  const b3TargetArrows = mergePrimitives(
    [
      createSketchCurveArrow([[2360, 1042], [2445, 995], [2540, 932]], { stroke: GREEN, strokeWidth: 5.5, headSize: 17, seed: 350 }),
      createSketchCurveArrow([[2775, 1042], [2860, 995], [2955, 932]], { stroke: BLUE, strokeWidth: 5.5, headSize: 17, seed: 352 }),
    ],
    GREEN
  );

  // =========================================================================
  // BOARD 4 (cx = 3780) — CASH VS F&O VERDICT SCORECARD & CTA COVER
  // Keep right 12% (x <= 4190) and bottom 24% (y <= 1459) strictly clean!
  // =========================================================================
  const b4Swipe = createHighlighterSwipe(3300, 250, 565, 48, { color: HILIGHT, seed: 401 });
  const b4CashBox = createSketchRect(3315, 392, 405, 320, { stroke: GREEN, strokeWidth: 4.0, roughness: 1.0, seed: 405 });
  const b4VsCircle = createSketchCircle(3768, 552, 42, 42, { stroke: INK, strokeWidth: 3.8, seed: 408 });
  const b4OptBox = createSketchRect(3815, 392, 370, 320, { stroke: RED, strokeWidth: 4.0, roughness: 1.0, seed: 412 });
  const b4ScoreCard = createSketchRect(3610, 845, 568, 445, { stroke: INK, strokeWidth: 4.0, roughness: 1.05, seed: 420 });
  const b4BrandCta = brand.createCtaStampItem(4066, 206, 150, { frameColor: HILIGHT, seed: 912 });

  // =========================================================================
  // PROGRESSIVE STROKES (2x EaseOutQuart Speed + Frame-1 Pre-Reveal)
  // =========================================================================
  stage
    // Board 1 (0 -> 7.68s)
    .addStrokeLayer({ id: "b1_sw", start: 0, end: 0.7, preReveal: true, zIndex: 2, item: b1Swipe })
    .addStrokeLayer({ id: "b1_ax", start: 0, end: 0.9, preReveal: true, zIndex: 3, item: b1Axes })
    .addStrokeLayer({ id: "b1_cd", start: 0, end: 1.1, preReveal: true, zIndex: 5, item: b1Candles })
    .addStrokeLayer({ id: "b1_sp", start: 0, end: 0.9, preReveal: true, zIndex: 4, item: b1SessionSplit })
    .addStrokeLayer({ id: "b1_sa", start: b0.start + 0.45, end: b0.start + 2.4, zIndex: 8, item: b1SurgeArrow })
    .addStrokeLayer({ id: "b1_sk", start: b0.start + 2.45, end: b0.start + 3.2, zIndex: 9, item: b1Sparks })
    .addStrokeLayer({ id: "b1_jb", start: b0.start + 3.25, end: b0.end - 1.2, zIndex: 7, item: b1JanBox })

    // Board 2 (7.68 -> 37.93s)
    .addStrokeLayer({ id: "b2_sw", start: b1.start + 0.55, end: b1.start + 1.1, zIndex: 2, item: b2Swipe })
    .addStrokeLayer({ id: "b2_cc", start: b1.start + 0.65, end: b1.start + 2.8, zIndex: 5, item: b2CashCard, alphaFn: spotB2Top })
    .addStrokeLayer({ id: "b2_cb", start: b1.start + 3.0, end: b1.end - 0.6, zIndex: 7, item: b2CashBars, alphaFn: spotB2Top })
    .addStrokeLayer({ id: "b2_oc", start: b2.start + 0.25, end: b2.start + 2.8, zIndex: 5, item: b2OptCard, alphaFn: spotB2Bot })
    .addStrokeLayer({ id: "b2_ob", start: b2.start + 3.0, end: b2.end - 0.6, zIndex: 7, item: b2OptBars, alphaFn: spotB2Bot })

    // Board 3 (37.93 -> 54.99s)
    .addStrokeLayer({ id: "b3_sw", start: b3.start + 0.55, end: b3.start + 1.1, zIndex: 2, item: b3Swipe })
    .addStrokeLayer({ id: "b3_pi", start: b3.start + 0.65, end: b3.end - 1.5, zIndex: 6, item: b3Pie, alphaFn: spotB3Top })
    .addStrokeLayer({ id: "b3_ra", start: b3.end - 1.45, end: b3.end - 0.35, zIndex: 8, item: b3RevArrow, alphaFn: spotB3Top })
    .addStrokeLayer({ id: "b3_bsw", start: b4.start + 0.20, end: b4.start + 1.3, zIndex: 5, item: b3BoostBar })
    .addStrokeLayer({ id: "b3_bc", start: b4.start + 0.25, end: b4.start + 2.0, zIndex: 6, item: b3BoostCard })
    .addStrokeLayer({ id: "b3_bs", start: b4.start + 2.05, end: b4.start + 2.8, zIndex: 9, item: b3BoostSparks })
    .addStrokeLayer({ id: "b3_mc", start: b4.start + 2.6, end: b4.start + 4.6, zIndex: 6, item: b3MotilalCard, alphaFn: spotB3Bot })
    .addStrokeLayer({ id: "b3_hc", start: b4.start + 4.65, end: b4.start + 6.8, zIndex: 6, item: b3HdfcCard, alphaFn: spotB3Bot })
    .addStrokeLayer({ id: "b3_ta", start: b4.start + 6.85, end: b4.end - 0.35, zIndex: 8, item: b3TargetArrows, alphaFn: spotB3Bot })

    // Board 4 (54.99 -> 65.47s)
    .addStrokeLayer({ id: "b4_sw", start: b5.start + 0.55, end: b5.start + 1.1, zIndex: 2, item: b4Swipe })
    .addStrokeLayer({ id: "b4_cb", start: b5.start + 0.65, end: b5.start + 2.2, zIndex: 5, item: b4CashBox })
    .addStrokeLayer({ id: "b4_vs", start: b5.start + 2.25, end: b5.start + 2.9, zIndex: 7, item: b4VsCircle })
    .addStrokeLayer({ id: "b4_ob", start: b5.start + 2.95, end: b5.start + 4.4, zIndex: 5, item: b4OptBox })
    .addStrokeLayer({ id: "b4_sc", start: b5.start + 4.45, end: b6.start + 1.8, zIndex: 7, item: b4ScoreCard })
    .addStrokeLayer({ id: "b4_cta", start: b5.start + 0.75, end: b6.start + 2.2, zIndex: 11, item: b4BrandCta });

  // =========================================================================
  // ANCHOR-LOCKED SINGLE-ELEMENT CAMERA DIRECTOR (0.35-0.55s easeOut + <=2% drift)
  // =========================================================================
  const camShots = [
    // Board 1: 1.0x Frame 1 overview -> Isolate +8% Surge & Jan 1, 2027 Warning
    { t: 0, boardIndex: 0, focusX: 540, focusY: 960, zoom: 1.0 },
    { t: 2.20, boardIndex: 0, focusX: 660, focusY: 580, sweetY: 650, zoom: 1.24, holdDrift: 0.015, transitionDur: 0.48, easing: "easeOutQuart" },

    // Board 2: 1.0x Arrival -> Isolate Green Cash Cut (-20%) -> Track down to Red F&O Hike (+9.2% = NSE)
    { t: b1.start + 0.08, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.55, easing: "easeOutQuart" },
    { t: b1.start + 2.05, boardIndex: 1, focusX: 1620, focusY: 525, sweetY: 645, zoom: 1.24, holdDrift: 0.015, transitionDur: 0.48, easing: "easeOutQuart" },
    { t: b2.start + 0.25, boardIndex: 1, focusX: 1620, focusY: 905, sweetY: 690, zoom: 1.24, holdDrift: 0.015, transitionDur: 0.48, easing: "easeOutCubic" },

    // Board 3: 1.0x Arrival -> Isolate ~2/3 Revenue Pie Chart -> Track down to +6% Boost & ₹5,100 Targets
    { t: b3.start + 0.08, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.55, easing: "easeOutQuart" },
    { t: b3.start + 1.30, boardIndex: 2, focusX: 2675, focusY: 540, sweetY: 640, zoom: 1.22, holdDrift: 0.015, transitionDur: 0.45, easing: "easeOutQuart" },
    { t: b4.start + 0.30, boardIndex: 2, focusX: 2700, focusY: 880, sweetY: 690, zoom: 1.20, holdDrift: 0.015, transitionDur: 0.48, easing: "easeOutCubic" },

    // Board 4: 1.0x Arrival -> Subtle 1.15x Cash vs F&O Balance -> Clean 1.0x Final Overview + CTA Cover Pull
    { t: b5.start + 0.08, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.55, easing: "easeOutQuart" },
    { t: b5.start + 1.85, boardIndex: 3, focusX: 3755, focusY: 555, sweetY: 640, zoom: 1.16, holdDrift: 0.014, transitionDur: 0.46, easing: "easeOutQuart" },
    { t: b6.start - 0.50, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.48, easing: "easeOutQuart" },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(camShots, t, { width, height });
  const headerZoomFade = (t, force) => (force ? 1 : 1 - smoothstep(1.04, 1.14, getCam(t).zoom));

  for (const id of ["b1_sw", "b2_sw", "b3_sw", "b4_sw"]) {
    const lyr = stage.layers.find((l) => l.id === id);
    if (lyr) lyr.alphaFn = headerZoomFade;
  }

  // =========================================================================
  // 2D STICKMAN NARRATOR RIG (EXPLAINING | THINKING | WARNING | ASKING_VIEWER)
  // =========================================================================
  const stickScale = Number(((height * 0.195) / 350).toFixed(3));
  const stickKeyframes = [
    { t: 0, x: 205, y: 1432, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 640, y: 510 } },
    { t: b1.start + 0.55, x: 1235, y: 1434, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 1640, y: 525 } },
    { t: b2.start + 0.25, x: 1235, y: 1434, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1640, y: 905 } },
    { t: b3.start + 0.55, x: 2320, y: 1434, scale: stickScale, pose: "THINKING", thought: "?", speech: "" },
    { t: b4.start + 0.30, x: 2320, y: 1434, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 2800, y: 940 } },
    { t: b5.start + 0.55, x: 3392, y: 1430, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 3768, y: 552 } },
    { t: b6.start - 0.15, x: 3392, y: 1430, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "BULLISH or\nBEARISH?" },
    { t: timings.duration || 65.47, x: 3392, y: 1430, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "BULLISH or\nBEARISH?" },
  ];

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // ---- BOARD 1 LABELS ----
    drawDisplayTitle(ctx, "BSE STOCK EXPLODED +8%!", 540, 206, { size: 78 }, hFade);
    drawDisplayTitle(ctx, "CHARGES CHANGE JAN 1, 2027", 540, 276, { size: 54 }, hFade);
    b1Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: 1, skipYLabels: true });
    drawLabel(ctx, "+8% SINGLE-DAY JUMP!", b1Chart.indexToX(6.1), b1Chart.priceToY(4745), { size: 33, color: GREEN }, rev(b0.start + 0.5, 0.35));
    drawLabel(ctx, "FEE UPDATE", b1Chart.indexToX(10.85), b1Chart.priceToY(4542), { size: 32, color: RED }, rev(b0.start + 3.25, 0.35));
    drawLabel(ctx, "JAN 1, 2027", b1Chart.indexToX(10.85), b1Chart.priceToY(4492), { size: 34, color: RED }, rev(b0.start + 3.25, 0.35));

    // ---- BOARD 2 LABELS (CASH CUT vs OPTIONS HIKE) ----
    drawDisplayTitle(ctx, "JAN 1, 2027 • FEE UPDATE", 1620, 204, { size: 72 }, rev(b1.start + 0.55, 0.35) * hFade);
    drawLabel(ctx, "CASH INVESTORS WIN vs F&O PAY MORE", 1620, 270, { size: 32, color: INK }, rev(b1.start + 0.85, 0.35) * hFade);

    const aTop = spotB2Top(t, forceComplete);
    const fTop = rev(b1.start + 0.7, 0.35) * aTop;
    if (fTop > 0.01) {
      drawLabel(ctx, "✓ EQUITY CASH FEES (GOOD NEWS)", 1265, 405, { size: 34, color: GREEN, align: "left" }, fTop);
      drawLabel(ctx, "₹375", 1389, 466, { size: 36, color: INK }, fTop);
      drawLabel(ctx, "₹300", 1679, 506, { size: 38, color: GREEN }, rev(b1.start + 4.5, 0.35) * aTop);
      drawLabel(ctx, "-20%", 1875, 520, { size: 42, color: GREEN }, rev(b1.start + 5.5, 0.35) * aTop);
      drawLabel(ctx, "CUT!", 1875, 560, { size: 32, color: GREEN }, rev(b1.start + 5.5, 0.35) * aTop);
      drawLabel(ctx, "DROPS ₹375 → ₹300 / CRORE", 1618, 658, { size: 32, color: INK }, rev(b1.start + 6.0, 0.35) * aTop);
    }

    const aBot = spotB2Bot(t, forceComplete);
    const fBot = rev(b2.start + 0.3, 0.35) * aBot;
    if (fBot > 0.01) {
      drawLabel(ctx, "✕ SENSEX & BANKEX F&O (THE TWIST)", 1265, 780, { size: 34, color: RED, align: "left" }, fBot);
      drawLabel(ctx, "= NSE PRICING", 1412, 824, { size: 30, minSize: 30, color: BLUE }, rev(b2.start + 5.5, 0.35) * aBot);
      drawLabel(ctx, "₹3,250", 1389, 882, { size: 34, color: INK }, fBot);
      drawLabel(ctx, "₹3,550", 1679, 828, { size: 36, color: RED }, rev(b2.start + 4.2, 0.35) * aBot);
      drawLabel(ctx, "+9.2%", 1880, 896, { size: 40, color: RED }, rev(b2.start + 5.0, 0.35) * aBot);
      drawLabel(ctx, "HIKE!", 1880, 936, { size: 32, color: RED }, rev(b2.start + 5.0, 0.35) * aBot);
      drawLabel(ctx, "HIKED ₹3,250 → ₹3,550 / CRORE", 1618, 1052, { size: 32, color: INK }, rev(b2.start + 5.8, 0.35) * aBot);
    }

    // ---- BOARD 3 LABELS (REVENUE PIE + +6% BOOST + TARGETS) ----
    drawDisplayTitle(ctx, "WHY DID BSE RALLY +8%?", 2700, 204, { size: 70 }, rev(b3.start + 0.55, 0.35) * hFade);
    drawLabel(ctx, "OPTIONS = ~2/3 OF TOTAL REVENUE", 2700, 270, { size: 32, color: GREEN }, rev(b3.start + 0.85, 0.35) * hFade);

    const aP = spotB3Top(t, forceComplete);
    const fPie = rev(b3.start + 0.75, 0.35) * aP;
    if (fPie > 0.01) {
      drawLabel(ctx, "OPTIONS (~2/3)", 2610, 412, { size: 32, color: GREEN }, fPie);
      drawLabel(ctx, "67%", 2515, 560, { size: 42, color: INK }, fPie);
      drawLabel(ctx, "CASH", 2278, 456, { size: 30, minSize: 30, color: INK }, fPie);
      drawLabel(ctx, "1/3", 2278, 492, { size: 30, minSize: 30, color: INK }, fPie);
    }
    const fBoost = rev(b4.start + 0.35, 0.35);
    if (fBoost > 0.01) {
      drawLabel(ctx, "+6%", 2898, 492, { size: 58, minSize: 32, color: GREEN }, fBoost);
      drawLabel(ctx, "ANNUAL REVENUE", 2898, 558, { size: 32, color: INK }, fBoost);
      drawLabel(ctx, "BOOST!", 2898, 600, { size: 34, color: GREEN }, fBoost);
    }

    const aTgt = spotB3Bot(t, forceComplete);
    const fM = rev(b4.start + 2.7, 0.35) * aTgt;
    if (fM > 0.01) {
      drawLabel(ctx, "MOTILAL OSWAL", 2492, 850, { size: 33, color: INK }, fM);
      drawLabel(ctx, "₹5,100", 2492, 910, { size: 50, minSize: 32, color: GREEN }, fM);
      drawLabel(ctx, "TARGET", 2492, 1054, { size: 32, color: GREEN }, fM);
    }
    const fH = rev(b4.start + 4.7, 0.35) * aTgt;
    if (fH > 0.01) {
      drawLabel(ctx, "HDFC SECURITIES", 2908, 850, { size: 33, color: INK }, fH);
      drawLabel(ctx, "₹5,050", 2908, 910, { size: 50, minSize: 32, color: BLUE }, fH);
      drawLabel(ctx, "TARGET", 2908, 1054, { size: 32, color: BLUE }, fH);
    }

    // ---- BOARD 4 LABELS (VERDICT + CTA STAMP COVER) ----
    drawDisplayTitle(ctx, "BSE • JAN 1, 2027 UPDATE", 3296, 206, { size: 56, align: "left" }, rev(b5.start + 0.4, 0.3) * hFade);
    drawDisplayTitle(ctx, "BULLISH OR BEARISH?", 3296, 274, { size: 62, align: "left" }, rev(b5.start + 0.55, 0.3) * hFade);

    const fB4Cash = rev(b5.start + 0.7, 0.35);
    if (fB4Cash > 0.01) {
      drawLabel(ctx, "✓ CASH INVESTORS", 3518, 444, { size: 34, color: GREEN }, fB4Cash);
      drawLabel(ctx, "FEES SLASHED -20%", 3518, 512, { size: 32, color: INK }, fB4Cash);
      drawLabel(ctx, "₹375 → ₹300 / cr", 3518, 566, { size: 34, color: GREEN }, fB4Cash);
      drawLabel(ctx, "STOCK: +8% RALLY", 3518, 646, { size: 32, color: GREEN }, fB4Cash);
    }
    drawLabel(ctx, "VS", 3768, 552, { size: 36, color: INK }, rev(b5.start + 2.25, 0.3));

    const fB4Opt = rev(b5.start + 3.0, 0.35);
    if (fB4Opt > 0.01) {
      drawLabel(ctx, "✕ F&O TRADERS", 4000, 444, { size: 34, color: RED }, fB4Opt);
      drawLabel(ctx, "OPTIONS +9.2%", 4000, 512, { size: 32, color: RED }, fB4Opt);
      drawLabel(ctx, "₹3,250 → ₹3,550", 4000, 566, { size: 34, color: INK }, fB4Opt);
      drawLabel(ctx, "= NSE PRICING", 4000, 646, { size: 32, color: BLUE }, fB4Opt);
    }

    const fScore = rev(b5.start + 4.5, 0.35);
    if (fScore > 0.01) {
      drawLabel(ctx, "JAN 1, 2027 • SCORECARD:", 3642, 888, { size: 34, color: INK, align: "left" }, fScore);
      drawLabel(ctx, "✓ Cash: ₹375 → ₹300 (-20%)", 3640, 950, { size: 32, color: GREEN, align: "left" }, fScore);
      drawLabel(ctx, "✕ F&O: ₹3,250 → ₹3,550 (+9.2%)", 3640, 1008, { size: 32, color: RED, align: "left" }, fScore);
      drawLabel(ctx, "✓ Revenue Boost: ~+6% / yr", 3640, 1066, { size: 32, color: INK, align: "left" }, fScore);
      drawLabel(ctx, "✓ Targets: ₹5,050 – ₹5,100", 3640, 1124, { size: 32, color: BLUE, align: "left" }, fScore);

      ctx.save();
      ctx.globalAlpha *= fScore;
      ctx.fillStyle = "rgba(244, 180, 70, 0.35)";
      ctx.beginPath();
      ctx.roundRect(3640, 1196, 504, 56, 12);
      ctx.fill();
      ctx.restore();
      drawLabel(ctx, "BULLISH OR BEARISH? COMMENT!", 3892, 1224, { size: 32, color: INK }, fScore);
    }
  }

  return {
    getCamera: (t) => getCam(t),
    getStickman: (t, speechState) => ({
      ...Stickman2D.sampleKeyframes(stickKeyframes, t),
      speechState,
    }),
    getPinnedChart: (t) => {
      if (t < b1.start + 0.3) return { chart: b1Chart, opacity: 1 - smoothstep(b1.start - 0.15, b1.start + 0.3, t) };
      return null;
    },
    getCoverPinnedChart: () => null,
    renderBoardExtras,
    getCoverCamera: () => ({ x: 3780, y: 960, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 3392,
      y: 1430,
      scale: stickScale,
      pose: "ASKING_VIEWER",
      mouth: "smile",
      speech: "BULLISH or\nBEARISH?",
      speechState: { mouth: "smile", openAmount: 0, isSpeaking: false, wordIndex: -1, beatPose: "ASKING_VIEWER" },
      phase: 63.0,
    }),
  };
}
