/**
 * Selects semantic chart visual style, Stickman narrative pose & props,
 * and supporting financial metaphors from the analyzed script/spec.
 */

export class VisualMetaphorSelector {
  static select(analysis, variant = 0) {
    const corpus = analysis.corpus || "";

    switch (analysis.category) {
      case "news-impact": {
        const bearishNews = /\b(crash|slump|tumble|dump|fall|shock\s*drop|bearish)\b/i.test(corpus) && !/\b(\+\d+%|jump|surge|rally|exploded)\b/i.test(corpus);
        return {
          chartKind: "shatter-breakout",
          bearish: bearishNews,
          metaphor: "shatter-resistance",
          stickmanPose: bearishNews ? "SHOCKED" : "EXCITED",
          stickmanThought: "!!",
          stickmanProp: "sparkles",
          rayMode: "energetic",
          dateBadgeStyle: variant === 1 ? "top-right-black" : "black-capsule",
          ctaStyle: "double-frame-gold",
        };
      }

      case "market-scenarios": {
        const multiPath = /\b(path|paths|scenario|scenarios|1.*2|call.*put|range)\b/i.test(corpus) || analysis.keyPoints.length >= 2;
        return {
          chartKind: multiPath ? "three-paths-divergence" : "bull-vs-bear-pivot",
          metaphor: variant === 0 ? "laptop-scenarios" : "branching-paths",
          stickmanPose: variant === 0 ? "CONFUSED" : "POINTING",
          stickmanThought: variant === 0 ? "???" : "!",
          stickmanProp: variant === 0 ? "laptop" : "sparkles",
          rayMode: "subtle",
          dateBadgeStyle: "yellow-brush",
          ctaStyle: "yellow-burst",
        };
      }

      case "trading-concept": {
        const isOrderBlock = /\b(order\s*block|ob\b|bos\b|choch\b|fvg)\b/i.test(corpus) && !/glass\s*floor|magnet/i.test(corpus);
        return {
          chartKind: isOrderBlock ? "order-block-bos" : "liquidity-sweep-trap",
          metaphor: isOrderBlock ? "order-block" : "glass-magnet-bedrock",
          stickmanPose: isOrderBlock ? "EXPLAINING" : "WARNING",
          stickmanThought: isOrderBlock ? "" : "!",
          stickmanProp: "sparkles",
          rayMode: "subtle",
          dateBadgeStyle: "black-capsule",
          ctaStyle: variant === 1 ? "double-frame-gold" : "yellow-burst",
        };
      }

      case "psychology": {
        const isRunning = /\b(chase|chasing|fomo|late\s*entry|revenge)\b/i.test(corpus);
        return {
          chartKind: "fomo-chase-trap",
          metaphor: "fomo-crash-explosion",
          stickmanPose: isRunning ? "RUNNING" : "PANIC",
          stickmanThought: "!!",
          stickmanProp: isRunning ? "motionLines" : "sweat",
          rayMode: "energetic",
          dateBadgeStyle: "red-capsule",
          ctaStyle: variant === 1 ? "yellow-burst" : "double-frame-gold",
        };
      }

      case "bull-vs-bear": {
        return {
          chartKind: "bull-vs-bear-pivot",
          metaphor: "bull-and-bear-duel",
          stickmanPose: variant === 1 ? "THINKING" : "EXCITED",
          stickmanThought: variant === 1 ? "?" : "!!",
          stickmanProp: "",
          rayMode: "energetic",
          dateBadgeStyle: variant === 1 ? "yellow-brush" : "black-capsule",
          ctaStyle: analysis.ruleTag ? "yellow-rule-cutout" : "yellow-rule-cutout",
        };
      }

      case "educational":
      default: {
        return {
          chartKind: "playbook-breakout-retest",
          metaphor: "rule-shield-checklist",
          stickmanPose: variant === 1 ? "CELEBRATING" : "EXPLAINING",
          stickmanThought: "",
          stickmanProp: variant === 1 ? "" : "sparkles",
          rayMode: "subtle",
          dateBadgeStyle: variant === 1 ? "yellow-brush" : "black-capsule",
          ctaStyle: "double-frame-gold",
        };
      }
    }
  }
}
