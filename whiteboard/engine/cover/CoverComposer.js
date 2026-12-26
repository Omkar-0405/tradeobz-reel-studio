import { ContentAnalyzer } from "./analyzer/ContentAnalyzer.js";
import { ScenePlanner } from "./planner/ScenePlanner.js";
import { NewsImpactLayout } from "./layouts/NewsImpactLayout.js";
import { MarketScenarioLayout } from "./layouts/MarketScenarioLayout.js";
import { TradingConceptLayout } from "./layouts/TradingConceptLayout.js";
import { PsychologyLayout } from "./layouts/PsychologyLayout.js";
import { BullBearLayout } from "./layouts/BullBearLayout.js";
import { EducationalLayout } from "./layouts/EducationalLayout.js";

const LAYOUT_RENDERERS = {
  "news-impact": NewsImpactLayout,
  "market-scenarios": MarketScenarioLayout,
  "trading-concept": TradingConceptLayout,
  psychology: PsychologyLayout,
  "bull-vs-bear": BullBearLayout,
  educational: EducationalLayout,
};

/**
 * TRADEOBZ AI Whiteboard Cover Engine V2
 * Intelligent multi-template, content-aware, deterministic Canvas + RoughJS cover generator.
 */
export class CoverComposer {
  static lastReport = null;

  /**
   * Generate a dynamic whiteboard cover from either a V2 coverSpec or legacy V1 config.cover.
   * Supports `CoverComposer.render(ctx, spec, env)` and exposes validation telemetry on `lastReport`.
   */
  static render(ctx, spec = {}, env = {}) {
    const targetW = spec.output?.width || env.width || ctx.canvas?.width || 1080;
    const targetH = spec.output?.height || env.height || ctx.canvas?.height || 1920;
    const mergedEnv = { ...env, width: targetW, height: targetH };

    const analysis = ContentAnalyzer.analyze(spec, mergedEnv);
    const plan = ScenePlanner.plan(analysis, spec, mergedEnv);
    const renderer = LAYOUT_RENDERERS[plan.skeleton.layoutId] || MarketScenarioLayout;

    renderer.render(ctx, plan, spec, mergedEnv);

    CoverComposer.lastReport = {
      ...plan.validationReport,
      headline: [plan.headline.line1Text, plan.headline.line2Text].filter(Boolean),
      curiosityHook: plan.cta?.text || "",
      chartKind: plan.chart?.kind,
      stickmanPose: plan.stickman?.pose,
      stickmanProp: plan.stickman?.prop,
      verifiedNumbers: plan.analysis.verifiedNumbers,
    };

    return CoverComposer.lastReport;
  }

  /**
   * Helper for programmatic inspection without drawing.
   */
  static planOnly(spec = {}, env = {}) {
    const analysis = ContentAnalyzer.analyze(spec, env);
    return ScenePlanner.plan(analysis, spec, env);
  }
}

export { ContentAnalyzer, ScenePlanner };
