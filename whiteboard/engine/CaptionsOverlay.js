/**
 * Crisp word-by-word pop-in safe-zone captions synced to timings.json.
 * Supports multi-word chunks with active-word emphasis; automatically hidden on Hero Cover PNGs.
 */
export class CaptionsOverlay {
  constructor(captions = []) {
    this.captions = captions;
    this.lastBounds = null;
  }

  #findActive(t) {
    for (let i = 0; i < this.captions.length; i++) {
      const c = this.captions[i];
      if (t >= c.start && t <= c.end) return c;
    }
    return null;
  }

  draw(ctx, t, width, height, enabled = true) {
    this.lastBounds = null;
    if (!enabled) return;
    const active = this.#findActive(t);
    if (!active || !active.text) return;

    const words =
      active.words && active.words.length > 0
        ? active.words
        : [{ text: active.text, start: active.start, end: active.end }];

    const isVertical = height > width;
    const centerY = isVertical ? height * 0.845 : height * 0.88;
    let fontSize = isVertical ? 38 : 38;
    const wordGap = 15;
    const maxPillW = isVertical ? width * 0.84 : width * 0.86;

    ctx.save();
    let widths = [];
    let totalW = 0;
    while (true) {
      ctx.font = `700 ${fontSize}px "Kalam", "Patrick Hand", sans-serif`;
      widths = words.map((w) => ctx.measureText(w.text).width);
      totalW = widths.reduce((a, b) => a + b, 0) + wordGap * Math.max(0, words.length - 1);
      if (totalW * 1.07 + 60 <= maxPillW || fontSize <= 22) break;
      fontSize -= 2;
    }

    const age = Math.max(0, t - active.start);
    const chunkPop =
      age < 0.08
        ? 0.90 + (age / 0.08) * 0.14
        : age < 0.14
        ? 1.04 - ((age - 0.08) / 0.06) * 0.04
        : 1.0;

    const hasDevanagari = /[\u0900-\u097F]/.test(active.text);
    const pillW = Math.min(width * 0.92, Math.max(totalW * 1.07 + 56, 120));
    const pillH = fontSize + (hasDevanagari ? 38 : 24);

    this.lastBounds = {
      left: width * 0.5 - (pillW * chunkPop) / 2,
      right: width * 0.5 + (pillW * chunkPop) / 2,
      top: centerY - (pillH * chunkPop) / 2,
      bottom: centerY + (pillH * chunkPop) / 2,
    };

    ctx.translate(width * 0.5, centerY);
    ctx.scale(chunkPop, chunkPop);

    // Subtle paper drop shadow
    ctx.fillStyle = "rgba(24, 24, 24, 0.22)";
    ctx.beginPath();
    ctx.roundRect(-pillW / 2 + 4, -pillH / 2 + 5, pillW, pillH, 16);
    ctx.fill();

    // Charcoal high-contrast capsule
    ctx.fillStyle = "rgba(24, 24, 24, 0.94)";
    ctx.strokeStyle = "#181818";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, 16);
    ctx.fill();
    ctx.stroke();

    // Word-by-word pop-in & semantic keyword colors
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let cx = -totalW * 0.5;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const wCenter = cx + widths[i] * 0.5;
      const isSpoken = t >= w.start - 0.02;
      const isCurrent = t >= w.start && t <= w.end + 0.08;
      const wPop = isCurrent ? 1.12 : 1.0;
      const cleanTok = w.text.replace(/[.,!?;:—()\[\]।]/g, "");
      const isBull = /^(26,048|26,150\+|26,150|26,300\+|26,350\+|25,347\.85|25,347|Strong|Steel|Bedrock|Support|institutional|recovery|breakout|break|breakouts|bullish|demand)$/i.test(cleanTok);
      const isTrap = /^(25,467|25,547|25,628|25,758|25,820|25,850|25,400|25,550|trapped|Trap|Fakeout|Flush|Maze|whipsaws|sweep|sweeps|Weak|cracked|Glass|magnet|punishes)$/i.test(cleanTok);
      const isDipGo = /^(25,979|25,934|dip|retest|higher|shift)$/i.test(cleanTok);

      ctx.save();
      ctx.globalAlpha = isSpoken ? 1.0 : 0.44;
      ctx.translate(wCenter, 2);
      ctx.scale(wPop, wPop);
      ctx.font = `700 ${fontSize}px "Kalam", "Patrick Hand", sans-serif`;
      if (isCurrent && isBull) ctx.fillStyle = "#4ADE80";
      else if (isCurrent && isTrap) ctx.fillStyle = "#FB7185";
      else if (isCurrent && isDipGo) ctx.fillStyle = "#60A5FA";
      else if (isCurrent) ctx.fillStyle = "#F4B446";
      else ctx.fillStyle = "#F6F2E4";
      ctx.fillText(w.text, 0, 0);
      ctx.restore();

      cx += widths[i] + wordGap;
    }

    ctx.restore();
  }
}
