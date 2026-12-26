import { IG_SAFE, NOIR_PALETTE } from "./DarkDocPalette.js";

const ALERT_WORDS = new Set([
  "54%", "67.6%", "23.3%", "79.8%", "3.3%", "70%", "144", "SEBI", "IPO",
  "TRAP", "LOCKED", "LOSS", "CRASH", "BANKS", "SCAM", "SELL", "SOLD", "FLIP", "MUTUAL", "FUNDS"
]);

/**
 * Word-level documentary subtitles inside strict IG 9:16 safe bounds (y < 1440, clear of right 220px).
 */
export class DarkCaptions {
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

    const centerX = height > width ? IG_SAFE.captionCenterX : width * 0.5;
    const centerY = height > width ? IG_SAFE.captionY : height * 0.87;
    const maxPillW = height > width ? IG_SAFE.captionMaxWidth : width * 0.84;

    let fontSize = 38;
    const wordGap = 13;
    let widths = [];
    let totalW = 0;

    ctx.save();
    while (true) {
      ctx.font = `700 ${fontSize}px "Kalam", "Oswald", sans-serif`;
      widths = words.map((w) => ctx.measureText(w.text).width);
      totalW = widths.reduce((a, b) => a + b, 0) + wordGap * Math.max(0, words.length - 1);
      if (totalW + 48 <= maxPillW || fontSize <= 24) break;
      fontSize -= 2;
    }

    const age = Math.max(0, t - active.start);
    const pop = age < 0.07 ? 0.93 + (age / 0.07) * 0.09 : age < 0.12 ? 1.02 - ((age - 0.07) / 0.05) * 0.02 : 1.0;

    const hasDevanagari = /[\u0900-\u097F]/.test(active.text);
    const pillW = Math.min(maxPillW, Math.max(120, totalW + 48));
    const pillH = fontSize + (hasDevanagari ? 34 : 24);

    this.lastBounds = {
      left: centerX - (pillW * pop) / 2,
      right: centerX + (pillW * pop) / 2,
      top: centerY - (pillH * pop) / 2,
      bottom: centerY + (pillH * pop) / 2,
    };

    ctx.translate(centerX, centerY);
    ctx.scale(pop, pop);

    ctx.fillStyle = "rgba(6, 9, 17, 0.90)";
    ctx.strokeStyle = "rgba(245, 158, 11, 0.36)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let cx = -totalW * 0.5;

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const wx = cx + widths[i] * 0.5;
      const cleanToken = w.text.replace(/[^A-Za-z0-9%.]/g, "").toUpperCase();
      const spokenYet = t >= w.start;
      const activeNow = t >= w.start && t <= w.end;

      if (activeNow) {
        ctx.fillStyle = ALERT_WORDS.has(cleanToken) ? NOIR_PALETTE.crimson : NOIR_PALETTE.goldBright;
      } else if (spokenYet) {
        ctx.fillStyle = ALERT_WORDS.has(cleanToken) ? NOIR_PALETTE.gold : NOIR_PALETTE.text;
      } else {
        ctx.fillStyle = "rgba(248, 250, 252, 0.45)";
      }

      ctx.fillText(w.text, wx, 1);
      cx += widths[i] + wordGap;
    }

    ctx.restore();
  }
}
