function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / Math.max(0.0001, b - a));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function interpStickman(poses, t) {
  if (t <= poses[0].t) return poses[0];
  const last = poses[poses.length - 1];
  if (t >= last.t) return last;
  for (let i = 0; i < poses.length - 1; i++) {
    const a = poses[i];
    const b = poses[i + 1];
    if (t >= a.t && t < b.t) {
      const moveStart = b.t - 0.35;
      if (t < moveStart) return a;
      const u = smoothstep(moveStart, b.t, t);
      return {
        ...a,
        x: lerp(a.x, b.x, u),
        y: lerp(a.y, b.y, u),
        scale: lerp(a.scale, b.scale, u),
        pose: u > 0.5 ? b.pose : a.pose,
        expression: u > 0.5 ? b.expression : a.expression,
        thought: u > 0.5 ? b.thought : a.thought,
        speech: u > 0.5 ? b.speech : a.speech,
        pointTarget: u > 0.5 ? b.pointTarget : a.pointTarget,
      };
    }
  }
  return last;
}

export function createScene({ timings, stage, primitives, WhiteboardStage }) {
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
    createSketchCandlesticks,
    createTiltedMagnet,
  } = primitives;

  const INK = "#1A1A1A";
  const GREEN = "#16A34A";
  const RED = "#EF4444";

  const beats = timings.beats || [];
  const beatAt = (i) => beats[i] || { start: i * 4.5, end: i * 4.5 + 4.5 };

  const b0 = beatAt(0); // 0.00-3.80: Trap at 25,666 on cracked glass
  const b1 = beatAt(1); // 3.80-6.44: Map 15m liquidity for Dec 17 -> Steel bedrock
  const b2 = beatAt(2); // 6.44-10.72: OHLC proof failing 1-hr high -> Weak low 25,467
  const b3 = beatAt(3); // 10.72-16.12: Liquidity magnet pulling stops into Strong Support
  const b4 = beatAt(4); // 16.12-20.70: S1 Bull Trap up 25,820
  const b5 = beatAt(5); // 20.70-26.67: S1 flush -> bounce -> 26,048
  const b6 = beatAt(6); // 26.67-33.04: S2 Two-Sided Whip
  const b7 = beatAt(7); // 33.04-38.36: S2 purge 25,400 -> retest 25,820 -> 26,150+
  const b8 = beatAt(8); // 38.36-42.87: S3 Clean Flush 25,400
  const b9 = beatAt(9); // 42.87-49.66: S3 15m HL 25,547 -> 26,150+
  const b10 = beatAt(10); // 49.66-54.52: Convergence & 17 Dec Gameplan
  const b11 = beatAt(11); // 54.52-57.43: "1, 2, or 3?" CTA

  // =========================================================================
  // BOARD 1 (cx = 540, x: 0..1080) — HOOK METAPHOR: GLASS FLOOR vs STEEL BEDROCK
  // =========================================================================
  const b1UnderG = createSketchLine(225, 314, 495, 312, { stroke: GREEN, strokeWidth: 6.5, seed: 101 });
  const b1UnderR = createSketchLine(528, 312, 868, 314, { stroke: RED, strokeWidth: 6.5, seed: 102 });
  const b1Glass = createPerspectiveGlassSlab(540, 565, 740, 92, { skew: 56, rim: 18, stroke: RED, seed: 105 });
  const b1BallCircle = createSketchCircle(540, 540, 26, 26, { stroke: INK, strokeWidth: 4.5, seed: 108 });
  const b1BallPointer = createSketchLine(562, 512, 622, 462, { stroke: INK, strokeWidth: 3.4, seed: 109 });
  const b1Bedrock = createPerspectiveBedrockSlab(540, 955, 740, 92, { skew: 56, rim: 52, stroke: GREEN, hatchGap: 13, seed: 112 });

  // =========================================================================
  // BOARD 2 (cx = 1620, x: 1080..2160) — OHLC PROOF + WEAK LOW + MAGNET
  // =========================================================================
  const b2OneHrHigh = createSketchLine(1210, 355, 2030, 355, { stroke: INK, strokeWidth: 3.0, dash: [14, 12], seed: 201 });
  const b2CandlesList = [
    { o: 25530, c: 25590, h: 25615, l: 25495 },
    { o: 25590, c: 25660, h: 25690, l: 25575 },
    { o: 25660, c: 25785, h: 25808, l: 25645 },
    { o: 25785, c: 25705, h: 25800, l: 25680 },
    { o: 25705, c: 25595, h: 25725, l: 25560 },
    { o: 25595, c: 25492, h: 25610, l: 25470 },
    { o: 25492, c: 25548, h: 25570, l: 25475 },
    { o: 25548, c: 25495, h: 25560, l: 25467 },
    { o: 25495, c: 25590, h: 25612, l: 25482 },
    { o: 25590, c: 25715, h: 25742, l: 25575 },
    { o: 25715, c: 25655, h: 25728, l: 25635 },
    { o: 25655, c: 25688, h: 25704, l: 25642 },
  ];
  const b2PriceToY = (p) => 692 - ((p - 25467) / (25820 - 25467)) * (692 - 355);
  const b2Candles = createSketchCandlesticks(1265, b2PriceToY, 48, b2CandlesList, { bodyWidth: 24, seed: 210 });
  const b2Glass = createPerspectiveGlassSlab(1620, 692, 760, 42, { skew: 32, rim: 16, stroke: RED, seed: 220 });
  const b2Magnet = createTiltedMagnet(1510, 950, 68, -0.34, { stroke: RED, seed: 230 });
  const b2MagArr1 = createSketchCurveArrow(
    [[1465, 1028], [1442, 1085], [1426, 1144]],
    { stroke: RED, strokeWidth: 4.5, headSize: 16, seed: 235 }
  );
  const b2MagArr2 = createSketchCurveArrow(
    [[1492, 1030], [1484, 1085], [1474, 1144]],
    { stroke: RED, strokeWidth: 4.2, headSize: 15, seed: 236 }
  );
  const b2MagArr3 = createSketchCurveArrow(
    [[1628, 998], [1686, 1058], [1714, 1144]],
    { stroke: RED, strokeWidth: 4.5, headSize: 16, seed: 237 }
  );
  const b2SupportBar = createHatchedBand(1235, 1158, 770, 62, {
    stroke: GREEN,
    borderWidth: 4.0,
    hatchGap: 14,
    seed: 245,
  });

  // =========================================================================
  // BOARD 3 (cx = 2700, x: 2160..3240) — 3 SCENARIOS → 1 DESTINATION COLUMNS
  // =========================================================================
  const b3ColDiv1 = createSketchLine(2520, 345, 2520, 1106, { stroke: INK, strokeWidth: 2.6, dash: [12, 12], seed: 301 });
  const b3ColDiv2 = createSketchLine(2880, 345, 2880, 1106, { stroke: INK, strokeWidth: 2.6, dash: [12, 12], seed: 302 });
  const b3Line25820 = createSketchLine(2215, 575, 3185, 575, { stroke: INK, strokeWidth: 2.2, dash: [10, 12], seed: 305 });
  const b3Line25547 = createSketchLine(2215, 875, 3185, 875, { stroke: RED, strokeWidth: 2.2, dash: [9, 11], seed: 306 });
  const b3SupportBar = createHatchedBand(2215, 1110, 970, 68, {
    stroke: GREEN,
    borderWidth: 4.0,
    hatchGap: 14,
    seed: 310,
  });

  // Entry dashes for 25,666 across top of each path (y=720)
  const b3Entry1 = createSketchLine(2228, 720, 2292, 720, { stroke: RED, strokeWidth: 4.2, seed: 311 });
  const b3Entry2 = createSketchLine(2562, 720, 2624, 720, { stroke: RED, strokeWidth: 4.2, seed: 312 });
  const b3Entry3 = createSketchLine(2915, 720, 2978, 720, { stroke: RED, strokeWidth: 4.2, seed: 313 });

  const dimCol1 = (t, force) => (force || t < b6.start ? 1 : 0.56);
  const dimCol2 = (t, force) => (force || t < b8.start ? 1 : 0.56);

  // Col 1: S1 Bull Trap
  const c1RedUp = createSketchCurveArrow(
    [[2260, 720], [2290, 595], [2316, 536], [2335, 620]],
    { stroke: RED, strokeWidth: 5.5, headSize: 16, seed: 320 }
  );
  const c1TrapCircle = createSketchCircle(2316, 536, 32, 22, { stroke: RED, strokeWidth: 3.2, seed: 321 });
  const c1RedFlush = createSketchCurveArrow(
    [[2335, 620], [2356, 895], [2376, 775], [2404, 1106]],
    { stroke: RED, strokeWidth: 5.5, headSize: 18, seed: 322 }
  );
  const c1GreenRally = createSketchCurveArrow(
    [[2404, 1106], [2438, 800], [2472, 480]],
    { stroke: GREEN, strokeWidth: 7.0, headSize: 22, seed: 325 }
  );
  const c1Sparks = createSketchSparkles(2488, 466, { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 326 });

  // Col 2: S2 Two-Sided Whip
  const c2RedWhip = createSketchCurveArrow(
    [[2596, 720], [2618, 905], [2648, 538], [2668, 635], [2690, 538]],
    { stroke: RED, strokeWidth: 5.5, headSize: 16, seed: 330 }
  );
  const c2WhipCircle = createSketchCircle(2668, 542, 42, 22, { stroke: RED, strokeWidth: 3.2, seed: 331 });
  const c2RedPurge = createSketchCurveArrow(
    [[2690, 538], [2722, 1106]],
    { stroke: RED, strokeWidth: 5.5, headSize: 18, seed: 332 }
  );
  const c2GreenBreak = createSketchCurveArrow(
    [[2722, 1106], [2766, 560], [2788, 608], [2832, 470]],
    { stroke: GREEN, strokeWidth: 7.0, headSize: 22, seed: 335 }
  );
  const c2Sparks = createSketchSparkles(2848, 456, { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 336 });

  // Col 3: S3 Clean Flush
  const c3RedFlush = createSketchCurveArrow(
    [[2948, 720], [2972, 905], [2992, 1106]],
    { stroke: RED, strokeWidth: 5.8, headSize: 18, seed: 340 }
  );
  const c3GreenLaunch = createSketchCurveArrow(
    [[2992, 1106], [3028, 725], [3056, 872], [3098, 575], [3148, 470]],
    { stroke: GREEN, strokeWidth: 7.2, headSize: 22, seed: 345 }
  );
  const c3HlCircle = createSketchCircle(3056, 872, 22, 18, { stroke: GREEN, strokeWidth: 3.2, seed: 346 });
  const c3Sparks = createSketchSparkles(3164, 456, { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 347 });

  // =========================================================================
  // BOARD 4 (cx = 3780, x: 3240..4320) — CONVERGENCE + GAMEPLAN + SPEECH (HERO COVER)
  // =========================================================================
  const b4UnderG = createSketchLine(3465, 298, 3735, 296, { stroke: GREEN, strokeWidth: 6.5, seed: 401 });
  const b4UnderR = createSketchLine(3768, 296, 4108, 298, { stroke: RED, strokeWidth: 6.5, seed: 402 });
  const b4Glass = createPerspectiveGlassSlab(3835, 535, 670, 42, { skew: 32, rim: 16, stroke: RED, seed: 405 });
  const b4Magnet = createTiltedMagnet(3565, 642, 36, -0.35, { stroke: RED, seed: 410 });
  const b4SupportBar = createHatchedBand(3440, 725, 740, 62, {
    stroke: GREEN,
    borderWidth: 4.0,
    hatchGap: 13,
    seed: 415,
  });

  // 3 paths 1, 2, 3 sweeping down through cracked glass floor off green Support together to circled targets!
  const conv1 = createSketchCurveArrow(
    [[3655, 422], [3775, 755], [3885, 645], [3990, 476]],
    { stroke: GREEN, strokeWidth: 5.5, headSize: 19, seed: 420 }
  );
  const conv2 = createSketchCurveArrow(
    [[3735, 422], [3815, 755], [3930, 625], [4040, 476]],
    { stroke: GREEN, strokeWidth: 5.5, headSize: 19, seed: 421 }
  );
  const conv3 = createSketchCurveArrow(
    [[3815, 422], [3855, 755], [3970, 610], [4090, 476]],
    { stroke: GREEN, strokeWidth: 5.8, headSize: 19, seed: 422 }
  );
  const b4TargetCircle = createSketchCircle(4048, 396, 168, 56, { stroke: GREEN, strokeWidth: 4.0, seed: 425 });
  const b4GameplanBox = createSketchRect(3695, 920, 535, 430, { stroke: INK, strokeWidth: 4.2, roughness: 1.15, seed: 430 });

  // =========================================================================
  // REGISTER WRITE-ON LAYERS (Pen actively draws each beat, cleanly exits in gaps)
  // =========================================================================
  stage
    // Board 1
    .addStrokeLayer({ id: "b1_ug", start: b0.start + 0.05, end: b0.start + 0.42, zIndex: 4, item: b1UnderG })
    .addStrokeLayer({ id: "b1_ur", start: b0.start + 0.45, end: b0.start + 0.82, zIndex: 4, item: b1UnderR })
    .addStrokeLayer({ id: "b1_glass", start: b0.start + 0.88, end: b0.start + 2.35, zIndex: 5, item: b1Glass })
    .addStrokeLayer({ id: "b1_ball_c", start: b0.start + 2.45, end: b0.start + 3.05, zIndex: 6, item: b1BallCircle })
    .addStrokeLayer({ id: "b1_ball_p", start: b0.start + 3.10, end: b0.end - 0.15, zIndex: 6, item: b1BallPointer })
    .addStrokeLayer({ id: "b1_bedrock", start: b1.start + 0.15, end: b1.end - 0.55, zIndex: 5, item: b1Bedrock })

    // Board 2
    .addStrokeLayer({ id: "b2_1hr", start: b2.start + 0.65, end: b2.start + 1.25, zIndex: 3, item: b2OneHrHigh })
    .addStrokeLayer({ id: "b2_candles", start: b2.start + 1.30, end: b2.start + 2.95, zIndex: 5, item: b2Candles })
    .addStrokeLayer({ id: "b2_glass", start: b2.start + 3.00, end: b2.end - 0.20, zIndex: 6, item: b2Glass })
    .addStrokeLayer({ id: "b3_magnet", start: b3.start + 0.20, end: b3.start + 1.35, zIndex: 7, item: b2Magnet })
    .addStrokeLayer({ id: "b3_support", start: b3.start + 1.40, end: b3.start + 2.50, zIndex: 6, item: b2SupportBar })
    .addStrokeLayer({ id: "b3_arr1", start: b3.start + 2.55, end: b3.start + 3.15, zIndex: 7, item: b2MagArr1 })
    .addStrokeLayer({ id: "b3_arr2", start: b3.start + 3.20, end: b3.start + 3.80, zIndex: 7, item: b2MagArr2 })
    .addStrokeLayer({ id: "b3_arr3", start: b3.start + 3.85, end: b3.end - 0.25, zIndex: 7, item: b2MagArr3 })

    // Board 3
    .addStrokeLayer({ id: "b3_div1", start: b4.start + 0.65, end: b4.start + 0.95, zIndex: 2, item: b3ColDiv1 })
    .addStrokeLayer({ id: "b3_div2", start: b4.start + 0.98, end: b4.start + 1.28, zIndex: 2, item: b3ColDiv2 })
    .addStrokeLayer({ id: "b3_l820", start: b4.start + 1.30, end: b4.start + 1.60, zIndex: 2, item: b3Line25820 })
    .addStrokeLayer({ id: "b3_l547", start: b4.start + 1.62, end: b4.start + 1.92, zIndex: 2, item: b3Line25547 })
    .addStrokeLayer({ id: "b3_sup", start: b4.start + 1.95, end: b4.start + 2.55, zIndex: 4, item: b3SupportBar })

    .addStrokeLayer({ id: "b3_e1", start: b4.start + 2.60, end: b4.start + 2.80, zIndex: 5, item: b3Entry1, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_ru", start: b4.start + 2.85, end: b4.start + 3.70, zIndex: 8, item: c1RedUp, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_tc", start: b4.start + 3.75, end: b4.end - 0.15, zIndex: 9, item: c1TrapCircle, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_rf", start: b5.start + 0.25, end: b5.start + 2.65, zIndex: 8, item: c1RedFlush, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_gr", start: b5.start + 3.65, end: b5.start + 5.05, zIndex: 10, item: c1GreenRally, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_sp", start: b5.start + 5.10, end: b5.end - 0.20, zIndex: 11, item: c1Sparks, alphaFn: dimCol1 })

    .addStrokeLayer({ id: "b3_e2", start: b6.start + 0.25, end: b6.start + 0.48, zIndex: 5, item: b3Entry2, alphaFn: dimCol2 })
    .addStrokeLayer({ id: "c2_rw", start: b6.start + 0.52, end: b6.start + 2.85, zIndex: 8, item: c2RedWhip, alphaFn: dimCol2 })
    .addStrokeLayer({ id: "c2_wc", start: b6.start + 2.95, end: b6.end - 0.45, zIndex: 9, item: c2WhipCircle, alphaFn: dimCol2 })
    .addStrokeLayer({ id: "c2_rp", start: b7.start + 0.25, end: b7.start + 1.35, zIndex: 8, item: c2RedPurge, alphaFn: dimCol2 })
    .addStrokeLayer({ id: "c2_gb", start: b7.start + 1.50, end: b7.start + 3.95, zIndex: 10, item: c2GreenBreak, alphaFn: dimCol2 })
    .addStrokeLayer({ id: "c2_sp", start: b7.start + 4.05, end: b7.end - 0.25, zIndex: 11, item: c2Sparks, alphaFn: dimCol2 })

    .addStrokeLayer({ id: "b3_e3", start: b8.start + 0.25, end: b8.start + 0.48, zIndex: 5, item: b3Entry3 })
    .addStrokeLayer({ id: "c3_rf", start: b8.start + 0.55, end: b8.end - 0.45, zIndex: 8, item: c3RedFlush })
    .addStrokeLayer({ id: "c3_gl", start: b9.start + 0.20, end: b9.start + 3.20, zIndex: 10, item: c3GreenLaunch })
    .addStrokeLayer({ id: "c3_hl", start: b9.start + 3.25, end: b9.start + 3.90, zIndex: 11, item: c3HlCircle })
    .addStrokeLayer({ id: "c3_sp", start: b9.start + 3.95, end: b9.start + 4.75, zIndex: 11, item: c3Sparks })

    // Board 4
    .addStrokeLayer({ id: "b4_ug", start: b10.start + 0.65, end: b10.start + 0.85, zIndex: 4, item: b4UnderG })
    .addStrokeLayer({ id: "b4_ur", start: b10.start + 0.87, end: b10.start + 1.08, zIndex: 4, item: b4UnderR })
    .addStrokeLayer({ id: "b4_gl", start: b10.start + 1.10, end: b10.start + 1.50, zIndex: 5, item: b4Glass })
    .addStrokeLayer({ id: "b4_mg", start: b10.start + 1.52, end: b10.start + 1.88, zIndex: 6, item: b4Magnet })
    .addStrokeLayer({ id: "b4_sb", start: b10.start + 1.90, end: b10.start + 2.38, zIndex: 5, item: b4SupportBar })
    .addStrokeLayer({ id: "b4_c1", start: b10.start + 2.42, end: b10.start + 2.95, zIndex: 8, item: conv1 })
    .addStrokeLayer({ id: "b4_c2", start: b10.start + 3.00, end: b10.start + 3.55, zIndex: 8, item: conv2 })
    .addStrokeLayer({ id: "b4_c3", start: b10.start + 3.60, end: b10.start + 4.15, zIndex: 8, item: conv3 })
    .addStrokeLayer({ id: "b4_tc", start: b10.start + 4.20, end: b10.end - 0.10, zIndex: 9, item: b4TargetCircle })
    .addStrokeLayer({ id: "b4_gb", start: b11.start - 0.05, end: b11.start + 0.80, zIndex: 9, item: b4GameplanBox });

  // =========================================================================
  // SEAMLESS 4-PANEL HORIZONTAL WHITEBOARD CAMERA PANS
  // =========================================================================
  const camKeyframes = [
    { t: 0, x: 540, y: 960, zoom: 1.0 },
    { t: b1.end, x: 540, y: 960, zoom: 1.0 },
    { t: b2.start + 0.62, x: 1620, y: 960, zoom: 1.0 },
    { t: b3.end, x: 1620, y: 960, zoom: 1.0 },
    { t: b4.start + 0.62, x: 2700, y: 960, zoom: 1.0 },
    { t: b9.end, x: 2700, y: 960, zoom: 1.0 },
    { t: b10.start + 0.62, x: 3780, y: 960, zoom: 1.0 },
    { t: timings.duration || 57.5, x: 3780, y: 960, zoom: 1.0 },
  ];

  // =========================================================================
  // PURE 2D STICKMAN CHOREOGRAPHY ACROSS ALL 4 PANELS
  // =========================================================================
  const stickKeyframes = [
    { t: 0, x: 245, y: 1465, scale: 1.18, pose: "thinking", expression: "thinking", thought: "?", speech: "" },
    { t: b1.end, x: 245, y: 1465, scale: 1.18, pose: "thinking", expression: "thinking", thought: "?", speech: "" },
    { t: b2.start + 0.62, x: 1265, y: 1515, scale: 1.04, pose: "pointing", expression: "panic", thought: "!", speech: "", pointTarget: { x: 1520, y: 740 } },
    { t: b3.start + 0.4, x: 1265, y: 1515, scale: 1.04, pose: "pointing", expression: "nervous", thought: "!", speech: "", pointTarget: { x: 1510, y: 950 } },
    { t: b4.start + 0.62, x: 2305, y: 1460, scale: 1.06, pose: "panic", expression: "panic", thought: "!", speech: "" },
    { t: b5.start + 3.6, x: 2305, y: 1460, scale: 1.06, pose: "celebrate", expression: "celebrate", thought: "", speech: "" },
    { t: b6.start + 0.4, x: 2305, y: 1460, scale: 1.06, pose: "nervous", expression: "nervous", thought: "!", speech: "" },
    { t: b7.start + 2.2, x: 2305, y: 1460, scale: 1.06, pose: "celebrate", expression: "celebrate", thought: "", speech: "" },
    { t: b8.start + 0.4, x: 2305, y: 1460, scale: 1.06, pose: "curious", expression: "curious", thought: "", speech: "", pointTarget: { x: 2975, y: 1120 } },
    { t: b9.start + 2.5, x: 2305, y: 1460, scale: 1.06, pose: "celebrate", expression: "celebrate", thought: "", speech: "" },
    { t: b10.start + 0.62, x: 3395, y: 1415, scale: 1.18, pose: "pointing", expression: "celebrate", thought: "", speech: "1, 2, or 3?", pointTarget: { x: 3695, y: 1125 } },
    { t: timings.duration || 57.5, x: 3395, y: 1415, scale: 1.18, pose: "pointing", expression: "celebrate", thought: "", speech: "1, 2, or 3?", pointTarget: { x: 3695, y: 1125 } },
  ];

  function drawText(ctx, text, x, y, opts = {}, alpha = 1) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = opts.color || INK;
    ctx.font = opts.font || '700 32px "Patrick Hand", sans-serif';
    ctx.textAlign = opts.align || "center";
    ctx.textBaseline = opts.baseline || "middle";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));

    // ---- BOARD 1 LABELS ----
    drawText(ctx, "NIFTY 50 • 17 DEC 2026", 540, 206, { font: '700 54px "Kalam", sans-serif' }, rev(b0.start, 0.28));
    drawText(ctx, "3 PATHS, 1 BIG TRAP.", 540, 276, { font: '700 52px "Kalam", sans-serif' }, rev(b0.start + 0.1, 0.28));

    const fBall = rev(b0.start + 2.45, 0.35);
    if (fBall > 0.02) {
      ctx.save();
      ctx.globalAlpha *= fBall;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(540, 540, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawText(ctx, "25,666", 690, 444, { font: '700 40px "Kalam", sans-serif' }, fBall);
    }

    drawText(ctx, "GLASS FLOOR: WEAK LOW 25,467", 540, 742, { font: '700 34px "Kalam", sans-serif', color: RED }, rev(b0.start + 1.0, 0.35));
    drawText(ctx, "STEEL BEDROCK: 25,347–25,467", 540, 1148, { font: '700 35px "Kalam", sans-serif', color: GREEN }, rev(b1.start + 0.25, 0.35));
    drawText(ctx, "15-MINUTE LIQUIDITY MAP", 540, 1212, { font: '700 28px "Patrick Hand", sans-serif', color: "#475569" }, rev(b1.start + 0.45, 0.35));

    // ---- BOARD 2 LABELS ----
    drawText(ctx, "PREVIOUS 1-HOUR HIGH (25,820)", 1620, 316, { font: '700 34px "Kalam", sans-serif', color: INK }, rev(b2.start + 0.55, 0.35));
    drawText(ctx, "WEAK LOW  25,467", 1620, 808, { font: '700 38px "Kalam", sans-serif', color: RED }, rev(b2.start + 2.95, 0.35));

    const fMag = rev(b3.start + 0.35, 0.35);
    drawText(ctx, "LIQUIDITY", 1765, 906, { font: '700 40px "Kalam", sans-serif', color: INK }, fMag);
    drawText(ctx, "MAGNET", 1765, 956, { font: '700 40px "Kalam", sans-serif', color: INK }, fMag);
    drawText(ctx, "$ $ $", 1568, 1068, { font: '700 42px "Kalam", sans-serif', color: RED }, rev(b3.start + 0.85, 0.35));
    drawText(ctx, "SL", 1528, 1114, { font: '700 30px "Kalam", sans-serif', color: INK }, rev(b3.start + 0.95, 0.35));
    drawText(ctx, "SL", 1612, 1112, { font: '700 30px "Kalam", sans-serif', color: INK }, rev(b3.start + 1.05, 0.35));
    drawText(ctx, "STRONG SUPPORT (25,347–25,467)", 1620, 1254, { font: '700 36px "Kalam", sans-serif', color: GREEN }, rev(b3.start + 1.45, 0.35));

    // ---- BOARD 3 LABELS ----
    const fB3 = rev(b4.start + 0.55, 0.35);
    if (fB3 > 0.01) {
      ctx.save();
      ctx.globalAlpha *= fB3;
      ctx.fillStyle = "rgba(239, 68, 68, 0.78)";
      ctx.beginPath();
      ctx.roundRect(2320, 212, 760, 68, 34);
      ctx.fill();
      ctx.restore();
      drawText(ctx, "3 SCENARIOS  →  1 DESTINATION", 2700, 248, { font: '700 42px "Kalam", sans-serif', color: INK }, fB3);
    }

    drawText(ctx, "1. BULL TRAP", 2345, 348, { font: '700 33px "Kalam", sans-serif', color: INK }, fB3);
    drawText(ctx, "2. 2-SIDED WHIP", 2700, 348, { font: '700 33px "Kalam", sans-serif', color: INK }, fB3);
    drawText(ctx, "3. CLEAN FLUSH", 3055, 348, { font: '700 33px "Kalam", sans-serif', color: INK }, fB3);

    // Clean white cutout plate inside green Support bar for crystal readability
    if (rev(b4.start + 2.0, 0.35) > 0.05) {
      ctx.save();
      ctx.globalAlpha *= rev(b4.start + 2.0, 0.35);
      ctx.fillStyle = "#FAFAF5";
      ctx.beginPath();
      ctx.roundRect(2415, 1122, 570, 44, 10);
      ctx.fill();
      ctx.restore();
      drawText(ctx, "STRONG SUPPORT (25,347–25,467)", 2700, 1144, { font: '700 31px "Kalam", sans-serif', color: INK }, rev(b4.start + 2.0, 0.35));
    }

    const a1 = dimCol1(t, forceComplete);
    drawText(ctx, "25,666", 2258, 692, { font: '700 25px "Kalam", sans-serif', color: INK }, rev(b4.start + 2.6, 0.3) * a1);
    drawText(ctx, "25,820 TRAP!", 2324, 495, { font: '700 24px "Patrick Hand", sans-serif', color: RED }, rev(b4.start + 3.5, 0.3) * a1);
    drawText(ctx, "25,711", 2404, 760, { font: '700 22px "Patrick Hand", sans-serif', color: RED }, rev(b5.start + 1.2, 0.3) * a1);
    drawText(ctx, "26,048", 2442, 434, { font: '700 30px "Kalam", sans-serif', color: GREEN }, rev(b5.start + 4.8, 0.3) * a1);

    const a2 = dimCol2(t, forceComplete);
    drawText(ctx, "25,666", 2592, 692, { font: '700 25px "Kalam", sans-serif', color: INK }, rev(b6.start + 0.25, 0.3) * a2);
    drawText(ctx, "TRAP BOTH!", 2668, 495, { font: '700 24px "Patrick Hand", sans-serif', color: RED }, rev(b6.start + 2.8, 0.3) * a2);
    drawText(ctx, "Retest 25,820", 2802, 648, { font: '700 22px "Patrick Hand", sans-serif', color: GREEN }, rev(b7.start + 2.6, 0.3) * a2);
    drawText(ctx, "26,150+", 2796, 434, { font: '700 30px "Kalam", sans-serif', color: GREEN }, rev(b7.start + 3.6, 0.3) * a2);

    drawText(ctx, "25,666", 2946, 692, { font: '700 25px "Kalam", sans-serif', color: INK }, rev(b8.start + 0.25, 0.3));
    drawText(ctx, "15m HL", 3128, 912, { font: '700 23px "Patrick Hand", sans-serif', color: GREEN }, rev(b9.start + 1.8, 0.3));
    drawText(ctx, "25,547", 3128, 940, { font: '700 23px "Patrick Hand", sans-serif', color: GREEN }, rev(b9.start + 1.8, 0.3));
    drawText(ctx, "26,150+", 3128, 434, { font: '700 30px "Kalam", sans-serif', color: GREEN }, rev(b9.start + 3.1, 0.3));

    // ---- BOARD 4 LABELS (HERO COVER) ----
    drawText(ctx, "NIFTY 50 • 17 DEC 2026", 3780, 198, { font: '700 54px "Kalam", sans-serif' }, rev(b10.start + 0.5, 0.35));
    drawText(ctx, "3 PATHS, 1 BIG TRAP.", 3780, 266, { font: '700 50px "Kalam", sans-serif' }, rev(b10.start + 0.55, 0.35));

    drawText(ctx, "GLASS FLOOR:", 3482, 540, { font: '700 24px "Kalam", sans-serif', color: INK, align: "right" }, rev(b10.start + 1.05, 0.3));
    drawText(ctx, "WEAK LOW 25,467", 3482, 570, { font: '700 24px "Kalam", sans-serif', color: RED, align: "right" }, rev(b10.start + 1.05, 0.3));
    drawText(ctx, "LIQUIDITY", 3482, 636, { font: '700 24px "Kalam", sans-serif', color: INK, align: "right" }, rev(b10.start + 1.45, 0.3));
    drawText(ctx, "MAGNET", 3482, 664, { font: '700 24px "Kalam", sans-serif', color: INK, align: "right" }, rev(b10.start + 1.45, 0.3));
    drawText(ctx, "STRONG SUPPORT (25,347–25,467)", 3440, 824, { font: '700 30px "Kalam", sans-serif', color: GREEN, align: "left" }, rev(b10.start + 1.95, 0.3));

    drawText(ctx, "1", 3655, 386, { font: '700 36px "Kalam", sans-serif' }, rev(b10.start + 2.35, 0.25));
    drawText(ctx, "2", 3735, 386, { font: '700 36px "Kalam", sans-serif' }, rev(b10.start + 2.95, 0.25));
    drawText(ctx, "3", 3815, 386, { font: '700 36px "Kalam", sans-serif' }, rev(b10.start + 3.55, 0.25));

    const fTarg = rev(b10.start + 4.0, 0.35);
    drawText(ctx, "Targets:", 4048, 376, { font: '700 30px "Kalam", sans-serif', color: INK }, fTarg);
    drawText(ctx, "26,048 → 26,150+", 4048, 416, { font: '700 30px "Kalam", sans-serif', color: GREEN }, fTarg);

    const fGp = rev(b11.start - 0.1, 0.3);
    drawText(ctx, "17 DEC GAMEPLAN:", 3728, 976, { font: '700 35px "Kalam", sans-serif', color: INK, align: "left" }, fGp);
    drawText(ctx, "✕", 3750, 1064, { font: '700 40px "Kalam", sans-serif', color: RED }, rev(b11.start + 0.25, 0.25));
    drawText(ctx, "Avoid middle", 3798, 1052, { font: '700 31px "Kalam", sans-serif', color: INK, align: "left" }, rev(b11.start + 0.25, 0.25));
    drawText(ctx, "(25,547 – 25,820)", 3798, 1090, { font: '700 27px "Patrick Hand", sans-serif', color: "#475569", align: "left" }, rev(b11.start + 0.25, 0.25));

    drawText(ctx, "✓", 3750, 1174, { font: '700 40px "Kalam", sans-serif', color: GREEN }, rev(b11.start + 0.55, 0.25));
    drawText(ctx, "Watch 15m Shift", 3798, 1162, { font: '700 31px "Kalam", sans-serif', color: INK, align: "left" }, rev(b11.start + 0.55, 0.25));
    drawText(ctx, "in 25,347 – 25,467", 3798, 1200, { font: '700 27px "Patrick Hand", sans-serif', color: GREEN, align: "left" }, rev(b11.start + 0.55, 0.25));

    drawText(ctx, "◯", 3750, 1284, { font: '700 36px "Kalam", sans-serif', color: GREEN }, rev(b11.start + 0.85, 0.25));
    drawText(ctx, "Targets:", 3798, 1272, { font: '700 31px "Kalam", sans-serif', color: INK, align: "left" }, rev(b11.start + 0.85, 0.25));
    drawText(ctx, "26,048 → 26,150+", 3798, 1310, { font: '700 29px "Kalam", sans-serif', color: GREEN, align: "left" }, rev(b11.start + 0.85, 0.25));
  }

  return {
    getCamera: (t) => WhiteboardStage.sampleCamera(camKeyframes, t),
    getStickman: (t) => interpStickman(stickKeyframes, t),
    renderBoardExtras,
    getCoverCamera: () => ({ x: 3780, y: 960, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 3395,
      y: 1415,
      scale: 1.18,
      pose: "pointing",
      expression: "celebrate",
      speech: "1, 2, or 3?",
      pointTarget: { x: 3695, y: 1125 },
    }),
  };
}
