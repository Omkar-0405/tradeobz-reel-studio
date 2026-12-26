import rough from "roughjs";
import { COVER_PALETTE } from "../config/BrandConfig.js";

const generator = rough.generator();

function makeRng(seed = 901) {
  let s = Math.max(1, seed % 2147483647);
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function pointInsideAny(x, y, rects, pad = 12) {
  for (const r of rects || []) {
    if (!r) continue;
    if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) {
      return true;
    }
  }
  return false;
}

function segmentHitsAny(x1, y1, x2, y2, rects, pad = 12) {
  for (let s = 0; s <= 5; s++) {
    const u = s / 5;
    if (pointInsideAny(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, rects, pad)) return true;
  }
  return false;
}

/**
 * Warm cream sketchbook faint paper grid fading cleanly inside safe bounds.
 */
export function drawSubtlePaperGrid(ctx, width, height, opts = {}) {
  const step = opts.step ?? (width >= 1000 ? 48 : 36);
  const marginX = Math.round(width * 0.045);
  const marginY = Math.round(height * 0.065);

  ctx.save();
  ctx.strokeStyle = opts.color || COVER_PALETTE.grid;
  ctx.lineWidth = opts.lineWidth ?? 1.4;
  for (let x = marginX; x < width - marginX; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, marginY);
    ctx.lineTo(x, height - marginY);
    ctx.stroke();
  }
  for (let y = marginY; y < height - marginY; y += step) {
    ctx.beginPath();
    ctx.moveTo(marginX, y);
    ctx.lineTo(width - marginX, y);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Organic staggered edge pencil crosshatch shading bleeding off paper margins (zero boxy edge stamps!).
 */
export function drawCrosshatchPatch(ctx, edgeX, edgeY, w = 130, h = 110, angleDeg = -22, seed = 805) {
  const rng = makeRng(seed);
  ctx.save();
  ctx.translate(edgeX, edgeY);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.lineCap = "round";

  const drawPass = (slopeX, count, spacing, alpha) => {
    ctx.strokeStyle = `rgba(23, 23, 23, ${alpha})`;
    ctx.lineWidth = 1.65;
    for (let i = -count; i <= count; i++) {
      const distFactor = 1 - Math.min(0.85, Math.abs(i) / (count + 1));
      const len = (h * 0.45 + rng() * h * 0.35) * (0.55 + distFactor * 0.55);
      const bx = i * spacing + (rng() - 0.5) * 6;
      const by = (rng() - 0.5) * 14;
      ctx.beginPath();
      ctx.moveTo(bx, by - len * 0.5);
      ctx.lineTo(bx + slopeX * len * 0.35, by + len * 0.5);
      ctx.stroke();
    }
  };

  drawPass(-0.65, 5, 11, 0.28);
  drawPass(0.75, 4, 14, 0.20);
  ctx.restore();
}

/**
 * Tapered brush speed spike & golden highlighter perimeter streaks matching NIFTY CALL vs PUT!
 */
function drawTaperedRay(ctx, x1, y1, x2, y2, outerW, color, alpha) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * outerW * 0.5;
  const ny = (dx / len) * outerW * 0.5;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 + nx, y1 + ny);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x1 - nx, y1 - ny);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Organic sketchbook perimeter rays: tapered dark/gold/green/red wedges, corner crosshatching & splatter dots!
 */
export function drawProtectedSpeedRays(ctx, width, height, protectedRects = [], opts = {}) {
  const mode = opts.mode || "subtle";
  if (mode === "none") return;

  const seed = opts.seed ?? 701;
  const rng = makeRng(seed);
  const cx = width * 0.5;
  const cy = height * 0.47;
  const maxDim = Math.max(width, height);
  const rayCount = mode === "energetic" ? 64 : 34;

  // 1. Loose sketchy edge crosshatch clusters tucked directly against outer canvas margins
  const hatches = [
    { x: width * 0.985, y: height * 0.04, ang: -18 },
    { x: width * 0.015, y: height * 0.25, ang: 20 },
    { x: width * 0.985, y: height * 0.36, ang: -14 },
    { x: width * 0.98, y: height * 0.95, ang: 26 },
  ];
  hatches.forEach((h, i) => {
    drawCrosshatchPatch(ctx, h.x, h.y, 120, 95, h.ang, seed + i * 29);
  });

  // 2. Tapered comic speed streaks + golden highlighter brush flares from edges
  const rayPalette =
    mode === "energetic"
      ? [COVER_PALETTE.ink, COVER_PALETTE.yellow, COVER_PALETTE.ink, COVER_PALETTE.green, COVER_PALETTE.red]
      : [COVER_PALETTE.ink, COVER_PALETTE.yellow, COVER_PALETTE.ink];

  ctx.save();
  for (let i = 0; i < rayCount; i++) {
    const ang = (i / rayCount) * Math.PI * 2 + (rng() - 0.5) * 0.05;
    if (mode === "subtle" && i % 2 === 1 && Math.abs(Math.cos(ang)) < 0.35) continue;

    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const outerR = maxDim * 0.62;
    const len = (mode === "energetic" ? 0.11 : 0.085) * maxDim + rng() * (0.045 * maxDim);
    const innerR = outerR - len;
    const rx = width * 0.54;
    const ry = height * 0.55;
    const x1 = cx + cos * rx;
    const y1 = cy + sin * ry;
    const scaleIn = innerR / outerR;
    const x2 = cx + cos * rx * scaleIn;
    const y2 = cy + sin * ry * scaleIn;

    if (segmentHitsAny(x1, y1, x2, y2, protectedRects, 26)) continue;

    const color = rayPalette[i % rayPalette.length];
    const isGold = color === COVER_PALETTE.yellow;
    const outerW = isGold ? 16 : color === COVER_PALETTE.ink ? 4.4 : 8.5;
    const alpha = isGold ? 0.58 : mode === "energetic" ? 0.82 : 0.64;

    drawTaperedRay(ctx, x1, y1, x2, y2, outerW, color, alpha);

    // Extra fine needle companion streak for authentic hand-inked kinetic energy
    if (i % 3 === 0) {
      const a2 = ang + 0.015;
      const sx1 = cx + Math.cos(a2) * rx;
      const sy1 = cy + Math.sin(a2) * ry;
      const sx2 = cx + Math.cos(a2) * rx * (scaleIn + 0.025);
      const sy2 = cy + Math.sin(a2) * ry * (scaleIn + 0.025);
      if (!segmentHitsAny(sx1, sy1, sx2, sy2, protectedRects, 20)) {
        drawTaperedRay(ctx, sx1, sy1, sx2, sy2, 2.6, COVER_PALETTE.ink, 0.55);
      }
    }
  }

  // 3. Organic tiny ink splatter dots along perimeter zones
  ctx.fillStyle = COVER_PALETTE.ink;
  for (let d = 0; d < (mode === "energetic" ? 26 : 14); d++) {
    const px = rng() * width;
    const py = rng() * height;
    const inEdgeBand = px < width * 0.14 || px > width * 0.86 || py < height * 0.16 || py > height * 0.86;
    if (!inEdgeBand || pointInsideAny(px, py, protectedRects, 18)) continue;
    ctx.globalAlpha = 0.55 + rng() * 0.35;
    ctx.beginPath();
    ctx.arc(px, py, 2.0 + rng() * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Hand-sketched 4-point comic star sparkle (Reference 2 emerald/amber/ink corners).
 */
export function drawFourPointSparkle(ctx, cx, cy, radius = 22, color = COVER_PALETTE.ink, seed = 811) {
  const rng = makeRng(seed);
  const r = radius;
  const ir = r * 0.24;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rng() - 0.5) * 0.22);
  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2.4, r * 0.15);
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(ir * 0.6, -ir * 0.6, r, 0);
  ctx.quadraticCurveTo(ir * 0.6, ir * 0.6, 0, r);
  ctx.quadraticCurveTo(-ir * 0.6, ir * 0.6, -r, 0);
  ctx.quadraticCurveTo(-ir * 0.6, -ir * 0.6, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawScatteredSparkles(ctx, points = [], protectedRects = [], seed = 820) {
  points.forEach((pt, idx) => {
    if (pointInsideAny(pt.x, pt.y, protectedRects, 8)) return;
    drawFourPointSparkle(ctx, pt.x, pt.y, pt.r || 18, pt.color || COVER_PALETTE.ink, seed + idx * 13);
  });
}

/**
 * Sharp hand-drawn zigzag lightning zap around dramatic selloffs / breakdowns!
 */
export function drawLightningZap(ctx, cx, cy, scale = 1.0, angleDeg = 0, color = COVER_PALETTE.ink) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-12, -22);
  ctx.lineTo(4, -5);
  ctx.lineTo(-7, 2);
  ctx.lineTo(13, 22);
  ctx.stroke();
  ctx.restore();
}

/**
 * Radial ink burst ticks around headlines, tags, or key impacts.
 */
export function drawBurstTicks(ctx, cx, cy, innerR = 16, angles = [-0.4, 0, 0.4], color = COVER_PALETTE.ink, seed = 851) {
  const rng = makeRng(seed);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.2;
  ctx.lineCap = "round";
  angles.forEach((a, i) => {
    const len = 14 + (i % 2) * 8 + rng() * 5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
    ctx.lineTo(cx + Math.cos(a) * (innerR + len), cy + Math.sin(a) * (innerR + len));
    ctx.stroke();
  });
  ctx.restore();
}

/**
 * Sweeping organic hand-drawn marker underline (single swoosh or energetic double underline).
 */
export function drawSweepingUnderline(ctx, x1, y1, x2, y2, color = COVER_PALETTE.red, opts = {}) {
  const seed = opts.seed ?? 880;
  const doubleLine = Boolean(opts.double);
  const thickness = opts.thickness ?? 6.4;

  const drawPass = (ox, oy, w, sd) => {
    const midX = (x1 + x2) * 0.5 + ox;
    const midY = (y1 + y2) * 0.5 + oy - 3;
    const d = generator.curve(
      [
        [x1 + ox, y1 + oy],
        [midX, midY],
        [x2 + ox, y2 + oy],
      ],
      { seed: sd, roughness: 0.85, stroke: color, strokeWidth: w, disableMultiStroke: true }
    );
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    for (const p of generator.toPaths(d)) {
      if (p.d) ctx.stroke(new Path2D(p.d));
    }
    ctx.restore();
  };

  drawPass(0, 0, thickness, seed);
  if (doubleLine) {
    drawPass(6, 10, Math.max(3.6, thickness * 0.78), seed + 9);
  }
}
