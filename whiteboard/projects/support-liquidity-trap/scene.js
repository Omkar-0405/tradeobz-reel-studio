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
    createSketchLine,
    createSketchCircle,
    createSketchRect,
    createHighlighterSwipe,
    createHatchedBand,
    createSketchCurveArrow,
    createTiltedMagnet,
  } = primitives;

  const INK = PALETTE.ink;
  const BLUE = PALETTE.blue;
  const RED = PALETTE.red;
  const GREEN = PALETTE.green;
  const HILIGHT = PALETTE.highlight;
  const PAPER = config.paperColor || "#F6F2E4";

  const beats = timings.beats || [];
  const beatAt = (i) => beats[i] || { start: i * 8, end: i * 8 + 8, speechEnd: i * 8 + 7.5 };

  const b0 = beatAt(0); // Hook: buy at support -> SL hit -> rocket rally
  const b1 = beatAt(1); // Reveal: liquidity grab!
  const b2 = beatAt(2); // 90% retail SL = smart money fuel
  const b3 = beatAt(3); // Sweep -> close inside -> long entry -> TP hit
  const b4 = beatAt(4); // CTA: comment "SWEEP"
  const duration = Math.max(25, Number(timings.duration || 38.2));

  // OHLC candles matching the support-liquidity-trap setup
  const baseCandles = [
    { o: 112, h: 114, l: 108, c: 109 },
    { o: 109, h: 110, l: 104, c: 105 },
    { o: 105, h: 106, l: 101, c: 102 },
    { o: 102, h: 107, l: 100, c: 106 },
    { o: 106, h: 111, l: 105, c: 110 },
    { o: 110, h: 113, l: 108, c: 109 },
    { o: 109, h: 110, l: 104, c: 105 },
    { o: 105, h: 106, l: 102, c: 103 },
    { o: 103, h: 104, l: 100, c: 101 },
    { o: 101, h: 108, l: 100, c: 107 },
    { o: 107, h: 111, l: 106, c: 110 },
    { o: 110, h: 112, l: 107, c: 108 },
  ];
  const sweepCandles = [
    { o: 108, h: 109, l: 102, c: 103 },
    { o: 103, h: 104, l: 97, c: 98 },
    { o: 98, h: 106, l: 91, c: 105 },
  ];
  const dispCandles = [
    { o: 105, h: 112, l: 104, c: 111 },
    { o: 111, h: 119, l: 110, c: 118 },
    { o: 118, h: 120, l: 114, c: 115 },
    { o: 115, h: 116, l: 108, c: 109 },
  ];
  const rallyCandles = [
    { o: 109, h: 116, l: 108, c: 115 },
    { o: 115, h: 122, l: 114, c: 121 },
    { o: 121, h: 127, l: 120, c: 126 },
    { o: 126, h: 132, l: 125, c: 131 },
    { o: 131, h: 138, l: 130, c: 137 },
    { o: 137, h: 143, l: 136, c: 142 },
  ];

  const chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: 168,
    right: 935,
    top: 365,
    bottom: 1065,
    priceRange: [84, 150],
    candles: [...baseCandles, ...sweepCandles, ...dispCandles, ...rallyCandles],
    totalSlots: 26,
    bodyWidth: 20,
    yTickCount: 5,
    paperColor: PAPER,
    inkColor: INK,
    keyLevels: [
      { price: 100, label: "100 SUP", color: BLUE, showFrom: 0, lineAlpha: 0.72 },
      { price: 91, label: "91 SWEEP", color: RED, showFrom: b1.start, lineAlpha: 0.55 },
      { price: 140, label: "140 TP", color: GREEN, showFrom: b3.start + 3.0, lineAlpha: 0.72 },
    ],
    xLabels: [
      { slot: 0.8, text: "OPEN" },
      { slot: 8.5, text: "EQUAL LOWS" },
      { slot: 14, text: "SWEEP!", highlight: true, color: RED },
      { slot: 18, text: "ENTRY", highlight: true, color: GREEN },
      { slot: 24, text: "TP HIT", highlight: true, color: GREEN },
    ],
  });

  // ---- FRAME-1 PRE-REVEALED STRUCTURE ----
  const titleSwipe = createHighlighterSwipe(58, 206, 680, 50, { color: HILIGHT, seed: 101 });
  const axesLayer = chart.buildAxesLayer({ seed: 102 });
  const baseSeries = chart.buildHistoricalCandles(baseCandles, {
    startSlot: 0,
    seed: 110,
  });
  const eqLine = chart.buildLevelLine(100, {
    startSlot: 0,
    endSlot: 15,
    color: BLUE,
    strokeWidth: 3.2,
    dash: [10, 8],
    seed: 120,
  });
  const touch1 = createSketchCircle(chart.indexToX(3), chart.priceToY(100), 15, 15, {
    stroke: GREEN,
    strokeWidth: 2.5,
    seed: 122,
  });
  const touch2 = createSketchCircle(chart.indexToX(9), chart.priceToY(100), 15, 15, {
    stroke: GREEN,
    strokeWidth: 2.5,
    seed: 124,
  });

  stage.addStrokeLayer({ id: "l_title_swipe", start: 0, end: 0.5, zIndex: 4, preReveal: true, item: titleSwipe });
  stage.addStrokeLayer({ id: "l_axes", start: 0, end: 0.6, zIndex: 10, preReveal: true, item: axesLayer });
  stage.addStrokeLayer({ id: "l_eq_line", start: 0, end: 0.6, zIndex: 30, preReveal: true, item: eqLine });
  stage.addStrokeLayer({ id: "l_base_candles", start: 0, end: 0.8, zIndex: 40, preReveal: true, item: baseSeries });
  stage.addStrokeLayer({ id: "l_eq_t1", start: 0, end: 0.6, zIndex: 50, preReveal: true, item: touch1 });
  stage.addStrokeLayer({ id: "l_eq_t2", start: 0, end: 0.6, zIndex: 50, preReveal: true, item: touch2 });

  // ---- BEAT 0: SWEEP CANDLES ----
  const sweepSeries = chart.buildHistoricalCandles(sweepCandles, {
    startSlot: 12,
    seed: 210,
  });
  const sweepStart = b0.start + Math.max(2.0, (b0.end - b0.start) * 0.42);
  stage.addStrokeLayer({ id: "l_sweep_candles", start: sweepStart, end: b0.speechEnd, zIndex: 41, item: sweepSeries });

  // ---- BEAT 1: LIQUIDITY GRAB RING + POINTER ----
  const grabX = chart.indexToX(14);
  const grabY = chart.priceToY(93);
  const grabRing = createSketchCircle(grabX, grabY, 26, 32, {
    stroke: HILIGHT,
    strokeWidth: 5,
    seed: 250,
  });
  const grabArrow = createSketchCurveArrow(
    [
      [grabX + 82, grabY - 56],
      [grabX + 24, grabY - 8],
    ],
    { stroke: INK, strokeWidth: 2.6, headSize: 12, seed: 255 }
  );
  const grabFade = (t, forceComplete) => (forceComplete || t >= b2.start ? 0 : 1);
  stage.addStrokeLayer({ id: "l_grab_ring", start: b1.start, end: b1.start + 0.55, zIndex: 51, item: grabRing });
  stage.addStrokeLayer({ id: "l_grab_arrow", start: b1.start + 0.2, end: b1.start + 0.75, zIndex: 52, alphaFn: grabFade, item: grabArrow });

  // ---- BEAT 2: RETAIL STOP-LOSS POOL & MAGNET ----
  const poolTop = chart.priceToY(99.5);
  const poolBot = chart.priceToY(88.0);
  const poolX = chart.indexToX(1.2);
  const poolW = chart.indexToX(13.2) - poolX;
  const slPool = createHatchedBand(poolX, poolTop, poolW, Math.max(40, poolBot - poolTop), {
    stroke: RED,
    borderWidth: 2.8,
    hatchGap: 14,
    seed: 310,
  });
  const magnet = createTiltedMagnet(chart.indexToX(4.2), (poolTop + poolBot) * 0.5 + 14, 30, -0.35, {
    stroke: RED,
    seed: 315,
  });
  const poolFade = (t, forceComplete) => (forceComplete || t >= b3.start + 0.35 ? 0 : 1);
  stage.addStrokeLayer({ id: "l_sl_pool", start: b2.start, end: b2.start + 0.7, zIndex: 20, alphaFn: poolFade, item: slPool });
  stage.addStrokeLayer({
    id: "l_magnet",
    start: b2.start + Math.max(1.2, (b2.end - b2.start) * 0.32),
    end: Math.min(b2.speechEnd, b2.start + 5.5),
    zIndex: 52,
    alphaFn: poolFade,
    item: magnet,
  });

  // ---- BEAT 3: DEMAND ZONE + DISPLACEMENT + FVG + LONG ENTRY + TP HIT ----
  const b3Span = Math.max(4, b3.speechEnd - b3.start);
  const demandBand = chart.buildZoneBand(96, 104, {
    startSlot: 14,
    endSlot: 25,
    color: GREEN,
    hatchGap: 14,
    seed: 410,
  });
  const dispSeries = chart.buildHistoricalCandles(dispCandles, {
    startSlot: 15,
    seed: 415,
  });
  const fvgBox = createSketchRect(
    chart.indexToX(16),
    chart.priceToY(112),
    chart.indexToX(25) - chart.indexToX(16),
    chart.priceToY(106) - chart.priceToY(112),
    {
      stroke: BLUE,
      strokeWidth: 2.2,
      fill: "rgba(29, 91, 166, 0.16)",
      fillStyle: "solid",
      roughness: 0.45,
      seed: 420,
    }
  );
  const entryRing = createSketchCircle(chart.indexToX(18), chart.priceToY(109), 18, 18, {
    stroke: GREEN,
    strokeWidth: 2.9,
    seed: 425,
  });
  const rallySeries = chart.buildHistoricalCandles(rallyCandles, {
    startSlot: 19,
    seed: 430,
  });
  const tpArrow = chart.buildScenarioArrow(
    [
      [18.2, 109],
      [21.5, 126],
      [24.5, 142],
    ],
    { color: GREEN, strokeWidth: 5.5, headSize: 18, seed: 435 }
  );

  stage.addStrokeLayer({ id: "l_demand", start: b3.start, end: b3.start + b3Span * 0.22, zIndex: 20, item: demandBand });
  stage.addStrokeLayer({ id: "l_disp_candles", start: b3.start + b3Span * 0.14, end: b3.start + b3Span * 0.46, zIndex: 42, item: dispSeries });
  stage.addStrokeLayer({ id: "l_fvg", start: b3.start + b3Span * 0.26, end: b3.start + b3Span * 0.50, zIndex: 22, item: fvgBox });
  stage.addStrokeLayer({ id: "l_entry_circle", start: b3.start + b3Span * 0.46, end: b3.start + b3Span * 0.62, zIndex: 51, item: entryRing });
  stage.addStrokeLayer({ id: "l_rally_candles", start: b3.start + b3Span * 0.56, end: b3.speechEnd, zIndex: 43, item: rallySeries });
  stage.addStrokeLayer({ id: "l_tp_arrow", start: b3.start + b3Span * 0.66, end: b3.speechEnd, zIndex: 48, item: tpArrow });

  // ---- BEAT 4: CTA STAMP & BOX ----
  const ctaStamp = brand.createCtaStampItem(width - 178, 138, 142, b4.start, duration, { ringColor: HILIGHT });
  const ctaBox = createSketchRect(352, 1142, 576, 195, {
    stroke: GREEN,
    strokeWidth: 3.6,
    roughness: 0.55,
    seed: 510,
  });
  const ctaHideOnCover = (t, forceComplete) => (forceComplete ? 0 : 1);
  stage.addStrokeLayer({ id: "l_cta_stamp", start: b4.start, end: b4.start + 0.8, zIndex: 55, item: ctaStamp });
  stage.addStrokeLayer({ id: "l_cta_box", start: b4.start, end: b4.start + 0.6, zIndex: 24, alphaFn: ctaHideOnCover, item: ctaBox });

  // ---- ANCHOR-LOCKED CAMERA DIRECTOR ----
  const shots = [
    { t: 0, boardIndex: 0, zoom: 1.0 },
    {
      t: b1.start,
      boardIndex: 0,
      focusX: grabX,
      focusY: grabY,
      normalized: false,
      zoom: 1.28,
      transitionDur: 0.42,
      holdDrift: 0.014,
    },
    {
      t: b2.start,
      boardIndex: 0,
      focusX: chart.indexToX(7.5),
      focusY: poolBot + 15,
      normalized: false,
      zoom: 1.22,
      transitionDur: 0.45,
      holdDrift: 0.012,
    },
    {
      t: b3.start,
      boardIndex: 0,
      focusX: chart.indexToX(18),
      focusY: chart.priceToY(108),
      normalized: false,
      zoom: 1.22,
      transitionDur: 0.42,
      holdDrift: 0.012,
    },
    { t: b3.start + b3Span * 0.64, boardIndex: 0, zoom: 1.0, transitionDur: 0.48, holdDrift: 0 },
    { t: b4.start - 0.15, boardIndex: 0, zoom: 1.0, transitionDur: 0.45, holdDrift: 0 },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(shots, t, { width, height });

  // ---- STICKMAN NARRATOR KEYFRAMES ----
  const stickKeyframes = [
    { t: 0, x: 164, y: 1450, scale: 0.80, pose: "WARNING", pointTarget: { x: chart.indexToX(9), y: chart.priceToY(100) } },
    { t: b1.start, x: 164, y: 1450, scale: 0.80, pose: "EXPLAINING", pointTarget: { x: grabX, y: grabY } },
    { t: b2.start, x: 164, y: 1450, scale: 0.80, pose: "WARNING", pointTarget: { x: chart.indexToX(7.5), y: poolBot } },
    { t: b3.start, x: 164, y: 1450, scale: 0.80, pose: "EXPLAINING", pointTarget: { x: chart.indexToX(18), y: chart.priceToY(109) } },
    { t: b4.start, x: 164, y: 1450, scale: 0.80, pose: "ASKING_VIEWER", speech: "SWEEP!" },
  ];

  const headerZoomFade = (t, forceComplete) => {
    if (forceComplete) return 1;
    const z = getCam(t).zoom ?? 1;
    return 1 - smoothstep(1.06, 1.18, z);
  };

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));
    const hFade = headerZoomFade(t, forceComplete);

    // Header title + subtitle (left-aligned to keep top-right CTA stamp spotless on Beat 4)
    drawDisplayTitle(ctx, "WHY SUPPORT BREAKS!", 64, 204, { size: 68, align: "left" }, hFade);
    drawLabel(ctx, "EQUAL LOWS → LIQUIDITY GRAB", 66, 270, { size: 32, color: RED, align: "left", haloColor: PAPER }, hFade);

    // Chart X-axis labels & level pills (Y labels drawn pinned in screen space)
    chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { baseReveal: 1, skipYLabels: true });

    // Beat 0: BUY / SL HIT callouts
    if (!forceComplete && t >= b0.start + 0.4 && t < b2.start) {
      drawLabel(ctx, "▲ BUY", chart.indexToX(9), chart.priceToY(108) - 26, { size: 32, color: GREEN, haloColor: PAPER }, rev(b0.start + 0.4));
      const slT = b0.start + Math.max(2.6, (b0.end - b0.start) * 0.55);
      drawLabel(ctx, "✗ SL HIT!", chart.indexToX(11.3), chart.priceToY(94.5), { size: 32, color: RED, haloColor: PAPER }, rev(slT, 0.3));
    }

    // Beat 1: Liquidity Grab label (fades cleanly when zooming into Beat 2 SL Pool)
    const grabLblAlpha = forceComplete || t >= b2.start ? 0 : rev(b1.start + 0.25);
    if (grabLblAlpha > 0.01) {
      drawLabel(ctx, "LIQUIDITY GRAB!", grabX + 112, grabY - 82, { size: 30, minSize: 28, color: RED, haloColor: PAPER }, grabLblAlpha);
    }

    // Beat 2: Stop-Loss Pool labels inside band (clear of X-axis EQUAL LOWS label)
    const slAlpha = forceComplete || t >= b3.start + 0.35 ? 0 : rev(b2.start + 0.3);
    if (slAlpha > 0.01) {
      drawLabel(ctx, "$$$ STOP-LOSS POOL $$$", poolX + poolW * 0.5, poolTop + 26, { size: 28, minSize: 26, color: RED, haloColor: PAPER }, slAlpha);
      drawLabel(ctx, "SMART MONEY FUEL", chart.indexToX(8.4), (poolTop + poolBot) * 0.5 + 22, { size: 28, minSize: 26, color: INK, haloColor: PAPER }, slAlpha);
    }

    // Beat 3: Demand, FVG, Long Entry, TP Hit
    drawLabel(ctx, "DEMAND", chart.indexToX(22.2), chart.priceToY(100), { size: 32, color: GREEN, haloColor: PAPER }, rev(b3.start + b3Span * 0.18));
    drawLabel(ctx, "FVG", chart.indexToX(22.2), chart.priceToY(109), { size: 32, color: BLUE, haloColor: PAPER }, rev(b3.start + b3Span * 0.32));
    drawLabel(ctx, "LONG ENTRY!", chart.indexToX(17.2), chart.priceToY(126.5), { size: 32, color: GREEN, haloColor: PAPER }, rev(b3.start + b3Span * 0.50));
    drawLabel(ctx, "TP HIT ✓", chart.indexToX(22.6), chart.priceToY(145.5), { size: 34, color: GREEN, haloColor: PAPER }, rev(b3.start + b3Span * 0.78));

    // Beat 4: CTA Box text
    if (!forceComplete) {
      const fCta = rev(b4.start + 0.15);
      if (fCta > 0.01) {
        drawLabel(ctx, "SAVE THIS REEL!", 640, 1200, { size: 34, color: BLUE, haloColor: PAPER }, fCta);
        drawLabel(ctx, 'COMMENT "SWEEP" BELOW!', 640, 1272, { size: 36, color: GREEN, haloColor: PAPER }, fCta);
      }
    }
  }

  return {
    getCamera: (t) => getCam(t),
    getPinnedChart: () => ({ chart, pinnedX: 168, gutterMinX: 54 }),
    getCoverPinnedChart: () => ({ chart, pinnedX: 168, gutterMinX: 54 }),
    getStickman: (t, speechState) => ({
      ...Stickman2D.sampleKeyframes(stickKeyframes, t),
      speechState,
    }),
    renderBoardExtras,
    getCoverCamera: () => ({ x: 540, y: 960, zoom: 1.0 }),
  };
}
