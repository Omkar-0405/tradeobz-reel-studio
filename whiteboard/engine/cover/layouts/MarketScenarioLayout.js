import { ChartIllustrations } from "../visuals/ChartIllustrations.js";
import { renderPaintedPill } from "../visuals/CalloutRenderer.js";
import {
  renderPaperStageBackdrop,
  renderHeaderSection,
  renderStickmanAndCtaFooter,
  finishCoverBrandingAndDebug,
} from "./LayoutCommon.js";

/**
 * Template B: MARKET SCENARIOS
 * Ideal for NIFTY 50 / BANKNIFTY daily forecasts, 3 paths, key support/resistance gameplans.
 * Visual signature: Top-right yellow date ribbon + bold headline with red box accent + left OHLC chart with KEY LEVEL box
 * + branching dashed directional paths fanning right into painted pastel target swatches + CONFUSED Stickman & laptop + WHICH PATH? CTA.
 */
export class MarketScenarioLayout {
  static render(ctx, plan, spec, env) {
    renderPaperStageBackdrop(ctx, plan, env);
    renderHeaderSection(ctx, plan);

    // Ensure at least clean fallback scenario pills if caller gave sparse keyPoints
    const calls = plan.callouts.length > 0 ? plan.callouts : [];
    const branchTargets = calls.map((c) => ({ x: c.rect.left - 10, y: c.rect.cy }));
    const chartRes = ChartIllustrations.render(
      ctx,
      { ...plan.chart, branchTargets },
      plan.seed + 111
    );

    calls.forEach((c, idx) => {
      const labelTxt = c.subtext ? `${c.title}\n${c.subtext}` : c.title;
      const rendered = renderPaintedPill(ctx, labelTxt, c.rect, {
        tone: c.tone,
        angleDeg: c.angleDeg,
        fontSize: 31,
        seed: plan.seed + 601 + idx * 19,
      });
      if (rendered) plan.validationReport.rects.callouts[idx] = rendered;
    });

    renderStickmanAndCtaFooter(ctx, plan, env, chartRes?.pointTarget);
    finishCoverBrandingAndDebug(ctx, plan, spec, env, []);
  }
}
