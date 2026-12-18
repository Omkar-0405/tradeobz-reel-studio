function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / Math.max(0.0001, b - a)));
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
      const moveStart = b.t - 0.42;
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
        pointTarget: u > 0.5 ? b.pointTarget : a.pointTarget,
      };
    }
  }
  return last;
}

export function createScene({ timings, stage, primitives, WhiteboardStage }) {
  const {
    createHighlighterSwipe,
    createHatchedBand,
    createSketchRect,
    createSketchLine,
    createCandlestickSeries,
    createSketchCurveArrow,
    createSketchSparkles,
  } = primitives;

  const beats = timings.beats || [];
  const beatAt = (idx) => beats[idx] || { start: idx * 8, end: idx * 8 + 8, speechEnd: idx * 8 + 7 };

  const b0 = beatAt(0); // Title + coiled runner hook
  const b1 = beatAt(1); // Box + rising support line
  const b2 = beatAt(2); // 26,150 resistance ceiling
  const b3 = beatAt(3); // Bulls breakout & plot twist setup
  const b4 = beatAt(4); // Scenario 1 adrenaline near 26,150
  const b5 = beatAt(5); // Scenario 1 dip to 25,979
  const b6 = beatAt(6); // Scenario 1 kiss support line for fuel
  const b7 = beatAt(7); // Scenario 1 vertical surge 26,300+
  const b8 = beatAt(8); // Scenario 2 drop to 25,758
  const b9 = beatAt(9); // Scenario 2 panic & liquidity sweep
  const b10 = beatAt(10); // Scenario 2 spring & 25,934 retest
  const b11 = beatAt(11); // Scenario 2 blast 26,350+
  const b12 = beatAt(12); // Dual path recap & complete board zoom-out

  // --- Pre-baked Seeded Rough.js Sketch Primitives ---
  const hiSwipe = createHighlighterSwipe(170, 326, 740, 62, { color: "#F4C152", alpha: 0.62, seed: 101 });

  const leadCandles = createCandlestickSeries(
    [
      { x: 76, highY: 1185, openY: 1245, closeY: 1205, lowY: 1280, bull: true },
      { x: 102, highY: 1130, openY: 1205, closeY: 1152, lowY: 1225, bull: true },
      { x: 128, highY: 1045, openY: 1155, closeY: 1085, lowY: 1180, bull: true },
      { x: 154, highY: 1020, openY: 1085, closeY: 1110, lowY: 1138, bull: false },
      { x: 180, highY: 945, openY: 1098, closeY: 970, lowY: 1115, bull: true },
    ],
    { bodyWidth: 16, seed: 201 }
  );

  const boxRect = createSketchRect(195, 785, 470, 232, {
    strokeWidth: 3.4,
    roughness: 1.15,
    seed: 220,
  });

  const boxCandles = createCandlestickSeries(
    [
      { x: 226, highY: 850, openY: 975, closeY: 882, lowY: 1012, bull: true },
      { x: 262, highY: 810, openY: 885, closeY: 830, lowY: 912, bull: true },
      { x: 298, highY: 820, openY: 835, closeY: 878, lowY: 910, bull: false },
      { x: 334, highY: 855, openY: 882, closeY: 925, lowY: 965, bull: true },
      { x: 370, highY: 902, openY: 925, closeY: 958, lowY: 992, bull: false },
      { x: 406, highY: 885, openY: 952, closeY: 912, lowY: 980, bull: true },
      { x: 442, highY: 825, openY: 912, closeY: 856, lowY: 938, bull: true },
      { x: 478, highY: 792, openY: 856, closeY: 824, lowY: 888, bull: true },
      { x: 514, highY: 765, openY: 824, closeY: 842, lowY: 876, bull: false },
      { x: 550, highY: 825, openY: 845, closeY: 892, lowY: 930, bull: true },
      { x: 586, highY: 860, openY: 890, closeY: 926, lowY: 960, bull: false },
    ],
    { bodyWidth: 16, seed: 250 }
  );

  const boxPeakSparks = createSketchSparkles(514, 758, {
    innerRadius: 12,
    outerRadius: 24,
    angles: [-2.25, -1.57, -0.88],
    seed: 290,
  });

  const risingSupport = createSketchLine(72, 1345, 795, 926, {
    strokeWidth: 3.6,
    roughness: 1.0,
    seed: 310,
  });

  const resistanceBand = createHatchedBand(68, 666, 944, 34, {
    hatchGap: 15,
    borderWidth: 4.2,
    seed: 340,
  });

  // Scenario 1: Blue dip to 25,979 -> bounce off support -> Green breakout to 26,300+
  const s1BlueDip = createSketchCurveArrow(
    [
      [588, 916],
      [608, 1008],
      [632, 1022],
      [666, 915],
      [702, 790],
      [720, 704],
    ],
    { stroke: "#2B6CB0", strokeWidth: 7.0, headSize: 22, seed: 410 }
  );

  const s1Pointer = createSketchCurveArrow(
    [
      [632, 558],
      [682, 575],
      [714, 608],
    ],
    { stroke: "#2B6CB0", strokeWidth: 3.2, headSize: 13, roughness: 0.5, seed: 425 }
  );

  const s1DipTick = createSketchLine(556, 996, 616, 1018, {
    stroke: "#2B6CB0",
    strokeWidth: 3.0,
    roughness: 0.5,
    seed: 430,
  });

  const s1GreenBreakout = createSketchCurveArrow(
    [
      [722, 666],
      [738, 595],
      [756, 514],
    ],
    { stroke: "#1D9A6C", strokeWidth: 10.0, headSize: 28, roughness: 0.55, seed: 440 }
  );

  const s1MomentumDash = createSketchCurveArrow(
    [
      [755, 652],
      [776, 566],
    ],
    { stroke: "#1A1A1A", strokeWidth: 3.2, headSize: 13, dash: [9, 8], roughness: 0.4, seed: 445 }
  );

  const s1Sparks = createSketchSparkles(825, 434, {
    innerRadius: 15,
    outerRadius: 30,
    angles: [-2.1, -1.45, -0.78],
    seed: 450,
  });

  // Scenario 2: Red liquidity sweep to 25,758 -> spring up & 25,934 Retest -> Green 26,350+
  const s2RedDrop = createSketchCurveArrow(
    [
      [588, 922],
      [626, 1085],
      [656, 1255],
      [682, 1295],
    ],
    { stroke: "#C93B3B", strokeWidth: 7.0, arrowHead: false, roughness: 0.65, seed: 510 }
  );

  const s2RedSpring = createSketchCurveArrow(
    [
      [682, 1295],
      [708, 1185],
      [738, 1022],
      [768, 1052],
      [796, 1088],
      [836, 912],
      [876, 704],
    ],
    { stroke: "#C93B3B", strokeWidth: 7.0, headSize: 22, roughness: 0.6, seed: 525 }
  );

  const s2Pointer = createSketchCurveArrow(
    [
      [902, 815],
      [874, 782],
      [866, 752],
    ],
    { stroke: "#C93B3B", strokeWidth: 3.2, headSize: 13, roughness: 0.5, seed: 540 }
  );

  const s2GreenBreakout = createSketchCurveArrow(
    [
      [878, 666],
      [902, 582],
      [926, 490],
    ],
    { stroke: "#1D9A6C", strokeWidth: 10.0, headSize: 28, roughness: 0.55, seed: 550 }
  );

  const s2MomentumDash = createSketchCurveArrow(
    [
      [914, 650],
      [940, 560],
    ],
    { stroke: "#1A1A1A", strokeWidth: 3.2, headSize: 13, dash: [9, 8], roughness: 0.4, seed: 555 }
  );

  const s2Sparks = createSketchSparkles(990, 410, {
    innerRadius: 15,
    outerRadius: 30,
    angles: [-2.1, -1.45, -0.78],
    seed: 560,
  });

  // --- Register Deterministic Sequential Write-On Layers ---
  stage
    .addStrokeLayer({ id: "hi_swipe", start: b0.start + 0.15, end: b0.start + 1.35, zIndex: 2, item: hiSwipe })
    .addStrokeLayer({ id: "lead_candles", start: b0.start + 1.4, end: b0.end - 0.2, zIndex: 5, item: leadCandles })
    .addStrokeLayer({ id: "box_rect", start: b1.start + 0.1, end: b1.start + 2.0, zIndex: 6, item: boxRect })
    .addStrokeLayer({ id: "box_candles", start: b1.start + 1.5, end: b1.start + 4.4, zIndex: 7, item: boxCandles })
    .addStrokeLayer({ id: "box_sparks", start: b1.start + 4.1, end: b1.start + 4.8, zIndex: 8, item: boxPeakSparks })
    .addStrokeLayer({ id: "support_line", start: b1.start + 4.4, end: b1.end - 0.15, zIndex: 6, item: risingSupport })
    .addStrokeLayer({ id: "resistance_bar", start: b2.start + 0.2, end: b2.end - 0.6, zIndex: 9, item: resistanceBand })
    // Scenario 1
    .addStrokeLayer({ id: "s1_blue_dip", start: b4.start + 0.6, end: b6.end - 0.5, zIndex: 12, item: s1BlueDip })
    .addStrokeLayer({ id: "s1_dip_tick", start: b5.start + 1.2, end: b5.start + 2.1, zIndex: 13, item: s1DipTick })
    .addStrokeLayer({ id: "s1_green_arrow", start: b7.start + 0.4, end: b7.start + 3.4, zIndex: 14, item: s1GreenBreakout })
    .addStrokeLayer({ id: "s1_dash", start: b7.start + 3.2, end: b7.start + 4.2, zIndex: 14, item: s1MomentumDash })
    .addStrokeLayer({ id: "s1_pointer", start: b7.start + 4.0, end: b7.start + 4.9, zIndex: 14, item: s1Pointer })
    .addStrokeLayer({ id: "s1_sparks", start: b7.start + 4.8, end: b7.end - 0.3, zIndex: 15, item: s1Sparks })
    // Scenario 2
    .addStrokeLayer({ id: "s2_red_drop", start: b8.start + 0.5, end: b9.start + 2.4, zIndex: 12, item: s2RedDrop })
    .addStrokeLayer({ id: "s2_red_spring", start: b10.start + 0.4, end: b10.end - 0.3, zIndex: 13, item: s2RedSpring })
    .addStrokeLayer({ id: "s2_green_arrow", start: b11.start + 0.3, end: b11.start + 2.8, zIndex: 14, item: s2GreenBreakout })
    .addStrokeLayer({ id: "s2_dash", start: b11.start + 2.6, end: b11.start + 3.6, zIndex: 14, item: s2MomentumDash })
    .addStrokeLayer({ id: "s2_pointer", start: b11.start + 3.4, end: b11.start + 4.3, zIndex: 14, item: s2Pointer })
    .addStrokeLayer({ id: "s2_sparks", start: b11.start + 4.2, end: b11.end - 0.3, zIndex: 15, item: s2Sparks });

  // --- Smooth Vector Pan & Zoom Keyframes ---
  const camKeyframes = [
    { t: 0, x: 540, y: 960, zoom: 1.0 },
    { t: b1.start, x: 465, y: 985, zoom: 1.15 },
    { t: b2.start + 1.0, x: 490, y: 910, zoom: 1.10 },
    { t: b3.start + 0.5, x: 540, y: 900, zoom: 1.02 },
    { t: b4.start + 0.5, x: 595, y: 955, zoom: 1.28 },
    { t: b5.start + 1.2, x: 615, y: 965, zoom: 1.32 },
    { t: b6.start + 1.0, x: 625, y: 950, zoom: 1.30 },
    { t: b7.start + 1.5, x: 660, y: 780, zoom: 1.22 },
    { t: b8.start + 1.2, x: 645, y: 1090, zoom: 1.30 },
    { t: b9.start + 1.5, x: 675, y: 1150, zoom: 1.32 },
    { t: b10.start + 2.2, x: 720, y: 1010, zoom: 1.28 },
    { t: b11.start + 1.4, x: 725, y: 895, zoom: 1.18 },
    { t: b12.start + 1.5, x: 540, y: 960, zoom: 1.0 },
    { t: timings.duration || 116, x: 540, y: 960, zoom: 1.0 },
  ];

  // --- Choreographed Stickman States (Guaranteed open whitespace, zero overlap with lines/text/captions) ---
  const stickKeyframes = [
    { t: 0, x: 290, y: 1515, scale: 1.22, pose: "thinking", expression: "thinking", thought: "?" },
    { t: b1.start + 0.5, x: 280, y: 1455, scale: 1.04, pose: "pointing", expression: "curious", thought: "", pointTarget: { x: 430, y: 890 } },
    { t: b2.start + 0.6, x: 295, y: 1465, scale: 1.05, pose: "pointing", expression: "curious", thought: "!", pointTarget: { x: 480, y: 685 } },
    { t: b3.start + 0.5, x: 290, y: 1485, scale: 1.16, pose: "thinking", expression: "thinking", thought: "?" },
    { t: b4.start + 0.5, x: 465, y: 1365, scale: 0.86, pose: "curious", expression: "curious", thought: "", pointTarget: { x: 620, y: 890 } },
    { t: b5.start + 0.6, x: 465, y: 1375, scale: 0.85, pose: "nervous", expression: "nervous", thought: "" },
    { t: b6.start + 0.6, x: 465, y: 1365, scale: 0.86, pose: "smug", expression: "smug", thought: "" },
    { t: b7.start + 1.0, x: 895, y: 995, scale: 0.88, pose: "celebrate", expression: "celebrate", thought: "" },
    { t: b8.start + 0.8, x: 425, y: 1415, scale: 0.86, pose: "panic", expression: "panic", thought: "!" },
    { t: b9.start + 0.8, x: 435, y: 1455, scale: 0.86, pose: "panic", expression: "panic", thought: "!" },
    { t: b10.start + 1.5, x: 470, y: 1405, scale: 0.85, pose: "smug", expression: "smug", thought: "" },
    { t: b11.start + 1.0, x: 485, y: 1350, scale: 0.88, pose: "celebrate", expression: "celebrate", thought: "" },
    { t: b12.start + 1.2, x: 290, y: 1515, scale: 1.22, pose: "celebrate", expression: "celebrate", thought: "" },
    { t: b12.start + 6.5, x: 290, y: 1515, scale: 1.22, pose: "thinking", expression: "smug", thought: "?" },
  ];

  function drawLabel(ctx, text, x, y, opts, fadeT) {
    if (fadeT <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= fadeT;
    ctx.fillStyle = opts.color || "#1A1A1A";
    ctx.font = opts.font || '700 32px "Patrick Hand", sans-serif';
    ctx.textAlign = opts.align || "center";
    ctx.textBaseline = opts.baseline || "middle";
    if (opts.rotate) {
      ctx.translate(x, y);
      ctx.rotate(opts.rotate);
      ctx.fillText(text, 0, 0);
    } else {
      ctx.fillText(text, x, y);
    }
    ctx.restore();
  }

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.45) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));

    // Top marker headline & subhead (clear headroom above 26,300+ & 26,350+)
    drawLabel(
      ctx,
      "NIFTY 50 • 16 DEC",
      540,
      268,
      { font: '700 72px "Kalam", sans-serif' },
      rev(b0.start, 0.35)
    );
    drawLabel(
      ctx,
      "TRAP OR BREAKOUT?",
      540,
      362,
      { font: '700 52px "Kalam", sans-serif' },
      rev(b0.start + 0.3, 0.45)
    );

    // 25,900 Zone + Consolidation Box labels
    const fBox = rev(b1.start + 0.4, 0.5);
    drawLabel(ctx, "25,900", 122, 886, { font: '700 36px "Kalam", sans-serif' }, fBox);
    drawLabel(ctx, "Zone", 122, 926, { font: '400 32px "Patrick Hand", sans-serif' }, fBox);

    const fBoxFoot = rev(b1.start + 1.4, 0.45);
    drawLabel(ctx, "CONSOLIDATION", 385, 1054, { font: '700 30px "Patrick Hand", sans-serif' }, fBoxFoot);
    drawLabel(ctx, "BOX", 385, 1088, { font: '700 30px "Patrick Hand", sans-serif' }, fBoxFoot);

    // Rising Support Line label rotated cleanly underneath
    drawLabel(
      ctx,
      "Rising Support Line",
      388,
      1198,
      { font: '700 32px "Patrick Hand", sans-serif', rotate: -0.52 },
      rev(b1.start + 4.8, 0.45)
    );

    // 26,150 RESISTANCE label
    drawLabel(
      ctx,
      "26,150  RESISTANCE",
      74,
      642,
      { font: '700 38px "Kalam", sans-serif', align: "left" },
      rev(b2.start + 0.35, 0.45)
    );

    // Scenario 1 labels (tucked cleanly above bottom edge of Consolidation Box)
    drawLabel(
      ctx,
      "25,979",
      518,
      972,
      { font: '700 28px "Kalam", sans-serif', color: "#2B6CB0" },
      rev(b5.start + 1.0, 0.4)
    );
    drawLabel(
      ctx,
      "Dip",
      518,
      998,
      { font: '700 25px "Patrick Hand", sans-serif', color: "#2B6CB0" },
      rev(b5.start + 1.15, 0.4)
    );

    const fS1Call = rev(b7.start + 3.4, 0.45);
    drawLabel(
      ctx,
      "Scenario 1:",
      548,
      516,
      { font: '700 31px "Patrick Hand", sans-serif', color: "#2B6CB0" },
      fS1Call
    );
    drawLabel(
      ctx,
      "Dip & Breakout",
      548,
      550,
      { font: '700 31px "Patrick Hand", sans-serif', color: "#2B6CB0" },
      fS1Call
    );

    drawLabel(
      ctx,
      "26,300+",
      768,
      454,
      { font: '700 40px "Kalam", sans-serif', color: "#1A1A1A" },
      rev(b7.start + 2.2, 0.4)
    );

    // Scenario 2 labels
    const f25758 = rev(b8.start + 3.0, 0.5);
    drawLabel(
      ctx,
      "25,758",
      682,
      1342,
      { font: '700 38px "Kalam", sans-serif', color: "#1A1A1A" },
      f25758
    );
    drawLabel(
      ctx,
      "(Liquidity Sweep)",
      682,
      1384,
      { font: '700 30px "Patrick Hand", sans-serif', color: "#1A1A1A" },
      f25758
    );

    const f25934 = rev(b10.start + 3.2, 0.45);
    drawLabel(
      ctx,
      "25,934",
      834,
      1136,
      { font: '700 34px "Kalam", sans-serif', color: "#1A1A1A" },
      f25934
    );
    drawLabel(
      ctx,
      "Retest",
      834,
      1172,
      { font: '700 30px "Patrick Hand", sans-serif', color: "#1A1A1A" },
      f25934
    );

    const fS2Call = rev(b11.start + 2.8, 0.45);
    drawLabel(
      ctx,
      "Scenario 2:",
      952,
      826,
      { font: '700 29px "Patrick Hand", sans-serif', color: "#C93B3B" },
      fS2Call
    );
    drawLabel(
      ctx,
      "Liquidity",
      952,
      858,
      { font: '700 29px "Patrick Hand", sans-serif', color: "#C93B3B" },
      fS2Call
    );
    drawLabel(
      ctx,
      "Sweep",
      952,
      890,
      { font: '700 29px "Patrick Hand", sans-serif', color: "#C93B3B" },
      fS2Call
    );

    drawLabel(
      ctx,
      "26,350+",
      938,
      432,
      { font: '700 40px "Kalam", sans-serif', color: "#1A1A1A" },
      rev(b11.start + 2.1, 0.4)
    );
  }

  return {
    getCamera: (t) => WhiteboardStage.sampleCamera(camKeyframes, t),
    getStickman: (t) => interpStickman(stickKeyframes, t),
    renderBoardExtras,
    getCoverCamera: () => ({ x: 540, y: 960, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 290,
      y: 1515,
      scale: 1.24,
      pose: "thinking",
      expression: "thinking",
      thought: "?",
    }),
  };
}
