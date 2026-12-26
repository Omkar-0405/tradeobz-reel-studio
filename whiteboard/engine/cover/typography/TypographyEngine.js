import rough from "roughjs";
import { COVER_FONTS, COVER_PALETTE } from "../config/BrandConfig.js";
import { drawBurstTicks, drawSweepingUnderline } from "../visuals/DecorativeElements.js";

const generator = rough.generator();

function makeRng(seed = 1337) {
  let s = Math.max(1, seed % 2147483647);
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Hand-painted layered marker brush swatch (`yellow-brush`, `red-box`, `green-box`, `blue-box`, pastel pill)
 * with rugged textured felt-tip bristle tails matching hand-illustrated whiteboard covers.
 */
export function drawBrushSwatch(ctx, x, y, w, h, color, seed = 404, opts = {}) {
  const rng = makeRng(seed);
  const alpha = opts.alpha ?? 0.92;
  const skew = opts.skew ?? -0.022;
  const solidBox = opts.solidBox === true;

  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.rotate(skew);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;

  const hw = w * 0.5;
  const hh = h * 0.5;

  // Main painted body with irregular brushed bristle ends
  ctx.beginPath();
  ctx.moveTo(-hw - 8, -hh + rng() * 5);
  ctx.quadraticCurveTo(-hw * 0.35, -hh - 6 - rng() * 4, hw * 0.25, -hh - 2);
  ctx.lineTo(hw + 10, -hh + rng() * 5);
  for (let i = 0; i <= 5; i++) {
    const py = -hh + (h * i) / 5;
    const jut = (i % 2 === 0 ? 12 : -5) + rng() * 9;
    ctx.lineTo(hw + jut, py);
  }
  ctx.quadraticCurveTo(hw * 0.2, hh + 6 + rng() * 4, -hw * 0.4, hh + 3);
  ctx.lineTo(-hw - 10, hh - rng() * 5);
  for (let i = 5; i >= 0; i--) {
    const py = -hh + (h * i) / 5;
    const jut = (i % 2 === 1 ? -13 : 4) - rng() * 8;
    ctx.lineTo(-hw + jut, py);
  }
  ctx.closePath();
  ctx.fill();

  // Layered felt-tip horizontal streaks for authentic translucent chisel texture
  ctx.save();
  ctx.globalAlpha *= 0.45;
  for (let pass = 0; pass < (solidBox ? 2 : 3); pass++) {
    const py = (pass - 1) * (h * 0.24);
    const pw = hw * (0.94 + rng() * 0.16);
    const ph = h * 0.27;
    ctx.beginPath();
    ctx.moveTo(-pw, py - ph * 0.4);
    ctx.lineTo(pw, py - ph * 0.5);
    ctx.lineTo(pw - 7, py + ph * 0.5);
    ctx.lineTo(-pw + 7, py + ph * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (opts.outline) {
    const edge = generator.rectangle(-hw, -hh, w, h, {
      seed: seed + 19,
      stroke: opts.outlineColor || COVER_PALETTE.ink,
      strokeWidth: opts.outlineWidth ?? 3.2,
      roughness: 1.15,
      bowing: 0.9,
      disableMultiStroke: true,
    });
    for (const p of generator.toPaths(edge)) {
      if (p.d) {
        ctx.strokeStyle = opts.outlineColor || COVER_PALETTE.ink;
        ctx.lineWidth = opts.outlineWidth ?? 3.2;
        ctx.stroke(new Path2D(p.d));
      }
    }
  }

  ctx.restore();
}

export class TypographyEngine {
  static fitFontSize(ctx, text, maxWidth, startSize = 84, minSize = 28, family = COVER_FONTS.display, weight = "700") {
    let size = startSize;
    ctx.save();
    while (size > minSize) {
      ctx.font = `${weight} ${size}px ${family}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    ctx.restore();
    return size;
  }

  static wrapTextLines(ctx, text, maxWidth, fontSize, family = COVER_FONTS.marker, weight = "700", maxLines = 3) {
    const raw = String(text || "").trim();
    if (!raw) return [];
    const words = raw.split(/\s+/);
    ctx.save();
    ctx.font = `${weight} ${fontSize}px ${family}`;

    const lines = [];
    let cur = "";
    for (const w of words) {
      const candidate = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(candidate).width <= maxWidth || !cur) {
        cur = candidate;
      } else {
        lines.push(cur);
        cur = w;
        if (lines.length >= maxLines - 1) {
          continue;
        }
      }
    }
    if (cur) lines.push(cur);
    ctx.restore();
    return lines.slice(0, maxLines);
  }

  static measureRichLine(ctx, lineSpec, maxWidth) {
    const segments =
      Array.isArray(lineSpec.segments) && lineSpec.segments.length
        ? lineSpec.segments
        : [{ text: lineSpec.text || "", style: lineSpec.style || "plain" }];

    let fontSize = lineSpec.fontSize || 92;
    const minSize = lineSpec.minSize || 42;
    const family = lineSpec.family || COVER_FONTS.display;
    const weight = lineSpec.weight || "700";

    const measureAt = (sz) => {
      let totalW = 0;
      const measured = segments.map((seg, idx) => {
        const effSz = Math.round(sz * (seg.scaleFactor ?? 1));
        ctx.font = `${weight} ${effSz}px ${family}`;
        const isBox = seg.style === "red-box" || seg.style === "green-box" || seg.style === "blue-box";
        const isYellow = seg.style === "yellow-brush";
        const padX = isBox ? effSz * 0.24 : isYellow ? effSz * 0.16 : 4;
        const textW = ctx.measureText(seg.text).width;
        const segW = textW + padX * 2;
        const gap = idx > 0 ? sz * 0.16 : 0;
        totalW += segW + gap;
        return { ...seg, effSz, textW, padX, segW, gap };
      });
      return { totalW, measured };
    };

    ctx.save();
    let res = measureAt(fontSize);
    while (res.totalW > maxWidth && fontSize > minSize) {
      fontSize -= 2;
      res = measureAt(fontSize);
    }
    ctx.restore();

    return {
      fontSize,
      family,
      weight,
      totalWidth: res.totalW,
      segments: res.measured,
      height: fontSize * 1.12,
    };
  }

  /**
   * Render rich hand-lettered marker headline with multi-token highlights,
   * multi-token green/red split underlines, scale accents (`vs`), and burst ticks.
   */
  static renderRichHeadlineLine(ctx, lineSpec, anchorX, cy, maxWidth, opts = {}) {
    const seed = opts.seed ?? 620;
    const align = lineSpec.align || opts.align || "center";
    const angleDeg = lineSpec.angleDeg ?? opts.angleDeg ?? 0;
    const angleRad = (angleDeg * Math.PI) / 180;
    const m = TypographyEngine.measureRichLine(ctx, lineSpec, maxWidth);

    const startOffsetX =
      align === "left" ? 0 : align === "right" ? -m.totalWidth : -m.totalWidth * 0.5;

    ctx.save();
    ctx.translate(anchorX, cy);
    ctx.rotate(angleRad);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";

    // Pass 1: Brush highlight backdrops + track per-token underline spans
    let cursorX = startOffsetX;
    const underlineSpans = [];
    for (let i = 0; i < m.segments.length; i++) {
      const seg = m.segments[i];
      cursorX += seg.gap;
      const segCx = cursorX + seg.segW * 0.5;

      if (seg.style === "yellow-brush") {
        drawBrushSwatch(
          ctx,
          cursorX - 8,
          -seg.effSz * 0.56,
          seg.segW + 16,
          seg.effSz * 1.10,
          COVER_PALETTE.yellow,
          seed + i * 17,
          { alpha: 0.88, skew: -0.014 }
        );
      } else if (seg.style === "red-box" || seg.style === "green-box" || seg.style === "blue-box") {
        const bg =
          seg.style === "green-box"
            ? COVER_PALETTE.green
            : seg.style === "blue-box"
            ? COVER_PALETTE.blue
            : COVER_PALETTE.red;
        drawBrushSwatch(
          ctx,
          cursorX,
          -seg.effSz * 0.52,
          seg.segW,
          seg.effSz * 1.04,
          bg,
          seed + i * 29 + 5,
          { alpha: 0.97, solidBox: true, skew: 0.015 }
        );
      }

      if (seg.style === "underline-red" || seg.style === "underline-green") {
        underlineSpans.push({
          x1: cursorX + 3,
          x2: cursorX + seg.segW - 3,
          color: seg.style === "underline-green" ? COVER_PALETTE.green : COVER_PALETTE.red,
          double: seg.doubleUnderline === true,
        });
      }

      seg._cx = segCx;
      cursorX += seg.segW;
    }

    // Pass 2: Bold marker typography (with subtle paper halo)
    for (const seg of m.segments) {
      ctx.font = `${m.weight} ${seg.effSz}px ${m.family}`;
      const isDarkBg = seg.style === "red-box" || seg.style === "green-box" || seg.style === "blue-box";
      const textColor = isDarkBg ? COVER_PALETTE.paperBright : seg.color || COVER_PALETTE.ink;

      if (!isDarkBg && seg.style !== "yellow-brush") {
        ctx.strokeStyle = COVER_PALETTE.paper;
        ctx.lineWidth = 8;
        ctx.strokeText(seg.text, seg._cx, 2);
      }
      ctx.fillStyle = textColor;
      ctx.fillText(seg.text, seg._cx, 2);
    }

    if (lineSpec.flares) {
      drawBurstTicks(ctx, startOffsetX - 24, 0, 22, [Math.PI * 0.85, Math.PI, Math.PI * 1.15], COVER_PALETTE.ink, seed + 51);
      drawBurstTicks(ctx, startOffsetX + m.totalWidth + 24, 0, 22, [-0.3, 0, 0.3], COVER_PALETTE.ink, seed + 61);
    }

    // Draw split per-token underlines when segments explicitly carry them, OR whole-line underline
    if (underlineSpans.length > 0 && (lineSpec.underline !== "forceWhole" || underlineSpans.length > 1)) {
      underlineSpans.forEach((sp, uIdx) => {
        drawSweepingUnderline(ctx, sp.x1, m.fontSize * 0.56, sp.x2, m.fontSize * 0.52, sp.color, {
          double: sp.double || (lineSpec.underline === "double" && uIdx === 0),
          thickness: lineSpec.underline === "double" ? 5.2 : 7.0,
          seed: seed + 88 + uIdx * 13,
        });
      });
    } else if (lineSpec.underline) {
      const uColor = lineSpec.underlineColor || COVER_PALETTE.red;
      drawSweepingUnderline(ctx, startOffsetX + 10, m.fontSize * 0.56, startOffsetX + m.totalWidth - 10, m.fontSize * 0.53, uColor, {
        double: lineSpec.underline === "double",
        thickness: lineSpec.underline === "double" ? 5.0 : 7.0,
        seed: seed + 77,
      });
    }

    ctx.restore();

    const x0 = anchorX + startOffsetX - 10;
    const x1 = anchorX + startOffsetX + m.totalWidth + 10;
    const y0 = cy - m.fontSize * 0.58;
    const y1 = cy + m.fontSize * (lineSpec.underline || underlineSpans.length ? 0.72 : 0.58);
    return {
      left: Math.min(x0, x1),
      top: y0,
      right: Math.max(x0, x1),
      bottom: y1,
      width: Math.abs(x1 - x0),
      height: y1 - y0,
      fontSize: m.fontSize,
    };
  }
}
