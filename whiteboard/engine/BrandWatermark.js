import rough from "roughjs";
import horizontalUrl from "../assets/tradeobz_horizontal.png";
import markUrl from "../assets/tradeobz_mark.png";
import stackedUrl from "../assets/tradeobz_stacked.png";
import { PALETTE, clamp01 } from "./RoughPrimitives.js";

const generator = rough.generator();
let cachedAssets = null;
let loadingPromise = null;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error(`Failed to load brand asset: ${src} (${e?.message || "error"})`));
    img.src = src;
  });
}

function drawRoughRingStrokes(ctx, generatorRes, progress, stroke, strokeWidth) {
  const totalOps = generatorRes.sets.reduce((acc, s) => acc + s.ops.length, 0);
  const drawLimit = Math.max(1, Math.floor(totalOps * clamp01(progress)));
  let drawn = 0;

  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const s of generatorRes.sets) {
    if (s.type !== "path") continue;
    ctx.beginPath();
    let penDown = false;
    for (const op of s.ops) {
      if (drawn >= drawLimit) break;
      if (op.op === "move") {
        ctx.moveTo(op.data[0], op.data[1]);
        penDown = true;
      } else if (op.op === "lineTo") {
        ctx.lineTo(op.data[0], op.data[1]);
      } else if (op.op === "bcurveTo") {
        ctx.bezierCurveTo(op.data[0], op.data[1], op.data[2], op.data[3], op.data[4], op.data[5]);
      }
      drawn++;
    }
    if (penDown) ctx.stroke();
  }
  ctx.restore();
}

/**
 * Deterministic TRADEOBZ branding renderer:
 * 1. Persistent top-left header bug (x: 54, y: 110, ~180px wide, 82% multiply blend)
 * 2. Subtle center anti-crop TOB watermark (~320px wide, 4.5% multiply blend)
 * 3. Closing CTA stacked logo stamp (100% opacity + 2x marker accent ring/underline)
 */
export class BrandWatermark {
  static async loadAssets() {
    if (cachedAssets) return cachedAssets;
    if (!loadingPromise) {
      loadingPromise = Promise.all([
        loadImage(horizontalUrl),
        loadImage(markUrl),
        loadImage(stackedUrl),
      ]).then(([horizontal, mark, stacked]) => {
        cachedAssets = { horizontal, mark, stacked };
        return cachedAssets;
      });
    }
    return loadingPromise;
  }

  constructor(options = {}) {
    this.enabled = options.enabled !== false;
    this.assets = cachedAssets;
  }

  ensureAssets() {
    if (!this.assets && cachedAssets) this.assets = cachedAssets;
    return Boolean(this.assets);
  }

  /**
   * 2. Subtle Center Anti-Crop Watermark (~320px wide TOB mark at 4.5% multiply behind chart).
   */
  drawCenterWatermark(ctx, width = 1080, height = 1920) {
    if (!this.enabled || !this.ensureAssets()) return;
    const mark = this.assets.mark;
    const targetW = width === 1080 && height === 1920 ? 320 : Math.round(Math.min(width, height) * 0.3);
    const targetH = Math.round(targetW * (mark.height / mark.width));
    const x = Math.round(width * 0.5 - targetW * 0.5);
    const y = Math.round(height * 0.48 - targetH * 0.5);

    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha *= 0.045;
    ctx.drawImage(mark, x, y, targetW, targetH);
    ctx.restore();
  }

  /**
   * 1. Persistent Top-Left Brand Header Bug (x: 54px, y: 110px, ~180px wide, 82% multiply).
   */
  drawHeaderBug(ctx, width = 1080, height = 1920) {
    if (!this.enabled || !this.ensureAssets()) return null;
    const badge = this.assets.horizontal;
    const targetW = width === 1080 && height === 1920 ? 180 : Math.round(Math.min(width, height) * 0.165);
    const targetH = Math.round(targetW * (badge.height / badge.width));
    const x = width >= 1080 ? 54 : 36;
    const y = height >= 1200 ? 110 : 54;

    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha *= 0.82;
    ctx.drawImage(badge, x, y, targetW, targetH);
    ctx.restore();

    return { left: x, top: y, right: x + targetW, bottom: y + targetH };
  }

  /**
   * 3. Closing CTA Brand Stamp (full stacked logo at 100% opacity + 2x marker stamp ring / underline).
   */
  createCtaStampItem(cx, cy, stampWidth = 166, opts = {}) {
    const assetsReady = this.ensureAssets();
    const stacked = assetsReady ? this.assets.stacked : null;
    const ratio = stacked ? stacked.height / stacked.width : 1.05;
    const stampH = Math.round(stampWidth * ratio);
    const frameRx = stampWidth * 0.72;
    const frameRy = stampH * 0.68;
    const strokeColor = opts.frameColor || PALETTE.highlight;
    const seed = opts.seed ?? 912;

    const ringDrawable = generator.ellipse(cx, cy, frameRx * 2, frameRy * 2, {
      stroke: strokeColor,
      strokeWidth: 4.6,
      roughness: 1.25,
      bowing: 1.1,
      seed,
    });
    const underlineDrawable = generator.line(
      cx - stampWidth * 0.56,
      cy + stampH * 0.58,
      cx + stampWidth * 0.56,
      cy + stampH * 0.57,
      {
        stroke: PALETTE.ink,
        strokeWidth: 3.2,
        roughness: 1.0,
        seed: seed + 3,
      }
    );

    return {
      draw: (ctx, progress = 1) => {
        if (!this.enabled || progress <= 0.01) return;
        const logoAlpha = clamp01(progress / 0.35);
        if (stacked && logoAlpha > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = "multiply";
          ctx.globalAlpha *= logoAlpha;
          ctx.drawImage(stacked, cx - stampWidth * 0.5, cy - stampH * 0.5, stampWidth, stampH);
          ctx.restore();
        }
        const frameP = clamp01((progress - 0.12) / 0.88);
        if (frameP > 0.01) {
          drawRoughRingStrokes(ctx, ringDrawable, clamp01(frameP / 0.72), strokeColor, 4.4);
          if (frameP > 0.65) {
            drawRoughRingStrokes(
              ctx,
              underlineDrawable,
              clamp01((frameP - 0.65) / 0.35),
              PALETTE.ink,
              3.4
            );
          }
        }
      },
      getTip: (progress = 0.5) => {
        const angle = -Math.PI * 0.5 + clamp01(progress) * Math.PI * 2;
        return {
          x: cx + Math.cos(angle) * frameRx,
          y: cy + Math.sin(angle) * frameRy,
          color: strokeColor,
        };
      },
    };
  }
}
