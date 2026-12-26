import { COVER_PALETTE } from "../config/BrandConfig.js";
import { ChartIllustrations } from "../visuals/ChartIllustrations.js";
import { renderImpactCard, renderPaintedPill } from "../visuals/CalloutRenderer.js";
import {
  renderPaperStageBackdrop,
  renderHeaderSection,
  renderStickmanAndCtaFooter,
  finishCoverBrandingAndDebug,
} from "./LayoutCommon.js";

/**
 * Template C: TRADING CONCEPT
 * Ideal for Liquidity Sweeps, BOS/CHoCH, Order Blocks, FVG, Smart Money Concepts & Fakeout traps.
 * Visual signature: Physical glass/magnet/bedrock metaphor or annotated Order Block chart
 * + concept-explaining Stickman + concise entry/zone callout pills.
 */
export class TradingConceptLayout {
  static render(ctx, plan, spec, env) {
    renderPaperStageBackdrop(ctx, plan, env);
    renderHeaderSection(ctx, plan);

    const chartRes = ChartIllustrations.render(ctx, plan.chart, plan.seed + 121);

    plan.callouts.forEach((c, idx) => {
      const txt = c.subtext ? `${c.title}: ${c.subtext}` : c.title;
      const rendered =
        idx === 0
          ? renderImpactCard(ctx, c.title, c.subtext, c.rect, {
              tone: "red-outline",
              angleDeg: c.angleDeg,
              seed: plan.seed + 621,
            })
          : renderPaintedPill(ctx, txt, c.rect, {
              tone: c.tone === "bearish" ? "red-soft" : "green-soft",
              angleDeg: c.angleDeg,
              outline: true,
              seed: plan.seed + 641 + idx * 13,
            });
      if (rendered) plan.validationReport.rects.callouts[idx] = rendered;
    });

    renderStickmanAndCtaFooter(ctx, plan, env, chartRes?.pointTarget);

    const cr = plan.chart.rect;
    finishCoverBrandingAndDebug(ctx, plan, spec, env, [
      { x: cr.right - 14, y: cr.top - 10, r: 19, color: COVER_PALETTE.green },
      { x: cr.left + 12, y: cr.bottom + 10, r: 15, color: COVER_PALETTE.red },
    ]);
  }
}
