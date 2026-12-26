import { COVER_PALETTE } from "../config/BrandConfig.js";
import { ChartIllustrations } from "../visuals/ChartIllustrations.js";
import { renderSplitRibbonBadge } from "../visuals/CalloutRenderer.js";
import {
  renderPaperStageBackdrop,
  renderHeaderSection,
  renderStickmanAndCtaFooter,
  finishCoverBrandingAndDebug,
} from "./LayoutCommon.js";

/**
 * Template E: BULL VS BEAR
 * Directly achieves the eye-catching `NIFTY 50: CALL vs PUT!` sketchnote aesthetic:
 * - Tilted capsule date pill + golden brush headline + dual Green/Red underlines (`CALL vs PUT!`)
 * - Seamless fading graph grid split by thick dashed PIVOT line + center black capsule (`25,706 PIVOT`)
 * - Dual live branching UP/DOWN OHLC candlesticks with outlined green/red curved arrows, sparkles & lightning zaps
 * - Compact tilted colored ribbon headers (`CALL @ ...` / `PUT < ...`) with clean handwritten levels below
 * - Dynamic Hero Cartoon Stickman (`!!` hollow exclamations + burst cones) pointing cleanly at pivot/breakout + bottom-right cutout hook!
 */
export class BullBearLayout {
  static render(ctx, plan, spec, env) {
    renderPaperStageBackdrop(ctx, plan, env);
    renderHeaderSection(ctx, plan);

    const chartRes = ChartIllustrations.render(ctx, plan.chart, plan.seed + 141);

    plan.callouts.forEach((c, idx) => {
      const tone = c.tone === "bearish" || c.tone === "red-soft" ? "red" : idx === 1 ? "red" : "green";
      const rendered = renderSplitRibbonBadge(ctx, c.title, c.subtext, c.rect, {
        tone,
        angleDeg: c.angleDeg,
        seed: plan.seed + 681 + idx * 17,
      });
      if (rendered) plan.validationReport.rects.callouts[idx] = rendered;
    });

    renderStickmanAndCtaFooter(ctx, plan, env, chartRes?.pointTarget);

    const cr = plan.chart.rect;
    finishCoverBrandingAndDebug(ctx, plan, spec, env, [
      { x: cr.left - 18, y: cr.top + 36, r: 15, color: COVER_PALETTE.ink },
    ]);
  }
}
