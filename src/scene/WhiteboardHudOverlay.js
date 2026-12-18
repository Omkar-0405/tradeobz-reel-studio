import * as THREE from "three";
import { KEY_LEVELS, priceToWorldY } from "./ChartBoardWorld.js";
import { WB } from "./palette.js";

/**
 * 2D Studio Overlay Compositor rendered pixel-locked onto the final 1080x1920 export canvas:
 *  - Crisp Studio Header Banner (NIFTY 50 • 15M • 17 DEC 2026 + Dynamic Beat Badge)
 *  - Pinned Left-Rail Y-Axis Price Ruler (projects world Y -> screen Y so camera pans/zooms NEVER clip labels!)
 *  - Mobile Safe-Zone Word-by-Word Pop-in Captions (~23% from bottom, i.e., y ≈ 1478px on 1920h)
 */
export class WhiteboardHudOverlay {
  constructor(width = 1080, height = 1920) {
    this.width = width;
    this.height = height;
    this._projVec = new THREE.Vector3();
    this.lastCaptionText = "";
    this.lastBadgeText = "";
    this.lastYAxisClip = false;
  }

  #worldYToScreenY(camera, worldY) {
    // Project point at x = 0, y = worldY, z = 0.08 onto NDC and map to screen px
    this._projVec.set(0, worldY, 0.08).project(camera);
    return (1 - this._projVec.y) * 0.5 * this.height;
  }

  renderOverlay(ctx, { t, camera, captions = [], activeBadge = null }) {
    this.#drawPinnedYAxis(ctx, camera);
    this.#drawHeaderBanner(ctx, activeBadge);
    this.#drawSafeZoneCaptions(ctx, t, captions);
  }

  #drawPinnedYAxis(ctx, camera) {
    const railWidth = 148;

    // Translucent #FAFAF5 rail gradient feathering cleanly into the 3D whiteboard
    const grad = ctx.createLinearGradient(0, 0, railWidth + 14, 0);
    grad.addColorStop(0, "rgba(250, 250, 245, 0.99)");
    grad.addColorStop(0.86, "rgba(250, 250, 245, 0.95)");
    grad.addColorStop(1, "rgba(250, 250, 245, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 310, railWidth + 14, 1140);

    // Vertical Y-axis spine pinned cleanly at x = 144
    ctx.strokeStyle = WB.inkHex;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(144, 330);
    ctx.lineTo(144, 1410);
    ctx.stroke();

    // Project each Key Level from 3D world Y into screen Y cleanly inside visible band
    const labelPositions = KEY_LEVELS.map((lvl) => ({
      ...lvl,
      sy: this.#worldYToScreenY(camera, priceToWorldY(lvl.price)),
    }));

    this.lastYAxisClip = false;
    ctx.save();
    for (const item of labelPositions) {
      if (item.sy < 340 || item.sy > 1390) continue;

      // Crisp horizontal tick mark
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(135, item.sy);
      ctx.lineTo(152, item.sy);
      ctx.stroke();

      // Highlight pill behind critical Close 25,666.7 & Strong Low 25,347 & Weak Low 25,467
      if (item.tag === "CLOSE" || item.tag === "WEAK" || item.tag === "STRONG") {
        const bg =
          item.tag === "CLOSE"
            ? "#1A1A1A"
            : item.tag === "WEAK"
              ? "#FEE2E2"
              : "#DCFCE7";
        const fg = item.tag === "CLOSE" ? "#FAFAF5" : item.color;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(10, item.sy - 19, 122, 38, 8);
        ctx.fill();
        if (item.tag !== "CLOSE") {
          ctx.strokeStyle = item.color;
          ctx.lineWidth = 2.0;
          ctx.stroke();
        }
        ctx.fillStyle = fg;
      } else {
        ctx.fillStyle = item.color;
      }

      ctx.font = '700 23px "Kalam", "Patrick Hand", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(item.label, 128, item.sy + 1);
    }
    ctx.restore();
  }

  #drawHeaderBanner(ctx, activeBadge) {
    // Subtle header top bar mask so scrolling candlesticks/peaks never collide with header
    const topGrad = ctx.createLinearGradient(0, 0, 0, 325);
    topGrad.addColorStop(0, "rgba(250, 250, 245, 0.99)");
    topGrad.addColorStop(0.84, "rgba(250, 250, 245, 0.95)");
    topGrad.addColorStop(1, "rgba(250, 250, 245, 0.0)");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, this.width, 325);

    ctx.save();
    // Main Title: NIFTY 50 • 17 DEC 2026 (Actual analysis date — zero "tomorrow"!)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = WB.inkHex;
    ctx.font = '700 56px "Caveat", "Kalam", sans-serif';
    ctx.fillText("NIFTY 50  •  17 DEC 2026", this.width * 0.5, 168);

    // Subtitle with 15M Execution badge
    ctx.font = '700 40px "Kalam", sans-serif';
    ctx.fillText("15M LIQUIDITY MAP: 3 PATHS, 1 TARGET", this.width * 0.5, 224);

    // Semantic Green + Red Split Underline
    ctx.lineCap = "round";
    ctx.lineWidth = 6.0;
    ctx.strokeStyle = WB.greenHex;
    ctx.beginPath();
    ctx.moveTo(220, 254);
    ctx.lineTo(525, 252);
    ctx.stroke();

    ctx.strokeStyle = WB.redHex;
    ctx.beginPath();
    ctx.moveTo(548, 252);
    ctx.lineTo(860, 254);
    ctx.stroke();

    // Active Scenario / Phase Pill Badge right below header underline
    if (activeBadge && activeBadge.alpha > 0.04) {
      this.lastBadgeText = activeBadge.text;
      ctx.globalAlpha = activeBadge.alpha;
      ctx.font = '700 26px "Patrick Hand", sans-serif';
      const w = ctx.measureText(activeBadge.text).width + 38;
      const h = 42;
      const cx = this.width * 0.5;
      const cy = 296;

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = activeBadge.color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.5, cy - h * 0.5, w, h, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = activeBadge.color;
      ctx.fillText(activeBadge.text, cx, cy + 1);
    } else {
      this.lastBadgeText = "";
    }
    ctx.restore();
  }

  #drawSafeZoneCaptions(ctx, t, captions) {
    // 9:16 mobile safe zone: ~23% from bottom (y ≈ 1480px on 1920h, well clear of bottom Shorts/Reels UI)
    let active = null;
    for (const c of captions) {
      if (t >= c.start && t <= c.end) {
        active = c;
        break;
      }
    }
    if (!active) {
      this.lastCaptionText = "";
      return;
    }

    this.lastCaptionText = active.text;
    const words = active.words && active.words.length > 0 ? active.words : [{ text: active.text, start: active.start, end: active.end }];

    ctx.save();
    let fontSize = 42;
    const wordGap = 22;
    const cy = Math.round(this.height * 0.775); // ~22.5% from bottom (9:16 mobile safe zone)
    const maxPillW = this.width - 130;

    // Auto-fit font size cleanly so caption pill never clips wider phrases
    let widths = [];
    let totalWordsW = 0;
    while (true) {
      ctx.font = `700 ${fontSize}px "Kalam", "Patrick Hand", sans-serif`;
      widths = words.map((w) => ctx.measureText(w.text).width);
      totalWordsW = widths.reduce((a, b) => a + b, 0) + wordGap * Math.max(0, words.length - 1);
      if (totalWordsW + 54 <= maxPillW || fontSize <= 28) break;
      fontSize -= 2;
    }

    const pillW = Math.min(maxPillW, totalWordsW + 54);
    const pillH = 74;
    const startX = this.width * 0.5 - totalWordsW * 0.5;

    // High-contrast crisp comic whiteboard caption pill
    ctx.fillStyle = "rgba(26, 26, 26, 0.92)";
    ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.roundRect(this.width * 0.5 - pillW * 0.5, cy - pillH * 0.5, pillW, pillH, 16);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Word-by-word pop-in & semantic highlight
    let cursorX = startX;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const wCenter = cursorX + widths[i] * 0.5;
      const isSpoken = t >= w.start - 0.02;
      const isCurrent = t >= w.start && t <= w.end + 0.08;
      const alpha = isSpoken ? 1.0 : 0.42;

      const pop = isCurrent ? 1.12 : 1.0;
      const cleanToken = w.text.replace(/[.,!?;:—]/g, "");
      const isBullNum = /^(26,048|26,150|25,347|Strong|Support|15-minute)$/i.test(cleanToken);
      const isTrapNum = /^(25,467|25,547|25,820|25,400|trapped|Trap|Whip|weak)$/i.test(cleanToken);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(wCenter, cy + 2);
      ctx.scale(pop, pop);
      ctx.font = `700 ${fontSize}px "Kalam", "Patrick Hand", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (isCurrent && isBullNum) ctx.fillStyle = "#4ADE80";
      else if (isCurrent && isTrapNum) ctx.fillStyle = "#FB7185";
      else if (isCurrent) ctx.fillStyle = "#FACC15";
      else ctx.fillStyle = "#FAFAF5";
      ctx.fillText(w.text, 0, 0);
      ctx.restore();

      cursorX += widths[i] + wordGap;
    }

    ctx.restore();
  }
}
