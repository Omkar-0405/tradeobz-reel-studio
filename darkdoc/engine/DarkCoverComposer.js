import { IG_SAFE, NOIR_PALETTE } from "./DarkDocPalette.js";
import { renderParallaxPlate } from "./ShotDirector2D.js";
import { drawClassificationStamp, drawPlateHeadline } from "./DocumentaryHUD.js";

/**
 * Generates high-CTR dark documentary 9:16 cover images with all critical text locked inside
 * the 4:5 Instagram profile grid safe crop (y: 295..1625, x: 90..940).
 */
export class DarkCoverComposer {
  static render(ctx, { width, height, coverSpec, plateImg, brand }) {
    const coverCam = {
      vx: coverSpec.vx ?? 0.5,
      vy: coverSpec.vy ?? 0.48,
      zoom: coverSpec.zoom ?? 1.06,
      pz: 0.16,
      vignette: 0.52,
    };

    renderParallaxPlate(ctx, plateImg, 1.5, coverCam, width, height, 0.36);

    brand.drawTopBug(ctx, IG_SAFE.left, 142);

    const cx = width * 0.5;
    const tagText = coverSpec.tag || "SEBI DATA • 144 IPOS";
    drawClassificationStamp(
      ctx,
      tagText,
      cx,
      405,
      -2.2,
      coverSpec.tagColor || NOIR_PALETTE.crimson,
      1
    );

    const lines = coverSpec.headlineLines || [
      { text: "54% IPO SHARES", color: NOIR_PALETTE.text, size: 86 },
      { text: "SOLD IN 7 DAYS!", color: NOIR_PALETTE.bg, highlightColor: NOIR_PALETTE.gold, size: 82 },
    ];
    drawPlateHeadline(ctx, lines, cx, 535, { lineGap: 102, maxWidth: 860 }, 1);

    if (coverSpec.subBanner) {
      drawPlateHeadline(
        ctx,
        [{ text: coverSpec.subBanner, color: NOIR_PALETTE.goldBright, size: 38 }],
        cx,
        825,
        { maxWidth: 840 },
        1
      );
    }

    // Bottom 4:5-safe dramatic stat contrast bar
    const stats = coverSpec.stats || [
      { label: "BANKS SELL", val: "79.8%", color: NOIR_PALETTE.crimson },
      { label: "MUTUAL FUNDS", val: "3.3%", color: NOIR_PALETTE.emerald },
    ];
    const cardW = 390;
    const cardGap = 36;
    const startX = cx - (cardW * 2 + cardGap) * 0.5;
    const cardY = 1230;

    stats.slice(0, 2).forEach((st, idx) => {
      const bx = startX + idx * (cardW + cardGap);
      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 22, 0.90)";
      ctx.strokeStyle = st.color || NOIR_PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bx, cardY, cardW, 184, 18);
      ctx.fill();
      ctx.stroke();

      ctx.font = `700 26px "Oswald", sans-serif`;
      ctx.fillStyle = NOIR_PALETTE.muted;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(st.label, bx + cardW * 0.5, cardY + 46);

      ctx.font = `700 76px "Oswald", sans-serif`;
      ctx.fillStyle = st.color || NOIR_PALETTE.text;
      ctx.fillText(st.val, bx + cardW * 0.5, cardY + 124);
      ctx.restore();
    });

    if (coverSpec.footerCta) {
      drawPlateHeadline(
        ctx,
        [{ text: coverSpec.footerCta, color: NOIR_PALETTE.text, size: 34, underlineColor: NOIR_PALETTE.crimson }],
        cx,
        1510,
        { maxWidth: 820 },
        1
      );
    }
  }
}
