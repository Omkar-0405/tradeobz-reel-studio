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
  const beatAt = (i) => beats[i] || { start: i * 13.0, end: i * 13.0 + 13.0 };

  const b0 = beatAt(0); // 0.00 -> 10.79: 24 Dec coil at 25,526 + breakout chase trap
  const b1 = beatAt(1); // 10.79 -> 26.05: US Nov Core PCE + 25 Dec Holiday / 24 Dec Early Close thin volume
  const b2 = beatAt(2); // 26.05 -> 43.03: Crude $81, USD/INR 92.47-92.84, Banks/FMCG/Auto vs IT
  const b3 = beatAt(3); // 43.03 -> 58.06: India VIX 13.07 (-2.28%), 20-EMA 25,595 & 25,600-25,700 Call OI
  const b4 = beatAt(4); // 58.06 -> 72.13: Base 25,450-25,500 & Strong Support 25,250-25,350 -> Range-bound bias
  const b5 = beatAt(5); // 72.13 -> 81.63: Avoid middle noise, wait for levels, CTA

  const mergePrimitives = (items, penColor = INK) => {
    const segs = items.flatMap((it) => (it?.spans ? it.spans.map((sp) => sp.seg) : []));
    return buildStrokeGroup(segs, { penColor });
  };

  // =========================================================================
  // BOARD 1 (cx = 540) — NIFTY 50 @ 25,526 (+0.24%) CHRISTMAS-EVE COIL
  // =========================================================================
  const b1Swipe = createHighlighterSwipe(155, 272, 770, 50, { color: HILIGHT, seed: 101 });
  const b1Ohlc = [
    { o: 25365, c: 25415, h: 25438, l: 25342 },
    { o: 25415, c: 25390, h: 25435, l: 25368 },
    { o: 25390, c: 25455, h: 25478, l: 25378 },
    { o: 25455, c: 25495, h: 25518, l: 25438 },
    { o: 25495, c: 25468, h: 25512, l: 25450 },
    { o: 25468, c: 25548, h: 25575, l: 25458 },
    { o: 25548, c: 25508, h: 25565, l: 25486 },
    { o: 25508, c: 25478, h: 25525, l: 25456 },
    { o: 25478, c: 25512, h: 25535, l: 25468 },
    { o: 25512, c: 25526, h: 25548, l: 25492 },
  ];

  const b1Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: 205,
    right: 936,
    top: 374,
    bottom: 958,
    priceRange: [25250, 25740],
    candles: b1Ohlc,
    totalSlots: 13.5,
    bodyWidth: 23,
    yTickCount: 5,
    keyLevels: [
      { price: 25600, label: "25,600", color: RED, showFrom: 0, lineAlpha: 0.48 },
      { price: 25526, label: "25,526", color: INK, showFrom: 0, lineAlpha: 0.72 },
      { price: 25450, label: "25,450", color: BLUE, showFrom: 0, lineAlpha: 0.48 },
    ],
    xLabels: [
      { slot: 1.0, text: "DEC 22" },
      { slot: 5.0, text: "REBOUND" },
      { slot: 8.9, text: "25,526" },
      { slot: 12.1, text: "24 DEC →", highlight: true, color: BLUE },
    ],
  });

  const b1Axes = b1Chart.buildAxesLayer({ seed: 102 });
  const b1Candles = b1Chart.buildHistoricalCandles(b1Ohlc, { startSlot: 0, seed: 106 });
  const b1CoilBox = b1Chart.buildConsolidationBox(4.3, 9.6, 25450, 25600, {
    color: BLUE,
    strokeWidth: 3.4,
    dash: [11, 9],
    seed: 112,
  });
  const b1SpotCircle = createSketchCircle(
    b1Chart.indexToX(9.0),
    b1Chart.priceToY(25526),
    36,
    30,
    { stroke: GREEN, strokeWidth: 3.6, seed: 115 }
  );
  const b1TrapArrow = b1Chart.buildScenarioArrow(
    [
      [9.2, 25532],
      [10.7, 25658],
      [12.3, 25496],
    ],
    { color: RED, strokeWidth: 6.2, headSize: 20, seed: 118 }
  );
  const b1TrapSparks = createSketchSparkles(b1Chart.indexToX(10.7), b1Chart.priceToY(25672), {
    stroke: RED,
    innerRadius: 10,
    outerRadius: 21,
    seed: 120,
  });
  const b1CloseBadge = createSketchRect(408, 1082, 532, 104, {
    stroke: GREEN,
    strokeWidth: 3.8,
    roughness: 1.0,
    seed: 124,
  });

  // =========================================================================
  // BOARD 2 (cx = 1620) — US PCE + CHRISTMAS THIN VOL + CRUDE/INR + SECTORS
  // =========================================================================
  const b2Swipe = createHighlighterSwipe(1245, 272, 750, 48, { color: HILIGHT, seed: 201 });
  const spotB2Pce = CandlestickChart.spotlightAlpha((t) => t < 16.5 || t >= b2.start, { inactiveAlpha: 0.30 });
  const spotB2Hol = CandlestickChart.spotlightAlpha((t) => (t >= 16.5 && t < b2.start) || t >= b2.start, { inactiveAlpha: 0.30 });
  const spotB2Top = CandlestickChart.spotlightAlpha((t) => t < b2.start + 0.15, { inactiveAlpha: 0.28 });
  const spotB2Oil = CandlestickChart.spotlightAlpha((t) => t >= b2.start + 0.15 && t < 31.4, { inactiveAlpha: 0.30 });
  const spotB2Sec = CandlestickChart.spotlightAlpha((t) => t >= 31.4, { inactiveAlpha: 0.30 });
  const combineAlpha = (fnA, fnB) => (t, f) => fnA(t, f) * fnB(t, f);

  // Card 1A (US Core PCE Tonight)
  const b2PceCard = createSketchRect(1138, 360, 434, 372, { stroke: BLUE, strokeWidth: 4.0, roughness: 1.0, seed: 205 });
  const b2PceGauge = mergePrimitives(
    [
      createSketchCircle(1355, 496, 68, 42, { stroke: INK, strokeWidth: 3.2, seed: 208 }),
      createSketchLine(1355, 496, 1397, 466, { stroke: RED, strokeWidth: 4.4, seed: 210 }),
      createSketchCircle(1355, 496, 9, 9, { stroke: INK, strokeWidth: 3.0, seed: 212 }),
      createSketchCurveArrow(
        [
          [1355, 602],
          [1355, 626],
          [1355, 648],
        ],
        { stroke: BLUE, strokeWidth: 5.2, headSize: 16, seed: 214 }
      ),
    ],
    BLUE
  );

  // Card 1B (Holiday Schedule & Thin Volumes)
  const b2HolCard = createSketchRect(1590, 360, 438, 372, { stroke: RED, strokeWidth: 4.0, roughness: 1.0, seed: 220 });
  const b2HolInside = mergePrimitives(
    [
      createSketchRect(1618, 596, 382, 106, { stroke: RED, strokeWidth: 3.4, dash: [10, 8], seed: 224 }),
      createHatchedBand(1618, 596, 382, 106, { stroke: RED, borderWidth: 0, hatchGap: 22, seed: 226 }),
    ],
    RED
  );

  // Card 2A (WTI Crude ~$81 & USD/INR 92.47-92.84 — strictly above Stickman y <= 1018)
  const b2OilCard = createSketchRect(1138, 762, 412, 256, { stroke: RED, strokeWidth: 4.0, roughness: 1.0, seed: 232 });
  const b2OilAccents = mergePrimitives(
    [
      createSketchLine(1162, 922, 1524, 922, { stroke: INK, strokeWidth: 2.2, dash: [8, 8], seed: 236 }),
    ],
    RED
  );

  // Card 2B (Sector Tug-of-War — extra wide 462px cleanly inside right 12% margin)
  const b2SecCard = createSketchRect(1568, 762, 460, 562, { stroke: INK, strokeWidth: 4.0, roughness: 1.0, seed: 240 });
  const b2SecInner = mergePrimitives(
    [
      createSketchRect(1590, 838, 416, 224, { stroke: GREEN, strokeWidth: 3.4, seed: 244 }),
      createSketchRect(1590, 1082, 416, 220, { stroke: RED, strokeWidth: 3.4, seed: 248 }),
    ],
    INK
  );

  // =========================================================================
  // BOARD 3 (cx = 2700) — TECHNICAL LEVELS CHART (20-EMA, CALL OI & SUPPORTS)
  // World-space axisX/right so Board 3 renders full width cleanly!
  // =========================================================================
  const b3Swipe = createHighlighterSwipe(2335, 270, 730, 48, { color: HILIGHT, seed: 301 });
  const b3Ohlc = [
    { o: 25365, c: 25335, h: 25382, l: 25310 },
    { o: 25335, c: 25395, h: 25418, l: 25322 },
    { o: 25395, c: 25465, h: 25488, l: 25382 },
    { o: 25465, c: 25438, h: 25482, l: 25415 },
    { o: 25438, c: 25512, h: 25536, l: 25425 },
    { o: 25512, c: 25548, h: 25568, l: 25495 },
    { o: 25548, c: 25502, h: 25560, l: 25485 },
    { o: 25502, c: 25526, h: 25548, l: 25490 },
  ];

  const b3Chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 2,
    axisX: width * 2 + 205,
    right: width * 2 + 936,
    top: 374,
    bottom: 965,
    priceRange: [25190, 25760],
    candles: b3Ohlc,
    totalSlots: 13.5,
    bodyWidth: 23,
    yTickCount: 5,
    keyLevels: [
      { price: 25700, label: "25,700", color: RED, showFrom: b3.start + 0.4, lineAlpha: 0.52 },
      { price: 25600, label: "25,600", color: RED, showFrom: b3.start + 0.4, lineAlpha: 0.52 },
      { price: 25526, label: "25,526", color: INK, showFrom: b3.start + 0.1, lineAlpha: 0.68 },
      { price: 25450, label: "25,450", color: BLUE, showFrom: b4.start + 0.15, lineAlpha: 0.52 },
      { price: 25350, label: "25,350", color: GREEN, showFrom: b4.start + 2.8, lineAlpha: 0.52 },
      { price: 25250, label: "25,250", color: GREEN, showFrom: b4.start + 2.8, lineAlpha: 0.52 },
    ],
    xLabels: [
      { slot: 1.8, text: "DEC 22" },
      { slot: 5.3, text: "DEC 23" },
      { slot: 8.7, text: "25,526" },
      { slot: 12.0, text: "24 DEC →", highlight: true, color: BLUE },
    ],
  });

  const spotB3Res = CandlestickChart.spotlightAlpha((t) => t < b4.start + 0.2 || t >= 67.5, { inactiveAlpha: 0.28 });
  const spotB3Sup = CandlestickChart.spotlightAlpha((t) => t >= b4.start + 0.1, { inactiveAlpha: 0.25 });
  const spotB3Range = CandlestickChart.spotlightAlpha((t) => t >= b4.start + 0.5, { inactiveAlpha: 0.25 });
  const spotB3Pce = CandlestickChart.spotlightAlpha(() => false, { inactiveAlpha: 0.25 });

  const b3Axes = b3Chart.buildAxesLayer({ seed: 304 });
  const b3Candles = b3Chart.buildHistoricalCandles(b3Ohlc, { startSlot: 0, seed: 308 });
  const b3ResZone = b3Chart.buildZoneBand(25600, 25700, {
    kind: "hatched",
    color: RED,
    startSlot: 3.5,
    endSlot: 13.0,
    hatchGap: 14,
    seed: 312,
  });

  const emaPts = [
    [0.0, 25535],
    [2.0, 25552],
    [4.0, 25570],
    [6.0, 25584],
    [8.2, 25595],
    [11.2, 25595],
  ];
  const b3EmaCurve = mergePrimitives(
    emaPts.slice(0, -1).map((pt, idx) =>
      createSketchLine(
        b3Chart.indexToX(pt[0]),
        b3Chart.priceToY(pt[1]),
        b3Chart.indexToX(emaPts[idx + 1][0]),
        b3Chart.priceToY(emaPts[idx + 1][1]),
        { stroke: RED, strokeWidth: 3.4, dash: [11, 7], roughness: 0.65, seed: 320 + idx }
      )
    ),
    RED
  );

  const b3BaseZone = b3Chart.buildZoneBand(25450, 25500, {
    kind: "hatched",
    color: BLUE,
    startSlot: 3.5,
    endSlot: 13.0,
    hatchGap: 17,
    seed: 328,
  });
  const b3StrongBedrock = b3Chart.buildZoneBand(25250, 25350, {
    kind: "bedrock",
    color: GREEN,
    startSlot: 2.0,
    endSlot: 13.0,
    seed: 334,
  });
  const b3RangeArrow = b3Chart.buildScenarioArrow(
    [
      [8.0, 25526],
      [9.4, 25588],
      [10.7, 25468],
      [12.1, 25565],
    ],
    { color: BLUE, strokeWidth: 6.0, headSize: 19, dash: [14, 9], seed: 340 }
  );
  const b3PceBreakArrow = b3Chart.buildScenarioArrow(
    [
      [8.0, 25526],
      [10.2, 25620],
      [12.3, 25742],
    ],
    { color: GREEN, strokeWidth: 5.5, headSize: 18, seed: 344 }
  );
  const b3VixCard = createSketchRect(2545, 1110, 535, 134, {
    stroke: BLUE,
    strokeWidth: 3.8,
    roughness: 1.0,
    seed: 350,
  });

  // =========================================================================
  // BOARD 4 (cx = 3780) — 24 DEC GAMEPLAN & CLOSING CTA COVER
  // Wide clear gutter between Stickman speech bubble and Card!
  // =========================================================================
  const b4Swipe = createHighlighterSwipe(3360, 250, 535, 48, { color: HILIGHT, seed: 401 });
  const b4ResBar = createHatchedBand(3318, 376, 848, 76, { stroke: RED, borderWidth: 3.4, hatchGap: 15, seed: 406 });
  const b4ChopBand = createSketchRect(3318, 472, 848, 132, { stroke: INK, strokeWidth: 3.2, dash: [11, 9], seed: 410 });
  const b4ChopCross = mergePrimitives(
    [
      createSketchLine(3344, 512, 3386, 554, { stroke: RED, strokeWidth: 5.0, seed: 412 }),
      createSketchLine(3386, 512, 3344, 554, { stroke: RED, strokeWidth: 5.0, seed: 413 }),
    ],
    RED
  );
  const b4BedBand = createHatchedBand(3318, 624, 848, 116, { stroke: GREEN, borderWidth: 3.6, hatchGap: 14, seed: 418 });

  const b4ScoreCard = createSketchRect(3614, 785, 562, 532, { stroke: INK, strokeWidth: 4.0, roughness: 1.05, seed: 425 });
  const b4CtaHighlight = createHighlighterSwipe(3642, 1218, 506, 56, { color: HILIGHT, seed: 430 });
  const b4BrandCta = brand.createCtaStampItem(4066, 198, 148, { frameColor: HILIGHT, seed: 912 });

  // =========================================================================
  // PROGRESSIVE STROKES (2x EaseOutQuart Speed + Frame-1 Pre-Reveal)
  // =========================================================================
  stage
    // Board 1 (0 -> 9.24s)
    .addStrokeLayer({ id: "b1_sw", start: 0, end: 0.7, preReveal: true, zIndex: 2, item: b1Swipe })
    .addStrokeLayer({ id: "b1_ax", start: 0, end: 0.9, preReveal: true, zIndex: 3, item: b1Axes })
    .addStrokeLayer({ id: "b1_cd", start: 0, end: 1.0, preReveal: true, zIndex: 5, item: b1Candles })
    .addStrokeLayer({ id: "b1_cb", start: 0, end: 0.9, preReveal: true, zIndex: 5, item: b1CloseBadge })
    .addStrokeLayer({ id: "b1_cx", start: 3.4, end: 5.0, zIndex: 6, item: b1CoilBox })
    .addStrokeLayer({ id: "b1_sc", start: 1.6, end: 2.9, zIndex: 7, item: b1SpotCircle })
    .addStrokeLayer({ id: "b1_ta", start: 5.6, end: 7.7, zIndex: 8, item: b1TrapArrow })
    .addStrokeLayer({ id: "b1_ts", start: 6.5, end: 7.5, zIndex: 9, item: b1TrapSparks })

    // Board 2 (9.24 -> 40.20s)
    .addStrokeLayer({ id: "b2_sw", start: b1.start + 0.40, end: b1.start + 0.95, zIndex: 2, item: b2Swipe })
    .addStrokeLayer({ id: "b2_pc", start: b1.start + 0.50, end: b1.start + 2.0, zIndex: 5, item: b2PceCard, alphaFn: combineAlpha(spotB2Top, spotB2Pce) })
    .addStrokeLayer({ id: "b2_pg", start: b1.start + 2.1, end: b1.start + 4.0, zIndex: 7, item: b2PceGauge, alphaFn: combineAlpha(spotB2Top, spotB2Pce) })
    .addStrokeLayer({ id: "b2_hc", start: 15.8, end: 17.5, zIndex: 5, item: b2HolCard, alphaFn: combineAlpha(spotB2Top, spotB2Hol) })
    .addStrokeLayer({ id: "b2_hi", start: 17.8, end: 20.6, zIndex: 7, item: b2HolInside, alphaFn: combineAlpha(spotB2Top, spotB2Hol) })
    .addStrokeLayer({ id: "b2_oc", start: b2.start + 0.20, end: b2.start + 2.0, zIndex: 5, item: b2OilCard, alphaFn: spotB2Oil })
    .addStrokeLayer({ id: "b2_oa", start: b2.start + 2.0, end: b2.start + 3.5, zIndex: 7, item: b2OilAccents, alphaFn: spotB2Oil })
    .addStrokeLayer({ id: "b2_sc", start: 31.3, end: 33.4, zIndex: 5, item: b2SecCard, alphaFn: spotB2Sec })
    .addStrokeLayer({ id: "b2_si", start: 33.2, end: 36.2, zIndex: 7, item: b2SecInner, alphaFn: spotB2Sec })

    // Board 3 (40.20 -> 72.21s)
    .addStrokeLayer({ id: "b3_sw", start: b3.start + 0.45, end: b3.start + 1.0, zIndex: 2, item: b3Swipe })
    .addStrokeLayer({ id: "b3_ax", start: b3.start + 0.35, end: b3.start + 1.4, zIndex: 3, item: b3Axes })
    .addStrokeLayer({ id: "b3_cd", start: b3.start + 0.50, end: b3.start + 2.1, zIndex: 5, item: b3Candles })
    .addStrokeLayer({ id: "b3_vx", start: 42.9, end: 44.6, zIndex: 6, item: b3VixCard })
    .addStrokeLayer({ id: "b3_rz", start: 48.8, end: 51.4, zIndex: 4, item: b3ResZone, alphaFn: spotB3Res })
    .addStrokeLayer({ id: "b3_em", start: 49.0, end: 51.8, zIndex: 7, item: b3EmaCurve, alphaFn: spotB3Res })
    .addStrokeLayer({ id: "b3_bz", start: b4.start + 0.25, end: b4.start + 2.4, zIndex: 4, item: b3BaseZone, alphaFn: spotB3Sup })
    .addStrokeLayer({ id: "b3_sb", start: b4.start + 2.6, end: b4.start + 5.2, zIndex: 4, item: b3StrongBedrock, alphaFn: spotB3Sup })
    .addStrokeLayer({ id: "b3_ra", start: b4.start + 7.5, end: b4.end - 1.2, zIndex: 8, item: b3RangeArrow, alphaFn: spotB3Range })
    .addStrokeLayer({ id: "b3_pa", start: b4.start + 5.8, end: b4.start + 7.8, zIndex: 6, item: b3PceBreakArrow, alphaFn: spotB3Pce })

    // Board 4 (72.21 -> 81.72s)
    .addStrokeLayer({ id: "b4_sw", start: b5.start + 0.45, end: b5.start + 1.0, zIndex: 2, item: b4Swipe })
    .addStrokeLayer({ id: "b4_rb", start: b5.start + 0.55, end: b5.start + 1.9, zIndex: 4, item: b4ResBar })
    .addStrokeLayer({ id: "b4_cb", start: b5.start + 1.6, end: b5.start + 2.9, zIndex: 5, item: b4ChopBand })
    .addStrokeLayer({ id: "b4_cx", start: b5.start + 1.8, end: b5.start + 2.6, zIndex: 7, item: b4ChopCross })
    .addStrokeLayer({ id: "b4_bb", start: b5.start + 2.8, end: b5.start + 4.1, zIndex: 4, item: b4BedBand })
    .addStrokeLayer({ id: "b4_sc", start: b5.start + 3.4, end: b5.start + 5.8, zIndex: 6, item: b4ScoreCard })
    .addStrokeLayer({ id: "b4_ch", start: b5.start + 5.6, end: b5.start + 7.2, zIndex: 7, item: b4CtaHighlight })
    .addStrokeLayer({ id: "b4_cta", start: b5.start + 0.65, end: b5.start + 2.2, zIndex: 11, item: b4BrandCta });

  // =========================================================================
  // ANCHOR-LOCKED SINGLE-ELEMENT CAMERA DIRECTOR (Zero edge-clipped neighbors!)
  // =========================================================================
  const camShots = [
    // Board 1: 1.0x Frame 1 live chart -> gentle 1.18x zoom on coil breakout chase trap
    { t: 0, boardIndex: 0, focusX: 540, focusY: 960, zoom: 1.0 },
    { t: 5.65, boardIndex: 0, focusX: 645, focusY: 615, sweetY: 660, zoom: 1.18, holdDrift: 0.015, transitionDur: 0.45, easing: "easeOutQuart" },

    // Board 2: Clean centered framing keeping all cards 100% unclipped inside safe zone
    { t: b1.start + 0.08, boardIndex: 1, focusX: 1620, focusY: 960, zoom: 1.0, transitionDur: 0.52, easing: "easeOutQuart" },
    { t: b1.start + 1.25, boardIndex: 1, focusX: 1620, focusY: 548, sweetY: 645, zoom: 1.12, holdDrift: 0.014, transitionDur: 0.45, easing: "easeOutQuart" },
    { t: b2.start + 0.08, boardIndex: 1, focusX: 1620, focusY: 880, zoom: 1.06, holdDrift: 0.014, transitionDur: 0.48, easing: "easeOutCubic" },

    // Board 3: 1.0x Arrival (India VIX 13.07) -> Zoom Resistance -> Pan Support -> Pull back to Overview
    { t: b3.start + 0.08, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.52, easing: "easeOutQuart" },
    { t: 48.60, boardIndex: 2, focusX: 2715, focusY: 525, sweetY: 640, zoom: 1.18, holdDrift: 0.014, transitionDur: 0.46, easing: "easeOutQuart" },
    { t: b4.start + 0.08, boardIndex: 2, focusX: 2715, focusY: 805, sweetY: 690, zoom: 1.18, holdDrift: 0.014, transitionDur: 0.46, easing: "easeOutCubic" },
    { t: 67.50, boardIndex: 2, focusX: 2700, focusY: 960, zoom: 1.0, transitionDur: 0.48, easing: "easeOutQuart" },

    // Board 4: Clean 1.0x Final Overview & CTA
    { t: b5.start + 0.08, boardIndex: 3, focusX: 3780, focusY: 960, zoom: 1.0, transitionDur: 0.52, easing: "easeOutQuart" },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(camShots, t, { width, height });
  const headerZoomFade = (t, force) => (force ? 1 : 1 - smoothstep(1.13, 1.22, getCam(t).zoom));

  for (const id of ["b1_sw", "b2_sw", "b3_sw", "b4_sw"]) {
    const lyr = stage.layers.find((l) => l.id === id);
    if (lyr) lyr.alphaFn = headerZoomFade;
  }

  // =========================================================================
  // INTERACTIVE 2D STICKMAN NARRATOR RIG (EXPLAINING | THINKING | WARNING | ASKING_VIEWER)
  // =========================================================================
  const stickScale = Number(((height * 0.185) / 350).toFixed(3));
  const stickKeyframes = [
    { t: 0, x: 205, y: 1438, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 640, y: 630 } },
    { t: 5.65, x: 205, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 785, y: 505 } },
    { t: b1.start + 0.45, x: 1235, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1355, y: 525 } },
    { t: 16.50, x: 1235, y: 1438, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 1810, y: 540 } },
    { t: b2.start + 0.20, x: 1235, y: 1438, scale: stickScale, pose: "THINKING", thought: "?", speech: "", pointTarget: { x: 1355, y: 890 } },
    { t: 31.40, x: 1235, y: 1438, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 1810, y: 980 } },
    { t: b3.start + 0.45, x: 2282, y: 1442, scale: stickScale, pose: "WARNING", thought: "!", speech: "", pointTarget: { x: 2790, y: 520 } },
    { t: b4.start + 0.15, x: 2282, y: 1442, scale: stickScale, pose: "EXPLAINING", thought: "", speech: "", pointTarget: { x: 2790, y: 825 } },
    { t: b5.start + 0.20, x: 3355, y: 1434, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "RANGE, BULL\nor BEAR?" },
    { t: timings.duration || 81.72, x: 3355, y: 1434, scale: stickScale, pose: "ASKING_VIEWER", thought: "", speech: "RANGE, BULL\nor BEAR?" },
  ];

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // ---- BOARD 1: NIFTY 50 • 24 DEC 2026 HOOK ----
    drawDisplayTitle(ctx, "NIFTY 50 • 24 DEC 2026", 540, 212, { size: 74 }, hFade);
    drawDisplayTitle(ctx, "CHRISTMAS-EVE COIL OR TRAP?", 540, 294, { size: 46 }, hFade);

    b1Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: 1, skipYLabels: !forceComplete });

    drawLabel(ctx, "CHRISTMAS-EVE COIL", b1Chart.indexToX(6.9), b1Chart.priceToY(25408), { size: 32, color: BLUE }, rev(3.5, 0.35));
    drawLabel(ctx, "CHASE TRAP!", b1Chart.indexToX(10.8), b1Chart.priceToY(25702), { size: 34, color: RED }, rev(5.9, 0.35));
    drawLabel(ctx, "DEC 23 CLOSE: 25,526 (+0.24%)", 674, 1134, { size: 33, color: GREEN }, 1);

    // ---- BOARD 2: TRIGGERS & SECTORS ----
    const fB2 = rev(b1.start + 0.40, 0.35);
    const fB2Hdr = fB2 * hFade;
    drawDisplayTitle(ctx, "24 DEC: TRIGGERS & SECTORS", 1620, 212, { size: 70 }, fB2Hdr);
    drawDisplayTitle(ctx, "GLOBAL CUES • THIN LIQUIDITY", 1620, 294, { size: 44 }, fB2Hdr);

    const aPce = rev(b1.start + 0.65, 0.35) * spotB2Top(t, forceComplete) * spotB2Pce(t, forceComplete);
    drawLabel(ctx, "1. US NOV CORE PCE", 1355, 402, { size: 33, color: BLUE }, aPce);
    drawLabel(ctx, "Yields & Dollar ($)", 1355, 578, { size: 32, color: INK }, rev(b1.start + 2.5, 0.35) * spotB2Top(t, forceComplete) * spotB2Pce(t, forceComplete));
    drawLabel(ctx, "GIFT NIFTY OPEN", 1355, 686, { size: 33, color: BLUE }, rev(b1.start + 3.6, 0.35) * spotB2Top(t, forceComplete) * spotB2Pce(t, forceComplete));

    const aHol = rev(16.0, 0.35) * spotB2Top(t, forceComplete) * spotB2Hol(t, forceComplete);
    drawLabel(ctx, "2. HOLIDAY SQUEEZE", 1809, 402, { size: 33, color: RED }, aHol);
    drawLabel(ctx, "25 DEC: INDIA & US CLOSED", 1809, 474, { size: 32, color: INK }, rev(16.5, 0.35) * spotB2Top(t, forceComplete) * spotB2Hol(t, forceComplete));
    drawLabel(ctx, "24 DEC: US EARLY CLOSE", 1809, 538, { size: 32, color: INK }, rev(17.1, 0.35) * spotB2Top(t, forceComplete) * spotB2Hol(t, forceComplete));
    drawLabel(ctx, "THIN VOL = CHOP!", 1809, 648, { size: 34, color: RED }, rev(17.8, 0.35) * spotB2Top(t, forceComplete) * spotB2Hol(t, forceComplete));

    const aOil = rev(b2.start + 0.4, 0.35) * spotB2Oil(t, forceComplete);
    drawLabel(ctx, "3. CRUDE & USD/INR", 1344, 804, { size: 32, color: RED }, aOil);
    drawLabel(ctx, "WTI Crude: ~$81/bbl", 1344, 876, { size: 32, color: INK }, rev(b2.start + 1.0, 0.35) * spotB2Oil(t, forceComplete));
    drawLabel(ctx, "USD/INR: 92.47–92.84", 1344, 968, { size: 32, color: RED }, rev(b2.start + 2.2, 0.35) * spotB2Oil(t, forceComplete));

    const aSec = rev(31.4, 0.35) * spotB2Sec(t, forceComplete);
    drawLabel(ctx, "4. SECTOR TUG-OF-WAR", 1798, 800, { size: 33, color: INK }, aSec);
    drawLabel(ctx, "SUPPORTING INDEX ↑", 1798, 874, { size: 32, color: GREEN }, rev(32.0, 0.35) * spotB2Sec(t, forceComplete));
    drawLabel(ctx, "Banks (Gov Bill '26, GST)", 1798, 934, { size: 32, color: INK }, rev(32.8, 0.35) * spotB2Sec(t, forceComplete));
    drawLabel(ctx, "FMCG   •   AUTO", 1798, 998, { size: 33, color: GREEN }, rev(34.5, 0.35) * spotB2Sec(t, forceComplete));
    drawLabel(ctx, "DRAGGING INDEX ↓", 1798, 1118, { size: 32, color: RED }, rev(36.8, 0.35) * spotB2Sec(t, forceComplete));
    drawLabel(ctx, "IT HEAVYWEIGHTS:", 1798, 1178, { size: 32, color: INK }, rev(37.4, 0.35) * spotB2Sec(t, forceComplete));
    drawLabel(ctx, "TCS • INFY • HCL • TECHM", 1798, 1236, { size: 32, color: RED }, rev(38.0, 0.35) * spotB2Sec(t, forceComplete));

    // ---- BOARD 3: 24 DEC TECHNICAL LEVELS & RANGE BIAS ----
    const fB3 = rev(b3.start + 0.45, 0.35);
    const fB3Hdr = fB3 * hFade;
    drawDisplayTitle(ctx, "24 DEC: KEY NIFTY LEVELS", 2700, 212, { size: 70 }, fB3Hdr);
    drawDisplayTitle(ctx, "RESISTANCE WALL vs BEDROCK", 2700, 294, { size: 42 }, fB3Hdr);

    b3Chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: fB3, skipYLabels: !forceComplete });

    const aVix = rev(42.9, 0.35);
    drawLabel(ctx, "INDIA VIX: 13.07 (-2.28%)", 2812, 1152, { size: 33, color: BLUE }, aVix);
    drawLabel(ctx, "Sideways / Range-Bound Bias", 2812, 1204, { size: 32, color: INK }, aVix);

    const aRes = rev(48.9, 0.35) * spotB3Res(t, forceComplete);
    drawLabel(ctx, "HEAVY CALL OI: 25,600–25,700", b3Chart.indexToX(8.8), b3Chart.priceToY(25655), { size: 32, color: RED }, aRes);
    drawLabel(ctx, "20-EMA ~ 25,595", b3Chart.indexToX(5.0), b3Chart.priceToY(25595) - 24, { size: 32, color: RED }, rev(49.0, 0.35) * spotB3Res(t, forceComplete));

    const aBase = rev(b4.start + 0.35, 0.35) * spotB3Sup(t, forceComplete);
    drawLabel(ctx, "IMMEDIATE BASE: 25,450–25,500", b3Chart.indexToX(8.8), b3Chart.priceToY(25475), { size: 32, color: BLUE }, aBase);

    const aBed = rev(b4.start + 2.8, 0.35) * spotB3Sup(t, forceComplete);
    drawLabel(ctx, "STRONG SUPPORT: 25,250–25,350", b3Chart.indexToX(8.2), b3Chart.priceToY(25300), { size: 33, color: GREEN }, aBed);

    drawLabel(ctx, "RANGE CHOP", b3Chart.indexToX(10.5), b3Chart.priceToY(25535), { size: 32, color: BLUE }, rev(b4.start + 7.6, 0.35) * spotB3Range(t, forceComplete));
    drawLabel(ctx, "IF PCE SURPRISE ↑", b3Chart.indexToX(9.9), b3Chart.priceToY(25725), { size: 32, color: GREEN }, rev(b4.start + 6.0, 0.35) * spotB3Pce(t, forceComplete));

    // ---- BOARD 4: GAMEPLAN & CLOSING CTA COVER ----
    const fB4 = rev(b5.start + 0.45, 0.35);
    drawDisplayTitle(ctx, "24 DEC 2026 • GAMEPLAN", 3628, 206, { size: 62 }, fB4);
    drawDisplayTitle(ctx, "WAIT FOR KEY LEVELS!", 3628, 274, { size: 46 }, fB4);

    drawLabel(ctx, "RESISTANCE WALL: 25,600–25,700 (20-EMA 25,595)", 3742, 414, { size: 32, color: RED }, rev(b5.start + 0.65, 0.35));
    drawLabel(ctx, "AVOID MIDDLE CHOP (THIN HOLIDAY VOL)", 3755, 538, { size: 33, color: INK }, rev(b5.start + 1.65, 0.35));
    drawLabel(ctx, "BASE: 25,450–25,500   |   SUPPORT: 25,250–25,350", 3742, 682, { size: 32, color: GREEN }, rev(b5.start + 2.85, 0.35));

    const fGp = rev(b5.start + 3.45, 0.35);
    drawLabel(ctx, "24 DEC CHECKLIST:", 3646, 840, { size: 35, color: INK, align: "left" }, fGp);
    drawLabel(ctx, "✓  VIX 13.07 → Sideways Bias", 3646, 916, { size: 32, color: BLUE, align: "left" }, rev(b5.start + 4.0, 0.3));
    drawLabel(ctx, "✓  Support 25,450 | 25,250–350", 3646, 988, { size: 32, color: GREEN, align: "left" }, rev(b5.start + 4.6, 0.3));
    drawLabel(ctx, "✕  Skip 25,600–700 Thin Spikes", 3646, 1060, { size: 32, color: RED, align: "left" }, rev(b5.start + 5.2, 0.3));
    drawLabel(ctx, "◯  Watch Overnight US PCE Data", 3646, 1132, { size: 32, color: INK, align: "left" }, rev(b5.start + 5.7, 0.3));
    drawLabel(ctx, "RANGE, BULLISH or BEARISH?", 3895, 1246, { size: 32, color: INK }, rev(b5.start + 6.0, 0.3));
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
      if (t >= b3.start + 0.25 && t < b5.start + 0.35) {
        const enter = smoothstep(b3.start + 0.25, b3.start + 0.62, t);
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
      speech: "RANGE, BULL\nor BEAR?",
    }),
  };
}
