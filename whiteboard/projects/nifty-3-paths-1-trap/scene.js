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
      const moveStart = b.t - 0.34;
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
    createSketchLine,
    createSketchRect,
    createSketchCircle,
    createHighlighterSwipe,
    createSketchCurveArrow,
    createSketchSparkles,
    createGlassFloor,
    createSteelBedrock,
    createMagnet,
  } = primitives;

  const INK = "#1A1A1A";
  const GREEN = "#16A34A";
  const RED = "#EF4444";

  const beats = timings.beats || [];
  const beatAt = (idx) => beats[idx] || { start: idx * 5, end: idx * 5 + 5, speechEnd: idx * 5 + 4.8 };

  const b0 = beatAt(0); // Hook: 25,666 on cracked glass vs steel bedrock
  const b1 = beatAt(1); // Hook: Dec 16, 3 paths, 1 target
  const b2 = beatAt(2); // Setup: 25,628 failed previous 1-hr high -> Weak Low
  const b3 = beatAt(3); // Setup: 25,547 SL magnet
  const b4 = beatAt(4); // Setup: Bedrock 25,467-25,347 Strong Support
  const b5 = beatAt(5); // Path 1: Fakeout Bounce -> 26,048
  const b6 = beatAt(6); // Path 2: Direct Flush -> 26,150
  const b7 = beatAt(7); // Path 3: Choppy Maze -> 26,150+
  const b8 = beatAt(8); // CTA: Overview & skip messy middle
  const b9 = beatAt(9); // CTA: Comment 1, 2, or 3!

  const dimS1 = (t, force) => (force || t >= b8.start || t < b6.start ? 1 : 0.24);
  const dimS2 = (t, force) => (force || t >= b8.start || t < b7.start ? 1 : 0.24);
  const dimS3 = (t, force) => (force || t >= b8.start ? 1 : 0.96);

  // --- Title Accent Underlines ---
  const titleGreenUnderline = createSketchLine(225, 294, 468, 292, {
    stroke: GREEN,
    strokeWidth: 6.5,
    seed: 101,
  });
  const titleRedUnderline = createSketchLine(510, 292, 860, 294, {
    stroke: RED,
    strokeWidth: 6.5,
    seed: 102,
  });

  // --- Shared Reference Price Axis & Levels ---
  const priceAxis = createSketchLine(176, 442, 176, 1212, {
    stroke: INK,
    strokeWidth: 3.4,
    seed: 110,
  });
  const line26150 = createSketchLine(176, 472, 1008, 472, {
    stroke: GREEN,
    strokeWidth: 2.3,
    dash: [10, 10],
    seed: 112,
  });
  const line26048 = createSketchLine(176, 552, 1008, 552, {
    stroke: GREEN,
    strokeWidth: 2.0,
    dash: [8, 12],
    seed: 114,
  });
  const line25820 = createSketchLine(176, 682, 1008, 682, {
    stroke: INK,
    strokeWidth: 2.2,
    dash: [9, 10],
    seed: 116,
  });
  const line25547 = createSketchLine(176, 956, 1008, 956, {
    stroke: RED,
    strokeWidth: 2.4,
    dash: [7, 8],
    seed: 118,
  });

  // 25,666 Decision Dot Highlight (symmetric circular badge halo — never an ellipse)
  const dot25666Circle = createSketchCircle(244, 816, 17, 17, {
    stroke: INK,
    strokeWidth: 3.0,
    seed: 122,
  });

  // Steel Bedrock (Strong Support 25,467 - 25,347)
  const realZoneHighlight = createHighlighterSwipe(184, 1078, 818, 92, {
    color: GREEN,
    alpha: 0.14,
    seed: 130,
  });
  const steelBedrockSlab = createSteelBedrock(178, 1048, 830, 148, {
    stroke: GREEN,
    borderWidth: 4.2,
    hatchGap: 18,
    seed: 132,
  });
  const strongSupportUnderline = createSketchLine(192, 1188, 378, 1188, {
    stroke: GREEN,
    strokeWidth: 4.0,
    seed: 152,
  });

  // Cracked Glass Floor (Weak Low 25,628 - 25,467) + Liquidity Magnet
  const glassFloorSlab = createGlassFloor(178, 868, 830, 168, {
    stroke: RED,
    strokeWidth: 3.6,
    seed: 142,
  });
  const weakLowHighlight = createHighlighterSwipe(352, 892, 134, 34, {
    color: RED,
    alpha: 0.14,
    seed: 143,
  });
  const weakLowUnderline = createSketchLine(192, 938, 384, 938, {
    stroke: RED,
    strokeWidth: 3.4,
    seed: 144,
  });
  const weakLiquidityCircle = createSketchCircle(238, 996, 42, 20, {
    stroke: RED,
    strokeWidth: 3.0,
    seed: 145,
  });
  const liquidityMagnet = createMagnet(348, 988, 22, {
    stroke: RED,
    seed: 148,
  });
  const magnetToBedrockArrow = createSketchCurveArrow(
    [
      [388, 1012],
      [422, 1046],
      [438, 1108],
    ],
    { stroke: GREEN, strokeWidth: 4.6, headSize: 14, roughness: 0.5, seed: 150 }
  );

  // --- Scenario 1 (x = 415..545): Fakeout Bounce ---
  const s1RedPath = createSketchCurveArrow(
    [
      [415, 816],
      [436, 725],
      [456, 682],
      [476, 765],
      [488, 745],
      [498, 956],
      [510, 1118],
    ],
    { stroke: RED, strokeWidth: 6.0, headSize: 19, roughness: 0.55, seed: 210 }
  );
  const s1TrapCircle = createSketchCircle(456, 680, 30, 20, {
    stroke: RED,
    strokeWidth: 3.0,
    seed: 214,
  });
  const s1GreenArrow = createSketchCurveArrow(
    [
      [510, 1118],
      [524, 875],
      [534, 695],
      [542, 552],
    ],
    { stroke: GREEN, strokeWidth: 7.4, headSize: 23, roughness: 0.45, seed: 220 }
  );
  const s1Sparks = createSketchSparkles(566, 540, {
    stroke: GREEN,
    innerRadius: 10,
    outerRadius: 22,
    angles: [-1.1, -0.55, -0.05],
    seed: 224,
  });

  // --- Scenario 2 (x = 592..748): Direct Flush ---
  const s2RedPath = createSketchCurveArrow(
    [
      [594, 816],
      [610, 956],
      [628, 1118],
    ],
    { stroke: RED, strokeWidth: 6.0, headSize: 19, roughness: 0.5, seed: 310 }
  );
  const s2GreenArrow = createSketchCurveArrow(
    [
      [628, 1118],
      [650, 922],
      [664, 868],
      [678, 906],
      [698, 650],
      [714, 682],
      [730, 565],
      [746, 472],
    ],
    { stroke: GREEN, strokeWidth: 7.4, headSize: 23, roughness: 0.48, seed: 320 }
  );
  const s2RetestCircle = createSketchCircle(714, 682, 22, 17, {
    stroke: GREEN,
    strokeWidth: 3.2,
    seed: 324,
  });
  const s2Sparks = createSketchSparkles(770, 460, {
    stroke: GREEN,
    innerRadius: 10,
    outerRadius: 22,
    angles: [-1.1, -0.55, -0.05],
    seed: 328,
  });

  // --- Scenario 3 (x = 790..980): Choppy Maze ---
  const slHuntRect = createSketchRect(790, 652, 198, 250, {
    stroke: RED,
    strokeWidth: 2.8,
    roughness: 1.0,
    seed: 405,
  });
  const s3RedChop = createSketchCurveArrow(
    [
      [800, 816],
      [818, 958],
      [838, 662],
      [860, 886],
      [880, 664],
      [900, 958],
      [918, 1118],
    ],
    { stroke: RED, strokeWidth: 5.8, headSize: 19, roughness: 0.45, seed: 410 }
  );
  const s3GreenBreakout = createSketchCurveArrow(
    [
      [918, 1118],
      [938, 825],
      [954, 600],
      [968, 472],
    ],
    { stroke: GREEN, strokeWidth: 7.6, headSize: 23, roughness: 0.45, seed: 420 }
  );
  const s3Sparks = createSketchSparkles(990, 460, {
    stroke: GREEN,
    innerRadius: 10,
    outerRadius: 22,
    angles: [-1.1, -0.55, -0.05],
    seed: 424,
  });

  // --- Scene 6 Overview & Summary Box ---
  const summaryBox = createSketchRect(344, 1244, 646, 282, {
    stroke: INK,
    strokeWidth: 3.4,
    roughness: 1.15,
    seed: 510,
  });
  const summaryGreenCircle = createSketchCircle(726, 1472, 174, 31, {
    stroke: GREEN,
    strokeWidth: 3.4,
    seed: 520,
  });

  // --- Register Timed Write-On Stroke Layers synced word-for-word to 59.8s voice ---
  stage
    // Beat 1: Hook ("At 25,666, Nifty stands on cracked glass—while real steel bedrock sits just beneath.")
    .addStrokeLayer({ id: "title_u1", start: b0.start + 0.05, end: b0.start + 0.40, zIndex: 2, item: titleGreenUnderline })
    .addStrokeLayer({ id: "title_u2", start: b0.start + 0.42, end: b0.start + 0.78, zIndex: 2, item: titleRedUnderline })
    .addStrokeLayer({ id: "axis", start: b0.start + 0.82, end: b0.start + 1.38, zIndex: 3, item: priceAxis })
    .addStrokeLayer({ id: "dot_25666", start: b0.start + 1.40, end: b0.start + 1.88, zIndex: 4, item: dot25666Circle })
    .addStrokeLayer({ id: "glass_floor", start: b0.start + 1.92, end: b0.start + 3.55, zIndex: 4, item: glassFloorSlab })
    .addStrokeLayer({ id: "real_glow", start: b0.start + 3.60, end: b0.start + 4.15, zIndex: 2, item: realZoneHighlight })
    .addStrokeLayer({ id: "bedrock_slab", start: b0.start + 4.20, end: b0.end - 0.12, zIndex: 4, item: steelBedrockSlab })

    // Beat 2: Hook Target ("On December 16, three paths can play out, yet all share one target.")
    .addStrokeLayer({ id: "line_25820", start: b1.start + 0.25, end: b1.start + 1.20, zIndex: 3, item: line25820 })
    .addStrokeLayer({ id: "line_26048", start: b1.start + 1.30, end: b1.start + 2.25, zIndex: 3, item: line26048 })
    .addStrokeLayer({ id: "line_26150", start: b1.start + 2.35, end: b1.end - 0.15, zIndex: 3, item: line26150 })

    // Beat 3–5: Setup (Weak Low highlight, Stop-Loss Magnet, Magnet->Bedrock + Strong Support)
    .addStrokeLayer({ id: "weak_glow", start: b2.start + 0.45, end: b2.start + 2.10, zIndex: 5, item: weakLowHighlight })
    .addStrokeLayer({ id: "weak_underline", start: b2.start + 2.25, end: b2.end - 0.30, zIndex: 6, item: weakLowUnderline })
    .addStrokeLayer({ id: "line_25547", start: b3.start + 0.15, end: b3.start + 1.25, zIndex: 5, item: line25547 })
    .addStrokeLayer({ id: "liq_circle", start: b3.start + 1.35, end: b3.start + 2.65, zIndex: 5, item: weakLiquidityCircle })
    .addStrokeLayer({ id: "liq_magnet", start: b3.start + 2.75, end: b3.end - 0.15, zIndex: 6, item: liquidityMagnet })
    .addStrokeLayer({ id: "bedrock_arrow", start: b4.start + 0.35, end: b4.start + 2.60, zIndex: 7, item: magnetToBedrockArrow })
    .addStrokeLayer({ id: "strong_underline", start: b4.start + 2.75, end: b4.end - 0.25, zIndex: 7, item: strongSupportUnderline })

    // Beat 6: Path 1 Fakeout Bounce
    .addStrokeLayer({ id: "s1_red_path", start: b5.start + 0.3, end: b5.start + 4.9, zIndex: 10, item: s1RedPath, alphaFn: dimS1 })
    .addStrokeLayer({ id: "s1_trap_ring", start: b5.start + 1.7, end: b5.start + 2.8, zIndex: 11, item: s1TrapCircle, alphaFn: dimS1 })
    .addStrokeLayer({ id: "s1_green_rally", start: b5.start + 5.0, end: b5.end - 0.9, zIndex: 12, item: s1GreenArrow, alphaFn: dimS1 })
    .addStrokeLayer({ id: "s1_sparks", start: b5.end - 0.85, end: b5.end - 0.2, zIndex: 13, item: s1Sparks, alphaFn: dimS1 })

    // Beat 7: Path 2 Direct Flush
    .addStrokeLayer({ id: "s2_red_flush", start: b6.start + 0.3, end: b6.start + 2.8, zIndex: 10, item: s2RedPath, alphaFn: dimS2 })
    .addStrokeLayer({ id: "s2_green_break", start: b6.start + 2.9, end: b6.end - 1.1, zIndex: 12, item: s2GreenArrow, alphaFn: dimS2 })
    .addStrokeLayer({ id: "s2_retest_ring", start: b6.start + 5.0, end: b6.start + 6.0, zIndex: 13, item: s2RetestCircle, alphaFn: dimS2 })
    .addStrokeLayer({ id: "s2_sparks", start: b6.end - 0.95, end: b6.end - 0.25, zIndex: 13, item: s2Sparks, alphaFn: dimS2 })

    // Beat 8: Path 3 Choppy Maze
    .addStrokeLayer({ id: "sl_hunt_box", start: b7.start + 0.25, end: b7.start + 1.5, zIndex: 6, item: slHuntRect, alphaFn: dimS3 })
    .addStrokeLayer({ id: "s3_red_chop", start: b7.start + 1.6, end: b7.start + 5.5, zIndex: 10, item: s3RedChop, alphaFn: dimS3 })
    .addStrokeLayer({ id: "s3_green_blast", start: b7.start + 5.6, end: b7.end - 0.85, zIndex: 12, item: s3GreenBreakout, alphaFn: dimS3 })
    .addStrokeLayer({ id: "s3_sparks", start: b7.end - 0.8, end: b7.end - 0.2, zIndex: 13, item: s3Sparks, alphaFn: dimS3 })

    // Beat 9–10: Overview Hold & Summary Box
    .addStrokeLayer({ id: "summary_box", start: b8.start + 0.6, end: b8.end - 0.4, zIndex: 14, item: summaryBox })
    .addStrokeLayer({ id: "summary_target_circle", start: b9.start + 0.2, end: b9.start + 1.4, zIndex: 15, item: summaryGreenCircle });

  // --- Camera Grammar: Keep full Y-axis & zones unclipped while drifting gently toward focus areas ---
  const camKeyframes = [
    { t: 0, x: 540, y: 955, zoom: 1.0 },
    { t: b1.end, x: 540, y: 955, zoom: 1.0 },
    // Gentle focus zoom keeping x in [21, 1059] so both Y-axis and right edges stay crisp
    { t: b2.start + 0.7, x: 540, y: 995, zoom: 1.04 },
    { t: b4.end, x: 540, y: 995, zoom: 1.04 },
    // Scenario 1
    { t: b5.start + 0.6, x: 540, y: 910, zoom: 1.04 },
    { t: b5.end, x: 540, y: 900, zoom: 1.04 },
    // Scenario 2
    { t: b6.start + 0.6, x: 542, y: 895, zoom: 1.03 },
    { t: b6.end, x: 542, y: 880, zoom: 1.03 },
    // Scenario 3
    { t: b7.start + 0.6, x: 544, y: 885, zoom: 1.02 },
    { t: b7.end, x: 544, y: 875, zoom: 1.02 },
    // Overview Pause (1.0x full board hold)
    { t: b8.start + 0.8, x: 540, y: 955, zoom: 1.0 },
    { t: timings.duration || 60, x: 540, y: 955, zoom: 1.0 },
  ];

  // --- Stickman Choreography (Positioned cleanly below Bedrock bottom y=1200 and above Captions) ---
  const stickKeyframes = [
    { t: 0, x: 185, y: 1515, scale: 1.18, pose: "thinking", expression: "thinking", thought: "?" },
    { t: b2.start + 0.6, x: 195, y: 1455, scale: 1.04, pose: "nervous", expression: "nervous", thought: "!" },
    { t: b3.start + 0.6, x: 195, y: 1455, scale: 1.04, pose: "pointing", expression: "curious", thought: "!", pointTarget: { x: 340, y: 975 } },
    { t: b4.start + 0.6, x: 195, y: 1455, scale: 1.04, pose: "pointing", expression: "smug", thought: "", pointTarget: { x: 420, y: 1120 } },
    { t: b5.start + 0.6, x: 255, y: 1415, scale: 1.00, pose: "panic", expression: "panic", thought: "!" },
    { t: b5.start + 5.2, x: 255, y: 1415, scale: 1.00, pose: "celebrate", expression: "celebrate", thought: "" },
    { t: b6.start + 0.6, x: 350, y: 1415, scale: 1.00, pose: "curious", expression: "curious", thought: "", pointTarget: { x: 628, y: 1118 } },
    { t: b6.start + 4.8, x: 350, y: 1415, scale: 1.00, pose: "celebrate", expression: "celebrate", thought: "" },
    { t: b7.start + 0.6, x: 410, y: 1415, scale: 1.00, pose: "nervous", expression: "nervous", thought: "!" },
    { t: b7.start + 5.6, x: 410, y: 1415, scale: 1.00, pose: "celebrate", expression: "celebrate", thought: "" },
    { t: b8.start + 0.8, x: 185, y: 1515, scale: 1.18, pose: "pointing", expression: "smug", thought: "", pointTarget: { x: 540, y: 1360 } },
    { t: b9.start + 0.3, x: 185, y: 1515, scale: 1.18, pose: "thinking", expression: "celebrate", thought: "?" },
  ];

  function drawText(ctx, text, x, y, opts, alpha = 1) {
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

  function drawPillBadge(ctx, text, cx, cy, color, alpha = 1) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = '700 28px "Patrick Hand", sans-serif';
    const w = ctx.measureText(text).width + 34;
    const h = 42;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
  }

  function renderBoardExtras(ctx, t, forceComplete = false) {
    const rev = (startT, span = 0.35) => (forceComplete ? 1 : smoothstep(startT, startT + span, t));

    // Title Banner with ACTUAL Analysis Date ("NIFTY 50 • 16 DEC 2026" — zero "tomorrow"!)
    drawText(ctx, "NIFTY 50 • 16 DEC 2026", 540, 196, { font: '700 62px "Caveat", "Kalam", sans-serif' }, rev(b0.start, 0.3));
    drawText(ctx, "3 PATHS, 1 BIG TRAP.", 540, 264, { font: '700 48px "Kalam", sans-serif' }, rev(b0.start + 0.15, 0.3));

    // Price Axis Ruler Labels
    const fAxis = rev(b0.start + 0.85, 0.35);
    const fTargets = rev(b1.start + 0.35, 0.45);
    drawText(ctx, "26,150+", 162, 472, { font: '700 28px "Kalam", sans-serif', color: GREEN, align: "right" }, fTargets);
    drawText(ctx, "26,048", 162, 552, { font: '700 27px "Kalam", sans-serif', color: GREEN, align: "right" }, fTargets);
    drawText(ctx, "25,820", 162, 682, { font: '700 26px "Patrick Hand", sans-serif', color: INK, align: "right" }, fTargets);
    drawText(ctx, "25,666", 162, 816, { font: '700 29px "Kalam", sans-serif', color: INK, align: "right" }, fAxis);
    drawText(ctx, "25,628", 162, 876, { font: '700 25px "Patrick Hand", sans-serif', color: RED, align: "right" }, rev(b0.start + 1.9, 0.35));
    drawText(ctx, "25,547", 162, 956, { font: '700 26px "Patrick Hand", sans-serif', color: RED, align: "right" }, rev(b3.start, 0.35));
    drawText(ctx, "25,467", 162, 1044, { font: '700 26px "Patrick Hand", sans-serif', color: GREEN, align: "right" }, rev(b0.start + 3.6, 0.35));
    drawText(ctx, "25,347", 162, 1196, { font: '700 27px "Kalam", sans-serif', color: GREEN, align: "right" }, rev(b0.start + 3.8, 0.35));

    // 25,666 Current Price Dot + "NOW" label (clean price pin — no eyeball!)
    if (fAxis > 0.05) {
      ctx.save();
      ctx.globalAlpha *= fAxis;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(244, 816, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawText(ctx, "NOW", 296, 816, { font: '700 22px "Kalam", sans-serif', color: INK }, fAxis);
    }

    // Steel Bedrock Labels (clean mint backing card keeps text crisp over vertical steel bars)
    const fReal = rev(b0.start + 3.7, 0.4);
    const fStrong = rev(b4.start + 0.25, 0.4);
    if (fReal > 0.01) {
      ctx.save();
      ctx.globalAlpha *= fReal;
      ctx.fillStyle = "rgba(244, 251, 246, 0.94)";
      ctx.beginPath();
      ctx.roundRect(184, 1054, 212, fStrong > 0.05 ? 132 : 64, 8);
      ctx.fill();
      ctx.restore();
    }
    drawText(ctx, "STEEL BEDROCK", 192, 1074, { font: '700 25px "Kalam", sans-serif', color: GREEN, align: "left" }, fReal);
    drawText(ctx, "(25,467 – 25,347)", 192, 1102, { font: '700 23px "Patrick Hand", sans-serif', color: GREEN, align: "left" }, fReal);

    drawText(ctx, "STRONG SUPPORT", 192, 1144, { font: '700 24px "Kalam", sans-serif', color: GREEN, align: "left" }, fStrong);
    drawText(ctx, "25,347 Strong Low", 192, 1172, { font: '700 22px "Patrick Hand", sans-serif', color: GREEN, align: "left" }, fStrong);

    // Cracked Glass Floor & Magnet Labels
    const fGlass = rev(b0.start + 1.95, 0.4);
    const fWeak = rev(b2.start + 0.25, 0.4);
    drawText(ctx, "GLASS FLOOR", 192, 892, { font: '700 24px "Kalam", sans-serif', color: RED, align: "left" }, fGlass);
    drawText(ctx, "•  WEAK LOW", 356, 892, { font: '700 24px "Kalam", sans-serif', color: RED, align: "left" }, fWeak);
    drawText(ctx, "(Failed 1-Hour High)", 192, 922, { font: '700 22px "Patrick Hand", sans-serif', color: RED, align: "left" }, fWeak);
    drawText(ctx, "$ $ $", 238, 996, { font: '700 29px "Kalam", sans-serif', color: RED }, rev(b3.start + 0.4, 0.35));
    drawText(ctx, "MAGNET", 348, 1022, { font: '700 18px "Kalam", sans-serif', color: RED }, rev(b3.start + 2.8, 0.35));

    // Active Scenario / Date Badge
    if (!forceComplete) {
      if (t >= b1.start && t < b2.start) {
        drawPillBadge(ctx, "16 DEC • 3 PATHS → 1 TARGET", 540, 344, INK, smoothstep(b1.start, b1.start + 0.3, t));
      } else if (t >= b5.start && t < b6.start) {
        drawPillBadge(ctx, "PATH 1: FAKEOUT BOUNCE", 540, 344, RED, smoothstep(b5.start, b5.start + 0.3, t));
      } else if (t >= b6.start && t < b7.start) {
        drawPillBadge(ctx, "PATH 2: DIRECT FLUSH", 540, 344, RED, smoothstep(b6.start, b6.start + 0.3, t));
      } else if (t >= b7.start && t < b8.start) {
        drawPillBadge(ctx, "PATH 3: CHOPPY MAZE", 540, 344, RED, smoothstep(b7.start, b7.start + 0.3, t));
      } else if (t >= b8.start) {
        drawPillBadge(ctx, "16 DEC • 3 PATHS → 1 BEDROCK", 540, 344, GREEN, smoothstep(b8.start, b8.start + 0.35, t));
      }
    } else {
      drawPillBadge(ctx, "16 DEC • 3 PATHS → 1 BEDROCK", 540, 344, GREEN, 1);
    }

    // Path 1 Annotations
    const a1 = dimS1(t, forceComplete);
    drawText(ctx, "Buyers Trapped!", 456, 628, { font: '700 24px "Patrick Hand", sans-serif', color: RED }, rev(b5.start + 1.5, 0.35) * a1);
    drawText(ctx, "26,048", 540, 504, { font: '700 26px "Kalam", sans-serif', color: GREEN }, rev(b5.end - 1.2, 0.35) * a1);

    // Path 2 Annotations
    const a2 = dimS2(t, forceComplete);
    drawText(ctx, "Retest", 668, 714, { font: '700 21px "Patrick Hand", sans-serif', color: GREEN, align: "right" }, rev(b6.start + 4.8, 0.35) * a2);
    drawText(ctx, "25,820", 668, 738, { font: '700 21px "Patrick Hand", sans-serif', color: GREEN, align: "right" }, rev(b6.start + 4.8, 0.35) * a2);
    drawText(ctx, "26,150+", 744, 424, { font: '700 27px "Kalam", sans-serif', color: GREEN }, rev(b6.end - 1.2, 0.35) * a2);

    // Path 3 Annotations
    const a3 = dimS3(t, forceComplete);
    drawText(ctx, "CHOPPY MAZE", 888, 606, { font: '700 23px "Patrick Hand", sans-serif', color: RED }, rev(b7.start + 0.4, 0.35) * a3);
    drawText(ctx, "(25,600–25,850)", 888, 632, { font: '700 21px "Patrick Hand", sans-serif', color: RED }, rev(b7.start + 0.6, 0.35) * a3);
    drawText(ctx, "26,150+", 962, 424, { font: '700 27px "Kalam", sans-serif', color: GREEN }, rev(b7.end - 1.1, 0.35) * a3);

    // Overview Summary Card
    const fSum = rev(b8.start + 0.6, 0.4);
    if (fSum > 0.01) {
      drawText(ctx, "16 DEC GAMEPLAN:", 372, 1284, { font: '700 34px "Kalam", sans-serif', color: INK, align: "left" }, fSum);
      drawText(
        ctx,
        "✕  Avoid middle (25,550 – 25,820)",
        372,
        1346,
        { font: '700 30px "Patrick Hand", sans-serif', color: RED, align: "left" },
        rev(b8.start + 1.2, 0.35)
      );
      drawText(
        ctx,
        "✓  Watch Bedrock (25,467 – 25,347)",
        372,
        1408,
        { font: '700 30px "Patrick Hand", sans-serif', color: GREEN, align: "left" },
        rev(b8.start + 2.1, 0.35)
      );
      drawText(
        ctx,
        "→  Targets:    26,048 → 26,150+",
        372,
        1472,
        { font: '700 32px "Kalam", sans-serif', color: GREEN, align: "left" },
        rev(b9.start + 0.1, 0.35)
      );
    }
  }

  return {
    getCamera: (t) => WhiteboardStage.sampleCamera(camKeyframes, t),
    getStickman: (t) => interpStickman(stickKeyframes, t),
    renderBoardExtras,
    getCoverCamera: () => ({ x: 540, y: 955, zoom: 1.0 }),
    getCoverStickman: () => ({
      x: 185,
      y: 1515,
      scale: 1.18,
      pose: "pointing",
      expression: "curious",
      thought: "?",
      pointTarget: { x: 510, y: 1120 },
    }),
  };
}
