import { clamp01, easeOutQuart, IG_SAFE, NOIR_PALETTE } from "./DarkDocPalette.js";

/**
 * Draw condensed dark-documentary headline block with highlighted keyword pill/underline.
 */
export function drawPlateHeadline(ctx, lines, cx, startY, opts = {}, reveal = 1) {
  if (reveal <= 0.01) return;
  const fontSize = opts.size || 74;
  const lineGap = opts.lineGap || Math.round(fontSize * 1.15);
  const align = opts.align || "center";
  const maxWidth = opts.maxWidth || 780;

  const r = easeOutQuart(reveal);
  const dy = (1 - r) * 18;

  ctx.save();
  ctx.globalAlpha *= r;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";

  for (let i = 0; i < lines.length; i++) {
    const item = typeof lines[i] === "string" ? { text: lines[i] } : lines[i];
    const y = startY + i * lineGap + dy;
    let sz = item.size || fontSize;
    ctx.font = `700 ${sz}px "Oswald", sans-serif`;
    while (ctx.measureText(item.text).width > maxWidth && sz > 36) {
      sz -= 3;
      ctx.font = `700 ${sz}px "Oswald", sans-serif`;
    }

    const tw = ctx.measureText(item.text).width;
    const bx = align === "left" ? cx : align === "right" ? cx - tw : cx - tw * 0.5;

    if (item.highlightColor) {
      const padX = 22;
      const boxH = sz * 1.20;
      const fillW = (tw + padX * 2) * Math.min(1, r * 1.15);
      ctx.fillStyle = item.highlightColor;
      ctx.beginPath();
      ctx.roundRect(bx - padX, y - boxH * 0.5, fillW, boxH, 10);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(3, 5, 10, 0.85)";
      ctx.fillText(item.text, cx + 3, y + 4);
    }

    ctx.fillStyle = item.color || NOIR_PALETTE.text;
    ctx.fillText(item.text, cx, y);

    if (item.underlineColor) {
      ctx.strokeStyle = item.underlineColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bx, y + sz * 0.56);
      ctx.lineTo(bx + tw * Math.min(1, r * 1.15), y + sz * 0.56);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Animated glassmorphic documentary statistic card with count-up number.
 */
export function drawStatCard(ctx, spec, reveal = 1) {
  if (reveal <= 0.01) return;
  const {
    x,
    y,
    w,
    h,
    tag = "VERIFIED DATA",
    valueNum = 54,
    valuePrefix = "",
    valueSuffix = "%",
    decimals = 0,
    headline = "",
    subtext = "",
    accent = NOIR_PALETTE.gold,
  } = spec;

  const r = easeOutQuart(reveal);
  const dy = (1 - r) * 26;
  const curNum = (valueNum * r).toFixed(decimals);

  ctx.save();
  ctx.globalAlpha *= r;
  ctx.translate(0, dy);

  // Dark frost glass card
  ctx.fillStyle = NOIR_PALETTE.card;
  ctx.strokeStyle = NOIR_PALETTE.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();

  // Left accent bar
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 18, 8, h - 36, 4);
  ctx.fill();

  // Tag
  ctx.font = `700 22px "Oswald", sans-serif`;
  ctx.fillStyle = accent;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(tag, x + 36, y + 36);

  // Big animated numeral
  const bigStr = `${valuePrefix}${curNum}${valueSuffix}`;
  ctx.font = `700 78px "Oswald", sans-serif`;
  ctx.fillStyle = NOIR_PALETTE.text;
  ctx.fillText(bigStr, x + 36, y + 104);

  // Headline & subtext
  if (headline) {
    ctx.font = `700 32px "Oswald", sans-serif`;
    ctx.fillStyle = NOIR_PALETTE.text;
    ctx.fillText(headline, x + 36, y + 166);
  }
  if (subtext) {
    ctx.font = `400 26px "Kalam", sans-serif`;
    ctx.fillStyle = NOIR_PALETTE.muted;
    ctx.fillText(subtext, x + 36, y + 206);
  }

  ctx.restore();
}

/**
 * Forensic comparison bars for documentary breakdowns.
 */
export function drawForensicBars(ctx, rows, bounds, reveal = 1) {
  if (reveal <= 0.01) return;
  const { x, y, w, rowGap = 96, title = "" } = bounds;
  const r = easeOutQuart(reveal);

  ctx.save();
  ctx.globalAlpha *= r;

  if (title) {
    ctx.font = `700 28px "Oswald", sans-serif`;
    ctx.fillStyle = NOIR_PALETTE.gold;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(title, x, y - 48);
  }

  rows.forEach((row, idx) => {
    const ry = y + idx * rowGap;
    const localR = clamp01((r - idx * 0.1) / 0.68);
    const eased = easeOutQuart(localR);
    const barW = Math.max(8, (w - 150) * (row.pct / 100) * eased);

    // Label top left
    ctx.font = `700 30px "Oswald", sans-serif`;
    ctx.fillStyle = NOIR_PALETTE.text;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(row.label, x, ry);

    // Right value
    const valStr = `${(row.pct * eased).toFixed(row.decimals ?? 1)}%`;
    ctx.font = `700 36px "Oswald", sans-serif`;
    ctx.fillStyle = row.color || NOIR_PALETTE.gold;
    ctx.textAlign = "right";
    ctx.fillText(valStr, x + w, ry);

    // Track bar
    ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
    ctx.beginPath();
    ctx.roundRect(x, ry + 26, w, 24, 12);
    ctx.fill();

    // Glowing fill bar
    ctx.save();
    ctx.shadowColor = row.color || NOIR_PALETTE.gold;
    ctx.shadowBlur = 14;
    ctx.fillStyle = row.color || NOIR_PALETTE.gold;
    ctx.beginPath();
    ctx.roundRect(x, ry + 26, barW, 24, 12);
    ctx.fill();
    ctx.restore();
  });

  ctx.restore();
}

/**
 * Animated glowing dark terminal price/retention curve with pulsing callout dot.
 */
export function drawDarkTrajectory(ctx, spec, progress = 1, t = 0) {
  if (progress <= 0.01) return;
  const { x, y, w, h, points, thresholdY = 0.52, thresholdLabel = "", endLabel = "" } = spec;
  const p = clamp01(progress);

  ctx.save();
  ctx.fillStyle = "rgba(10, 15, 29, 0.88)";
  ctx.strokeStyle = NOIR_PALETTE.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.stroke();

  // Horizontal dashed gridlines
  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
  ctx.setLineDash([6, 8]);
  for (let g = 1; g <= 3; g++) {
    const gy = y + (h * g) / 4;
    ctx.beginPath();
    ctx.moveTo(x + 24, gy);
    ctx.lineTo(x + w - 24, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Reference threshold line
  const ty = y + 36 + (h - 72) * thresholdY;
  ctx.save();
  ctx.strokeStyle = "rgba(245, 158, 11, 0.65)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.moveTo(x + 24, ty);
  ctx.lineTo(x + w - 24, ty);
  ctx.stroke();
  ctx.restore();

  if (thresholdLabel) {
    ctx.font = `700 22px "Oswald", sans-serif`;
    ctx.fillStyle = NOIR_PALETTE.gold;
    ctx.textAlign = "right";
    ctx.fillText(thresholdLabel, x + w - 28, ty - 14);
  }

  // Convert normalized points [(0..1, 0..1)] to screen points
  const pts = points.map(([nx, ny]) => [x + 36 + (w - 72) * nx, y + 36 + (h - 72) * ny]);
  const totalSeg = pts.length - 1;
  const maxFloat = p * totalSeg;
  const fullIdx = Math.floor(maxFloat);
  const frac = maxFloat - fullIdx;

  const drawn = pts.slice(0, fullIdx + 1);
  if (fullIdx < totalSeg) {
    const [x0, y0] = pts[fullIdx];
    const [x1, y1] = pts[fullIdx + 1];
    drawn.push([x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac]);
  }

  if (drawn.length >= 2) {
    // Crimson gradient fill under curve
    const area = ctx.createLinearGradient(0, y, 0, y + h);
    area.addColorStop(0, "rgba(239, 68, 68, 0.30)");
    area.addColorStop(1, "rgba(239, 68, 68, 0.0)");
    ctx.beginPath();
    ctx.moveTo(drawn[0][0], y + h - 22);
    for (const [px, py] of drawn) ctx.lineTo(px, py);
    ctx.lineTo(drawn[drawn.length - 1][0], y + h - 22);
    ctx.closePath();
    ctx.fillStyle = area;
    ctx.fill();

    // Glowing line stroke
    ctx.save();
    ctx.shadowColor = NOIR_PALETTE.crimson;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = NOIR_PALETTE.crimson;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(drawn[0][0], drawn[0][1]);
    for (let i = 1; i < drawn.length; i++) ctx.lineTo(drawn[i][0], drawn[i][1]);
    ctx.stroke();
    ctx.restore();

    const tip = drawn[drawn.length - 1];
    const pulse = 10 + Math.sin(t * 7) * 3;
    ctx.fillStyle = "rgba(239, 68, 68, 0.28)";
    ctx.beginPath();
    ctx.arc(tip[0], tip[1], pulse * 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = NOIR_PALETTE.text;
    ctx.beginPath();
    ctx.arc(tip[0], tip[1], 6, 0, Math.PI * 2);
    ctx.fill();

    if (endLabel && p > 0.85) {
      ctx.font = `700 28px "Oswald", sans-serif`;
      ctx.fillStyle = NOIR_PALETTE.crimson;
      ctx.textAlign = "right";
      ctx.fillText(endLabel, tip[0] - 14, tip[1] - 24);
    }
  }
  ctx.restore();
}

/**
 * Forensic classification stamp slam (e.g., "SEBI STUDY // 144 IPOs").
 */
export function drawClassificationStamp(ctx, text, cx, cy, angleDeg = -4, color = NOIR_PALETTE.crimson, reveal = 1) {
  if (reveal <= 0.01) return;
  const r = easeOutQuart(reveal);
  const scale = 1.42 - 0.42 * r;

  ctx.save();
  ctx.globalAlpha *= r;
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.scale(scale, scale);

  ctx.font = `700 28px "Oswald", sans-serif`;
  const tw = ctx.measureText(text).width + 40;
  const th = 48;

  ctx.fillStyle = "rgba(6, 9, 17, 0.86)";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-tw * 0.5, -th * 0.5, tw, th, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

/**
 * Clean top progress/chapter indicator safely within IG Reel bounds.
 */
export function drawChapterPill(ctx, label, stepNum, totalSteps) {
  const x = IG_SAFE.left;
  const y = IG_SAFE.top;
  const txt = `0${stepNum} / 0${totalSteps}  •  ${label}`;

  ctx.save();
  ctx.font = `700 22px "Oswald", sans-serif`;
  const tw = ctx.measureText(txt).width + 30;
  ctx.fillStyle = "rgba(13, 20, 36, 0.88)";
  ctx.strokeStyle = "rgba(245, 158, 11, 0.5)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x, y, tw, 38, 19);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = NOIR_PALETTE.gold;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(txt, x + 15, y + 19);
  ctx.restore();
}

/**
 * Glowing circular data ring for Frame-0 opening impact.
 */
export function drawCircularGauge(ctx, cx, cy, radius, pct, sublabel, color = NOIR_PALETTE.crimson, reveal = 1) {
  if (reveal <= 0.01) return;
  const r = easeOutQuart(reveal);
  const startA = -Math.PI * 0.5;
  const endA = startA + Math.PI * 2 * (pct / 100) * r;

  ctx.save();
  ctx.globalAlpha *= r;
  ctx.fillStyle = "rgba(10, 15, 29, 0.82)";
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = color;
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startA, endA);
  ctx.stroke();
  ctx.restore();

  ctx.font = `700 84px "Oswald", sans-serif`;
  ctx.fillStyle = NOIR_PALETTE.text;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${Math.round(pct * r)}%`, cx, cy - 10);

  if (sublabel) {
    ctx.font = `700 24px "Oswald", sans-serif`;
    ctx.fillStyle = NOIR_PALETTE.gold;
    ctx.fillText(sublabel, cx, cy + 52);
  }
  ctx.restore();
}
