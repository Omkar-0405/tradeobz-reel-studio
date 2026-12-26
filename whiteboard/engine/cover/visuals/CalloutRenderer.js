import rough from "roughjs";
import { COVER_FONTS, COVER_PALETTE } from "../config/BrandConfig.js";
import { drawBrushSwatch, TypographyEngine } from "../typography/TypographyEngine.js";
import { drawBurstTicks, drawFourPointSparkle, drawSweepingUnderline } from "./DecorativeElements.js";

const generator = rough.generator();

/**
 * Top date / category tag badge:
 * - "yellow-brush": painted yellow ribbon with flanking burst ticks (`17 DEC 2026`)
 * - "black-capsule": tilted dark ink pill with rough sketchy outline (`18 DEC 2026` / `JAN 1, 2027`)
 * - "red-capsule": bold crimson warning stamp
 */
export function renderDateBadge(ctx, text, rect, style = "black-capsule", seed = 601) {
  if (!text) return null;
  const cx = rect.cx;
  const cy = rect.cy;
  const isYellow = style.includes("yellow");
  const isRed = style.includes("red");
  const angleDeg = isYellow ? -2.2 : -4.0;
  const angleRad = (angleDeg * Math.PI) / 180;

  const fontSize = TypographyEngine.fitFontSize(
    ctx,
    text,
    rect.width - 24,
    Math.min(34, rect.height * 0.72),
    22,
    COVER_FONTS.marker,
    "700"
  );
  ctx.save();
  ctx.font = `700 ${fontSize}px ${COVER_FONTS.marker}`;
  const measuredW = ctx.measureText(text).width;
  const boxW = Math.min(rect.width, Math.max(170, measuredW + 46));
  const boxH = Math.max(44, Math.min(rect.height + 12, fontSize + 20));
  ctx.restore();

  if (isYellow) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);
    drawBrushSwatch(ctx, -boxW * 0.5, -boxH * 0.5, boxW, boxH, COVER_PALETTE.yellow, seed, {
      alpha: 0.94,
      skew: 0.01,
    });
    drawBurstTicks(
      ctx,
      -boxW * 0.5 - 16,
      -2,
      14,
      [Math.PI * 0.72, Math.PI * 0.98, Math.PI * 1.24],
      COVER_PALETTE.ink,
      seed + 7
    );
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.font = `700 ${fontSize}px ${COVER_FONTS.marker}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 2, boxW - 22);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);
    ctx.fillStyle = isRed ? COVER_PALETTE.red : COVER_PALETTE.ink;
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.roundRect(-boxW * 0.5, -boxH * 0.5, boxW, boxH, 11);
    ctx.fill();
    ctx.stroke();

    // Subtle hand-drawn second border pass for marker authenticity
    const roughEdge = generator.rectangle(-boxW * 0.5, -boxH * 0.5, boxW, boxH, {
      seed,
      stroke: COVER_PALETTE.ink,
      strokeWidth: 1.6,
      roughness: 1.1,
      disableMultiStroke: true,
    });
    for (const p of generator.toPaths(roughEdge)) {
      if (p.d) {
        ctx.strokeStyle = COVER_PALETTE.ink;
        ctx.lineWidth = 1.8;
        ctx.stroke(new Path2D(p.d));
      }
    }

    ctx.fillStyle = COVER_PALETTE.paperBright;
    ctx.font = `700 ${fontSize}px ${COVER_FONTS.marker}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 2, boxW - 22);
    ctx.restore();
  }

  return {
    left: cx - boxW * 0.5,
    top: cy - boxH * 0.5,
    right: cx + boxW * 0.5,
    bottom: cy + boxH * 0.5,
  };
}

/**
 * Compact colored header ribbon (`CALL @ 25,726` / `PUT < 25,706`) with bold handwritten levels printed
 * cleanly right beneath on bare paper — directly matching the `NIFTY 50: CALL vs PUT!` poster aesthetic!
 */
export function renderSplitRibbonBadge(ctx, headerText, subtext, rect, opts = {}) {
  const tone = opts.tone || "green";
  const angleRad = ((opts.angleDeg ?? -3.2) * Math.PI) / 180;
  const seed = opts.seed ?? 761;
  const fill =
    tone === "red"
      ? COVER_PALETTE.red
      : tone === "blue"
      ? COVER_PALETTE.blue
      : COVER_PALETTE.green;

  const boxW = Math.min(rect.width, Math.max(230, rect.width * 0.94));
  const boxH = 56;

  ctx.save();
  ctx.translate(rect.cx, rect.cy - (subtext ? 16 : 0));
  ctx.rotate(angleRad);

  // Subtle hard paper shadow
  ctx.fillStyle = "rgba(23, 23, 23, 0.16)";
  ctx.fillRect(-boxW * 0.5 + 5, -boxH * 0.5 + 6, boxW, boxH);

  // Vivid felt-tip box + crisp charcoal marker outline
  ctx.fillStyle = fill;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.roundRect(-boxW * 0.5, -boxH * 0.5, boxW, boxH, 7);
  ctx.fill();
  ctx.stroke();

  const edge = generator.rectangle(-boxW * 0.5, -boxH * 0.5, boxW, boxH, {
    seed,
    stroke: COVER_PALETTE.ink,
    strokeWidth: 1.8,
    roughness: 1.0,
    disableMultiStroke: true,
  });
  for (const p of generator.toPaths(edge)) {
    if (p.d) {
      ctx.strokeStyle = COVER_PALETTE.ink;
      ctx.lineWidth = 1.8;
      ctx.stroke(new Path2D(p.d));
    }
  }

  const hSz = TypographyEngine.fitFontSize(ctx, headerText, boxW - 28, 36, 22, COVER_FONTS.display, "700");
  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.font = `700 ${hSz}px ${COVER_FONTS.display}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(headerText, 0, 2, boxW - 20);

  if (subtext) {
    const sSz = TypographyEngine.fitFontSize(ctx, subtext, boxW + 30, 32, 22, COVER_FONTS.marker, "700");
    ctx.font = `700 ${sSz}px ${COVER_FONTS.marker}`;
    ctx.strokeStyle = COVER_PALETTE.paper;
    ctx.lineWidth = 8;
    ctx.strokeText(subtext, 0, boxH * 0.5 + 26);
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.fillText(subtext, 0, boxH * 0.5 + 26);
  }

  ctx.restore();
  return {
    left: rect.cx - boxW * 0.5,
    top: rect.cy - (subtext ? 46 : 30),
    right: rect.cx + boxW * 0.5,
    bottom: rect.cy + (subtext ? 50 : 30),
  };
}

/**
 * Painted pastel / marker brush pill swatch (`BULLISH TARGET -> 26150+`, `SIDEWAYS RANGE`, `BEARISH MOVE -> 25347`).
 */
export function renderPaintedPill(ctx, text, rect, opts = {}) {
  const tone = opts.tone || "green-soft";
  const seed = opts.seed ?? 711;
  const angleRad = ((opts.angleDeg ?? 0) * Math.PI) / 180;

  const tonePalette = {
    "green-soft": { bg: "#D7F3BE", fg: COVER_PALETTE.greenDeep },
    "blue-soft": { bg: "#CBE4FC", fg: COVER_PALETTE.ink },
    "red-soft": { bg: "#FCCAC2", fg: COVER_PALETTE.redDeep },
    "red-outline": { bg: "#FCCAC2", fg: COVER_PALETTE.redDeep },
    "blue-outline": { bg: "#CBE4FC", fg: COVER_PALETTE.blueDeep },
    "yellow-soft": { bg: COVER_PALETTE.yellow, fg: COVER_PALETTE.ink },
    curiosity: { bg: COVER_PALETTE.yellow, fg: COVER_PALETTE.ink },
    "green-solid": { bg: COVER_PALETTE.green, fg: COVER_PALETTE.paperBright },
    "red-solid": { bg: COVER_PALETTE.red, fg: COVER_PALETTE.paperBright },
  };
  const pal = tonePalette[tone] || tonePalette["green-soft"];

  ctx.save();
  let fontSize = opts.fontSize || 33;
  let lines = TypographyEngine.wrapTextLines(ctx, text, rect.width - 28, fontSize, COVER_FONTS.marker, "700", 2);
  for (const l of lines) {
    fontSize = Math.min(
      fontSize,
      TypographyEngine.fitFontSize(ctx, l, rect.width - 26, fontSize, 24, COVER_FONTS.marker, "700")
    );
  }
  lines = TypographyEngine.wrapTextLines(ctx, text, rect.width - 24, fontSize, COVER_FONTS.marker, "700", 2);

  const boxW = Math.min(rect.width, Math.max(190, rect.width * 0.96));
  const lineH = fontSize * 1.1;
  const boxH = Math.max(rect.height, lines.length * lineH + 26);

  ctx.translate(rect.cx, rect.cy);
  ctx.rotate(angleRad);
  drawBrushSwatch(ctx, -boxW * 0.5, -boxH * 0.5, boxW, boxH, pal.bg, seed, {
    alpha: 0.95,
    outline: opts.outline,
    outlineColor: opts.outlineColor || COVER_PALETTE.ink,
    skew: 0,
  });

  ctx.fillStyle = pal.fg;
  ctx.font = `700 ${fontSize}px ${COVER_FONTS.marker}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const startY = -((lines.length - 1) * lineH) * 0.5 + 2;
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 0, startY + idx * lineH, boxW - 20);
  });
  ctx.restore();

  return {
    left: rect.cx - boxW * 0.5,
    top: rect.cy - boxH * 0.5,
    right: rect.cx + boxW * 0.5,
    bottom: rect.cy + boxH * 0.5,
  };
}

/**
 * Thick ink-bordered tilted metric card (`CASH -20% / ₹375 → ₹300`, `F&O +9.2% / ₹3,250 → ₹3,550`).
 */
export function renderImpactCard(ctx, title, subtext, rect, opts = {}) {
  const tone = opts.tone || "green";
  const seed = opts.seed ?? 741;
  const angleRad = ((opts.angleDeg ?? -3.2) * Math.PI) / 180;

  const isGreen = tone === "green";
  const isRed = tone === "red";
  const isOutline = tone === "red-outline" || tone === "blue-outline";
  const fill = isOutline
    ? COVER_PALETTE.paperBright
    : isGreen
    ? COVER_PALETTE.green
    : isRed
    ? COVER_PALETTE.red
    : tone === "yellow"
    ? COVER_PALETTE.yellow
    : COVER_PALETTE.ink;
  const textColor = isOutline
    ? tone === "red-outline"
      ? COVER_PALETTE.redDeep
      : COVER_PALETTE.blueDeep
    : tone === "yellow"
    ? COVER_PALETTE.ink
    : COVER_PALETTE.paperBright;
  const borderColor = tone === "red-outline" ? COVER_PALETTE.redDeep : COVER_PALETTE.ink;

  const w = Math.max(220, rect.width);
  const h = Math.max(76, rect.height);

  ctx.save();
  ctx.translate(rect.cx, rect.cy);
  ctx.rotate(angleRad);

  ctx.fillStyle = "rgba(23, 23, 23, 0.16)";
  ctx.beginPath();
  ctx.roundRect(-w * 0.5 + 6, -h * 0.5 + 7, w, h, 10);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 10);
  ctx.fill();
  ctx.stroke();

  const roughRect = generator.rectangle(-w * 0.5, -h * 0.5, w, h, {
    seed,
    stroke: borderColor,
    strokeWidth: 1.8,
    roughness: 0.9,
    disableMultiStroke: true,
  });
  for (const p of generator.toPaths(roughRect)) {
    if (p.d) {
      ctx.save();
      ctx.globalAlpha *= 0.45;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.8;
      ctx.stroke(new Path2D(p.d));
      ctx.restore();
    }
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (subtext) {
    const tSz = TypographyEngine.fitFontSize(ctx, title, w - 26, 36, 24, COVER_FONTS.marker, "700");
    const sSz = TypographyEngine.fitFontSize(ctx, subtext, w - 26, 28, 20, COVER_FONTS.marker, "700");
    ctx.font = `700 ${tSz}px ${COVER_FONTS.marker}`;
    ctx.fillText(title, 0, -h * 0.17, w - 22);
    ctx.font = `700 ${sSz}px ${COVER_FONTS.marker}`;
    ctx.fillText(subtext, 0, h * 0.22, w - 22);
  } else {
    const tSz = TypographyEngine.fitFontSize(ctx, title, w - 26, 34, 24, COVER_FONTS.marker, "700");
    ctx.font = `700 ${tSz}px ${COVER_FONTS.marker}`;
    ctx.fillText(title, 0, 2, w - 22);
  }

  ctx.restore();
  return {
    left: rect.cx - w * 0.5,
    top: rect.cy - h * 0.5,
    right: rect.cx + w * 0.5,
    bottom: rect.cy + h * 0.5,
  };
}

/**
 * Hero bottom-right Curiosity Hook badge:
 * - "yellow-burst": jagged bright yellow brush swatch `WHICH PATH?` + double red swoosh + ticks
 * - "yellow-rule-cutout": `15m RULE!` yellow cutout box with thick ink border + action spikes + `CALL or PUT?` printed below (NIFTY CALL vs PUT style!)
 * - "double-frame-gold": tilted cream card framed with green+ink+gold borders `₹5,100 ↑ / TARGET?`
 */
export function renderCuriosityBadge(ctx, text, subtext, rect, style = "yellow-burst", seed = 785) {
  const angleDeg = style === "double-frame-gold" ? -4.0 : style === "yellow-rule-cutout" ? -3.2 : -3.2;
  const angleRad = (angleDeg * Math.PI) / 180;
  const w = Math.max(290, rect.width);
  const h = Math.max(104, rect.height);

  ctx.save();
  ctx.translate(rect.cx, rect.cy);
  ctx.rotate(angleRad);

  if (style === "yellow-rule-cutout") {
    const cardH = subtext ? Math.min(82, h * 0.62) : h * 0.85;
    const cardY = subtext ? -24 : 0;

    // Comic drop shadow
    ctx.fillStyle = "rgba(23, 23, 23, 0.22)";
    ctx.fillRect(-w * 0.5 + 6, cardY - cardH * 0.5 + 6, w, cardH);

    // Bright yellow hand-outlined ink placard
    ctx.fillStyle = COVER_PALETTE.yellow;
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, cardY - cardH * 0.5, w, cardH, 8);
    ctx.fill();
    ctx.stroke();

    // Crown zigzag pop burst upper-left of yellow box
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-w * 0.5 - 8, cardY - cardH * 0.4);
    ctx.lineTo(-w * 0.5 - 32, cardY - cardH * 0.85);
    ctx.lineTo(-w * 0.5 - 8, cardY - cardH * 0.72);
    ctx.lineTo(-w * 0.5 - 12, cardY - cardH * 1.15);
    ctx.lineTo(12 - w * 0.5, cardY - cardH * 0.68);
    ctx.stroke();

    const mainSz = TypographyEngine.fitFontSize(ctx, text, w - 34, 52, 30, COVER_FONTS.display, "700");
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.font = `700 ${mainSz}px ${COVER_FONTS.display}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, cardY + 2, w - 28);

    if (subtext) {
      const subSz = TypographyEngine.fitFontSize(ctx, subtext, w - 12, 42, 26, COVER_FONTS.marker, "700");
      ctx.font = `700 ${subSz}px ${COVER_FONTS.marker}`;
      ctx.strokeStyle = COVER_PALETTE.paper;
      ctx.lineWidth = 8;
      ctx.strokeText(subtext, 0, cardY + cardH * 0.5 + 34);
      ctx.fillStyle = COVER_PALETTE.ink;
      ctx.fillText(subtext, 0, cardY + cardH * 0.5 + 34);
    }
  } else if (style === "double-frame-gold") {
    ctx.fillStyle = "rgba(23, 23, 23, 0.16)";
    ctx.beginPath();
    ctx.roundRect(-w * 0.5 + 6, -h * 0.5 + 8, w, h, 14);
    ctx.fill();

    ctx.fillStyle = COVER_PALETTE.paperBright;
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 5.0;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 14);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = COVER_PALETTE.green;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5 + 7, -h * 0.5 + 7, w - 14, h - 14, 10);
    ctx.stroke();

    const bandW = w * 0.84;
    drawBrushSwatch(ctx, -bandW * 0.5, -h * 0.37, bandW, h * 0.42, COVER_PALETTE.yellow, seed, {
      alpha: 0.72,
      skew: 0,
    });

    if (subtext) {
      const sz1 = TypographyEngine.fitFontSize(ctx, text, w - 34, 52, 32, COVER_FONTS.display, "700");
      const sz2 = TypographyEngine.fitFontSize(ctx, subtext, w - 34, 40, 26, COVER_FONTS.display, "700");
      ctx.fillStyle = COVER_PALETTE.greenDeep;
      ctx.font = `700 ${sz1}px ${COVER_FONTS.display}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 0, -h * 0.16, w - 30);

      ctx.fillStyle = COVER_PALETTE.ink;
      ctx.font = `700 ${sz2}px ${COVER_FONTS.display}`;
      ctx.fillText(subtext, 0, h * 0.22, w - 30);
    } else {
      const lines = TypographyEngine.wrapTextLines(ctx, text, w - 34, 44, COVER_FONTS.display, "700", 2);
      const sz = TypographyEngine.fitFontSize(ctx, lines[0] || text, w - 36, 44, 28, COVER_FONTS.display, "700");
      ctx.fillStyle = COVER_PALETTE.ink;
      ctx.font = `700 ${sz}px ${COVER_FONTS.display}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lH = sz * 1.06;
      const sy = -((lines.length - 1) * lH) * 0.5 + 2;
      lines.forEach((ln, idx) => ctx.fillText(ln, 0, sy + idx * lH, w - 30));
    }

    drawFourPointSparkle(ctx, w * 0.5 + 18, h * 0.42, 16, COVER_PALETTE.ink, seed + 12);
  } else {
    drawBrushSwatch(ctx, -w * 0.5, -h * 0.5, w, h, COVER_PALETTE.yellow, seed, {
      alpha: 0.94,
      skew: 0,
    });
    drawBurstTicks(
      ctx,
      -w * 0.48,
      -h * 0.44,
      14,
      [-Math.PI * 0.85, -Math.PI * 0.65],
      COVER_PALETTE.ink,
      seed + 3
    );
    drawBurstTicks(
      ctx,
      w * 0.48,
      -h * 0.44,
      14,
      [-0.45, -0.2],
      COVER_PALETTE.ink,
      seed + 5
    );

    const lines = subtext
      ? [text, subtext]
      : TypographyEngine.wrapTextLines(ctx, text, w - 36, 52, COVER_FONTS.display, "700", 2);
    const sz = Math.min(
      54,
      ...lines.map((l) => TypographyEngine.fitFontSize(ctx, l, w - 38, 54, 30, COVER_FONTS.display, "700"))
    );
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.font = `700 ${sz}px ${COVER_FONTS.display}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lH = sz * 1.04;
    const sy = -((lines.length - 1) * lH) * 0.5 - 2;
    lines.forEach((ln, idx) => ctx.fillText(ln, 0, sy + idx * lH, w - 32));

    drawSweepingUnderline(ctx, -w * 0.42, h * 0.48, w * 0.42, h * 0.42, COVER_PALETTE.red, {
      double: true,
      thickness: 5.2,
      seed: seed + 17,
    });
  }

  ctx.restore();
  return {
    left: rect.cx - w * 0.5,
    top: rect.cy - h * 0.5,
    right: rect.cx + w * 0.5,
    bottom: rect.cy + h * 0.5,
  };
}

export function renderKeyLevelTag(ctx, text, cx, cy, targetX, targetY, color = COVER_PALETTE.red, seed = 815) {
  ctx.save();
  const sz = TypographyEngine.fitFontSize(ctx, text, 210, 30, 22, COVER_FONTS.marker, "700");
  ctx.font = `700 ${sz}px ${COVER_FONTS.marker}`;
  const tw = ctx.measureText(text).width;
  const w = Math.max(132, tw + 34);
  const h = 44;

  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.5, cy - h * 0.5, w, h, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 2);

  const sx = cx + 10;
  const sy = cy + h * 0.5 + 3;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(targetX, targetY);
  ctx.stroke();

  const ang = Math.atan2(targetY - sy, targetX - sx);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(targetX, targetY);
  ctx.lineTo(targetX - 13 * Math.cos(ang - 0.5), targetY - 13 * Math.sin(ang - 0.5));
  ctx.lineTo(targetX - 13 * Math.cos(ang + 0.5), targetY - 13 * Math.sin(ang + 0.5));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderStepBadge(ctx, stepNum, text, rect, opts = {}) {
  const angleRad = ((opts.angleDeg ?? 0) * Math.PI) / 180;
  const accent = opts.accent || COVER_PALETTE.green;
  const w = Math.max(240, rect.width);
  const h = Math.max(66, rect.height);

  ctx.save();
  ctx.translate(rect.cx, rect.cy);
  ctx.rotate(angleRad);

  ctx.fillStyle = "rgba(23, 23, 23, 0.12)";
  ctx.beginPath();
  ctx.roundRect(-w * 0.5 + 4, -h * 0.5 + 5, w, h, 12);
  ctx.fill();

  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 12);
  ctx.fill();
  ctx.stroke();

  const badgeCx = -w * 0.5 + 34;
  ctx.fillStyle = accent;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(badgeCx, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.font = `700 26px ${COVER_FONTS.display}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(stepNum), badgeCx, 1);

  const textAreaW = w - 80;
  const sz = TypographyEngine.fitFontSize(ctx, text, textAreaW, 30, 22, COVER_FONTS.marker, "700");
  const lines = TypographyEngine.wrapTextLines(ctx, text, textAreaW, sz, COVER_FONTS.marker, "700", 2);
  ctx.fillStyle = COVER_PALETTE.ink;
  ctx.font = `700 ${sz}px ${COVER_FONTS.marker}`;
  ctx.textAlign = "left";
  const lH = sz * 1.08;
  const sy = -((lines.length - 1) * lH) * 0.5 + 1;
  lines.forEach((ln, idx) => ctx.fillText(ln, badgeCx + 30, sy + idx * lH, textAreaW));

  ctx.restore();
  return {
    left: rect.cx - w * 0.5,
    top: rect.cy - h * 0.5,
    right: rect.cx + w * 0.5,
    bottom: rect.cy + h * 0.5,
  };
}
