import { COVER_PALETTE } from "../config/BrandConfig.js";
import { ChartIllustrations } from "../visuals/ChartIllustrations.js";
import { renderImpactCard } from "../visuals/CalloutRenderer.js";
import {
  renderPaperStageBackdrop,
  renderHeaderSection,
  renderStickmanAndCtaFooter,
  finishCoverBrandingAndDebug,
} from "./LayoutCommon.js";

/**
 * Template A: NEWS IMPACT
 * Ideal for BSE/NSE fee updates, RBI announcements, FII/DII shocks, macro data & stock jumps.
 * Visual signature: Tilted black date pill + brushed shock headline + shatter-breakout candlestick chart
 * + tilted green/red metric comparison cards + excited stickman + double-framed target badge + energetic edge rays.
 */
export class NewsImpactLayout {
  static render(ctx, plan, spec, env) {
    renderPaperStageBackdrop(ctx, plan, env);
    renderHeaderSection(ctx, plan);

    // Hero breakout / shock candlestick rally smashing dashed resistance
    const chartRes = ChartIllustrations.render(ctx, plan.chart, plan.seed + 101);

    // Two opposing crisp ink-bordered impact cards tucked into non-overlapping chart pockets
    plan.callouts.forEach((c, idx) => {
      const rendered = renderImpactCard(ctx, c.title, c.subtext, c.rect, {
        tone: idx === 0 && c.tone !== "red" ? "green" : c.tone === "green" ? "green" : "red",
        angleDeg: c.angleDeg,
        seed: plan.seed + 501 + idx * 17,
      });
      if (rendered) plan.validationReport.rects.callouts[idx] = rendered;
    });

    renderStickmanAndCtaFooter(ctx, plan, env, chartRes?.pointTarget);

    // Crisp 4-point sparkles framing the breakout edge & target box
    const cr = plan.chart.rect;
    const sparkles = [
      { x: cr.right + 28, y: cr.top - 14, r: 22, color: COVER_PALETTE.ink },
      { x: cr.right + 42, y: cr.top + 88, r: 15, color: COVER_PALETTE.ink },
      { x: cr.left - 34, y: cr.top + 48, r: 16, color: COVER_PALETTE.yellow },
    ];
    finishCoverBrandingAndDebug(ctx, plan, spec, env, sparkles);
  }
}
