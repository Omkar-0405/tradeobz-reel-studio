import { COVER_PALETTE } from "../config/BrandConfig.js";
import { ChartIllustrations } from "../visuals/ChartIllustrations.js";
import { drawRuleShield } from "../visuals/FinancialMetaphors.js";
import { renderStepBadge } from "../visuals/CalloutRenderer.js";
import {
  renderPaperStageBackdrop,
  renderHeaderSection,
  renderStickmanAndCtaFooter,
  finishCoverBrandingAndDebug,
} from "./LayoutCommon.js";

/**
 * Template F: EDUCATIONAL EXPLAINER
 * Ideal for trading rules, indicator guides, breakout checklists & risk management frameworks.
 * Visual signature: Clean split-notebook breakout-retest setup chart + Risk Shield emblem
 * + numbered 1-2-3 rule step cards + calm Teacher Stickman + gold/emerald Save Rule card.
 */
export class EducationalLayout {
  static render(ctx, plan, spec, env) {
    renderPaperStageBackdrop(ctx, plan, env);
    renderHeaderSection(ctx, plan);

    const chartRes = ChartIllustrations.render(ctx, plan.chart, plan.seed + 151);

    // Draw clean numbered rule badges with alternating semantic circle badges
    const stepColors = [COVER_PALETTE.blue, COVER_PALETTE.green, COVER_PALETTE.red];
    plan.callouts.forEach((c, idx) => {
      const labelTxt = c.subtext ? `${c.title} ${c.subtext}` : c.title;
      // Strip leading "1. " if user already numbered the point to avoid "1 1. ..."
      const cleanTxt = labelTxt.replace(/^\s*\d+[.)]\s*/, "");
      const rendered = renderStepBadge(ctx, idx + 1, cleanTxt, c.rect, {
        angleDeg: c.angleDeg,
        accent: stepColors[idx % stepColors.length],
        seed: plan.seed + 701 + idx * 19,
      });
      if (rendered) plan.validationReport.rects.callouts[idx] = rendered;
    });

    // Place protective Risk Shield neatly in open visual pocket beside chart bottom/top
    const cr = plan.chart.rect;
    drawRuleShield(ctx, cr.left + 44, cr.top + 48, 0.62, "check", plan.seed + 77);

    renderStickmanAndCtaFooter(ctx, plan, env, chartRes?.pointTarget);
    finishCoverBrandingAndDebug(ctx, plan, spec, env, [
      { x: cr.right + 14, y: cr.top + 12, r: 17, color: COVER_PALETTE.yellow },
    ]);
  }
}
