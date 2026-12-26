import { COVER_PALETTE, COVER_FONTS } from "../config/BrandConfig.js";
import { CandlestickChart } from "../../CandlestickEngine.js";
import { drawTextWithHalo } from "../../RoughPrimitives.js";
import { drawExplosionBurst, drawLiquidityMetaphorStack, drawRupeeNotesAndCoins } from "./FinancialMetaphors.js";
import { drawBurstTicks, drawFourPointSparkle, drawLightningZap } from "./DecorativeElements.js";
import { renderKeyLevelTag } from "./CalloutRenderer.js";

function drawInkCandles(ctx, chartRect, candles, opts = {}) {
  const padL = opts.padL ?? 22;
  const padR = opts.padR ?? 22;
  const minVal = opts.minVal ?? 0;
  const maxVal = opts.maxVal ?? 100;
  const slots = Math.max(2, candles.length);
  const availW = Math.max(40, chartRect.width - padL - padR);
  const stepX = availW / Math.max(1, slots - 1);
  const bodyW = opts.bodyWidth ?? Math.max(10, Math.min(20, Math.floor(stepX * 0.56)));
  const span = Math.max(1, maxVal - minVal);
  const toY = (v) => chartRect.bottom - ((v - minVal) / span) * chartRect.height;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  candles.forEach((c, i) => {
    const o = c.o ?? c.open;
    const cl = c.c ?? c.close;
    const hi = c.h ?? c.high ?? Math.max(o, cl);
    const lo = c.l ?? c.low ?? Math.min(o, cl);
    const x = chartRect.left + padL + i * stepX;
    const yO = toY(o);
    const yC = toY(cl);
    const yH = toY(hi);
    const yL = toY(lo);
    const isBull = cl >= o;
    const topY = Math.min(yO, yC);
    const h = Math.max(8, Math.abs(yC - yO));

    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = opts.wickWidth ?? 2.6;
    ctx.beginPath();
    ctx.moveTo(x, yH);
    ctx.lineTo(x, topY);
    ctx.moveTo(x, topY + h);
    ctx.lineTo(x, yL);
    ctx.stroke();

    ctx.fillStyle = isBull ? (opts.bullFill || COVER_PALETTE.green) : (opts.bearFill || COVER_PALETTE.red);
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = opts.bodyStrokeWidth ?? 2.6;
    ctx.beginPath();
    ctx.rect(x - bodyW * 0.5, topY, bodyW, h);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();
  return {
    indexToX: (idx) => chartRect.left + padL + idx * stepX,
    valToY: toY,
  };
}

function drawPlotAreaFrame(ctx, rect, opts = {}) {
  const showAxes = opts.axes === true;
  ctx.save();
  // Soft inner graph grid fading toward margins (no harsh boxy walls!)
  ctx.strokeStyle = "rgba(23, 23, 23, 0.068)";
  ctx.lineWidth = 1.4;
  const cols = opts.cols ?? 6;
  const rows = opts.rows ?? 5;
  for (let c = 1; c < cols; c++) {
    const gx = rect.left + (rect.width * c) / cols;
    ctx.beginPath();
    ctx.moveTo(gx, rect.top);
    ctx.lineTo(gx, rect.bottom);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const gy = rect.top + (rect.height * r) / rows;
    ctx.beginPath();
    ctx.moveTo(rect.left, gy);
    ctx.lineTo(rect.right, gy);
    ctx.stroke();
  }

  if (showAxes) {
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(rect.left, rect.top - 10);
    ctx.lineTo(rect.left, rect.bottom);
    ctx.lineTo(rect.right + 10, rect.bottom);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Bold ink-outlined curved comic arrow with tapered shaft + ink rim shading lines.
 */
function drawThickOutlinedCurveArrow(ctx, p0, p1, p2, color = COVER_PALETTE.green, width = 16, headSize = 36) {
  const ang = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
  const tip = p2;
  const neck = [p2[0] - Math.cos(ang) * (headSize * 0.72), p2[1] - Math.sin(ang) * (headSize * 0.72)];

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = width + 7.5;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo(p1[0], p1[1], neck[0], neck[1]);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo(p1[0], p1[1], neck[0], neck[1]);
  ctx.stroke();

  const leftW = [tip[0] - headSize * Math.cos(ang - 0.52), tip[1] - headSize * Math.sin(ang - 0.52)];
  const rightW = [tip[0] - headSize * Math.cos(ang + 0.52), tip[1] - headSize * Math.sin(ang + 0.52)];
  ctx.fillStyle = color;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(tip[0], tip[1]);
  ctx.lineTo(leftW[0], leftW[1]);
  ctx.lineTo(neck[0], neck[1]);
  ctx.lineTo(rightW[0], rightW[1]);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDashedBranchArrow(ctx, p0, p1, p2, color, headSize = 22) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5.4;
  ctx.setLineDash([12, 10]);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
  ctx.stroke();

  ctx.setLineDash([]);
  const ang = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(p2[0], p2[1]);
  ctx.lineTo(p2[0] - headSize * Math.cos(ang - 0.48), p2[1] - headSize * Math.sin(ang - 0.48));
  ctx.lineTo(p2[0] - headSize * Math.cos(ang + 0.48), p2[1] - headSize * Math.sin(ang + 0.48));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export class ChartIllustrations {
  static render(ctx, chartSpec, seed = 500) {
    const { kind, rect, annotations = {}, branchTargets = [] } = chartSpec;

    if (kind === "shatter-breakout") {
      drawPlotAreaFrame(ctx, rect, { axes: true, cols: 7, rows: 5 });
      const resY = rect.top + rect.height * 0.28;
      const breakX = rect.left + rect.width * 0.70;
      ctx.save();
      ctx.strokeStyle = COVER_PALETTE.red;
      ctx.lineWidth = 4.6;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(rect.left + 8, resY);
      ctx.lineTo(breakX - 38, resY);
      ctx.moveTo(breakX + 46, resY);
      ctx.lineTo(rect.right - 6, resY);
      ctx.stroke();
      ctx.restore();

      const rally = CandlestickChart.synthesizeSwings(16, [
        { steps: 4, end: 24, wick: 5 },
        { steps: 4, end: 46, wick: 7 },
        { steps: 3, end: 40, wick: 6 },
        { steps: 4, end: 68, wick: 8 },
        { steps: 4, end: 94, wick: 7 },
      ], seed);
      const { indexToX, valToY } = drawInkCandles(ctx, rect, rally, { bodyWidth: 16, padL: 28, padR: 86 });

      drawExplosionBurst(ctx, breakX + 8, resY, 54, COVER_PALETTE.red, seed + 22);
      drawThickOutlinedCurveArrow(
        ctx,
        [rect.left + rect.width * 0.24, rect.bottom - 34],
        [rect.left + rect.width * 0.72, rect.bottom - rect.height * 0.24],
        [rect.right - 22, rect.top + 14],
        annotations.bearish ? COVER_PALETTE.red : COVER_PALETTE.green,
        15,
        36
      );

      drawFourPointSparkle(ctx, rect.right - 8, rect.top + 8, 22, COVER_PALETTE.ink, seed + 40);
      if (annotations.resistanceLabel) {
        drawTextWithHalo(ctx, annotations.resistanceLabel, rect.left + 125, resY - 22, {
          size: 30,
          color: COVER_PALETTE.redDeep,
        });
      }
      return { chartRect: rect, pointTarget: { x: indexToX(15), y: valToY(82) } };
    }

    if (kind === "three-paths-divergence") {
      drawPlotAreaFrame(ctx, rect, { axes: false, cols: 6, rows: 5 });

      const zoneY = rect.top + rect.height * 0.56;
      const zoneH = Math.max(40, rect.height * 0.14);
      const zoneX = rect.left + rect.width * 0.34;
      const zoneW = rect.width * 0.62;

      ctx.save();
      ctx.translate(zoneX + zoneW * 0.5, zoneY + zoneH * 0.5);
      ctx.rotate(-0.025);
      ctx.fillStyle = "rgba(232, 59, 54, 0.16)";
      ctx.strokeStyle = COVER_PALETTE.red;
      ctx.lineWidth = 3.2;
      ctx.fillRect(-zoneW * 0.5, -zoneH * 0.5, zoneW, zoneH);
      ctx.strokeRect(-zoneW * 0.5, -zoneH * 0.5, zoneW, zoneH);
      ctx.restore();

      const scenarioCandles = [
        { o: 88, c: 82, h: 94, l: 77 },
        { o: 82, c: 86, h: 90, l: 78 },
        { o: 86, c: 76, h: 89, l: 71 },
        { o: 76, c: 70, h: 80, l: 64 },
        { o: 70, c: 74, h: 79, l: 66 },
        { o: 74, c: 60, h: 77, l: 55 },
        { o: 60, c: 54, h: 64, l: 49 },
        { o: 54, c: 42, h: 58, l: 38 },
        { o: 42, c: 34, h: 46, l: 29 },
        { o: 34, c: 26, h: 38, l: 19 },
        { o: 26, c: 31, h: 37, l: 21 },
        { o: 31, c: 24, h: 39, l: 18 },
        { o: 24, c: 33, h: 38, l: 19 },
        { o: 33, c: 26, h: 36, l: 17 },
        { o: 26, c: 35, h: 41, l: 22 },
      ];
      drawInkCandles(ctx, rect, scenarioCandles, { bodyWidth: 14, padL: 12, padR: 20 });

      renderKeyLevelTag(
        ctx,
        annotations.zoneLabel || "KEY LEVEL",
        zoneX + zoneW * 0.42,
        zoneY - 72,
        zoneX + zoneW * 0.56,
        zoneY - 4,
        COVER_PALETTE.red,
        seed + 9
      );

      const originX = rect.right - 14;
      const originY = zoneY + zoneH * 0.25;
      const colors = [COVER_PALETTE.green, COVER_PALETTE.blue, COVER_PALETTE.red];
      const targets =
        branchTargets.length > 0
          ? branchTargets
          : [
              { x: rect.right + 125, y: rect.top + 38 },
              { x: rect.right + 125, y: rect.top + rect.height * 0.52 },
              { x: rect.right + 125, y: rect.bottom - 38 },
            ];

      targets.slice(0, 3).forEach((tPt, idx) => {
        const midX = (originX + tPt.x) * 0.5;
        const midY = idx === 1 ? originY + 6 : originY + (tPt.y - originY) * 0.48;
        drawDashedBranchArrow(ctx, [originX, originY], [midX, midY], [tPt.x, tPt.y], colors[idx % 3]);
      });

      return { chartRect: rect, pointTarget: { x: zoneX + zoneW * 0.35, y: zoneY + zoneH * 0.5 } };
    }

    if (kind === "liquidity-sweep-trap") {
      drawPlotAreaFrame(ctx, rect, { axes: false, cols: 6, rows: 5 });
      const glassY = rect.top + rect.height * 0.34;
      const bedY = rect.top + rect.height * 0.74;
      const cx = rect.cx;

      drawLiquidityMetaphorStack(ctx, cx, glassY, bedY, rect.width, seed);
      drawRupeeNotesAndCoins(ctx, cx + 18, glassY + (bedY - glassY) * 0.55, 1.08, seed + 5, "$");

      drawDashedBranchArrow(
        ctx,
        [cx - rect.width * 0.22, rect.top + 28],
        [cx - 32, glassY + 26],
        [cx - 10, bedY - 12],
        COVER_PALETTE.red,
        20
      );
      drawThickOutlinedCurveArrow(
        ctx,
        [cx + 6, bedY - 4],
        [cx + rect.width * 0.16, rect.top + rect.height * 0.56],
        [rect.right - 36, rect.top + 32],
        COVER_PALETTE.green,
        14,
        34
      );

      if (annotations.weakLabel) {
        drawTextWithHalo(ctx, annotations.weakLabel, cx - rect.width * 0.20, glassY - 20, {
          size: 27,
          color: COVER_PALETTE.redDeep,
        });
      }
      if (annotations.strongLabel) {
        drawTextWithHalo(ctx, annotations.strongLabel, cx + rect.width * 0.14, rect.bottom + 16, {
          size: 27,
          color: COVER_PALETTE.greenDeep,
        });
      }
      return { chartRect: rect, pointTarget: { x: cx, y: glassY + 42 } };
    }

    if (kind === "order-block-bos") {
      drawPlotAreaFrame(ctx, rect, { axes: true, cols: 7, rows: 5 });
      const bosY = rect.top + rect.height * 0.34;
      const obTopY = rect.top + rect.height * 0.64;
      const obBotY = rect.top + rect.height * 0.80;

      ctx.save();
      ctx.fillStyle = "rgba(21, 148, 71, 0.16)";
      ctx.strokeStyle = COVER_PALETTE.green;
      ctx.lineWidth = 3.2;
      ctx.fillRect(rect.left + 14, obTopY, rect.width - 28, obBotY - obTopY);
      ctx.strokeRect(rect.left + 14, obTopY, rect.width - 28, obBotY - obTopY);

      ctx.strokeStyle = COVER_PALETTE.blue;
      ctx.lineWidth = 3.4;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.moveTo(rect.left + 14, bosY);
      ctx.lineTo(rect.right - 14, bosY);
      ctx.stroke();
      ctx.restore();

      const obCandles = CandlestickChart.synthesizeSwings(56, [
        { steps: 3, end: 36, wick: 5 },
        { steps: 2, end: 22, wick: 7 },
        { steps: 3, end: 68, wick: 6 },
        { steps: 3, end: 32, wick: 5 },
        { steps: 3, end: 88, wick: 6 },
      ], seed + 7);
      const { indexToX, valToY } = drawInkCandles(ctx, rect, obCandles, { bodyWidth: 18, padL: 30, padR: 32 });

      drawThickOutlinedCurveArrow(
        ctx,
        [indexToX(9), valToY(32)],
        [indexToX(11.5), valToY(56)],
        [rect.right - 22, rect.top + 24],
        COVER_PALETTE.green,
        13,
        32
      );

      drawTextWithHalo(ctx, annotations.bosLabel || "BOS / BREAK", rect.left + 150, bosY - 22, {
        size: 30,
        color: COVER_PALETTE.blueDeep,
      });
      drawTextWithHalo(ctx, annotations.obLabel || "DEMAND ZONE", rect.right - 140, obBotY + 20, {
        size: 30,
        color: COVER_PALETTE.greenDeep,
      });
      return { chartRect: rect, pointTarget: { x: indexToX(8), y: obTopY } };
    }

    if (kind === "fomo-chase-trap") {
      drawPlotAreaFrame(ctx, rect, { axes: false, cols: 6, rows: 5 });
      const fomoCandles = CandlestickChart.synthesizeSwings(24, [
        { steps: 3, end: 42, wick: 4 },
        { steps: 4, end: 89, wick: 6 },
        { steps: 1, end: 86, wick: 8 },
        { steps: 4, end: 18, wick: 6 },
      ], seed + 13);
      const { indexToX, valToY } = drawInkCandles(ctx, rect, fomoCandles, { bodyWidth: 18, padL: 34, padR: 34 });

      const peakX = indexToX(7);
      const peakY = valToY(91);
      drawExplosionBurst(ctx, indexToX(9.8), valToY(38), 44, COVER_PALETTE.red, seed + 31);
      drawLightningZap(ctx, indexToX(11.2), valToY(52), 1.15, -10, COVER_PALETTE.ink);
      drawThickOutlinedCurveArrow(
        ctx,
        [peakX + 8, peakY + 8],
        [indexToX(9.0), valToY(68)],
        [indexToX(10.8), rect.bottom - 52],
        COVER_PALETTE.red,
        14,
        32
      );
      drawTextWithHalo(ctx, annotations.trapTag || "RETAIL BUY ✕", peakX, peakY - 26, {
        size: 30,
        color: COVER_PALETTE.redDeep,
      });
      return { chartRect: rect, pointTarget: { x: peakX, y: peakY } };
    }

    if (kind === "bull-vs-bear-pivot") {
      // Seamless open graph paper backdrop + bold horizontal dashed pivot line (NO boxy Excel rectangle!)
      drawPlotAreaFrame(ctx, rect, { axes: false, cols: 7, rows: 5 });
      const pivY = rect.top + rect.height * 0.50;

      // Bold dashed black horizontal PIVOT divider + right burst ticks
      ctx.save();
      ctx.strokeStyle = COVER_PALETTE.ink;
      ctx.lineWidth = 5.4;
      ctx.lineCap = "round";
      ctx.setLineDash([16, 15]);
      ctx.beginPath();
      ctx.moveTo(rect.left - 8, pivY);
      ctx.lineTo(rect.right + 8, pivY);
      ctx.stroke();
      ctx.restore();

      const splitX = rect.left + rect.width * 0.50;
      drawBurstTicks(ctx, splitX + 140, pivY, 16, [-0.55, -0.18, 0.22, 0.58], COVER_PALETTE.ink, seed + 44);

      // Left-half choppy pre-pivot consolidation OHLC candles
      const prePivot = [
        { o: 45, c: 39, h: 52, l: 33 },
        { o: 39, c: 47, h: 54, l: 36 },
        { o: 47, c: 53, h: 61, l: 42 },
        { o: 53, c: 46, h: 58, l: 40 },
        { o: 46, c: 41, h: 50, l: 32 },
        { o: 41, c: 49, h: 53, l: 37 },
        { o: 49, c: 37, h: 52, l: 32 },
        { o: 37, c: 45, h: 51, l: 33 },
        { o: 45, c: 50, h: 56, l: 40 },
        { o: 50, c: 43, h: 54, l: 39 },
        { o: 43, c: 51, h: 58, l: 41 },
      ];
      drawInkCandles(
        ctx,
        { left: rect.left, top: rect.top, width: rect.width * 0.45, bottom: rect.bottom, height: rect.height },
        prePivot,
        { bodyWidth: 12, padL: 16, padR: 8 }
      );

      // Upper-right BULL breakout candles + sweeping outlined green arrow + sparkles!
      const bullPathCandles = [
        { o: 51, c: 59, h: 64, l: 49 },
        { o: 59, c: 67, h: 72, l: 55 },
        { o: 67, c: 62, h: 74, l: 59 },
        { o: 62, c: 71, h: 77, l: 60 },
        { o: 71, c: 66, h: 76, l: 63 },
        { o: 66, c: 77, h: 83, l: 64 },
        { o: 77, c: 84, h: 90, l: 74 },
        { o: 84, c: 93, h: 98, l: 81 },
      ];
      const bullZone = {
        left: splitX + 6,
        top: rect.top,
        width: rect.width * 0.40,
        bottom: pivY - 8,
        height: pivY - rect.top - 8,
      };
      drawInkCandles(ctx, bullZone, bullPathCandles, { bodyWidth: 13, padL: 6, padR: 18, minVal: 46, maxVal: 102 });

      drawThickOutlinedCurveArrow(
        ctx,
        [splitX + rect.width * 0.14, pivY - 22],
        [splitX + rect.width * 0.30, pivY - rect.height * 0.16],
        [rect.right - 14, rect.top + 26],
        COVER_PALETTE.green,
        15,
        36
      );
      drawFourPointSparkle(ctx, splitX + rect.width * 0.18, rect.top + 54, 18, COVER_PALETTE.ink, seed + 61);
      drawFourPointSparkle(ctx, rect.right - 6, pivY - 78, 15, COVER_PALETTE.ink, seed + 62);

      // Lower-right BEAR breakdown candles + sweeping outlined red arrow + lightning zaps!
      const bearPathCandles = [
        { o: 49, c: 39, h: 51, l: 33 },
        { o: 39, c: 31, h: 43, l: 26 },
        { o: 31, c: 36, h: 40, l: 28 },
        { o: 36, c: 25, h: 38, l: 21 },
        { o: 25, c: 29, h: 33, l: 22 },
        { o: 29, c: 19, h: 31, l: 15 },
        { o: 19, c: 13, h: 24, l: 9 },
        { o: 13, c: 6, h: 17, l: 2 },
      ];
      const bearZone = {
        left: splitX + 6,
        top: pivY + 12,
        width: rect.width * 0.40,
        bottom: rect.bottom,
        height: rect.bottom - (pivY + 12),
      };
      drawInkCandles(ctx, bearZone, bearPathCandles, { bodyWidth: 13, padL: 6, padR: 18, minVal: 0, maxVal: 54 });

      drawThickOutlinedCurveArrow(
        ctx,
        [splitX + rect.width * 0.14, pivY + 22],
        [splitX + rect.width * 0.30, pivY + rect.height * 0.16],
        [rect.right - 14, rect.bottom - 24],
        COVER_PALETTE.red,
        15,
        36
      );
      drawLightningZap(ctx, splitX + 8, pivY + 94, 0.95, 18, COVER_PALETTE.ink);
      drawLightningZap(ctx, rect.right - 12, pivY + 78, 1.0, -24, COVER_PALETTE.ink);

      // Center thick dark PIVOT pill anchored directly on split point
      if (annotations.pivotLabel) {
        ctx.save();
        ctx.font = `700 32px ${COVER_FONTS.display}`;
        const tw = ctx.measureText(annotations.pivotLabel).width;
        const pw = Math.min(310, Math.max(200, tw + 40));
        const px = rect.cx - 10;
        ctx.fillStyle = "rgba(23, 23, 23, 0.16)";
        ctx.beginPath();
        ctx.roundRect(px - pw * 0.5 + 4, pivY - 22, pw, 52, 13);
        ctx.fill();

        ctx.fillStyle = COVER_PALETTE.ink;
        ctx.strokeStyle = COVER_PALETTE.paperBright;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.roundRect(px - pw * 0.5, pivY - 26, pw, 52, 13);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = COVER_PALETTE.paperBright;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(annotations.pivotLabel, px, pivY + 1, pw - 18);
        ctx.restore();
      }
      return { chartRect: rect, pointTarget: { x: splitX + 20, y: pivY - 8 } };
    }

    // Educational Playbook Chart
    drawPlotAreaFrame(ctx, rect, { axes: true, cols: 6, rows: 5 });
    const lidY = rect.top + rect.height * 0.50;
    const baseY = rect.top + rect.height * 0.72;
    ctx.save();
    ctx.fillStyle = "rgba(52, 124, 203, 0.12)";
    ctx.strokeStyle = COVER_PALETTE.blue;
    ctx.lineWidth = 3.0;
    ctx.fillRect(rect.left + 14, lidY, rect.width * 0.48, baseY - lidY);
    ctx.strokeRect(rect.left + 14, lidY, rect.width * 0.48, baseY - lidY);
    ctx.restore();

    const eduCandles = CandlestickChart.synthesizeSwings(32, [
      { steps: 4, end: 46, wick: 5 },
      { steps: 2, end: 36, wick: 4 },
      { steps: 2, end: 62, wick: 5 },
      { steps: 2, end: 48, wick: 4 },
      { steps: 3, end: 84, wick: 6 },
    ], seed + 19);
    const { indexToX, valToY } = drawInkCandles(ctx, rect, eduCandles, { bodyWidth: 16, padL: 24, padR: 28 });

    drawThickOutlinedCurveArrow(
      ctx,
      [indexToX(8.4), valToY(66)],
      [indexToX(10.0), valToY(90)],
      [rect.right - 16, rect.top + 14],
      COVER_PALETTE.green,
      12,
      30
    );
    drawFourPointSparkle(ctx, rect.right - 12, rect.top + 14, 18, COVER_PALETTE.green, seed + 55);
    drawTextWithHalo(ctx, annotations.entryLabel || "RETEST ✓", indexToX(8.4), valToY(34) + 28, {
      size: 29,
      color: COVER_PALETTE.greenDeep,
    });
    return { chartRect: rect, pointTarget: { x: indexToX(8.5), y: lidY } };
  }
}
