import rough from "roughjs";
import { COVER_PALETTE, COVER_FONTS } from "../config/BrandConfig.js";
import {
  PALETTE,
  createPerspectiveGlassSlab,
  createPerspectiveBedrockSlab,
  createTiltedMagnet,
  createSketchSparkles,
} from "../../RoughPrimitives.js";

const generator = rough.generator();

function drawRoughDrawable(ctx, drawable) {
  for (const p of generator.toPaths(drawable)) {
    if (!p.d) continue;
    ctx.save();
    if (p.fill && p.fill !== "none") {
      ctx.fillStyle = p.fill;
      ctx.fill(new Path2D(p.d));
    }
    if (p.stroke && p.stroke !== "none") {
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = p.strokeWidth || 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke(new Path2D(p.d));
    }
    ctx.restore();
  }
}

/**
 * Hand-drawn foreground trading laptop displaying mini upward bars & arrow (Reference 1 signature!).
 */
export function drawTradingLaptop(ctx, cx, cy, scale = 1.0, opts = {}) {
  const bearish = opts.mode === "bearish";
  const seed = opts.seed ?? 910;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(-0.08);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Screen lid polygon (slanted slightly matching Stickman perspective)
  const lid = generator.polygon(
    [
      [-105, -108],
      [96, -130],
      [78, 8],
      [-88, 20],
    ],
    {
      seed,
      stroke: COVER_PALETTE.ink,
      strokeWidth: 4.5,
      fill: "#E5E7EB",
      fillStyle: "solid",
      roughness: 0.75,
      disableMultiStroke: true,
    }
  );
  drawRoughDrawable(ctx, lid);

  // Inner bright screen face
  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-90, -96);
  ctx.lineTo(80, -116);
  ctx.lineTo(66, -2);
  ctx.lineTo(-76, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rising/falling mini bar chart inside screen
  const barHeights = bearish ? [52, 42, 30, 18] : [18, 28, 38, 52];
  for (let i = 0; i < 4; i++) {
    const bx = -44 + i * 26;
    const bh = barHeights[i];
    const base = -14 - i * 3;
    ctx.fillStyle = bearish ? COVER_PALETTE.red : i === 3 ? COVER_PALETTE.green : COVER_PALETTE.ink;
    ctx.fillRect(bx, base - bh, 15, bh);
  }

  // Bold mini trend arrow over bars
  ctx.strokeStyle = bearish ? COVER_PALETTE.red : COVER_PALETTE.ink;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  if (bearish) {
    ctx.moveTo(-48, -74);
    ctx.lineTo(44, -36);
    ctx.lineTo(28, -32);
    ctx.moveTo(44, -36);
    ctx.lineTo(36, -52);
  } else {
    ctx.moveTo(-48, -44);
    ctx.lineTo(42, -88);
    ctx.lineTo(24, -89);
    ctx.moveTo(42, -88);
    ctx.lineTo(35, -70);
  }
  ctx.stroke();

  // Keyboard base slab
  const deck = generator.polygon(
    [
      [-88, 20],
      [78, 8],
      [126, 36],
      [-58, 52],
    ],
    {
      seed: seed + 5,
      stroke: COVER_PALETTE.ink,
      strokeWidth: 4.4,
      fill: "#D1D5DB",
      fillStyle: "solid",
      roughness: 0.75,
      disableMultiStroke: true,
    }
  );
  drawRoughDrawable(ctx, deck);
  ctx.restore();
}

/**
 * Red/black debris shatter burst at breakout or crash impact points (Reference 2!).
 */
export function drawExplosionBurst(ctx, cx, cy, radius = 64, color = COVER_PALETTE.red, seed = 930) {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  ctx.save();
  ctx.translate(cx, cy);

  // Shattered dashed ceiling brick chunks flying outwards
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + rand() * 0.35;
    const dist = radius * (0.36 + rand() * 0.56);
    const sx = Math.cos(ang) * dist;
    const sy = Math.sin(ang) * dist * 0.75;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang + rand() * 0.8);
    ctx.fillStyle = i % 3 === 0 ? COVER_PALETTE.ink : color;
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 2.0;
    const w = 13 + rand() * 10;
    const h = 7 + rand() * 5;
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
    ctx.restore();
  }

  // Sharp ink & red spark needles
  ctx.lineCap = "round";
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.2;
    const r1 = radius * 0.58;
    const r2 = radius * (0.9 + rand() * 0.32);
    ctx.strokeStyle = i % 2 === 0 ? COVER_PALETTE.ink : color;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
    ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Hand-drawn charging Bull head icon (`BullVsBear` template).
 */
export function drawBullHead(ctx, cx, cy, scale = 1.0, color = COVER_PALETTE.green, seed = 950) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Sweeping bull horns
  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.4;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 26, -18);
    ctx.quadraticCurveTo(dir * 58, -42, dir * 52, -72);
    ctx.quadraticCurveTo(dir * 38, -44, dir * 16, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Bold emerald-tinted bull face shield
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-34, -24);
  ctx.quadraticCurveTo(0, -34, 34, -24);
  ctx.lineTo(26, 20);
  ctx.quadraticCurveTo(0, 42, -26, 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Intense brows & brass nose ring
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-18, -6);
  ctx.lineTo(-6, 0);
  ctx.moveTo(18, -6);
  ctx.lineTo(6, 0);
  ctx.stroke();

  ctx.strokeStyle = COVER_PALETTE.yellow;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, 32, 11, -0.35, Math.PI + 0.35);
  ctx.stroke();
  ctx.restore();
}

/**
 * Hand-drawn growling Bear head icon (`BullVsBear` template).
 */
export function drawBearHead(ctx, cx, cy, scale = 1.0, color = COVER_PALETTE.red, seed = 960) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.2;
  // Round bear ears
  for (const dir of [-1, 1]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(dir * 28, -28, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Heavy bear head
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 36, 33, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Snout patch + snarling teeth mouth
  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.beginPath();
  ctx.ellipse(0, 14, 19, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Furious eyes & fangs
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-20, -10);
  ctx.lineTo(-7, -3);
  ctx.moveTo(20, -10);
  ctx.lineTo(7, -3);
  ctx.stroke();

  ctx.fillStyle = COVER_PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-11, 2, 3.2, 0, Math.PI * 2);
  ctx.arc(11, 2, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-10, 20);
  ctx.quadraticCurveTo(0, 12, 10, 20);
  ctx.stroke();
  ctx.restore();
}

/**
 * Floating rupee / money tags drawn toward liquidity or burning off mistake traps.
 */
export function drawRupeeNotesAndCoins(ctx, cx, cy, scale = 1.0, seed = 970, symbol = "₹") {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const cards = [
    { x: -34, y: -12, ang: -0.28, txt: `${symbol}${symbol}`, clr: COVER_PALETTE.green },
    { x: 24, y: 14, ang: 0.22, txt: `${symbol}`, clr: COVER_PALETTE.red },
  ];
  for (const c of cards) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.ang);
    ctx.fillStyle = COVER_PALETTE.paperBright;
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.roundRect(-24, -15, 48, 30, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.clr;
    ctx.font = `700 20px ${COVER_FONTS.marker}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(c.txt, 0, 1);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Hand-drawn discipline / risk shield icon (`Educational` & `Psychology` layouts).
 */
export function drawRuleShield(ctx, cx, cy, scale = 1.0, mode = "check", seed = 980) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const isCheck = mode === "check";
  const accent = isCheck ? COVER_PALETTE.green : COVER_PALETTE.red;

  ctx.fillStyle = isCheck ? COVER_PALETTE.greenSoft : COVER_PALETTE.redSoft;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.4;
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(42, -32);
  ctx.quadraticCurveTo(42, 18, 0, 52);
  ctx.quadraticCurveTo(-42, 18, -42, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 7.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (isCheck) {
    ctx.moveTo(-18, 2);
    ctx.lineTo(-4, 17);
    ctx.lineTo(22, -16);
  } else {
    ctx.moveTo(-16, -14);
    ctx.lineTo(16, 18);
    ctx.moveTo(16, -14);
    ctx.lineTo(-16, 18);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Bold warning exclamation sign for high-alert psychology / news covers.
 */
export function drawWarningSign(ctx, cx, cy, scale = 1.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = COVER_PALETTE.yellow;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(36, 28);
  ctx.lineTo(-36, 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COVER_PALETTE.ink;
  ctx.font = `700 38px ${COVER_FONTS.display}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", 0, 6);
  ctx.restore();
}

/**
 * Reuses RoughPrimitives glass/bedrock/magnet factories directly into one clean liquidity metaphor.
 */
export function drawLiquidityMetaphorStack(ctx, cx, glassY, bedY, width, seed = 520) {
  createPerspectiveGlassSlab(cx, glassY, width * 0.72, 42, {
    stroke: PALETTE.red,
    skew: 36,
    rim: 14,
    seed,
  }).draw(ctx, 1);

  createTiltedMagnet(cx - width * 0.14, glassY + (bedY - glassY) * 0.45, 34, -0.32, {
    stroke: COVER_PALETTE.red,
    seed: seed + 11,
  }).draw(ctx, 1);

  createPerspectiveBedrockSlab(cx, bedY, width * 0.84, 34, {
    stroke: COVER_PALETTE.green,
    skew: 34,
    rim: 24,
    seed: seed + 23,
  }).draw(ctx, 1);

  createSketchSparkles(cx + width * 0.34, glassY - 22, {
    stroke: COVER_PALETTE.green,
    innerRadius: 9,
    outerRadius: 20,
    seed: seed + 33,
  }).draw(ctx, 1);
}
