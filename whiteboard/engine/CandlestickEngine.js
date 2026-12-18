import {
  PALETTE,
  clamp01,
  easeOutQuart,
  drawTextWithHalo,
  createSketchLine,
  createSketchRect,
  createHatchedBand,
  createSketchCurveArrow,
  createSketchCandlesticks,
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
}

export const CandlestickEngine = CandlestickChart;
