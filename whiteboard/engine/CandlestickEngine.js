import {
  PALETTE,
  PAPER_SKETCH_PALETTE,
  clamp01,
  easeOutQuart,
  easeSpringSettled,
  drawTextWithHalo,
  createSketchLine,
  createSketchRect,
  createSketchCircle,
  createHatchedBand,
  createSketchCurveArrow,
  createSketchCandlesticks,
  createSketchBracketPath,
  createZoneRect,
  createPerspectiveGlassSlab,
  createPerspectiveBedrockSlab,
} from "./RoughPrimitives.js";

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / Math.max(0.0001, b - a));
  return t * t * (3 - 2 * t);
}

function formatPriceNumber(price) {
  const n = Number(price);
  if (!Number.isFinite(n)) return String(price);
  const abs = Math.abs(n);
  const hasDec = Math.round(abs * 100) % 100 !== 0;
  return n.toLocaleString("en-US", {
    minimumFractionDigits: hasDec ? 1 : 0,
    maximumFractionDigits: hasDec ? 2 : 0,
  });
}

function computeNiceTicks(minPrice, maxPrice, targetCount = 5) {
  const span = Math.max(1, maxPrice - minPrice);
  const rawStep = span / Math.max(2, targetCount - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  let niceNorm = 1;
  if (norm <= 1.2) niceNorm = 1;
  else if (norm <= 2.2) niceNorm = 2;
  else if (norm <= 3.2) niceNorm = 2.5;
  else if (norm <= 5.5) niceNorm = 5;
  else niceNorm = 10;
  const step = niceNorm * mag;

  const first = Math.ceil(minPrice / step) * step;
  const ticks = [];
  for (let v = first; v <= maxPrice + step * 0.001; v += step) {
    ticks.push(Math.round(v * 100) / 100);
  }
  return ticks;
}

function derivePriceBounds(candles, keyLevels, fallbackMin = 25300, fallbackMax = 26350) {
  const values = [];
  for (const c of candles || []) {
    const lo = c.l ?? c.low ?? c.c ?? c.close;
    const hi = c.h ?? c.high ?? c.c ?? c.close;
    if (Number.isFinite(lo)) values.push(lo);
    if (Number.isFinite(hi)) values.push(hi);
  }
  for (const lv of keyLevels || []) {
    if (Number.isFinite(lv.price)) values.push(lv.price);
    if (Number.isFinite(lv.priceLow)) values.push(lv.priceLow);
    if (Number.isFinite(lv.priceHigh)) values.push(lv.priceHigh);
  }
  if (!values.length) return [fallbackMin, fallbackMax];
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = Math.max(15, (rawMax - rawMin) * 0.14);
  return [Math.floor(rawMin - pad), Math.ceil(rawMax + pad)];
}

/**
 * Pure-2D hand-drawn OHLC & Projected Candlestick Chart Engine with integrated
 * X/Y coordinate spines, dashed price grid, two-tier Y-axis price levels & pills,
 * time/session X-axis ticks, and screen-space pan/zoom Y-axis pinning.
 */
export class CandlestickChart {
  constructor(opts = {}) {
    const cw = opts.canvasWidth ?? 1080;
    const ch = opts.canvasHeight ?? 1920;
    const isVert = ch > cw;
    const boardOffset = (opts.boardIndex ?? 0) * cw;

    this.canvasWidth = cw;
    this.canvasHeight = ch;
    this.boardOffset = boardOffset;
    this.isVert = isVert;

    // Safe-zone chart bounds: at 1080x1920 stay strictly within x: 54..940 and y: 340..1360
    const safeMinX = boardOffset + (isVert ? 54 : 80);
    const safeMaxX = boardOffset + (isVert ? 940 : cw - 96);
    const safeMinY = isVert ? 340 : 195;
    const safeMaxY = isVert ? 1360 : ch - 180;

    this.gutterLeft = Math.max(safeMinX, opts.gutterLeft ?? boardOffset + (isVert ? 54 : 80));
    const defaultSpineX = boardOffset + (isVert ? 188 : 225);
    this.axisX = Math.min(safeMaxX - 140, Math.max(safeMinX + 90, opts.axisX ?? opts.left ?? defaultSpineX));
    this.left = this.axisX;

    this.top = Math.max(safeMinY, opts.top ?? (isVert ? 360 : 210));
    const requestedRight = opts.right ?? (opts.width != null ? this.left + opts.width : safeMaxX);
    this.right = Math.min(safeMaxX, Math.max(this.left + 120, requestedRight));
    this.width = this.right - this.left;

    const requestedBottom = opts.bottom ?? (opts.height != null ? this.top + opts.height : (isVert ? 995 : 810));
    this.bottom = Math.min(safeMaxY, Math.max(this.top + 140, requestedBottom));
    this.height = this.bottom - this.top;

    this.candles = Array.isArray(opts.candles) ? opts.candles : [];
    this.keyLevels = Array.isArray(opts.keyLevels) ? opts.keyLevels : [];

    const range = Array.isArray(opts.priceRange) && opts.priceRange.length === 2
      ? opts.priceRange
      : opts.minPrice != null && opts.maxPrice != null
        ? [opts.minPrice, opts.maxPrice]
        : derivePriceBounds(this.candles, this.keyLevels);

    this.minPrice = Number(range[0]);
    this.maxPrice = Number(range[1]);

    this.padLeft = opts.padLeft ?? 22;
    this.padRight = opts.padRight ?? 20;
    this.totalSlots = Math.max(4, opts.totalSlots ?? (this.candles.length ? this.candles.length + 4 : 18));
    this.bodyWidth =
      opts.bodyWidth ??
      Math.max(12, Math.min(26, Math.floor(((this.width - this.padLeft - this.padRight) / this.totalSlots) * 0.56)));

    this.paperColor = opts.paperColor || PALETTE.paper;
    this.inkColor = opts.inkColor || PALETTE.ink;

    // Auto Y ticks & X session/time labels
    this.yTicks = Array.isArray(opts.yTicks)
      ? opts.yTicks
      : computeNiceTicks(this.minPrice, this.maxPrice, opts.yTickCount ?? 5);

    const rawXLabels = opts.xLabels || [];
    this.xLabels = rawXLabels.map((lbl, idx) => {
      if (typeof lbl === "string") {
        const slot = rawXLabels.length === 1 ? 0 : (idx / (rawXLabels.length - 1)) * (this.totalSlots - 1);
        return { slot, text: lbl, highlight: false };
      }
      return {
        slot: lbl.slot ?? lbl.index ?? idx,
        text: lbl.text || "",
        highlight: Boolean(lbl.highlight),
        color: lbl.color || null,
      };
    });
  }

  priceToY(price) {
    const span = Math.max(0.0001, this.maxPrice - this.minPrice);
    const frac = (price - this.minPrice) / span;
    return this.top + this.height * (1 - frac);
  }

  yToPrice(y) {
    const frac = 1 - (y - this.top) / Math.max(1, this.height);
    return this.minPrice + frac * (this.maxPrice - this.minPrice);
  }

  indexToX(slotIndex) {
    const usableW = Math.max(40, this.width - this.padLeft - this.padRight);
    const step = usableW / Math.max(1, this.totalSlots - 1);
    return this.left + this.padLeft + slotIndex * step;
  }

  slotX(slotIndex) {
    return this.indexToX(slotIndex);
  }

  get slotSpacing() {
    const usableW = Math.max(40, this.width - this.padLeft - this.padRight);
    return usableW / Math.max(1, this.totalSlots - 1);
  }

  /**
   * Generate realistic hand-drawn OHLC candlesticks along key swing anchors.
   */
  static synthesizeSwings(startPrice, anchors, seed = 401) {
    let s = seed;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    const candles = [];
    let cur = startPrice;
    for (const seg of anchors) {
      const steps = Math.max(1, seg.steps || 3);
      const totalMove = seg.end - cur;
      const stepDelta = totalMove / steps;
      const wickAmp = seg.wick ?? Math.max(8, Math.abs(stepDelta) * 0.65);

      for (let i = 0; i < steps; i++) {
        const isFinal = i === steps - 1;
        const jitter = (rand() - 0.5) * wickAmp * 0.7;
        const pullback = !isFinal && steps >= 3 && i % 3 === 1 ? -stepDelta * 0.75 : 0;
        const o = cur;
        const nextC = isFinal ? seg.end : cur + stepDelta + pullback + jitter;
        const c = Math.round(nextC * 100) / 100;
        const hi = Math.max(o, c) + (0.25 + rand() * 0.75) * wickAmp;
        const lo = Math.min(o, c) - (0.25 + rand() * 0.75) * wickAmp;
        candles.push({
          o: Math.round(o * 100) / 100,
          c,
          h: Math.round(hi * 100) / 100,
          l: Math.round(lo * 100) / 100,
        });
        cur = c;
      }
      cur = seg.end;
    }
    return candles;
  }

  /**
   * Historical OHLC candlesticks (hollow #F6F2E4 bull / solid #181818 bear, 2.5px ink outline + exact wicks).
   */
  buildHistoricalCandles(candles = this.candles, opts = {}) {
    const startSlot = opts.startSlot ?? 0;
    return createSketchCandlesticks(
      this.indexToX(startSlot),
      (p) => this.priceToY(p),
      opts.spacing ?? this.slotSpacing,
      candles,
      {
        ink: this.inkColor,
        bullFill: opts.bullFill || this.paperColor,
        bearFill: opts.bearFill || this.inkColor,
        bodyWidth: opts.bodyWidth ?? this.bodyWidth,
        strokeWidth: opts.strokeWidth ?? 2.5,
        wickWidth: opts.wickWidth ?? 2.4,
        seed: opts.seed || 611,
      }
    );
  }

  /**
   * Projected scenario OHLC candlesticks in semantic accent color (#1D5BA6 blue, #C82828 red, #15803D green).
   */
  buildProjectedCandles(startSlot, startPrice, anchors, opts = {}) {
    const color = opts.color || PALETTE.blue;
    const candles = CandlestickChart.synthesizeSwings(startPrice, anchors, opts.seed || 733);
    const tintFill = opts.upFill || PALETTE.paper;
    return createSketchCandlesticks(
      this.indexToX(startSlot),
      (p) => this.priceToY(p),
      opts.spacing ?? this.slotSpacing,
      candles,
      {
        ink: color,
        bullStroke: color,
        bearStroke: color,
        bullFill: tintFill,
        bearFill: color,
        penColor: color,
        bodyWidth: opts.bodyWidth ?? Math.max(11, this.bodyWidth * 0.85),
        strokeWidth: opts.strokeWidth ?? 2.5,
        wickWidth: opts.wickWidth ?? 2.3,
        seed: opts.seed || 733,
      }
    );
  }

  /**
   * Hand-drawn Frame-1 X/Y coordinate frame (3px organic Y spine, 3px X baseline, ticks & 12% dashed grid).
   */
  buildAxesLayer(opts = {}) {
    const stroke = opts.color || this.inkColor;
    const seed = opts.seed ?? 501;
    const ySpine = createSketchLine(this.axisX, this.bottom + 4, this.axisX, this.top - 8, {
      stroke,
      strokeWidth: 3.1,
      roughness: 0.9,
      seed,
    });
    const xBase = createSketchLine(this.axisX - 6, this.bottom, this.right + 4, this.bottom, {
      stroke,
      strokeWidth: 3.1,
      roughness: 0.9,
      seed: seed + 1,
    });

    const yGridLines = this.yTicks
      .filter((val) => {
        const y = this.priceToY(val);
        return y >= this.top - 2 && y <= this.bottom - 14;
      })
      .map((val, i) => ({
        val,
        y: this.priceToY(val),
        tick: createSketchLine(this.axisX - 9, this.priceToY(val), this.axisX, this.priceToY(val), {
          stroke,
          strokeWidth: 2.6,
          roughness: 0.5,
          seed: seed + 20 + i,
          disableMultiStroke: true,
        }),
        grid: createSketchLine(this.axisX + 3, this.priceToY(val), this.right, this.priceToY(val), {
          stroke,
          strokeWidth: 1.8,
          dash: [8, 9],
          roughness: 0.65,
          seed: seed + 80 + i,
          disableMultiStroke: true,
        }),
      }));

    const xTicks = this.xLabels.map((lbl, i) => {
      const tx = this.indexToX(lbl.slot);
      return {
        ...lbl,
        x: tx,
        tick: createSketchLine(tx, this.bottom, tx, this.bottom + 9, {
          stroke: lbl.highlight ? lbl.color || PALETTE.blue : stroke,
          strokeWidth: 2.5,
          roughness: 0.45,
          seed: seed + 140 + i,
          disableMultiStroke: true,
        }),
      };
    });

    return {
      penColor: stroke,
      draw: (ctx, progress = 1) => {
        const p = clamp01(progress);
        if (p <= 0.01) return;

        ySpine.draw(ctx, clamp01(p / 0.45));
        xBase.draw(ctx, clamp01((p - 0.15) / 0.5));

        const gP = clamp01((p - 0.3) / 0.7);
        if (gP > 0.01) {
          for (const g of yGridLines) {
            ctx.save();
            ctx.globalAlpha *= 0.12;
            g.grid.draw(ctx, gP);
            ctx.restore();
            g.tick.draw(ctx, gP);
          }
          for (const xt of xTicks) {
            xt.tick.draw(ctx, gP);
          }
        }
      },
      getTip: (progress = 0.5) => {
        const p = clamp01(progress);
        if (p < 0.45) return ySpine.getTip(clamp01(p / 0.45));
        if (p < 0.75) return xBase.getTip(clamp01((p - 0.45) / 0.3));
        return null;
      },
    };
  }

  #activeLevelsAt(t, forceComplete) {
    return this.keyLevels.filter((lv) => {
      if (forceComplete) return lv.showOnCover !== false && (!lv.hideAfter || lv.persistOnEnd);
      const start = lv.showFrom ?? 0;
      const hidden = lv.hideAfter != null && t >= lv.hideAfter;
      return t >= start && !hidden;
    });
  }

  #drawBasePriceTicks(ctx, axisScreenX, t, forceComplete, yMapFn, gutterMinX, bounds = null) {
    const active = this.#activeLevelsAt(t, forceComplete);
    const pillYs = active.map((lv) => yMapFn(lv.price ?? ((lv.priceLow + lv.priceHigh) * 0.5)));
    const minY = bounds?.top ?? this.top - 4;
    const maxY = bounds?.bottom ?? this.bottom - 10;

    for (const val of this.yTicks) {
      const y = yMapFn(val);
      if (y < minY || y > maxY) continue;
      // Avoid collision with highlighted price pills (40px pill height + 16px half numeral)
      if (pillYs.some((py) => Math.abs(py - y) < 46)) continue;

      const labelX = Math.max(gutterMinX + 4, axisScreenX - 13);
      drawTextWithHalo(
        ctx,
        formatPriceNumber(val),
        labelX,
        y,
        {
          size: 32,
          minSize: 32,
          color: "rgba(24, 24, 24, 0.86)",
          align: "right",
          haloWidth: 6,
          haloColor: this.paperColor,
        },
        1
      );
    }
  }

  #drawPricePillTag(ctx, lv, axisScreenX, y, gutterMinX, alpha = 1) {
    if (alpha <= 0.02) return;
    const text = lv.label || formatPriceNumber(lv.price);
    const fill = lv.color || this.inkColor;
    const textColor = lv.textColor || PALETTE.paper;

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = '700 32px "Kalam", "Patrick Hand", sans-serif';
    let fontSize = 32;
    let tw = ctx.measureText(text).width;
    const maxPillW = Math.max(78, axisScreenX - gutterMinX - 4);
    if (tw + 16 > maxPillW) {
      fontSize = Math.max(26, Math.floor((32 * (maxPillW - 16)) / Math.max(1, tw)));
      ctx.font = `700 ${fontSize}px "Kalam", "Patrick Hand", sans-serif`;
      tw = ctx.measureText(text).width;
    }

    const pw = Math.min(maxPillW, Math.ceil(tw + 16));
    const ph = 40;
    const px = axisScreenX - pw - 5;
    const py = y - ph * 0.5;

    // Cream halo behind pill outline
    ctx.fillStyle = this.paperColor;
    ctx.beginPath();
    ctx.roundRect(px - 2, py - 2, pw + 8, ph + 4, 8);
    ctx.fill();

    // Solid semantic pill box with sharp pointer notch meeting Y-axis spine
    ctx.fillStyle = fill;
    ctx.strokeStyle = this.inkColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px + 7, py);
    ctx.lineTo(px + pw - 2, py);
    ctx.lineTo(axisScreenX - 1, y);
    ctx.lineTo(px + pw - 2, py + ph);
    ctx.lineTo(px + 7, py + ph);
    ctx.quadraticCurveTo(px, py + ph, px, py + ph - 7);
    ctx.lineTo(px, py + 7);
    ctx.quadraticCurveTo(px, py, px + 7, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, px + (pw - 2) * 0.5, y + 1);
    ctx.restore();
  }

  /**
   * Render Y-axis base scale ticks, highlighted key-level dashed lines & pills, and X-axis time labels
   * inside chart world space. Call `drawPinnedYAxis()` in screen space when camera pans horizontally.
   */
  renderAxisLabelsAndLevels(ctx, t, forceComplete = false, opts = {}) {
    const rev = clamp01(opts.baseReveal ?? 1);
    if (rev <= 0.01) return;

    ctx.save();
    ctx.globalAlpha *= rev;

    // 1. Base scale numerals on left Y-gutter (skipped when drawn screen-pinned during camera pan)
    if (!opts.skipYLabels) {
      this.#drawBasePriceTicks(ctx, this.axisX, t, forceComplete, (p) => this.priceToY(p), this.gutterLeft);
    }

    // 2. X-axis session/time labels cleanly aligned below baseline (30-32px)
    const xLabelY = this.bottom + 28;
    for (const lbl of this.xLabels) {
      const lx = this.indexToX(lbl.slot);
      if (lbl.highlight) {
        const badgeColor = lbl.color || PALETTE.blue;
        ctx.save();
        ctx.font = '700 30px "Kalam", "Patrick Hand", sans-serif';
        const tw = ctx.measureText(lbl.text).width;
        const bw = tw + 18;
        ctx.fillStyle = "rgba(244, 180, 70, 0.34)";
        ctx.beginPath();
        ctx.roundRect(lx - bw * 0.5, xLabelY - 17, bw, 34, 8);
        ctx.fill();
        ctx.restore();
        drawTextWithHalo(ctx, lbl.text, lx, xLabelY, { size: 30, minSize: 30, color: badgeColor, haloWidth: 5 });
      } else {
        drawTextWithHalo(ctx, lbl.text, lx, xLabelY, {
          size: 30,
          minSize: 30,
          color: "rgba(24, 24, 24, 0.85)",
          haloWidth: 5,
        });
      }
    }

    // 3. Highlighted key levels: dashed guide across candles + optional Y-axis pill tags
    const active = this.#activeLevelsAt(t, forceComplete);
    for (const lv of active) {
      const showFrom = lv.showFrom ?? 0;
      const revealU = forceComplete || showFrom <= 0.05 ? 1 : easeOutQuart(clamp01((t - showFrom) / 0.28));
      const lvPrice = lv.price ?? (lv.priceLow + lv.priceHigh) * 0.5;
      const ly = this.priceToY(lvPrice);
      const lvColor = lv.color || this.inkColor;

      // Dashed horizontal price line extending cleanly across chart plot area
      ctx.save();
      ctx.globalAlpha *= revealU * (lv.lineAlpha ?? 0.65);
      ctx.strokeStyle = lvColor;
      ctx.lineWidth = lv.lineWidth ?? 2.4;
      ctx.setLineDash(lv.dash || [11, 9]);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(this.axisX + 4, ly);
      ctx.lineTo(this.right, ly);
      ctx.stroke();
      ctx.restore();

      if (lv.tag) {
        drawTextWithHalo(
          ctx,
          lv.tag,
          this.right - 8,
          ly - 17,
          { size: 30, minSize: 30, color: lvColor, align: "right", haloWidth: 6 },
          revealU
        );
      }

      if (!opts.skipYLabels) {
        this.#drawPricePillTag(ctx, lv, this.axisX, ly, this.gutterLeft, revealU);
      }
    }

    ctx.restore();
  }

  /**
   * Pin the Y-axis spine, base scale numbers & highlighted price pills cleanly in screen space
   * whenever the camera pans horizontally or zooms in (`cam.zoom > 1.015`), clipped cleanly
   * inside mobile HUD safe bounds (`hudTop..hudBot`) so numerals never hit logos or captions.
   */
  drawPinnedYAxis(ctx, cam, screenWidth, t, forceComplete = false, opts = {}) {
    const alpha = clamp01(opts.opacity ?? 1);
    if (alpha <= 0.02) return;
    const pinnedAnchorX = opts.pinnedX ?? (this.isVert ? 188 : 225);
    const gutterMinX = opts.gutterMinX ?? (this.isVert ? 54 : 80);
    const hudTop = opts.hudTop ?? (this.isVert ? 174 : 74);
    const hudBot = opts.hudBot ?? (this.isVert ? Math.min(this.canvasHeight * 0.74, 1416) : this.canvasHeight * 0.84);
    const camZoom = cam.zoom ?? 1;

    const worldSpineScreenX = screenWidth * 0.5 + (this.axisX - cam.x) * camZoom;
    const shouldPinLeft = worldSpineScreenX < pinnedAnchorX - 4;
    const activeX = shouldPinLeft ? pinnedAnchorX : worldSpineScreenX;
    const activeGutterMin = shouldPinLeft ? gutterMinX : activeX - (this.axisX - this.gutterLeft);

    const screenYOf = (p) => this.canvasHeight * 0.5 + (this.priceToY(p) - cam.y) * camZoom;
    const screenTop = screenYOf(this.maxPrice);
    const screenBot = screenYOf(this.minPrice);
    const veilBot = opts.veilBot ?? (this.isVert ? this.canvasHeight * 0.748 : this.canvasHeight * 0.845);
    const clipTop = Math.max(screenTop - 8, hudTop);
    const clipBot = Math.min(screenBot + 4, hudBot);
    if (clipBot <= clipTop + 8) return;

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.beginPath();
    ctx.rect(0, hudTop - 16, Math.max(pinnedAnchorX, worldSpineScreenX) + 28, Math.max(10, veilBot - hudTop + 34));
    ctx.clip();

    // Paint archival paper veil & pinned 3px spine ONLY when world Y-axis scrolled off-left (< pinnedAnchorX)
    if (shouldPinLeft) {
      const veilTop = Math.max(hudTop - 14, screenTop - 22);
      const veilStop = Math.min(veilBot, Math.max(clipBot + 16, screenBot + 36));
      const grad = ctx.createLinearGradient(0, 0, pinnedAnchorX + 16, 0);
      grad.addColorStop(0, "rgba(246, 242, 228, 0.99)");
      grad.addColorStop(0.82, "rgba(246, 242, 228, 0.98)");
      grad.addColorStop(1, "rgba(246, 242, 228, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, veilTop, pinnedAnchorX + 16, Math.max(20, veilStop - veilTop));

      // Pinned 3px vertical spine (stays crisp without zoom bloat)
      ctx.strokeStyle = this.inkColor;
      ctx.lineWidth = 3.0;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(pinnedAnchorX, clipBot);
      ctx.lineTo(pinnedAnchorX, clipTop);
      ctx.stroke();

      for (const val of this.yTicks) {
        const sy = screenYOf(val);
        if (sy < clipTop || sy > clipBot - 6) continue;
        ctx.beginPath();
        ctx.moveTo(pinnedAnchorX - 8, sy);
        ctx.lineTo(pinnedAnchorX, sy);
        ctx.stroke();
      }
    }

    this.#drawBasePriceTicks(ctx, activeX, t, forceComplete, screenYOf, activeGutterMin, {
      top: clipTop,
      bottom: clipBot - 6,
    });

    const activeLevels = this.#activeLevelsAt(t, forceComplete);
    for (const lv of activeLevels) {
      const showFrom = lv.showFrom ?? 0;
      const revealU = forceComplete || showFrom <= 0.05 ? 1 : easeOutQuart(clamp01((t - showFrom) / 0.28));
      const lvPrice = lv.price ?? (lv.priceLow + lv.priceHigh) * 0.5;
      const sy = screenYOf(lvPrice);
      if (sy < hudTop - 4 || sy > hudBot + 4) continue;
      this.#drawPricePillTag(ctx, lv, activeX, sy, activeGutterMin, revealU);
    }

    ctx.restore();
  }

  /**
   * Bold hand-drawn directional scenario curve arrow mapped from [{ slot, price }, ...].
   */
  buildScenarioArrow(waypoints, opts = {}) {
    const pts = waypoints.map((pt) =>
      Array.isArray(pt) ? [this.indexToX(pt[0]), this.priceToY(pt[1])] : [this.indexToX(pt.slot), this.priceToY(pt.price)]
    );
    return createSketchCurveArrow(pts, {
      stroke: opts.color || PALETTE.blue,
      strokeWidth: opts.strokeWidth ?? 6.2,
      headSize: opts.headSize ?? 20,
      dash: opts.dash || null,
      seed: opts.seed || 811,
    });
  }

  /**
   * Horizontal guide level (dashed or solid) at exact priceToY(price).
   */
  buildLevelLine(price, opts = {}) {
    const y = this.priceToY(price);
    const x1 = opts.startSlot != null ? this.indexToX(opts.startSlot) : this.left;
    const x2 = opts.endSlot != null ? this.indexToX(opts.endSlot) : this.right;
    return createSketchLine(x1, y, x2, y, {
      stroke: opts.color || PALETTE.ink,
      strokeWidth: opts.strokeWidth ?? 2.8,
      dash: opts.dash ?? [12, 11],
      seed: opts.seed || 841,
    });
  }

  /**
   * Demand/Resistance hatched band or cracked Glass Floor slab spanning [lowPrice..highPrice].
   */
  buildZoneBand(lowPrice, highPrice, opts = {}) {
    const yTop = this.priceToY(highPrice);
    const yBot = this.priceToY(lowPrice);
    const h = Math.max(24, yBot - yTop);
    const x = opts.startSlot != null ? this.indexToX(opts.startSlot) : this.left;
    const w = opts.endSlot != null ? this.indexToX(opts.endSlot) - x : this.width;
    const kind = opts.kind || "hatched";

    if (kind === "glass") {
      return createPerspectiveGlassSlab(x + w * 0.5, yTop, w, h, {
        skew: opts.skew ?? 28,
        rim: opts.rim ?? 14,
        stroke: opts.color || PALETTE.red,
        seed: opts.seed || 861,
      });
    }
    if (kind === "bedrock") {
      return createPerspectiveBedrockSlab(x + w * 0.5, yTop, w, h, {
        skew: opts.skew ?? 28,
        rim: opts.rim ?? 28,
        stroke: opts.color || PALETTE.green,
        hatchGap: opts.hatchGap ?? 13,
        seed: opts.seed || 871,
      });
    }
    return createHatchedBand(x, yTop, w, h, {
      stroke: opts.color || PALETTE.ink,
      borderWidth: opts.borderWidth ?? 3.6,
      hatchGap: opts.hatchGap ?? 13,
      seed: opts.seed || 881,
    });
  }

  /**
   * Consolidation rectangle or rising support trendline in candle-slot/price space.
   */
  buildConsolidationBox(startSlot, endSlot, lowPrice, highPrice, opts = {}) {
    const x1 = this.indexToX(startSlot) - this.bodyWidth * 0.7;
    const x2 = this.indexToX(endSlot) + this.bodyWidth * 0.7;
    const y1 = this.priceToY(highPrice);
    const y2 = this.priceToY(lowPrice);
    return createSketchRect(x1, y1, Math.max(20, x2 - x1), Math.max(20, y2 - y1), {
      stroke: opts.color || PALETTE.ink,
      strokeWidth: opts.strokeWidth ?? 2.8,
      dash: opts.dash || null,
      roughness: opts.roughness ?? 1.05,
      seed: opts.seed || 901,
    });
  }

  buildTrendline(slot1, price1, slot2, price2, opts = {}) {
    return createSketchLine(this.indexToX(slot1), this.priceToY(price1), this.indexToX(slot2), this.priceToY(price2), {
      stroke: opts.color || PALETTE.ink,
      strokeWidth: opts.strokeWidth ?? 3.6,
      dash: opts.dash || null,
      seed: opts.seed || 921,
    });
  }

  /**
   * Progressive spotlight helper: dims inactive scenarios to 25% opacity while keeping active scenario at 100%.
   */
  static spotlightAlpha(isActiveFn, opts = {}) {
    const dimAlpha = opts.inactiveAlpha ?? 0.25;
    const showAllOnCover = opts.showAllOnCover !== false;
    return (t, forceComplete) => {
      if (forceComplete && showAllOnCover) return 1.0;
      return isActiveFn(t, forceComplete) ? 1.0 : dimAlpha;
    };
  }

  /**
   * Build a 5-layer, triggerCandleIndex-synced chart directly from a structured `chartConfig` payload.
   */
  static fromChartConfig(chartConfig, opts = {}) {
    const candles = Array.isArray(chartConfig?.candles) ? chartConfig.candles : [];
    const annotations = Array.isArray(chartConfig?.annotations) ? chartConfig.annotations : [];
    const tradeSetup = chartConfig?.tradeSetup || null;
    const theme = chartConfig?.theme || "paper_sketch";
    const isSketch = theme === "paper_sketch";

    const keyLevels = [...(opts.keyLevels || [])];
    const boundsLevels = [];
    for (const ann of annotations) {
      if (Number.isFinite(ann.price)) boundsLevels.push({ price: ann.price });
      if (Number.isFinite(ann.priceHigh)) boundsLevels.push({ price: ann.priceHigh });
      if (Number.isFinite(ann.priceLow)) boundsLevels.push({ price: ann.priceLow });
      if (ann.start && Number.isFinite(ann.start.price)) boundsLevels.push({ price: ann.start.price });
      if (ann.end && Number.isFinite(ann.end.price)) boundsLevels.push({ price: ann.end.price });
    }
    if (tradeSetup) {
      for (const p of [tradeSetup.entryPrice, tradeSetup.slPrice, tradeSetup.tpPrice]) {
        if (Number.isFinite(p)) boundsLevels.push({ price: p });
      }
    }

    const cw = opts.canvasWidth ?? 1080;
    const ch = opts.canvasHeight ?? 1920;
    const isVert = ch > cw;
    const paperColor = opts.paperColor || (isSketch ? PAPER_SKETCH_PALETTE.paper : PALETTE.paper);
    const inkColor = opts.inkColor || (isSketch ? PAPER_SKETCH_PALETTE.ink : PALETTE.ink);

    const chart = new CandlestickChart({
      ...opts,
      canvasWidth: cw,
      canvasHeight: ch,
      axisX: opts.axisX ?? (isVert ? 156 : 200),
      right: opts.right ?? (isVert ? 935 : cw - 96),
      top: opts.top ?? (isVert ? 355 : 195),
      bottom: opts.bottom ?? (isVert ? 1280 : ch - 180),
      padLeft: opts.padLeft ?? 18,
      padRight: opts.padRight ?? 76,
      totalSlots: Math.max(candles.length, opts.totalSlots ?? candles.length + 1),
      candles,
      keyLevels,
      priceRange: opts.priceRange || derivePriceBounds(candles, boundsLevels, 80, 140),
      paperColor,
      inkColor,
    });

    chart.chartConfig = chartConfig;
    chart._setupOpts = opts;
    chart._setupRoughness = chartConfig?.roughness ?? (isSketch ? 0.42 : 0.2);
    chart._setupCache = null;
    return chart;
  }

  /**
   * Deterministic candle reveal timeline with optional 15-frame Entry -> SL -> TP pause beat.
   */
  evalChartTimeline(t, opts = {}) {
    const cfg = this.chartConfig || {};
    const candles = cfg.candles || this.candles || [];
    const fps = opts.fps ?? 30;
    const cps = Math.max(0.4, cfg.candlesPerSecond ?? opts.candlesPerSecond ?? 4);
    const secPerCandle = 1 / cps;
    const startOffset = opts.startOffset ?? 0.25;
    const tradeSetup = cfg.tradeSetup || null;
    const pauseFrames = tradeSetup ? (cfg.entryPauseFrames ?? opts.entryPauseFrames ?? 15) : 0;
    const entryPauseSec = pauseFrames / fps;
    const entryIdx = tradeSetup?.entryIndex ?? null;
    const entryTriggerTime = entryIdx != null ? startOffset + entryIdx * secPerCandle : Infinity;
    const entryPauseEnd = entryTriggerTime + entryPauseSec;

    let virtualCandle;
    let entryPauseFrac = 0;
    let isPausedAtEntry = false;

    if (t <= startOffset) {
      virtualCandle = 0.35; // Pre-reveal first candle body partially on Frame 1
    } else if (entryIdx == null || t < entryTriggerTime) {
      virtualCandle = (t - startOffset) * cps;
    } else if (t < entryPauseEnd) {
      virtualCandle = entryIdx + 1.0; // Entry candle visible while Entry -> SL -> TP expands
      entryPauseFrac = clamp01((t - entryTriggerTime) / Math.max(0.001, entryPauseSec));
      isPausedAtEntry = true;
    } else {
      virtualCandle = entryIdx + 1.0 + (t - entryPauseEnd) * cps;
      entryPauseFrac = 1;
    }

    virtualCandle = Math.max(0, Math.min(candles.length, virtualCandle));
    const completedCount = Math.floor(virtualCandle);
    const activeIndex = Math.min(candles.length - 1, completedCount);
    const activeFrac = virtualCandle - completedCount;
    const totalDuration = startOffset + Math.max(0, candles.length - 1) * secPerCandle + entryPauseSec + 1.25;

    const triggerTimeOf = (candleIdx) => {
      if (candleIdx == null) return 0;
      if (entryIdx != null && candleIdx > entryIdx) {
        return startOffset + candleIdx * secPerCandle + entryPauseSec;
      }
      return startOffset + candleIdx * secPerCandle;
    };

    return {
      virtualCandle,
      completedCount,
      activeIndex,
      activeFrac,
      entryPauseFrac,
      isPausedAtEntry,
      entryTriggerTime,
      entryPauseEnd,
      totalDuration,
      triggerTimeOf,
    };
  }

  #ensureSetupCache() {
    if (this._setupCache) return this._setupCache;
    const cfg = this.chartConfig || {};
    const annotations = cfg.annotations || [];
    const tradeSetup = cfg.tradeSetup || null;
    const rough = this._setupRoughness;
    const ink = this.inkColor;

    const axesLayer = this.buildAxesLayer({ seed: 501, color: ink });

    const zones = [];
    const structures = [];
    const callouts = [];

    annotations.forEach((ann, idx) => {
      const seed = 1100 + idx * 37;
      if (ann.type === "zone") {
        const x1 = this.indexToX(ann.startIndex ?? 0);
        const x2 = this.indexToX(ann.endIndex ?? this.totalSlots - 1);
        const yTop = this.priceToY(ann.priceHigh);
        const yBot = this.priceToY(ann.priceLow);
        const defaultFill =
          ann.zoneType === "fvg"
            ? PAPER_SKETCH_PALETTE.fvg
            : ann.zoneType === "demand"
              ? PAPER_SKETCH_PALETTE.demand
              : PAPER_SKETCH_PALETTE.supply;
        const borderStroke =
          ann.zoneType === "fvg" ? "#3b52a8" : ann.zoneType === "demand" ? "#2e7d4f" : "#a6382e";
        zones.push({
          ann,
          x: x1,
          y: yTop,
          w: Math.max(16, x2 - x1),
          h: Math.max(12, yBot - yTop),
          rect: createZoneRect(x1, yTop, Math.max(16, x2 - x1), Math.max(12, yBot - yTop), {
            fill: ann.color || defaultFill,
            stroke: borderStroke,
            strokeWidth: 1.4,
            roughness: rough,
            seed,
          }),
        });
      } else if (ann.type === "trendline") {
        const x1 = this.indexToX(ann.start.index);
        const y1 = this.priceToY(ann.start.price);
        const x2 = this.indexToX(ann.end.index);
        const y2 = this.priceToY(ann.end.price);
        const line = createSketchLine(x1, y1, x2, y2, {
          stroke: ink,
          strokeWidth: 2.6,
          roughness: rough,
          seed,
          disableMultiStroke: true,
        });
        const touchRings = (ann.touchPoints || []).map((tpIdx, ti) => {
          const c = this.candles[tpIdx];
          const cx = this.indexToX(tpIdx);
          const cy = this.priceToY(c ? c.l : ann.start.price);
          return createSketchCircle(cx, cy, 13, 13, {
            stroke: PAPER_SKETCH_PALETTE.circleInk,
            strokeWidth: 2.2,
            roughness: rough,
            seed: seed + 10 + ti,
          });
        });
        const lblX = Math.max(this.axisX + 92, x1 + (x2 - x1) * 0.22 - 42);
        const lblY = Math.max(this.top + 38, y1 + (y2 - y1) * 0.22 - 118);
        const arrow = createSketchCurveArrow(
          [
            [lblX - 4, lblY + 22],
            [lblX + 34, lblY + 62],
          ],
          { stroke: PAPER_SKETCH_PALETTE.circleInk, strokeWidth: 2.4, headSize: 12, roughness: rough, seed: seed + 25 }
        );
        structures.push({ kind: "trendline", ann, line, touchRings, arrow, lblX, lblY });
      } else if (ann.type === "bos") {
        const x1 = this.indexToX(ann.startIndex);
        const x2 = this.indexToX(ann.endIndex);
        const y = this.priceToY(ann.price);
        const bracket = createSketchBracketPath(x1, x2, y - 16, 16, {
          stroke: ink,
          strokeWidth: 2.3,
          roughness: rough,
          seed,
        });
        structures.push({ kind: "bos", ann, bracket, midX: (x1 + x2) * 0.5, y: y - 34 });
      } else if (ann.type === "circle_callout") {
        const cx = this.indexToX(ann.index);
        const cy = this.priceToY(ann.price);
        const circle = createSketchCircle(cx, cy, 22, 22, {
          stroke: PAPER_SKETCH_PALETTE.circleInk,
          strokeWidth: 2.5,
          roughness: rough,
          seed,
        });
        const lblX = Math.min(this.right - 90, cx + 115);
        const lblY = Math.max(this.top + 28, cy - 38);
        const arrow = createSketchCurveArrow(
          [
            [lblX - 55, lblY + 12],
            [cx + 26, cy - 4],
          ],
          { stroke: ink, strokeWidth: 2.4, headSize: 12, roughness: rough, seed: seed + 5 }
        );
        callouts.push({ ann, cx, cy, circle, arrow, lblX, lblY });
      }
    });

    let setupBox = null;
    if (tradeSetup) {
      const ex1 = this.indexToX(tradeSetup.entryIndex);
      const ex2 = this.indexToX(tradeSetup.exitIndex ?? this.totalSlots - 1);
      const boxW = Math.max(24, ex2 - ex1);
      const yEntry = this.priceToY(tradeSetup.entryPrice);
      const ySl = this.priceToY(tradeSetup.slPrice);
      const yTp = this.priceToY(tradeSetup.tpPrice);
      const riskTop = Math.min(yEntry, ySl);
      const riskH = Math.max(4, Math.abs(ySl - yEntry));
      const rewTop = Math.min(yEntry, yTp);
      const rewH = Math.max(4, Math.abs(yTp - yEntry));

      setupBox = {
        tradeSetup,
        ex1,
        ex2,
        yEntry,
        ySl,
        yTp,
        riskRect: createZoneRect(ex1, riskTop, boxW, riskH, {
          fill: PAPER_SKETCH_PALETTE.riskBox,
          stroke: PAPER_SKETCH_PALETTE.slLine,
          strokeWidth: 1.0,
          roughness: 0,
        }),
        rewardRect: createZoneRect(ex1, rewTop, boxW, rewH, {
          fill: PAPER_SKETCH_PALETTE.rewardBox,
          stroke: PAPER_SKETCH_PALETTE.tpLine,
          strokeWidth: 1.0,
          roughness: 0,
        }),
        entryCircle: createSketchCircle(ex1, yEntry, 18, 18, {
          stroke: PAPER_SKETCH_PALETTE.circleInk,
          strokeWidth: 2.4,
          roughness: rough,
          seed: 1801,
        }),
        entryArrow: createSketchCurveArrow(
          [
            [Math.min(this.right - 20, ex1 + 66), yEntry + 36],
            [ex1 + 20, yEntry + 6],
          ],
          { stroke: ink, strokeWidth: 2.3, headSize: 11, roughness: rough, seed: 1805 }
        ),
        slLine: createSketchLine(ex1, ySl, ex2, ySl, {
          stroke: PAPER_SKETCH_PALETTE.slLine,
          strokeWidth: 2.6,
          roughness: 0.25,
          seed: 1810,
          disableMultiStroke: true,
        }),
        tpArrow: createSketchCurveArrow(
          [
            [ex1, yTp],
            [ex2 + 12, yTp],
          ],
          { stroke: PAPER_SKETCH_PALETTE.tpLine, strokeWidth: 2.8, headSize: 13, roughness: 0.25, seed: 1815 }
        ),
      };
    }

    this._setupCache = { axesLayer, zones, structures, callouts, setupBox };
    return this._setupCache;
  }

  /**
   * Register the 5 ordered SVG-equivalent Canvas2D layers onto WhiteboardStage (`10 -> 20 -> 30 -> 40 -> 50`).
   */
  registerChartConfigLayers(stage, opts = {}) {
    const cache = this.#ensureSetupCache();
    const cfg = this.chartConfig || {};
    const candles = cfg.candles || this.candles || [];
    const ink = this.inkColor;
    const totalDur = this.evalChartTimeline(0, opts).totalDuration;

    // Layer 1 (zIndex 10): Background grid & X/Y Axes
    stage.addStrokeLayer({
      id: "chart_l1_axes",
      start: 0,
      end: 0.8,
      zIndex: 10,
      preReveal: true,
      item: {
        draw: (ctx) => {
          cache.axesLayer.draw(ctx, 1);
          this.renderAxisLabelsAndLevels(ctx, totalDur, false, {
            skipYLabels: opts.skipYLabels,
            baseReveal: 1,
          });
        },
      },
    });

    // Layer 2 (zIndex 20): Zones (Supply/Demand/FVG) & TradingView Entry/SL/TP Risk-Reward Boxes
    stage.addStrokeLayer({
      id: "chart_l2_zones_and_rr",
      start: 0,
      end: totalDur,
      zIndex: 20,
      preReveal: true,
      item: {
        draw: (ctx, _p, t = 0, forceComplete = false) => {
          const evalT = forceComplete ? totalDur : t;
          const tl = this.evalChartTimeline(evalT, opts);
          const strokeDur = 0.45;
          for (const z of cache.zones) {
            const trigT = tl.triggerTimeOf(z.ann.triggerCandleIndex ?? 0);
            if (evalT < trigT) continue;
            const u = easeSpringSettled((evalT - trigT) / strokeDur);
            z.rect.draw(ctx, u, 1);
          }
          if (cache.setupBox && tl.entryPauseFrac > 0.02) {
            const sb = cache.setupBox;
            const riskU = easeSpringSettled((tl.entryPauseFrac - 0.25) / 0.45);
            const rewU = easeSpringSettled((tl.entryPauseFrac - 0.55) / 0.45);
            if (riskU > 0.01) sb.riskRect.draw(ctx, riskU, 1);
            if (rewU > 0.01) sb.rewardRect.draw(ctx, rewU, 1);
          }
        },
      },
    });

    // Layer 3 (zIndex 30): Structure Lines (Trendlines + touchPoints, BOS brackets)
    stage.addStrokeLayer({
      id: "chart_l3_structure",
      start: 0,
      end: totalDur,
      zIndex: 30,
      preReveal: true,
      item: {
        draw: (ctx, _p, t = 0, forceComplete = false) => {
          const evalT = forceComplete ? totalDur : t;
          const tl = this.evalChartTimeline(evalT, opts);
          const strokeDur = 0.42;
          for (const st of cache.structures) {
            const trigT = tl.triggerTimeOf(st.ann.triggerCandleIndex ?? 0);
            if (evalT < trigT) continue;
            const u = easeOutQuart(clamp01((evalT - trigT) / strokeDur));
            if (st.kind === "trendline") {
              st.line.draw(ctx, u);
              st.touchRings.forEach((ring, ri) => {
                const ru = easeOutQuart(clamp01((u - ri * 0.2) / 0.6));
                if (ru > 0.02) ring.draw(ctx, ru);
              });
            } else if (st.kind === "bos") {
              st.bracket.draw(ctx, u);
            }
          }
        },
      },
    });

    // Layer 4 (zIndex 40): OHLC Candlesticks (strictly ON TOP of zones & boxes)
    stage.addStrokeLayer({
      id: "chart_l4_candles",
      start: 0,
      end: totalDur,
      zIndex: 40,
      preReveal: true,
      item: {
        draw: (ctx, _p, t = 0, forceComplete = false) => {
          const evalT = forceComplete ? totalDur : t;
          const tl = this.evalChartTimeline(evalT, opts);
          const bodyW = Math.max(8, Math.min(20, this.slotSpacing * 0.56));
          const maxIdx = Math.min(candles.length - 1, tl.completedCount);
          ctx.save();
          ctx.lineCap = "round";
          ctx.lineJoin = "miter";

          for (let i = 0; i <= maxIdx; i++) {
            const c = candles[i];
            const isForming = i === tl.completedCount && i < candles.length && tl.virtualCandle < candles.length;
            const frac = isForming ? easeOutQuart(clamp01(tl.activeFrac)) : 1;
            const curClose = isForming ? c.o + (c.c - c.o) * frac : c.c;
            const curHigh = isForming ? Math.max(c.o, curClose) + (c.h - Math.max(c.o, c.c)) * frac : c.h;
            const curLow = isForming ? Math.min(c.o, curClose) - (Math.min(c.o, c.c) - c.l) * frac : c.l;

            const x = this.indexToX(i);
            const yO = this.priceToY(c.o);
            const yC = this.priceToY(curClose);
            const yH = this.priceToY(curHigh);
            const yL = this.priceToY(curLow);
            const topY = Math.min(yO, yC);
            const bodyH = Math.max(2.5, Math.abs(yC - yO));
            const isBull = curClose >= c.o;

            // 1. Wick first (#1a1a1a, 1.5px)
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(x, yH);
            ctx.lineTo(x, yL);
            ctx.stroke();

            // 2. Body on top (#5ca376 bull / #c93b2b bear + 1.5px dark outline)
            ctx.fillStyle = isBull ? PAPER_SKETCH_PALETTE.bull : PAPER_SKETCH_PALETTE.bear;
            ctx.fillRect(x - bodyW * 0.5, topY, bodyW, bodyH);
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x - bodyW * 0.5, topY, bodyW, bodyH);
          }
          ctx.restore();
        },
      },
    });

    // Layer 5 (zIndex 50): Hand-drawn circles, arrows, SL/TP lines & numbered labels
    stage.addStrokeLayer({
      id: "chart_l5_callouts",
      start: 0,
      end: totalDur,
      zIndex: 50,
      preReveal: true,
      item: {
        draw: (ctx, _p, t = 0, forceComplete = false) => {
          const evalT = forceComplete ? totalDur : t;
          const tl = this.evalChartTimeline(evalT, opts);
          const strokeDur = 0.42;

          for (const st of cache.structures) {
            const trigT = tl.triggerTimeOf(st.ann.triggerCandleIndex ?? 0);
            if (evalT < trigT) continue;
            const u = easeOutQuart(clamp01((evalT - trigT) / strokeDur));
            if (st.kind === "trendline") {
              if (u > 0.25) st.arrow.draw(ctx, clamp01((u - 0.25) / 0.75));
              if (st.ann.label) {
                drawTextWithHalo(
                  ctx,
                  st.ann.label,
                  st.lblX,
                  st.lblY,
                  { size: 30, minSize: 28, color: ink, haloColor: this.paperColor, haloWidth: 5 },
                  u
                );
              }
            } else if (st.kind === "bos" && st.ann.label) {
              drawTextWithHalo(
                ctx,
                st.ann.label,
                st.midX,
                st.y,
                { size: 30, minSize: 28, color: ink, haloColor: this.paperColor, haloWidth: 5 },
                u
              );
            }
          }

          for (const z of cache.zones) {
            const trigT = tl.triggerTimeOf(z.ann.triggerCandleIndex ?? 0);
            if (evalT < trigT) continue;
            const u = easeSpringSettled((evalT - trigT) / 0.45);
            if (u > 0.35 && z.ann.label) {
              const alpha = clamp01((u - 0.35) / 0.45);
              const hasOverlap =
                z.ann.zoneType !== "fvg" &&
                cache.zones.some(
                  (oz) =>
                    oz !== z &&
                    oz.ann.zoneType === "fvg" &&
                    !(oz.y + oz.h < z.y || oz.y > z.y + z.h)
                );
              const labelXFrac = z.ann.zoneType === "fvg" ? 0.54 : 0.58;
              const labelY = hasOverlap ? z.y - 18 : z.y + z.h * 0.5;
              drawTextWithHalo(
                ctx,
                z.ann.label,
                z.x + z.w * labelXFrac,
                labelY,
                { size: 28, minSize: 26, color: ink, haloColor: this.paperColor, haloWidth: 4 },
                alpha
              );
            }
          }

          for (const co of cache.callouts) {
            const trigT = tl.triggerTimeOf(co.ann.triggerCandleIndex ?? 0);
            if (evalT < trigT) continue;
            const u = easeOutQuart(clamp01((evalT - trigT) / strokeDur));
            co.circle.draw(ctx, u);
            if (u > 0.2) co.arrow.draw(ctx, clamp01((u - 0.2) / 0.7));
            if (co.ann.label) {
              drawTextWithHalo(
                ctx,
                co.ann.label,
                co.lblX,
                co.lblY,
                { size: 30, minSize: 28, color: ink, haloColor: this.paperColor, haloWidth: 5 },
                u
              );
            }
          }

          if (cache.setupBox && tl.entryPauseFrac > 0.01) {
            const sb = cache.setupBox;
            const labels = sb.tradeSetup.labels || {};
            const pf = tl.entryPauseFrac;
            const entryU = easeOutQuart(clamp01(pf / 0.42));
            const slU = easeOutQuart(clamp01((pf - 0.28) / 0.42));
            const tpU = easeOutQuart(clamp01((pf - 0.56) / 0.44));

            if (entryU > 0.02) {
              sb.entryCircle.draw(ctx, entryU);
              sb.entryArrow.draw(ctx, entryU);
              drawTextWithHalo(
                ctx,
                labels.entry || "6. ENTRY",
                Math.min(this.right - 20, sb.ex1 + 74),
                sb.yEntry + 42,
                { size: 30, minSize: 28, color: ink, align: "left", haloColor: this.paperColor, haloWidth: 5 },
                entryU
              );
            }
            if (slU > 0.02) {
              sb.slLine.draw(ctx, slU);
              drawTextWithHalo(
                ctx,
                labels.sl || "7. SL",
                Math.min(this.right - 10, sb.ex2 + 14),
                sb.ySl,
                { size: 30, minSize: 28, color: PAPER_SKETCH_PALETTE.slLine, align: "left", haloColor: this.paperColor, haloWidth: 5 },
                slU
              );
            }
            if (tpU > 0.02) {
              sb.tpArrow.draw(ctx, tpU);
              drawTextWithHalo(
                ctx,
                labels.tp || "8. TP",
                Math.min(this.right - 10, sb.ex2 + 20),
                sb.yTp,
                { size: 30, minSize: 28, color: PAPER_SKETCH_PALETTE.tpLine, align: "left", haloColor: this.paperColor, haloWidth: 5 },
                tpU
              );
            }
          }
        },
      },
    });

    return cache;
  }

  /**
   * Generate anchor-locked camera shots focusing on 3. LIQUIDITY GRAB and 6. ENTRY as they trigger.
   */
  buildSetupCameraShots(opts = {}) {
    const cfg = this.chartConfig || {};
    const annotations = cfg.annotations || [];
    const tradeSetup = cfg.tradeSetup || null;
    const tl = this.evalChartTimeline(0, opts);

    const shots = [{ t: 0, boardIndex: opts.boardIndex ?? 0, zoom: 1.0 }];

    const grab = annotations.find((a) => a.type === "circle_callout" || /liquidity/i.test(a.label || ""));
    if (grab) {
      const gt = Math.max(0.8, tl.triggerTimeOf(grab.triggerCandleIndex ?? grab.index ?? 15) - 0.15);
      shots.push({
        t: gt,
        boardIndex: opts.boardIndex ?? 0,
        focusX: this.indexToX(grab.index ?? grab.triggerCandleIndex ?? 15),
        focusY: this.priceToY(grab.price),
        normalized: false,
        zoom: 1.32,
        transitionDur: 0.42,
        holdDrift: 0.015,
      });
    }

    const firstZone = annotations.find((a) => a.type === "zone");
    if (firstZone) {
      const zt = tl.triggerTimeOf(firstZone.triggerCandleIndex ?? 17) + 0.35;
      shots.push({
        t: zt,
        boardIndex: opts.boardIndex ?? 0,
        zoom: 1.04,
        transitionDur: 0.45,
        holdDrift: 0.0,
      });
    }

    if (tradeSetup) {
      const et = Math.max(0.5, tl.entryTriggerTime - 0.15);
      shots.push({
        t: et,
        boardIndex: opts.boardIndex ?? 0,
        focusX: this.indexToX(tradeSetup.entryIndex),
        focusY: this.priceToY(tradeSetup.entryPrice),
        normalized: false,
        zoom: 1.28,
        transitionDur: 0.4,
        holdDrift: 0.014,
      });
      shots.push({
        t: tl.entryPauseEnd + 0.65,
        boardIndex: opts.boardIndex ?? 0,
        zoom: 1.0,
        transitionDur: 0.48,
        holdDrift: 0.0,
      });
    }

    return shots;
  }
}

export const CandlestickEngine = CandlestickChart;
