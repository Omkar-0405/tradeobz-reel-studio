import rough from "roughjs";

const generator = rough.generator();
const SVG_NS = "http://www.w3.org/2000/svg";
let measureSvgPath = null;

function getMeasurePath() {
  if (!measureSvgPath) {
    measureSvgPath = document.createElementNS(SVG_NS, "path");
  }
  return measureSvgPath;
}

export const PALETTE = {
  paper: "#F6F2E4",
  paperLight: "#F7F3E6",
  paperShade: "#F5F1E3",
  ink: "#181818",
  highlight: "#F4B446",
  blue: "#1D5BA6",
  red: "#C82828",
  green: "#15803D",
};

export const PAPER_SKETCH_PALETTE = {
  paper: "#E7D9C4",
  ink: "#1a1a1a",
  bull: "#5ca376",
  bear: "#c93b2b",
  supply: "rgba(220, 80, 70, 0.35)",
  fvg: "rgba(95, 115, 200, 0.45)",
  demand: "rgba(92, 163, 118, 0.32)",
  riskBox: "rgba(201, 59, 43, 0.24)",
  rewardBox: "rgba(92, 163, 118, 0.28)",
  slLine: "#c93b2b",
  tpLine: "#2e7d4f",
  circleInk: "#2e7d4f",
};

export function easeSpringSettled(v) {
  const x = clamp01(v);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  // Crisp underdamped spring settled cleanly to 1.0 by x = 1
  return clamp01(1 - Math.exp(-7.5 * x) * Math.cos(x * Math.PI * 1.35) * (1 - x));
}

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function easeOutCubic(v) {
  const x = clamp01(v);
  return 1 - Math.pow(1 - x, 3);
}

export function easeOutQuart(v) {
  const x = clamp01(v);
  return 1 - Math.pow(1 - x, 4);
}

export function easeInOutCubic(v) {
  const x = clamp01(v);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Hand-printed marker label with >= 32px floor and 6px cream halo mask so lines/wicks never slice text.
 */
export function drawTextWithHalo(ctx, text, x, y, opts = {}, alpha = 1) {
  if (alpha <= 0.01) return;
  const size = Math.max(opts.minSize ?? 32, opts.size ?? 34);
  const weight = opts.weight || "700";
  const family = opts.family || '"Kalam", "Patrick Hand", sans-serif';
  const haloWidth = opts.haloWidth ?? 6;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = opts.font || `${weight} ${size}px ${family}`;
  ctx.textAlign = opts.align || "center";
  ctx.textBaseline = opts.baseline || "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  if (haloWidth > 0) {
    ctx.strokeStyle = opts.haloColor || PALETTE.paper;
    ctx.lineWidth = haloWidth * 2;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = opts.color || PALETTE.ink;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Bold condensed hand-lettered display caps title (84-96px at 1080x1920) with 6px cream halo.
 */
export function drawDisplayTitle(ctx, text, x, y, opts = {}, alpha = 1) {
  const size = opts.size ?? 88;
  return drawTextWithHalo(
    ctx,
    text,
    x,
    y,
    {
      ...opts,
      minSize: 64,
      size,
      weight: opts.weight || "700",
      family: opts.family || '"Oswald", "Kalam", sans-serif',
      haloWidth: opts.haloWidth ?? 6,
    },
    alpha
  );
}

/**
 * Bake an SVG `d` path once into Path2D + sampled arc-length tip lookup table.
 */
function bakePathSegment(info, override = {}) {
  const svgPath = getMeasurePath();
  svgPath.setAttribute("d", info.d);
  const totalLen = Math.max(0.01, svgPath.getTotalLength());
  const samples = Math.min(120, Math.max(12, Math.ceil(totalLen / 9)));
  const pts = new Float32Array((samples + 1) * 2);

  for (let i = 0; i <= samples; i++) {
    const p = svgPath.getPointAtLength((i / samples) * totalLen);
    pts[i * 2] = p.x;
    pts[i * 2 + 1] = p.y;
  }

  return {
    path2d: new Path2D(info.d),
    totalLen,
    samples,
    pts,
    stroke: override.stroke ?? info.stroke ?? PALETTE.ink,
    strokeWidth: override.strokeWidth ?? info.strokeWidth ?? 3.2,
    fill: override.fill ?? (info.fill && info.fill !== "none" ? info.fill : null),
    alpha: override.alpha ?? 1,
    dash: override.dash || null,
  };
}

function sampleBakedTip(seg, localP) {
  const u = clamp01(localP);
  const f = u * seg.samples;
  const idx = Math.min(seg.samples - 1, Math.floor(f));
  const frac = f - idx;
  const x0 = seg.pts[idx * 2];
  const y0 = seg.pts[idx * 2 + 1];
  const x1 = seg.pts[(idx + 1) * 2];
  const y1 = seg.pts[(idx + 1) * 2 + 1];
  return {
    x: x0 + (x1 - x0) * frac,
    y: y0 + (y1 - y0) * frac,
    angle: Math.atan2(y1 - y0, x1 - x0),
  };
}

/**
 * Wraps baked vector segments with sequential progressive write-on & tip queries.
 */
export function buildStrokeGroup(segments, options = {}) {
  const totalLen = segments.reduce((acc, s) => acc + s.totalLen, 0) || 1;
  let running = 0;
  const spans = segments.map((seg) => {
    const startFrac = running / totalLen;
    running += seg.totalLen;
    const endFrac = running / totalLen;
    return { seg, startFrac, endFrac };
  });

  const penColor = options.penColor || segments[0]?.stroke || "#1A1A1A";

  return {
    penColor,
    spans,
    draw(ctx, progress) {
      const p = clamp01(progress);
      if (p <= 0.001) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (const item of spans) {
        if (p <= item.startFrac) break;
        const localP =
          p >= item.endFrac
            ? 1
            : clamp01((p - item.startFrac) / Math.max(0.0001, item.endFrac - item.startFrac));
        const { seg } = item;

        ctx.save();
        ctx.globalAlpha *= seg.alpha;

        if (seg.fill && localP > 0.25) {
          ctx.save();
          ctx.globalAlpha *= clamp01((localP - 0.25) / 0.55);
          ctx.fillStyle = seg.fill;
          ctx.fill(seg.path2d);
          ctx.restore();
        }

        if (seg.stroke && seg.stroke !== "none") {
          ctx.strokeStyle = seg.stroke;
          ctx.lineWidth = seg.strokeWidth;
          if (seg.dash) {
            ctx.setLineDash(seg.dash);
            ctx.lineDashOffset = 0;
            // Smooth clip wipe via dash when dashed line reveals progressively
            if (localP < 0.999) {
              const revealed = seg.totalLen * localP;
              ctx.setLineDash([revealed, seg.totalLen]);
              ctx.lineDashOffset = 0;
            }
          } else if (localP < 0.999) {
            ctx.setLineDash([seg.totalLen, seg.totalLen]);
            ctx.lineDashOffset = seg.totalLen * (1 - localP);
          } else {
            ctx.setLineDash([]);
          }
          ctx.stroke(seg.path2d);
        }
        ctx.restore();
      }
      ctx.restore();
    },
    getTip(progress) {
      const p = clamp01(progress);
      if (p <= 0.001 || p >= 0.999) return null;
      for (const item of spans) {
        if (p <= item.endFrac) {
          const localP = clamp01(
            (p - item.startFrac) / Math.max(0.0001, item.endFrac - item.startFrac)
          );
          const tip = sampleBakedTip(item.seg, localP);
          return { ...tip, color: penColor };
        }
      }
      return null;
    },
  };
}

export function createSketchLine(x1, y1, x2, y2, opts = {}) {
  const stroke = opts.stroke || PALETTE.ink;
  const d = generator.line(x1, y1, x2, y2, {
    seed: opts.seed || 11,
    roughness: opts.roughness ?? 1.25,
    bowing: opts.bowing ?? 1.0,
    stroke,
    strokeWidth: opts.strokeWidth ?? 3.2,
    disableMultiStroke: opts.disableMultiStroke ?? false,
  });
  const segs = generator.toPaths(d).map((p) => bakePathSegment(p, { dash: opts.dash || null }));
  return buildStrokeGroup(segs, { penColor: stroke });
}

export function createSketchRect(x, y, w, h, opts = {}) {
  const stroke = opts.stroke || PALETTE.ink;
  const d = generator.rectangle(x, y, w, h, {
    seed: opts.seed || 22,
    roughness: opts.roughness ?? 1.3,
    bowing: opts.bowing ?? 1.1,
    stroke,
    strokeWidth: opts.strokeWidth ?? 3.2,
    fill: opts.fill || undefined,
    fillStyle: opts.fillStyle || "hachure",
    hachureAngle: opts.hachureAngle ?? -41,
    hachureGap: opts.hachureGap ?? 10,
    fillWeight: opts.fillWeight ?? 2.2,
  });
  const segs = generator.toPaths(d).map((p) => bakePathSegment(p, { dash: opts.dash || null }));
  return buildStrokeGroup(segs, { penColor: stroke });
}

/**
 * Cross-hatched horizontal resistance/support beam matching `26,150 RESISTANCE`.
 */
export function createHatchedBand(x, y, w, h, opts = {}) {
  const seed = opts.seed || 33;
  const ink = opts.stroke || "#1A1A1A";
  const topLine = generator.line(x, y, x + w, y, {
    seed,
    roughness: 1.15,
    stroke: ink,
    strokeWidth: opts.borderWidth ?? 4.2,
  });
  const botLine = generator.line(x, y + h, x + w, y + h, {
    seed: seed + 1,
    roughness: 1.15,
    stroke: ink,
    strokeWidth: opts.borderWidth ?? 4.2,
  });

  const hatchSegs = [];
  const step = opts.hatchGap ?? 15;
  for (let hx = x + 6; hx < x + w - 4; hx += step) {
    const hd = generator.line(hx, y + h - 2, hx + 13, y + 2, {
      seed: seed + Math.round(hx),
      roughness: 0.75,
      stroke: ink,
      strokeWidth: 2.3,
      disableMultiStroke: true,
    });
    hatchSegs.push(...generator.toPaths(hd));
  }

  const allPaths = [
    ...generator.toPaths(topLine),
    ...generator.toPaths(botLine),
    ...hatchSegs,
  ].map((p) => bakePathSegment(p, { alpha: 0.92 }));

  return buildStrokeGroup(allPaths, { penColor: ink });
}

/**
 * Translucent multi-stroke marker highlight swipe (`TRAP OR BREAKOUT?`).
 */
export function createHighlighterSwipe(x, y, w, h, opts = {}) {
  const color = opts.color || PALETTE.highlight;
  const seed = opts.seed || 44;
  const cy = y + h * 0.5;
  const pass1 = generator.curve(
    [
      [x - 8, cy - 3],
      [x + w * 0.35, cy - 5],
      [x + w * 0.7, cy - 2],
      [x + w + 10, cy - 4],
    ],
    {
      seed,
      roughness: 0.9,
      stroke: color,
      strokeWidth: h * 0.78,
      disableMultiStroke: true,
    }
  );
  const pass2 = generator.curve(
    [
      [x - 2, cy + 5],
      [x + w * 0.45, cy + 4],
      [x + w + 5, cy + 6],
    ],
    {
      seed: seed + 5,
      roughness: 0.85,
      stroke: color,
      strokeWidth: h * 0.46,
      disableMultiStroke: true,
    }
  );
  const segs = [...generator.toPaths(pass1), ...generator.toPaths(pass2)].map((p) =>
    bakePathSegment(p, { alpha: opts.alpha ?? 0.56 })
  );
  return buildStrokeGroup(segs, { penColor: color });
}

/**
 * Crisp hollow vs dark-filled hand-drawn candlestick sequence.
 */
export function createCandlestickSeries(candles, opts = {}) {
  const ink = opts.stroke || "#1A1A1A";
  const seed = opts.seed || 77;
  const bodyW = opts.bodyWidth || 16;
  const segs = [];

  candles.forEach((c, idx) => {
    const topBody = Math.min(c.openY, c.closeY);
    const botBody = Math.max(c.openY, c.closeY);
    const bodyH = Math.max(10, botBody - topBody);

    // High/low wick
    const upperWick = generator.line(c.x, c.highY, c.x, topBody, {
      seed: seed + idx * 7,
      roughness: 0.65,
      stroke: ink,
      strokeWidth: 2.3,
      disableMultiStroke: true,
    });
    const lowerWick = generator.line(c.x, botBody, c.x, c.lowY, {
      seed: seed + idx * 7 + 1,
      roughness: 0.65,
      stroke: ink,
      strokeWidth: 2.3,
      disableMultiStroke: true,
    });

    const rect = generator.rectangle(c.x - bodyW / 2, topBody, bodyW, bodyH, {
      seed: seed + idx * 7 + 2,
      roughness: 0.9,
      stroke: ink,
      strokeWidth: 2.6,
      fill: c.bull ? (opts.bullFill || PALETTE.paper) : (opts.bearFill || ink),
      fillStyle: "solid",
      disableMultiStroke: true,
    });

    segs.push(
      ...generator.toPaths(upperWick).map((p) => bakePathSegment(p)),
      ...generator.toPaths(rect).map((p) =>
        bakePathSegment(p, { fill: c.bull ? (opts.bullFill || PALETTE.paper) : (opts.bearFill || ink) })
      ),
      ...generator.toPaths(lowerWick).map((p) => bakePathSegment(p))
    );
  });

  return buildStrokeGroup(segs, { penColor: ink });
}

/**
 * Smooth curved sketched path + optional hand-drawn arrowhead.
 */
export function createSketchCurveArrow(points, opts = {}) {
  const color = opts.stroke || "#1A1A1A";
  const width = opts.strokeWidth ?? 5.5;
  const seed = opts.seed || 99;
  const curve = generator.curve(points, {
    seed,
    roughness: opts.roughness ?? 0.65,
    stroke: color,
    strokeWidth: width,
    disableMultiStroke: opts.disableMultiStroke ?? true,
  });

  const paths = [...generator.toPaths(curve)];

  if (opts.arrowHead !== false && points.length >= 2) {
    const pPrev = points[points.length - 2];
    const pTip = points[points.length - 1];
    const ang = Math.atan2(pTip[1] - pPrev[1], pTip[0] - pPrev[0]);
    const headLen = opts.headSize ?? 22;
    const spread = 0.5;
    const wing1 = [
      pTip[0] - headLen * Math.cos(ang - spread),
      pTip[1] - headLen * Math.sin(ang - spread),
    ];
    const wing2 = [
      pTip[0] - headLen * Math.cos(ang + spread),
      pTip[1] - headLen * Math.sin(ang + spread),
    ];

    const h1 = generator.line(wing1[0], wing1[1], pTip[0], pTip[1], {
      seed: seed + 201,
      roughness: 0.6,
      stroke: color,
      strokeWidth: width,
      disableMultiStroke: true,
    });
    const h2 = generator.line(wing2[0], wing2[1], pTip[0], pTip[1], {
      seed: seed + 202,
      roughness: 0.6,
      stroke: color,
      strokeWidth: width,
      disableMultiStroke: true,
    });
    paths.push(...generator.toPaths(h1), ...generator.toPaths(h2));
  }

  const segs = paths.map((p) => bakePathSegment(p, { dash: opts.dash || null }));
  return buildStrokeGroup(segs, { penColor: color });
}

/**
 * Hand-drawn oval / local circling loop (`Local Circling` signature signal).
 */
export function createSketchCircle(cx, cy, rx, ry, opts = {}) {
  const color = opts.stroke || "#1A1A1A";
  const d = generator.ellipse(cx, cy, rx * 2, ry * 2, {
    seed: opts.seed || 388,
    roughness: opts.roughness ?? 1.45,
    bowing: opts.bowing ?? 1.2,
    stroke: color,
    strokeWidth: opts.strokeWidth ?? 4.2,
    disableMultiStroke: opts.disableMultiStroke ?? false,
  });
  const segs = generator.toPaths(d).map((p) => bakePathSegment(p, { alpha: opts.alpha ?? 0.94 }));
  return buildStrokeGroup(segs, { penColor: color });
}

/**
 * Radiating sketch burst ticks (`26,300+`, `26,350+`, candle highs, breakout sparkles).
 */
export function createSketchSparkles(cx, cy, opts = {}) {
  const color = opts.stroke || "#1A1A1A";
  const seed = opts.seed || 303;
  const innerR = opts.innerRadius ?? 18;
  const outerR = opts.outerRadius ?? 34;
  const angles = opts.angles || [-2.35, -1.65, -0.95];
  const segs = [];

  angles.forEach((a, idx) => {
    const d = generator.line(
      cx + Math.cos(a) * innerR,
      cy + Math.sin(a) * innerR,
      cx + Math.cos(a) * outerR,
      cy + Math.sin(a) * outerR,
      {
        seed: seed + idx,
        roughness: 0.6,
        stroke: color,
        strokeWidth: opts.strokeWidth ?? 3.0,
        disableMultiStroke: true,
      }
    );
    segs.push(...generator.toPaths(d).map((p) => bakePathSegment(p)));
  });

  return buildStrokeGroup(segs, { penColor: color });
}

/**
 * Fragile cracking Glass Floor slab representing Weak Low retail traps.
 */
export function createGlassFloor(x, y, w, h, opts = {}) {
  const color = opts.stroke || "#EF4444";
  const seed = opts.seed || 411;
  const box = generator.rectangle(x, y, w, h, {
    seed,
    roughness: 1.0,
    stroke: color,
    strokeWidth: opts.strokeWidth ?? 3.4,
    fill: opts.fill || "rgba(239, 68, 68, 0.10)",
    fillStyle: "solid",
  });
  // Jagged glass fracture shards near center & sides
  const cracks = [
    generator.line(x + w * 0.44, y + 2, x + w * 0.49, y + h * 0.55, { seed: seed + 1, stroke: color, strokeWidth: 2.8, disableMultiStroke: true }),
    generator.line(x + w * 0.49, y + h * 0.55, x + w * 0.46, y + h - 2, { seed: seed + 2, stroke: color, strokeWidth: 2.6, disableMultiStroke: true }),
    generator.line(x + w * 0.49, y + h * 0.55, x + w * 0.54, y + h * 0.78, { seed: seed + 3, stroke: color, strokeWidth: 2.2, disableMultiStroke: true }),
    generator.line(x + w * 0.62, y + 2, x + w * 0.58, y + h * 0.62, { seed: seed + 4, stroke: color, strokeWidth: 2.4, disableMultiStroke: true }),
  ];
  const paths = [...generator.toPaths(box), ...cracks.flatMap((c) => generator.toPaths(c))];
  const segs = paths.map((p) => bakePathSegment(p, { fill: p.fill && p.fill !== "none" ? p.fill : null }));
  return buildStrokeGroup(segs, { penColor: color });
}

/**
 * Heavy diagonal-hatched Steel Bedrock slab representing institutional Strong Support.
 */
export function createSteelBedrock(x, y, w, h, opts = {}) {
  return createHatchedBand(x, y, w, h, {
    stroke: opts.stroke || "#16A34A",
    borderWidth: opts.borderWidth ?? 4.2,
    hatchGap: opts.hatchGap ?? 15,
    seed: opts.seed || 433,
  });
}

/**
 * Hand-drawn U-shaped Liquidity Magnet icon pulling stop-losses.
 */
export function createMagnet(cx, cy, size = 46, opts = {}) {
  const color = opts.stroke || "#EF4444";
  const ink = "#1A1A1A";
  const seed = opts.seed || 455;
  const r = size * 0.65;
  const armH = size * 0.75;

  const arch = generator.arc(cx, cy, r * 2, r * 2, Math.PI, Math.PI * 2, false, {
    seed,
    stroke: color,
    strokeWidth: 7.5,
    roughness: 0.75,
    disableMultiStroke: true,
  });
  const leftTip = generator.rectangle(cx - r - 8, cy, 16, armH, {
    seed: seed + 1,
    stroke: ink,
    strokeWidth: 2.8,
    fill: color,
    fillStyle: "solid",
    disableMultiStroke: true,
  });
  const rightTip = generator.rectangle(cx + r - 8, cy, 16, armH, {
    seed: seed + 2,
    stroke: ink,
    strokeWidth: 2.8,
    fill: color,
    fillStyle: "solid",
    disableMultiStroke: true,
  });
  // Small magnetic field waves
  const wave1 = generator.arc(cx, cy + armH + 14, r * 1.1, r * 0.55, 0.25, Math.PI - 0.25, false, {
    seed: seed + 3,
    stroke: color,
    strokeWidth: 2.4,
    disableMultiStroke: true,
  });
  const wave2 = generator.arc(cx, cy + armH + 24, r * 1.45, r * 0.72, 0.3, Math.PI - 0.3, false, {
    seed: seed + 4,
    stroke: color,
    strokeWidth: 2.0,
    disableMultiStroke: true,
  });

  const paths = [arch, leftTip, rightTip, wave1, wave2].flatMap((g) => generator.toPaths(g));
  const segs = paths.map((p) => bakePathSegment(p, { fill: p.fill && p.fill !== "none" ? p.fill : null }));
  return buildStrokeGroup(segs, { penColor: color });
}


/**
 * Pure 2D slanted isometric cracked Glass Floor slab (matches concept Images 4 & 5).
 */
export function createPerspectiveGlassSlab(cx, cy, topW, slabH, opts = {}) {
  const color = opts.stroke || PALETTE.red;
  const skew = opts.skew ?? 58;
  const rim = opts.rim ?? 18;
  const seed = opts.seed || 511;
  const hw = topW * 0.5;
  const gap = opts.crackGap ?? 18;

  // Left broken slab half + right broken slab half with jagged split in center
  const leftTop = generator.polygon(
    [
      [cx - hw + skew, cy],
      [cx - gap * 0.5, cy],
      [cx - gap * 0.7 - 12, cy + slabH],
      [cx - hw, cy + slabH],
    ],
    {
      seed,
      stroke: color,
      strokeWidth: 3.4,
      fill: "rgba(239, 68, 68, 0.08)",
      fillStyle: "solid",
      roughness: 0.9,
      disableMultiStroke: true,
    }
  );
  const leftFront = generator.polygon(
    [
      [cx - hw, cy + slabH],
      [cx - gap * 0.7 - 12, cy + slabH],
      [cx - gap * 0.7 - 12, cy + slabH + rim],
      [cx - hw, cy + slabH + rim],
    ],
    {
      seed: seed + 1,
      stroke: color,
      strokeWidth: 3.0,
      fill: "rgba(239, 68, 68, 0.16)",
      fillStyle: "solid",
      roughness: 0.8,
      disableMultiStroke: true,
    }
  );
  const rightTop = generator.polygon(
    [
      [cx + gap * 0.5, cy],
      [cx + hw - skew, cy],
      [cx + hw, cy + slabH],
      [cx + gap * 0.7 - 6, cy + slabH],
    ],
    {
      seed: seed + 2,
      stroke: color,
      strokeWidth: 3.4,
      fill: "rgba(239, 68, 68, 0.08)",
      fillStyle: "solid",
      roughness: 0.9,
      disableMultiStroke: true,
    }
  );
  const rightFront = generator.polygon(
    [
      [cx + gap * 0.7 - 6, cy + slabH],
      [cx + hw, cy + slabH],
      [cx + hw, cy + slabH + rim],
      [cx + gap * 0.7 - 6, cy + slabH + rim],
    ],
    {
      seed: seed + 3,
      stroke: color,
      strokeWidth: 3.0,
      fill: "rgba(239, 68, 68, 0.16)",
      fillStyle: "solid",
      roughness: 0.8,
      disableMultiStroke: true,
    }
  );
  // Crisp glass shine ticks + shatter shards beneath gap
  const crackDetails = [
    generator.line(cx - hw + 85, cy + 16, cx - hw + 130, cy + 44, { seed: seed + 5, stroke: color, strokeWidth: 2.0, disableMultiStroke: true }),
    generator.line(cx + hw - 140, cy + 18, cx + hw - 95, cy + 46, { seed: seed + 6, stroke: color, strokeWidth: 2.0, disableMultiStroke: true }),
    generator.line(cx - 8, cy + slabH + rim + 6, cx - 18, cy + slabH + rim + 18, { seed: seed + 7, stroke: color, strokeWidth: 2.4, disableMultiStroke: true }),
    generator.line(cx + 10, cy + slabH + rim + 7, cx + 22, cy + slabH + rim + 17, { seed: seed + 8, stroke: color, strokeWidth: 2.4, disableMultiStroke: true }),
  ];

  const paths = [leftTop, leftFront, rightTop, rightFront, ...crackDetails].flatMap((g) => generator.toPaths(g));
  const segs = paths.map((p) => bakePathSegment(p, { fill: p.fill && p.fill !== "none" ? p.fill : null }));
  return buildStrokeGroup(segs, { penColor: color });
}

/**
 * Heavy 2D perspective Steel Bedrock slab with bold black frame & diagonal emerald marker hatching (matches Image 5).
 */
export function createPerspectiveBedrockSlab(cx, cy, topW, slabH, opts = {}) {
  const green = opts.stroke || PALETTE.green;
  const ink = PALETTE.ink;
  const skew = opts.skew ?? 58;
  const rim = opts.rim ?? 54;
  const seed = opts.seed || 541;
  const hw = topW * 0.5;

  const hatch = generator.polygon(
    [
      [cx - hw + skew, cy],
      [cx + hw - skew, cy],
      [cx + hw, cy + slabH],
      [cx - hw, cy + slabH],
    ],
    {
      seed,
      stroke: "none",
      fill: green,
      fillStyle: "hachure",
      hachureAngle: 52,
      hachureGap: opts.hatchGap ?? 13,
      fillWeight: 3.2,
      roughness: 1.05,
    }
  );
  const topBorder = generator.polygon(
    [
      [cx - hw + skew, cy],
      [cx + hw - skew, cy],
      [cx + hw, cy + slabH],
      [cx - hw, cy + slabH],
    ],
    {
      seed: seed + 1,
      stroke: ink,
      strokeWidth: 3.8,
      roughness: 0.9,
      disableMultiStroke: true,
    }
  );
  const frontFace = generator.rectangle(cx - hw, cy + slabH, topW, rim, {
    seed: seed + 2,
    stroke: ink,
    strokeWidth: 3.8,
    fill: "rgba(22, 163, 74, 0.14)",
    fillStyle: "solid",
    roughness: 0.85,
    disableMultiStroke: true,
  });

  const paths = [topBorder, frontFace, hatch].flatMap((g) => generator.toPaths(g));
  const segs = paths.map((p) => bakePathSegment(p, { fill: p.fill && p.fill !== "none" ? p.fill : null }));
  return buildStrokeGroup(segs, { penColor: green });
}

/**
 * Pure 2D hand-drawn OHLC candlesticks (hollow archival cream #F6F2E4 bullish, solid charcoal #181818 bearish).
 */
export function createSketchCandlesticks(startX, priceToY, spacing, candles, opts = {}) {
  const ink = opts.ink || PALETTE.ink;
  const bullFill = opts.bullFill || PALETTE.paper;
  const bearFill = opts.bearFill || PALETTE.ink;
  const bodyW = opts.bodyWidth ?? 22;
  const seed = opts.seed || 611;
  const bodyStrokeW = opts.strokeWidth ?? 2.5;
  const wickStrokeW = opts.wickWidth ?? 2.4;
  const segs = [];

  candles.forEach((rawCandle, i) => {
    const o = rawCandle.o ?? rawCandle.open;
    const c = rawCandle.c ?? rawCandle.close;
    const hi = rawCandle.h ?? rawCandle.high ?? Math.max(o, c);
    const lo = rawCandle.l ?? rawCandle.low ?? Math.min(o, c);
    const x = startX + i * spacing;
    const yO = priceToY(o);
    const yC = priceToY(c);
    const yH = priceToY(hi);
    const yL = priceToY(lo);
    const isBull = c >= o;
    const topY = Math.min(yO, yC);
    const h = Math.max(8, Math.abs(yC - yO));

    const upper = yH < topY - 1.5 ? generator.line(x, yH, x, topY, { seed: seed + i * 3, stroke: ink, strokeWidth: wickStrokeW, disableMultiStroke: true }) : null;
    const lower = yL > topY + h + 1.5 ? generator.line(x, topY + h, x, yL, { seed: seed + i * 3 + 1, stroke: ink, strokeWidth: wickStrokeW, disableMultiStroke: true }) : null;
    const body = generator.rectangle(x - bodyW * 0.5, topY, bodyW, h, {
      seed: seed + i * 3 + 2,
      stroke: isBull ? (opts.bullStroke || ink) : (opts.bearStroke || ink),
      strokeWidth: bodyStrokeW,
      fill: isBull ? bullFill : bearFill,
      fillStyle: "solid",
      roughness: 0.72,
      disableMultiStroke: true,
    });

    const parts = [upper, lower, body].filter(Boolean);
    for (const g of parts) {
      segs.push(...generator.toPaths(g).map((p) => bakePathSegment(p, { fill: p.fill && p.fill !== "none" ? p.fill : null })));
    }
  });

  return buildStrokeGroup(segs, { penColor: opts.penColor || ink });
}

/**
 * Tilted bold 2D U-Shaped Magnet matching reference (with red body, cream/silver pole tips, and ink contour).
 */
export function createTiltedMagnet(cx, cy, size = 76, angleRad = -0.35, opts = {}) {
  const red = opts.stroke || PALETTE.red;
  const ink = PALETTE.ink;
  const seed = opts.seed || 707;
  const rOut = size;
  const rIn = size * 0.46;
  const armLen = size * 0.62;
  const tipH = size * 0.32;

  const rot = (lx, ly) => [
    cx + lx * Math.cos(angleRad) - ly * Math.sin(angleRad),
    cy + lx * Math.sin(angleRad) + ly * Math.cos(angleRad),
  ];

  // Build crisp rotated magnet polyline outer + inner U arch
  const pts = [];
  for (let a = Math.PI; a <= Math.PI * 2; a += Math.PI / 14) {
    pts.push(rot(Math.cos(a) * rOut, Math.sin(a) * rOut));
  }
  pts.push(rot(rOut, armLen));
  pts.push(rot(rIn, armLen));
  for (let a = Math.PI * 2; a >= Math.PI; a -= Math.PI / 14) {
    pts.push(rot(Math.cos(a) * rIn, Math.sin(a) * rIn));
  }
  pts.push(rot(-rIn, armLen));
  pts.push(rot(-rOut, armLen));

  const bodyPoly = generator.polygon(pts, {
    seed,
    stroke: ink,
    strokeWidth: 4.0,
    fill: red,
    fillStyle: "solid",
    roughness: 0.75,
    disableMultiStroke: true,
  });

  const leftTip = generator.polygon(
    [
      rot(-rOut, armLen),
      rot(-rIn, armLen),
      rot(-rIn, armLen + tipH),
      rot(-rOut, armLen + tipH),
    ],
    { seed: seed + 1, stroke: ink, strokeWidth: 3.6, fill: "#F1F5F9", fillStyle: "solid", disableMultiStroke: true }
  );
  const rightTip = generator.polygon(
    [
      rot(rIn, armLen),
      rot(rOut, armLen),
      rot(rOut, armLen + tipH),
      rot(rIn, armLen + tipH),
    ],
    { seed: seed + 2, stroke: ink, strokeWidth: 3.6, fill: "#F1F5F9", fillStyle: "solid", disableMultiStroke: true }
  );

  const paths = [bodyPoly, leftTip, rightTip].flatMap((g) => generator.toPaths(g));
  const segs = paths.map((p) => bakePathSegment(p, { fill: p.fill && p.fill !== "none" ? p.fill : null }));
  return buildStrokeGroup(segs, { penColor: red });
}

/**
 * Hand-drawn BOS bracket path ([x1, y+dropH] -> [x1, y] -> [x2, y] -> [x2, y+dropH]).
 */
export function createSketchBracketPath(x1, x2, y, dropH = 14, opts = {}) {
  const stroke = opts.stroke || PAPER_SKETCH_PALETTE.ink;
  const d = generator.linearPath(
    [
      [x1, y + dropH],
      [x1, y],
      [x2, y],
      [x2, y + dropH],
    ],
    {
      seed: opts.seed || 941,
      roughness: opts.roughness ?? 0.5,
      stroke,
      strokeWidth: opts.strokeWidth ?? 2.4,
      disableMultiStroke: true,
    }
  );
  const segs = generator.toPaths(d).map((p) => bakePathSegment(p));
  return buildStrokeGroup(segs, { penColor: stroke });
}

/**
 * Translucent zone/position rectangle with crisp 1px-1.5px border and horizontal width-reveal support.
 */
export function createZoneRect(x, y, w, h, opts = {}) {
  const fill = opts.fill || PAPER_SKETCH_PALETTE.supply;
  const stroke = opts.stroke || PAPER_SKETCH_PALETTE.ink;
  const strokeWidth = opts.strokeWidth ?? 1.4;
  const roughness = opts.roughness ?? 0.4;
  const borderGroup =
    strokeWidth > 0 && roughness > 0.05
      ? buildStrokeGroup(
          generator
            .toPaths(
              generator.rectangle(x, y, w, h, {
                seed: opts.seed || 961,
                roughness,
                stroke,
                strokeWidth,
                disableMultiStroke: true,
              })
            )
            .map((p) => bakePathSegment(p)),
          { penColor: stroke }
        )
      : null;

  return {
    draw(ctx, widthFrac = 1, alpha = 1) {
      const f = clamp01(widthFrac);
      if (f <= 0.005 || alpha <= 0.01) return;
      const curW = Math.max(1, w * f);
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, curW, h);
      if (borderGroup) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 3, y - 3, curW + 6, h + 6);
        ctx.clip();
        borderGroup.draw(ctx, 1);
        ctx.restore();
      } else if (strokeWidth > 0) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = strokeWidth;
        ctx.strokeRect(x, y, curW, h);
      }
      ctx.restore();
    },
  };
}
