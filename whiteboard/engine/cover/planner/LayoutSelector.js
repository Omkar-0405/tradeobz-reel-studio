import { getLayoutSkeleton, LAYOUT_IDS } from "../config/LayoutConfig.js";

/**
 * Deterministic layout family & multi-variant skeleton selector.
 */
export class LayoutSelector {
  static select(analysis, spec = {}, rng = Math.random, aspect = "9:16") {
    let layoutId = analysis.category;
    if (spec.layout && spec.layout !== "auto" && LAYOUT_IDS.includes(spec.layout)) {
      layoutId = spec.layout;
    }
    const variantCount = 2;
    const variant =
      typeof spec.layoutVariant === "number"
        ? Math.abs(Math.floor(spec.layoutVariant)) % variantCount
        : Math.floor(rng() * variantCount);

    return getLayoutSkeleton(layoutId, variant, aspect);
  }
}
