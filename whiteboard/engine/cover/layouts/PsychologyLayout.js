import { COVER_PALETTE } from "../config/BrandConfig.js";
import { ChartIllustrations } from "../visuals/ChartIllustrations.js";
import { drawWarningSign } from "../visuals/FinancialMetaphors.js";
import { renderImpactCard } from "../visuals/CalloutRenderer.js";
import {
  renderPaperStageBackdrop,
  renderHeaderSection,
  renderStickmanAndCtaFooter,
  finishCoverBrandingAndDebug,
} from "./LayoutCommon.js";

/**
 * Template D: TRADING PSYCHOLOGY
 * Ideal for FOMO, Revenge Trading, Overtrading, Losses & Discipline hooks.
 * Visual signature: Parabolic FOMO chase & crash trap chart + crimson explosion bursts
 * + warning triangle sign + panicked/running Stickman + stark mistake & lesson cards.
 */
export class PsychologyLayout {
  static render(ctx, plan, spec, env) {
    renderPaperStageBackdrop(ctx, plan, env);
    renderHeaderSection(ctx, plan);

    const chartRes = ChartIllustrations.render(ctx, plan.chart, plan.seed + 131);

    // Warning caution sign anchored in clear open top-right pocket beside peak candle
    const cr = plan.chart.rect;
    drawWarningSign(ctx, cr.right - 22, cr.top + 32, 0.94);

    plan.callouts.forEach((c, idx) => {
      const tone = c.tone === "bullish" || c.tone === "green-soft" ? "green" : idx === 0 ? "red-outline" : "red";
      const rendered = renderImpactCard(ctx, c.title, c.subtext, c.rect, {
        tone,
        angleDeg: c.angleDeg,
        seed: plan.seed + 661 + idx * 17,
      });
      if (rendered) plan.validationReport.rects.callouts[idx] = rendered;
    });

    renderStickmanAndCtaFooter(ctx, plan, env, chartRes?.pointTarget);
    finishCoverBrandingAndDebug(ctx, plan, spec, env, [
      { x: cr.right + 28, y: cr.top + 24, r: 17, color: COVER_PALETTE.red },
    ]);
  }
}
