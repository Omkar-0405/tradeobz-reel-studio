import horizontalUrl from "../../whiteboard/assets/tradeobz_horizontal.png";
import markUrl from "../../whiteboard/assets/tradeobz_mark.png";
import stackedUrl from "../../whiteboard/assets/tradeobz_stacked.png";
import { clamp01, easeOutQuart, NOIR_PALETTE } from "./DarkDocPalette.js";

let cachedAssets = null;
let loadingPromise = null;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error(`Failed to load TradeOBz logo: ${src} (${e?.message || "err"})`));
    img.src = src;
  });
}

/**
 * Recolor ONLY dark navy ink pixels (#0F172A text/T-O-B strokes) to crisp white #F8FAFC
 * while preserving the emerald green & crimson red candlestick bars verbatim.
 */
function makeDarkBgVariant(img) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const frame = ctx.getImageData(0, 0, c.width, c.height);
  const d = frame.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const a = d[i + 3];
    if (a < 12) continue;
    // Detect dark neutral/navy ink (neither green bullish candle nor red bearish candle)
    const maxCh = Math.max(r, g, b);
    const minCh = Math.min(r, g, b);
    if (maxCh < 110 && maxCh - minCh < 45) {
      d[i] = 248;
      d[i + 1] = 250;
      d[i + 2] = 252;
    }
  }
  ctx.putImageData(frame, 0, 0);
  return c;
}

export class DarkBrandWatermark {
  static async loadAssets() {
    if (cachedAssets) return cachedAssets;
    if (!loadingPromise) {
      loadingPromise = Promise.all([
        loadImage(horizontalUrl),
        loadImage(markUrl),
        loadImage(stackedUrl),
      ]).then(([h, m, s]) => {
        cachedAssets = {
          horizontal: makeDarkBgVariant(h),
          mark: makeDarkBgVariant(m),
          stacked: makeDarkBgVariant(s),
        };
        return cachedAssets;
      });
    }
    return loadingPromise;
  }

  constructor(brandName = "TRADEOBZ", handle = "@tradeobz") {
    this.brandName = brandName;
    this.handle = handle;
    this.assets = cachedAssets;
  }

  ensureAssets() {
    if (!this.assets && cachedAssets) this.assets = cachedAssets;
    return Boolean(this.assets);
  }

  drawTopBug(ctx, x = 56, y = 135) {
    if (!this.ensureAssets()) return;
    const badge = this.assets.horizontal;
    const targetW = 220;
    const targetH = Math.round(targetW * (badge.height / badge.width));

    ctx.save();
    ctx.globalAlpha *= 0.94;
    ctx.drawImage(badge, x, y - targetH * 0.5, targetW, targetH);
    ctx.restore();
  }

  drawSubtleCenterMark(ctx, width, height) {
    if (!this.ensureAssets()) return;
    const mark = this.assets.mark;
    const targetW = 320;
    const targetH = Math.round(targetW * (mark.height / mark.width));
    ctx.save();
    ctx.globalAlpha *= 0.045;
    ctx.drawImage(mark, width * 0.5 - targetW * 0.5, height * 0.5 - targetH * 0.5, targetW, targetH);
    ctx.restore();
  }

  drawClosingStamp(ctx, cx, cy, reveal = 1, ctaText = null) {
    if (reveal <= 0.01) return;
    const r = easeOutQuart(reveal);
    const scale = 0.88 + 0.12 * r;
    ctx.save();
    ctx.globalAlpha *= r;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    if (this.ensureAssets()) {
      const stacked = this.assets.stacked;
      const targetW = 160;
      const targetH = Math.round(targetW * (stacked.height / stacked.width));
      ctx.drawImage(stacked, -targetW * 0.5, -targetH * 0.5 - 32, targetW, targetH);
    }

    const tag = ctaText || `FOLLOW ${this.handle.toUpperCase()}  •  COMMENT 'IPO'`;
    ctx.font = `700 25px "Oswald", sans-serif`;
    const tw = ctx.measureText(tag).width + 44;
    ctx.fillStyle = NOIR_PALETTE.gold;
    ctx.beginPath();
    ctx.roundRect(-tw * 0.5, 76, tw, 44, 22);
    ctx.fill();

    ctx.fillStyle = NOIR_PALETTE.bg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tag, 0, 99);

    ctx.restore();
  }

  drawCtaBadge(ctx, cx, cy, reveal = 1, ctaText = null) {
    return this.drawClosingStamp(ctx, cx, cy, reveal, ctaText);
  }
}
