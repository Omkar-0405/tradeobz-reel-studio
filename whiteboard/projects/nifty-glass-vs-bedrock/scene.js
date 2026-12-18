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
  const beatAt = (i) => beats[i] || { start: i * 5.8, end: i * 5.8 + 5.8 };

  const b0 = beatAt(0); // 0.00-3.94: NIFTY crossroads 25,666.70
  const b1 = beatAt(1); // 3.94-9.82: Tempting cushion 25,628-25,467 is cracked glass
  const b2 = beatAt(2); // 9.82-15.63: Failed 1H high (Weak Low) + 25,547 stop magnet
  const b3 = beatAt(3); // 15.63-22.16: Deeper Steel Bedrock 25,467-25,347.85 (Dec 17 battle)
  const b4 = beatAt(4); // 22.16-26.00: Three paths, one destination on Dec 17 open
  const b5 = beatAt(5); // 26.00-32.06: Path 1 Fakeout Bounce up 25,820 -> drop 25,628
  const b6 = beatAt(6); // 32.06-39.01: Path 1 fake 25,711 -> flush 25,400 -> 26,048
  const b7 = beatAt(7); // 39.01-45.81: Path 2 Direct Flush shatters 25,628 & 25,547 -> 25,400
  const b8 = beatAt(8); // 45.81-52.33: Path 2 absorb -> reclaim & retest 25,820 -> 26,150+
  const b9 = beatAt(9); // 52.33-60.38: Path 3 Choppy Maze sweeps 25,547 & whipsaws 25,600-25,850
  const b10 = beatAt(10); // 60.38-67.68: Path 3 final flush 25,400 -> breakout 26,048 & 26,150+
  const b11 = beatAt(11); // 67.68-72.21: Moral: middle zone 25,550-25,820 punishes impatience
  const b12 = beatAt(12); // 72.21-78.83: All 3 paths lead to 25,467-25,347 bedrock

  // =========================================================================
  // BOARD 1 (cx = 540, x: 0..1080) — A GLASS FLOOR ABOVE STEEL BEDROCK
  // =========================================================================
  const b1UnderG = createSketchLine(160, 306, 512, 304, { stroke: GREEN, strokeWidth: 6.5, seed: 101 });
  const b1UnderR = createSketchLine(542, 304, 920, 306, { stroke: RED, strokeWidth: 6.5, seed: 102 });
  const b1Glass = createPerspectiveGlassSlab(540, 560, 740, 86, { skew: 54, rim: 18, stroke: RED, seed: 105 });
  const b1BallCircle = createSketchCircle(540, 535, 26, 26, { stroke: INK, strokeWidth: 4.5, seed: 108 });
  const b1BallPointer = createSketchLine(562, 506, 622, 456, { stroke: INK, strokeWidth: 3.4, seed: 109 });
  const b1Bedrock = createPerspectiveBedrockSlab(540, 960, 740, 86, { skew: 54, rim: 48, stroke: GREEN, hatchGap: 14, seed: 112 });

  // =========================================================================
  // BOARD 2 (cx = 1620, x: 1080..2160) — WEAK LOW PROOF + MAGNET + STEEL BEDROCK
  // =========================================================================
  const b2OneHrHigh = createSketchLine(1210, 336, 2030, 336, { stroke: INK, strokeWidth: 3.0, dash: [14, 12], seed: 201 });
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
  const b2PriceToY = (p) => 672 - ((p - 25467) / (25820 - 25467)) * (672 - 336);
  const b2Candles = createSketchCandlesticks(1265, b2PriceToY, 48, b2CandlesList, { bodyWidth: 24, seed: 210 });
  const b2Glass = createPerspectiveGlassSlab(1620, 672, 760, 42, { skew: 32, rim: 16, stroke: RED, seed: 220 });
  const b2Magnet = createTiltedMagnet(1505, 926, 66, -0.34, { stroke: RED, seed: 230 });
  const b2MagArr1 = createSketchCurveArrow(
    [[1462, 1004], [1438, 1062], [1422, 1122]],
    { stroke: RED, strokeWidth: 4.5, headSize: 16, seed: 235 }
  );
  const b2MagArr2 = createSketchCurveArrow(
    [[1490, 1006], [1482, 1062], [1472, 1122]],
    { stroke: RED, strokeWidth: 4.2, headSize: 15, seed: 236 }
  );
  const b2MagArr3 = createSketchCurveArrow(
    [[1624, 976], [1682, 1036], [1710, 1122]],
    { stroke: RED, strokeWidth: 4.5, headSize: 16, seed: 237 }
  );
  const b2Bedrock = createPerspectiveBedrockSlab(1620, 1136, 770, 56, { skew: 34, rim: 36, stroke: GREEN, hatchGap: 14, seed: 245 });

  // =========================================================================
  // BOARD 3 (cx = 2700, x: 2160..3240) — THREE PATHS, ONE DESTINATION
  // =========================================================================
  const b3ColDiv1 = createSketchLine(2520, 342, 2520, 1106, { stroke: INK, strokeWidth: 2.6, dash: [12, 12], seed: 301 });
  const b3ColDiv2 = createSketchLine(2880, 342, 2880, 1106, { stroke: INK, strokeWidth: 2.6, dash: [12, 12], seed: 302 });
  const b3Line25820 = createSketchLine(2215, 575, 3185, 575, { stroke: INK, strokeWidth: 2.2, dash: [10, 12], seed: 305 });
  const b3Line25547 = createSketchLine(2215, 875, 3185, 875, { stroke: RED, strokeWidth: 2.2, dash: [9, 11], seed: 306 });
  const b3SupportBar = createHatchedBand(2215, 1110, 970, 68, {
    stroke: GREEN,
    borderWidth: 4.0,
    hatchGap: 14,
    seed: 310,
  });

  // Entry baselines for 25,666 open across columns (y=720)
  const b3Entry1 = createSketchLine(2228, 720, 2292, 720, { stroke: RED, strokeWidth: 4.2, seed: 311 });
  const b3Entry2 = createSketchLine(2562, 720, 2624, 720, { stroke: RED, strokeWidth: 4.2, seed: 312 });
  const b3Entry3 = createSketchLine(2902, 720, 2954, 720, { stroke: RED, strokeWidth: 4.2, seed: 313 });

  const dimCol1 = (t, force) => (force || t < b7.start ? 1 : 0.56);
  const dimCol2 = (t, force) => (force || t < b9.start ? 1 : 0.56);

  // Col 1: Path 1 — The Fakeout Bounce
  const c1RedUp = createSketchCurveArrow(
    [[2260, 720], [2290, 595], [2316, 536], [2335, 620]],
    { stroke: RED, strokeWidth: 5.5, headSize: 16, seed: 320 }
  );
  const c1TrapCircle = createSketchCircle(2316, 536, 32, 22, { stroke: RED, strokeWidth: 3.2, seed: 321 });
  const c1RedDrop = createSketchCurveArrow(
    [[2335, 620], [2348, 775]],
    { stroke: RED, strokeWidth: 5.2, headSize: 14, seed: 322 }
  );
  const c1RedBounceFlush = createSketchCurveArrow(
    [[2348, 775], [2370, 745], [2404, 1106]],
    { stroke: RED, strokeWidth: 5.5, headSize: 18, seed: 323 }
  );
  const c1GreenRally = createSketchCurveArrow(
    [[2404, 1106], [2438, 800], [2472, 480]],
    { stroke: GREEN, strokeWidth: 7.0, headSize: 22, seed: 325 }
  );
  const c1Sparks = createSketchSparkles(2488, 466, { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 326 });

  // Col 2: Path 2 — The Direct Flush
  const c2RedDrop = createSketchCurveArrow(
    [[2598, 720], [2624, 905], [2652, 1106]],
    { stroke: RED, strokeWidth: 5.8, headSize: 18, seed: 330 }
  );
  const c2GreenRebound = createSketchCurveArrow(
    [[2652, 1106], [2722, 558], [2756, 610], [2824, 472]],
    { stroke: GREEN, strokeWidth: 7.0, headSize: 22, seed: 335 }
  );
  const c2RetestCircle = createSketchCircle(2756, 610, 22, 16, { stroke: GREEN, strokeWidth: 3.0, seed: 336 });
  const c2Sparks = createSketchSparkles(2842, 458, { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 337 });

  // Col 3: Path 3 — The Choppy Maze
  const c3RedDip = createSketchCurveArrow(
    [[2932, 720], [2950, 902], [2982, 765]],
    { stroke: RED, strokeWidth: 5.2, headSize: 15, seed: 340 }
  );
  const c3MazeBox = createSketchRect(2972, 560, 146, 224, {
    stroke: "#475569",
    strokeWidth: 2.4,
    dash: [8, 8],
    roughness: 0.9,
    seed: 341,
  });
  const c3RedZigzag = createSketchCurveArrow(
    [[2982, 765], [3002, 582], [3022, 770], [3042, 582], [3064, 770], [3086, 592]],
    { stroke: RED, strokeWidth: 5.0, headSize: 15, seed: 342 }
  );
  const c3RedFinalFlush = createSketchCurveArrow(
    [[3086, 592], [3098, 770], [3068, 1106]],
    { stroke: RED, strokeWidth: 5.8, headSize: 18, seed: 343 }
  );
  const c3GreenBreakout = createSketchCurveArrow(
    [[3068, 1106], [3122, 705], [3166, 472]],
    { stroke: GREEN, strokeWidth: 7.2, headSize: 22, seed: 345 }
  );
  const c3Sparks = createSketchSparkles(3180, 458, { stroke: GREEN, innerRadius: 9, outerRadius: 20, seed: 346 });

  // =========================================================================
  // BOARD 4 (cx = 3780, x: 3240..4320) — MORAL OF THE CHART (HERO COVER)
  // =========================================================================
  const b4UnderG = createSketchLine(3455, 300, 3755, 298, { stroke: GREEN, strokeWidth: 6.5, seed: 401 });
  const b4UnderR = createSketchLine(3782, 298, 4105, 300, { stroke: RED, strokeWidth: 6.5, seed: 402 });
  const b4Glass = createPerspectiveGlassSlab(3835, 535, 650, 42, { skew: 32, rim: 16, stroke: RED, seed: 405 });
  const b4Magnet = createTiltedMagnet(3560, 642, 34, -0.35, { stroke: RED, seed: 410 });
  const b4BedrockBar = createHatchedBand(3445, 725, 730, 58, {
    stroke: GREEN,
    borderWidth: 4.0,
    hatchGap: 13,
    seed: 415,
  });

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
  const b4TargetCircle = createSketchCircle(4042, 396, 166, 56, { stroke: GREEN, strokeWidth: 4.0, seed: 425 });
  const b4MoralBox = createSketchRect(3685, 920, 515, 430, { stroke: INK, strokeWidth: 4.2, roughness: 1.15, seed: 430 });

  // =========================================================================
  // REGISTER PROGRESSIVE WRITE-ON LAYERS (Pen exits cleanly after each draw)
  // =========================================================================
  stage
    // Board 1 (0 -> 9.82s)
    .addStrokeLayer({ id: "b1_ug", start: b0.start + 0.05, end: b0.start + 0.40, zIndex: 4, item: b1UnderG })
    .addStrokeLayer({ id: "b1_ur", start: b0.start + 0.42, end: b0.start + 0.78, zIndex: 4, item: b1UnderR })
    .addStrokeLayer({ id: "b1_ball_c", start: b0.start + 0.85, end: b0.start + 1.55, zIndex: 6, item: b1BallCircle })
    .addStrokeLayer({ id: "b1_ball_p", start: b0.start + 1.60, end: b0.start + 2.25, zIndex: 6, item: b1BallPointer })
    .addStrokeLayer({ id: "b1_glass", start: b1.start + 0.15, end: b1.start + 2.15, zIndex: 5, item: b1Glass })
    .addStrokeLayer({ id: "b1_bedrock", start: b1.start + 2.25, end: b1.end - 0.80, zIndex: 5, item: b1Bedrock })

    // Board 2 (9.82 -> 22.16s)
    .addStrokeLayer({ id: "b2_1hr", start: b2.start + 0.65, end: b2.start + 1.15, zIndex: 3, item: b2OneHrHigh })
    .addStrokeLayer({ id: "b2_candles", start: b2.start + 1.20, end: b2.start + 2.85, zIndex: 5, item: b2Candles })
    .addStrokeLayer({ id: "b2_glass", start: b2.start + 2.90, end: b2.start + 3.85, zIndex: 6, item: b2Glass })
    .addStrokeLayer({ id: "b2_magnet", start: b2.start + 3.90, end: b2.end - 0.25, zIndex: 7, item: b2Magnet })
    .addStrokeLayer({ id: "b2_bedrock", start: b3.start + 0.15, end: b3.start + 1.75, zIndex: 6, item: b2Bedrock })
    .addStrokeLayer({ id: "b2_arr1", start: b3.start + 1.80, end: b3.start + 2.40, zIndex: 7, item: b2MagArr1 })
    .addStrokeLayer({ id: "b2_arr2", start: b3.start + 2.45, end: b3.start + 3.05, zIndex: 7, item: b2MagArr2 })
    .addStrokeLayer({ id: "b2_arr3", start: b3.start + 3.10, end: b3.start + 3.80, zIndex: 7, item: b2MagArr3 })

    // Board 3 (22.16 -> 67.68s)
    .addStrokeLayer({ id: "b3_div1", start: b4.start + 0.65, end: b4.start + 0.95, zIndex: 2, item: b3ColDiv1 })
    .addStrokeLayer({ id: "b3_div2", start: b4.start + 0.98, end: b4.start + 1.28, zIndex: 2, item: b3ColDiv2 })
    .addStrokeLayer({ id: "b3_l820", start: b4.start + 1.32, end: b4.start + 1.65, zIndex: 2, item: b3Line25820 })
    .addStrokeLayer({ id: "b3_l547", start: b4.start + 1.68, end: b4.start + 2.00, zIndex: 2, item: b3Line25547 })
    .addStrokeLayer({ id: "b3_sup", start: b4.start + 2.05, end: b4.end - 0.35, zIndex: 4, item: b3SupportBar })

    // Col 1 (26.00 -> 39.01s)
    .addStrokeLayer({ id: "b3_e1", start: b5.start + 0.15, end: b5.start + 0.40, zIndex: 5, item: b3Entry1, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_ru", start: b5.start + 0.45, end: b5.start + 2.25, zIndex: 8, item: c1RedUp, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_tc", start: b5.start + 2.30, end: b5.start + 3.15, zIndex: 9, item: c1TrapCircle, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_rd", start: b5.start + 3.25, end: b5.end - 0.35, zIndex: 8, item: c1RedDrop, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_rbf", start: b6.start + 0.15, end: b6.start + 2.95, zIndex: 8, item: c1RedBounceFlush, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_gr", start: b6.start + 3.05, end: b6.start + 5.10, zIndex: 10, item: c1GreenRally, alphaFn: dimCol1 })
    .addStrokeLayer({ id: "c1_sp", start: b6.start + 5.15, end: b6.end - 0.40, zIndex: 11, item: c1Sparks, alphaFn: dimCol1 })

    // Col 2 (39.01 -> 52.33s)
    .addStrokeLayer({ id: "b3_e2", start: b7.start + 0.15, end: b7.start + 0.40, zIndex: 5, item: b3Entry2, alphaFn: dimCol2 })
    .addStrokeLayer({ id: "c2_rd", start: b7.start + 0.45, end: b7.end - 0.65, zIndex: 8, item: c2RedDrop, alphaFn: dimCol2 })
    .addStrokeLayer({ id: "c2_gb", start: b8.start + 0.15, end: b8.start + 3.55, zIndex: 10, item: c2GreenRebound, alphaFn: dimCol2 })
    .addStrokeLayer({ id: "c2_rc", start: b8.start + 3.60, end: b8.start + 4.30, zIndex: 11, item: c2RetestCircle, alphaFn: dimCol2 })
    .addStrokeLayer({ id: "c2_sp", start: b8.start + 4.35, end: b8.end - 0.40, zIndex: 11, item: c2Sparks, alphaFn: dimCol2 })

    // Col 3 (52.33 -> 67.68s)
    .addStrokeLayer({ id: "b3_e3", start: b9.start + 0.15, end: b9.start + 0.40, zIndex: 5, item: b3Entry3 })
    .addStrokeLayer({ id: "c3_rd", start: b9.start + 0.45, end: b9.start + 1.55, zIndex: 8, item: c3RedDip })
    .addStrokeLayer({ id: "c3_mb", start: b9.start + 1.60, end: b9.start + 2.75, zIndex: 4, item: c3MazeBox })
    .addStrokeLayer({ id: "c3_zz", start: b9.start + 2.80, end: b9.end - 0.55, zIndex: 8, item: c3RedZigzag })
    .addStrokeLayer({ id: "c3_ff", start: b10.start + 0.15, end: b10.start + 1.75, zIndex: 8, item: c3RedFinalFlush })
    .addStrokeLayer({ id: "c3_gb", start: b10.start + 1.85, end: b10.start + 4.45, zIndex: 10, item: c3GreenBreakout })
    .addStrokeLayer({ id: "c3_sp", start: b10.start + 4.50, end: b10.end - 0.45, zIndex: 11, item: c3Sparks })

    // Board 4 (67.68 -> 78.83s)
    .addStrokeLayer({ id: "b4_ug", start: b11.start + 0.65, end: b11.start + 0.88, zIndex: 4, item: b4UnderG })
    .addStrokeLayer({ id: "b4_ur", start: b11.start + 0.90, end: b11.start + 1.14, zIndex: 4, item: b4UnderR })
    .addStrokeLayer({ id: "b4_gl", start: b11.start + 1.18, end: b11.start + 1.78, zIndex: 5, item: b4Glass })
    .addStrokeLayer({ id: "b4_mg", start: b11.start + 1.82, end: b11.start + 2.30, zIndex: 6, item: b4Magnet })
    .addStrokeLayer({ id: "b4_sb", start: b11.start + 2.34, end: b11.start + 3.05, zIndex: 5, item: b4BedrockBar })
    .addStrokeLayer({ id: "b4_mb", start: b11.start + 3.10, end: b11.end - 0.15, zIndex: 9, item: b4MoralBox })
    .addStrokeLayer({ id: "b4_c1", start: b12.start + 0.15, end: b12.start + 0.90, zIndex: 8, item: conv1 })
    .addStrokeLayer({ id: "b4_c2", start: b12.start + 0.95, end: b12.start + 1.70, zIndex: 8, item: conv2 })
    .addStrokeLayer({ id: "b4_c3", start: b12.start + 1.75, end: b12.start + 2.50, zIndex: 8, item: conv3 })
    .addStrokeLayer({ id: "b4_tc", start: b12.start + 2.55, end: b12.start + 3.45, zIndex: 9, item: b4TargetCircle });

  // =========================================================================
  // SEAMLESS 4-PANEL HORIZONTAL WHITEBOARD CAMERA PANS
  // =========================================================================
  const camKeyframes = [
    { t: 0, x: 540, y: 960, zoom: 1.0 },
    { t: b1.end, x: 540, y: 960, zoom: 1.0 },
    { t: b2.start + 0.62, x: 1620, y: 960, zoom: 1.0 },
    { t: b3.end, x: 1620, y: 960, zoom: 1.0 },
    { t: b4.start + 0.62, x: 2700, y: 960, zoom: 1.0 },
    { t: b10.end, x: 2700, y: 960, zoom: 1.0 },
    { t: b11.start + 0.62, x: 3780, y: 960, zoom: 1.0 },
    { t: timings.duration || 78.83, x: 3780, y: 960, zoom: 1.0 },
  ];

  // =========================================================================
  // PURE 2D STICKMAN CHOREOGRAPHY ACROSS ALL 4 PANELS
  // =========================================================================
  const stickKeyframes = [
    { t: 0, x: 235, y: 1465, scale: 1.15, pose: "thinking", expression: "thinking", thought: "?", speech: "" },
    { t: b1.end, x: 235, y: 1465, scale: 1.15, pose: "thinking", expression: "thinking", thought: "?", speech: "" },
    { t: b2.start + 0.62, x: 1255, y: 1515, scale: 1.02, pose: "pointing", expression: "panic", thought: "!", speech: "", pointTarget: { x: 1520, y: 740 } },
    { t: b3.start + 0.35, x: 1255, y: 1515, scale: 1.02, pose: "pointing", expression: "curious", thought: "", speech: "", pointTarget: { x: 1545, y: 1165 } },
    { t: b4.start + 0.62, x: 2295, y: 1465, scale: 1.05, pose: "curious", expression: "curious", thought: "?", speech: "", pointTarget: { x: 2680, y: 720 } },
    { t: b5.start + 1.2, x: 2295, y: 1465, scale: 1.05, pose: "panic", expression: "panic", thought: "!", speech: "" },
    { t: b6.start + 3.2, x: 2295, y: 1465, scale: 1.05, pose: "celebrate", expression: "celebrate", thought: "", speech: "" },
    { t: b7.start + 0.4, x: 2295, y: 1465, scale: 1.05, pose: "nervous", expression: "nervous", thought: "!", speech: "" },
    { t: b8.start + 1.5, x: 2295, y: 1465, scale: 1.05, pose: "celebrate", expression: "celebrate", thought: "", speech: "" },
    { t: b9.start + 0.6, x: 2295, y: 1465, scale: 1.05, pose: "nervous", expression: "nervous", thought: "!", speech: "" },
    { t: b10.start + 2.2, x: 2295, y: 1465, scale: 1.05, pose: "celebrate", expression: "celebrate", thought: "", speech: "" },
    { t: b11.start + 0.62, x: 3395, y: 1415, scale: 1.16, pose: "pointing", expression: "celebrate", thought: "", speech: "1, 2, or 3?", pointTarget: { x: 3685, y: 1125 } },
    { t: timings.duration || 78.83, x: 3395, y: 1415, scale: 1.16, pose: "pointing", expression: "celebrate", thought: "", speech: "1, 2, or 3?", pointTarget: { x: 3685, y: 1125 } },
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
    drawText(ctx, "NIFTY 50 • 17 DEC 2026", 540, 200, { font: '700 50px "Kalam", sans-serif' }, rev(b0.start, 0.25));
    drawText(ctx, "GLASS FLOOR ABOVE STEEL BEDROCK", 540, 268, { font: '700 41px "Kalam", sans-serif' }, rev(b0.start + 0.08, 0.28));

    const fBall = rev(b0.start + 0.85, 0.35);
    if (fBall > 0.02) {
      ctx.save();
      ctx.globalAlpha *= fBall;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(540, 535, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawText(ctx, "25,666.70", 726, 434, { font: '700 38px "Kalam", sans-serif' }, fBall);
      drawText(ctx, "CROSSROADS", 726, 474, { font: '700 24px "Patrick Hand", sans-serif', color: "#64748B" }, fBall);
    }

    drawText(ctx, "CRACKED GLASS: 25,628 – 25,467", 540, 728, { font: '700 34px "Kalam", sans-serif', color: RED }, rev(b1.start + 0.3, 0.35));
    drawText(ctx, "Tempting bounce zone—zero strength behind it", 540, 774, { font: '700 26px "Patrick Hand", sans-serif', color: "#475569" }, rev(b1.start + 0.8, 0.35));

    drawText(ctx, "STEEL BEDROCK: 25,467 – 25,347.85", 540, 1142, { font: '700 34px "Kalam", sans-serif', color: GREEN }, rev(b1.start + 2.3, 0.35));
    drawText(ctx, "Unchallenged Strong Low • True Demand", 540, 1194, { font: '700 27px "Patrick Hand", sans-serif', color: "#475569" }, rev(b1.start + 2.6, 0.35));

    // ---- BOARD 2 LABELS ----
    drawText(ctx, "PREVIOUS 1-HOUR HIGH (25,820)", 1620, 298, { font: '700 34px "Kalam", sans-serif', color: INK }, rev(b2.start + 0.55, 0.35));
    drawText(ctx, "FAILED TO BREAK 1H!", 1865, 388, { font: '700 24px "Kalam", sans-serif', color: RED }, rev(b2.start + 1.8, 0.35));
    drawText(ctx, "WEAK LOW: 25,628 – 25,467", 1620, 782, { font: '700 35px "Kalam", sans-serif', color: RED }, rev(b2.start + 2.95, 0.35));

    const fMag = rev(b2.start + 3.9, 0.35);
    drawText(ctx, "RETAIL STOPS", 1775, 882, { font: '700 36px "Kalam", sans-serif', color: INK }, fMag);
    drawText(ctx, "MAGNET (25,547)", 1775, 932, { font: '700 33px "Kalam", sans-serif', color: RED }, fMag);
    drawText(ctx, "$ $ $", 1568, 1044, { font: '700 40px "Kalam", sans-serif', color: RED }, fMag);
    drawText(ctx, "SL", 1525, 1094, { font: '700 28px "Kalam", sans-serif', color: INK }, fMag);
    drawText(ctx, "SL", 1612, 1092, { font: '700 28px "Kalam", sans-serif', color: INK }, fMag);

    drawText(ctx, "STEEL BEDROCK: 25,467 – 25,347.85", 1620, 1278, { font: '700 34px "Kalam", sans-serif', color: GREEN }, rev(b3.start + 0.3, 0.35));
    drawText(ctx, "Big Money Anchored • Dec 17th Battle Starts Here", 1620, 1328, { font: '700 26px "Patrick Hand", sans-serif', color: "#334155" }, rev(b3.start + 0.8, 0.35));

    // ---- BOARD 3 LABELS ----
    const fB3 = rev(b4.start + 0.55, 0.35);
    if (fB3 > 0.01) {
      ctx.save();
      ctx.globalAlpha *= fB3;
      ctx.fillStyle = "rgba(239, 68, 68, 0.78)";
      ctx.beginPath();
      ctx.roundRect(2310, 204, 780, 66, 33);
      ctx.fill();
      ctx.restore();
      drawText(ctx, "3 PATHS  →  1 DESTINATION", 2700, 239, { font: '700 42px "Kalam", sans-serif', color: INK }, fB3);
      drawText(ctx, "17 DEC 2026 • SHAKE OUT WEAK HANDS FIRST", 2700, 294, { font: '700 24px "Patrick Hand", sans-serif', color: "#475569" }, fB3);
    }

    drawText(ctx, "1. FAKEOUT BOUNCE", 2345, 348, { font: '700 29px "Kalam", sans-serif', color: INK }, fB3);
    drawText(ctx, "2. DIRECT FLUSH", 2700, 348, { font: '700 29px "Kalam", sans-serif', color: INK }, fB3);
    drawText(ctx, "3. CHOPPY MAZE", 3055, 348, { font: '700 29px "Kalam", sans-serif', color: INK }, fB3);

    if (rev(b4.start + 2.0, 0.35) > 0.05) {
      ctx.save();
      ctx.globalAlpha *= rev(b4.start + 2.0, 0.35);
      ctx.fillStyle = "#FAFAF5";
      ctx.beginPath();
      ctx.roundRect(2365, 1122, 670, 44, 10);
      ctx.fill();
      ctx.restore();
      drawText(ctx, "STEEL BEDROCK • STRONG SUPPORT (25,467–25,347)", 2700, 1144, { font: '700 27px "Kalam", sans-serif', color: INK }, rev(b4.start + 2.0, 0.35));
    }

    // Col 1 text
    const a1 = dimCol1(t, forceComplete);
    drawText(ctx, "25,666", 2258, 692, { font: '700 24px "Kalam", sans-serif', color: INK }, rev(b5.start + 0.15, 0.3) * a1);
    drawText(ctx, "25,820 TRAP!", 2324, 492, { font: '700 23px "Patrick Hand", sans-serif', color: RED }, rev(b5.start + 1.8, 0.3) * a1);
    drawText(ctx, "25,628", 2274, 798, { font: '700 21px "Patrick Hand", sans-serif', color: RED }, rev(b5.start + 3.4, 0.3) * a1);
    drawText(ctx, "25,711", 2406, 748, { font: '700 22px "Patrick Hand", sans-serif', color: RED }, rev(b6.start + 0.4, 0.3) * a1);
    drawText(ctx, "25,400", 2448, 1078, { font: '700 21px "Patrick Hand", sans-serif', color: GREEN }, rev(b6.start + 2.4, 0.3) * a1);
    drawText(ctx, "26,048", 2442, 434, { font: '700 30px "Kalam", sans-serif', color: GREEN }, rev(b6.start + 4.4, 0.3) * a1);

    // Col 2 text
    const a2 = dimCol2(t, forceComplete);
    drawText(ctx, "25,666", 2592, 692, { font: '700 24px "Kalam", sans-serif', color: INK }, rev(b7.start + 0.15, 0.3) * a2);
    drawText(ctx, "Shatters", 2576, 912, { font: '700 20px "Patrick Hand", sans-serif', color: RED }, rev(b7.start + 1.8, 0.3) * a2);
    drawText(ctx, "25,547", 2576, 938, { font: '700 20px "Patrick Hand", sans-serif', color: RED }, rev(b7.start + 1.8, 0.3) * a2);
    drawText(ctx, "Retest 25,820", 2792, 654, { font: '700 22px "Patrick Hand", sans-serif', color: GREEN }, rev(b8.start + 2.6, 0.3) * a2);
    drawText(ctx, "26,150+", 2796, 434, { font: '700 30px "Kalam", sans-serif', color: GREEN }, rev(b8.start + 3.5, 0.3) * a2);

    // Col 3 text
    drawText(ctx, "25,666", 2926, 692, { font: '700 23px "Kalam", sans-serif', color: INK }, rev(b9.start + 0.15, 0.3));
    drawText(ctx, "25,600–25,850 MAZE", 3045, 536, { font: '700 21px "Patrick Hand", sans-serif', color: RED }, rev(b9.start + 1.8, 0.3));
    drawText(ctx, "26,048+", 3164, 676, { font: '700 23px "Patrick Hand", sans-serif', color: GREEN }, rev(b10.start + 3.0, 0.3));
    drawText(ctx, "26,150+", 3154, 434, { font: '700 30px "Kalam", sans-serif', color: GREEN }, rev(b10.start + 3.9, 0.3));

    // ---- BOARD 4 LABELS (MORAL OF THE CHART & HERO COVER) ----
    drawText(ctx, "NIFTY 50 • 17 DEC 2026", 3780, 198, { font: '700 50px "Kalam", sans-serif' }, rev(b11.start + 0.5, 0.35));
    drawText(ctx, "THE MORAL OF THE CHART", 3780, 266, { font: '700 46px "Kalam", sans-serif' }, rev(b11.start + 0.55, 0.35));

    drawText(ctx, "GLASS FLOOR:", 3495, 538, { font: '700 23px "Kalam", sans-serif', color: INK, align: "right" }, rev(b11.start + 1.15, 0.3));
    drawText(ctx, "25,628 – 25,467", 3495, 568, { font: '700 23px "Kalam", sans-serif', color: RED, align: "right" }, rev(b11.start + 1.15, 0.3));
    drawText(ctx, "25,547 STOPS", 3495, 636, { font: '700 22px "Kalam", sans-serif', color: INK, align: "right" }, rev(b11.start + 1.8, 0.3));
    drawText(ctx, "MAGNET", 3495, 664, { font: '700 22px "Kalam", sans-serif', color: RED, align: "right" }, rev(b11.start + 1.8, 0.3));
    drawText(ctx, "STEEL BEDROCK: 25,467 – 25,347.85", 3445, 818, { font: '700 29px "Kalam", sans-serif', color: GREEN, align: "left" }, rev(b11.start + 2.35, 0.3));

    drawText(ctx, "1", 3655, 386, { font: '700 36px "Kalam", sans-serif' }, rev(b12.start + 0.15, 0.25));
    drawText(ctx, "2", 3735, 386, { font: '700 36px "Kalam", sans-serif' }, rev(b12.start + 0.90, 0.25));
    drawText(ctx, "3", 3815, 386, { font: '700 36px "Kalam", sans-serif' }, rev(b12.start + 1.65, 0.25));

    const fTarg = rev(b12.start + 2.45, 0.35);
    drawText(ctx, "Targets:", 4042, 376, { font: '700 30px "Kalam", sans-serif', color: INK }, fTarg);
    drawText(ctx, "26,048 → 26,150+", 4042, 416, { font: '700 29px "Kalam", sans-serif', color: GREEN }, fTarg);

    const fBox = rev(b11.start + 3.05, 0.35);
    drawText(ctx, "MORAL OF THE CHART:", 3716, 974, { font: '700 33px "Kalam", sans-serif', color: INK, align: "left" }, fBox);
    drawText(ctx, "✕", 3738, 1062, { font: '700 38px "Kalam", sans-serif', color: RED }, rev(b11.start + 3.2, 0.25));
    drawText(ctx, "Avoid Middle Zone", 3782, 1050, { font: '700 30px "Kalam", sans-serif', color: INK, align: "left" }, rev(b11.start + 3.2, 0.25));
    drawText(ctx, "(25,550–25,820) traps impatience", 3782, 1088, { font: '700 24px "Patrick Hand", sans-serif', color: "#475569", align: "left" }, rev(b11.start + 3.2, 0.25));

    drawText(ctx, "✓", 3738, 1172, { font: '700 38px "Kalam", sans-serif', color: GREEN }, rev(b12.start + 0.4, 0.25));
    drawText(ctx, "Let Liquidity Hunt First", 3782, 1160, { font: '700 30px "Kalam", sans-serif', color: INK, align: "left" }, rev(b12.start + 0.4, 0.25));
    drawText(ctx, "Bedrock: 25,467 – 25,347.85", 3782, 1198, { font: '700 25px "Patrick Hand", sans-serif', color: GREEN, align: "left" }, rev(b12.start + 0.4, 0.25));

    drawText(ctx, "◯", 3738, 1282, { font: '700 34px "Kalam", sans-serif', color: GREEN }, rev(b12.start + 1.8, 0.25));
    drawText(ctx, "Ride the Real Move", 3782, 1270, { font: '700 30px "Kalam", sans-serif', color: INK, align: "left" }, rev(b12.start + 1.8, 0.25));
    drawText(ctx, "Targets: 26,048 → 26,150+", 3782, 1308, { font: '700 27px "Kalam", sans-serif', color: GREEN, align: "left" }, rev(b12.start + 1.8, 0.25));
  }

  return {
    getCamera: (t) => WhiteboardStage.sampleCamera(camKeyframes, t),
    getStickman: (t) => interpStickman(stickKeyframes, t),
    renderBoardExtras,
    getCoverCamera: () => ({ x: 3780, y: 960, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 3395,
      y: 1415,
      scale: 1.16,
      pose: "pointing",
      expression: "celebrate",
      speech: "1, 2, or 3?",
      pointTarget: { x: 3685, y: 1125 },
    }),
  };
}
