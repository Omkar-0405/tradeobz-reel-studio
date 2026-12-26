/**
 * Normalized (0..1) layout configuration archetypes across all 6 composition templates
 * plus controlled multi-variant structural rearrangements & aspect-ratio scaling.
 */

export const LAYOUT_IDS = [
  "news-impact",
  "market-scenarios",
  "trading-concept",
  "psychology",
  "bull-vs-bear",
  "educational",
];

export function normRectToPx(nr, width, height) {
  return {
    left: Math.round(nr.x * width),
    top: Math.round(nr.y * height),
    right: Math.round((nr.x + nr.w) * width),
    bottom: Math.round((nr.y + nr.h) * height),
    width: Math.round(nr.w * width),
    height: Math.round(nr.h * height),
    cx: Math.round((nr.x + nr.w * 0.5) * width),
    cy: Math.round((nr.y + nr.h * 0.5) * height),
  };
}

/**
 * Resolve responsive layout skeletons in normalized [0..1] coordinates.
 * Every template exposes >= 2 structural variants so identical categories avoid looking cloned.
 */
export function getLayoutSkeleton(layoutId, variant = 0, aspect = "9:16") {
  const v = ((variant % 3) + 3) % 3;

  if (aspect === "16:9") {
    return {
      layoutId,
      variant: v,
      aspect,
      rayMode: layoutId === "news-impact" || layoutId === "psychology" ? "energetic" : "subtle",
      datePlacement: "top-right",
      headlineAlign: "left",
      headlineAngleDeg: -1.2,
      dateRect: { x: 0.72, y: 0.055, w: 0.23, h: 0.065 },
      headlineRect: { x: 0.042, y: 0.17, w: 0.36, h: 0.25 },
      chartRect: { x: 0.415, y: 0.18, w: 0.31, h: 0.64 },
      stickmanSlot: { x: 0.115, y: 0.89, heightRatio: 0.34, flipX: false, prop: layoutId === "market-scenarios" ? "laptop" : null },
      ctaRect: { x: 0.21, y: 0.70, w: 0.185, h: 0.155 },
      calloutRail: [
        { x: 0.76, y: 0.20, w: 0.20, h: 0.13, angleDeg: -2.0 },
        { x: 0.76, y: 0.43, w: 0.20, h: 0.12, angleDeg: 1.5 },
        { x: 0.76, y: 0.65, w: 0.20, h: 0.13, angleDeg: -2.0 },
      ],
    };
  }

  if (aspect === "1:1") {
    return {
      layoutId,
      variant: v,
      aspect,
      rayMode: layoutId === "news-impact" ? "energetic" : "subtle",
      datePlacement: "top-right",
      headlineAlign: "center",
      headlineAngleDeg: -1.8,
      dateRect: { x: 0.66, y: 0.055, w: 0.28, h: 0.06 },
      headlineRect: { x: 0.06, y: 0.13, w: 0.88, h: 0.19 },
      chartRect: { x: 0.10, y: 0.34, w: 0.54, h: 0.34 },
      stickmanSlot: { x: 0.20, y: 0.92, heightRatio: 0.26, flipX: false, prop: layoutId === "market-scenarios" ? "laptop" : null },
      ctaRect: { x: 0.52, y: 0.76, w: 0.40, h: 0.13 },
      calloutRail: [
        { x: 0.67, y: 0.36, w: 0.28, h: 0.09, angleDeg: -2.2 },
        { x: 0.67, y: 0.47, w: 0.28, h: 0.09, angleDeg: 1.5 },
        { x: 0.67, y: 0.58, w: 0.28, h: 0.09, angleDeg: -2.0 },
      ],
    };
  }

  // Primary 9:16 vertical layouts — carefully crafted per category & variant
  switch (layoutId) {
    case "market-scenarios": {
      if (v === 1) {
        // Variant 1: Mirrored stickman on bottom-right, chart shifted slightly top-center, stacked scenario pills left
        return {
          layoutId,
          variant: 1,
          aspect: "9:16",
          rayMode: "subtle",
          datePlacement: "top-right-yellow",
          headlineAlign: "center",
          headlineAngleDeg: -1.5,
          dateRect: { x: 0.62, y: 0.048, w: 0.32, h: 0.042 },
          headlineRect: { x: 0.06, y: 0.112, w: 0.88, h: 0.155 },
          chartRect: { x: 0.08, y: 0.295, w: 0.55, h: 0.305 },
          branchRailX: 0.655,
          branchWidth: 0.295,
          stickmanSlot: { x: 0.79, y: 0.855, heightRatio: 0.225, flipX: true, prop: "sparkles" },
          ctaRect: { x: 0.07, y: 0.70, w: 0.45, h: 0.105 },
          calloutRail: [
            { x: 0.655, y: 0.31, w: 0.295, h: 0.082, angleDeg: -2.5 },
            { x: 0.655, y: 0.415, w: 0.295, h: 0.072, angleDeg: 1.5 },
            { x: 0.655, y: 0.51, w: 0.295, h: 0.082, angleDeg: -2.2 },
          ],
        };
      }
      // Variant 0: Directly inspired by Reference 1 (TradeOBz NIFTY 50: 3 PATHS, 1 TRAP!)
      return {
        layoutId,
        variant: 0,
        aspect: "9:16",
        rayMode: "subtle",
        datePlacement: "top-right-yellow",
        headlineAlign: "center",
        headlineAngleDeg: -2.0,
        dateRect: { x: 0.61, y: 0.046, w: 0.33, h: 0.042 },
        headlineRect: { x: 0.055, y: 0.108, w: 0.89, h: 0.16 },
        chartRect: { x: 0.055, y: 0.29, w: 0.545, h: 0.325 },
        branchRailX: 0.66,
        branchWidth: 0.29,
        stickmanSlot: { x: 0.235, y: 0.875, heightRatio: 0.255, flipX: false, prop: "laptop" },
        ctaRect: { x: 0.515, y: 0.705, w: 0.43, h: 0.115 },
        calloutRail: [
          { x: 0.66, y: 0.305, w: 0.29, h: 0.084, angleDeg: -2.4 },
          { x: 0.66, y: 0.415, w: 0.29, h: 0.074, angleDeg: 1.4 },
          { x: 0.66, y: 0.515, w: 0.29, h: 0.084, angleDeg: -2.2 },
        ],
      };
    }

    case "news-impact": {
      if (v === 1) {
        // Variant 1: Bold left-aligned news header, wide top-chart + dual bottom impact cards + right Stickman
        return {
          layoutId,
          variant: 1,
          aspect: "9:16",
          rayMode: "energetic",
          datePlacement: "top-right-black",
          headlineAlign: "left",
          headlineAngleDeg: -1.4,
          dateRect: { x: 0.58, y: 0.052, w: 0.34, h: 0.036 },
          headlineRect: { x: 0.06, y: 0.115, w: 0.88, h: 0.145 },
          chartRect: { x: 0.09, y: 0.285, w: 0.82, h: 0.27 },
          stickmanSlot: { x: 0.77, y: 0.845, heightRatio: 0.235, flipX: true, prop: "sparkles" },
          ctaRect: { x: 0.07, y: 0.73, w: 0.44, h: 0.095 },
          calloutRail: [
            { x: 0.065, y: 0.585, w: 0.40, h: 0.078, angleDeg: -3.0 },
            { x: 0.515, y: 0.585, w: 0.41, h: 0.078, angleDeg: 2.6 },
          ],
        };
      }
      // Variant 0: Reference 2 hero composition (BSE +8% FEE SHOCK!)
      return {
        layoutId,
        variant: 0,
        aspect: "9:16",
        rayMode: "energetic",
        datePlacement: "above-headline-black",
        headlineAlign: "center",
        headlineAngleDeg: -2.4,
        dateRect: { x: 0.19, y: 0.114, w: 0.28, h: 0.034 },
        headlineRect: { x: 0.08, y: 0.152, w: 0.84, h: 0.142 },
        chartRect: { x: 0.13, y: 0.315, w: 0.76, h: 0.268 },
        stickmanSlot: { x: 0.24, y: 0.885, heightRatio: 0.28, flipX: false, prop: "sparkles" },
        ctaRect: { x: 0.505, y: 0.718, w: 0.435, h: 0.105 },
        calloutRail: [
          { x: 0.06, y: 0.395, w: 0.335, h: 0.066, angleDeg: -5.5 },
          { x: 0.59, y: 0.545, w: 0.35, h: 0.066, angleDeg: 3.8 },
        ],
      };
    }

    case "trading-concept": {
      if (v === 1) {
        // Variant 1: Right-anchored stickman teacher explaining annotated left OHLC + Order Block
        return {
          layoutId,
          variant: 1,
          aspect: "9:16",
          rayMode: "subtle",
          datePlacement: "top-right-black",
          headlineAlign: "center",
          headlineAngleDeg: -1.6,
          dateRect: { x: 0.56, y: 0.052, w: 0.36, h: 0.036 },
          headlineRect: { x: 0.065, y: 0.115, w: 0.87, h: 0.145 },
          chartRect: { x: 0.08, y: 0.29, w: 0.84, h: 0.34 },
          stickmanSlot: { x: 0.765, y: 0.86, heightRatio: 0.23, flipX: true, prop: "sparkles" },
          ctaRect: { x: 0.075, y: 0.72, w: 0.44, h: 0.095 },
          calloutRail: [
            { x: 0.075, y: 0.64, w: 0.40, h: 0.062, angleDeg: -2.5 },
          ],
        };
      }
      // Variant 0: Dramatic Foreground Liquidity / Glass-vs-Bedrock Stage + Explaining Stickman
      return {
        layoutId,
        variant: 0,
        aspect: "9:16",
        rayMode: "subtle",
        datePlacement: "above-headline-black",
        headlineAlign: "center",
        headlineAngleDeg: -1.8,
        dateRect: { x: 0.34, y: 0.112, w: 0.34, h: 0.034 },
        headlineRect: { x: 0.065, y: 0.15, w: 0.87, h: 0.135 },
        chartRect: { x: 0.09, y: 0.374, w: 0.82, h: 0.255 },
        stickmanSlot: { x: 0.235, y: 0.88, heightRatio: 0.25, flipX: false, prop: "sparkles" },
        ctaRect: { x: 0.505, y: 0.722, w: 0.43, h: 0.095 },
        calloutRail: [
          { x: 0.06, y: 0.30, w: 0.42, h: 0.062, angleDeg: -2.4 },
          { x: 0.515, y: 0.30, w: 0.425, h: 0.062, angleDeg: 2.2 },
        ],
      };
    }

    case "psychology": {
      if (v === 1) {
        return {
          layoutId,
          variant: 1,
          aspect: "9:16",
          rayMode: "energetic",
          datePlacement: "top-right-red",
          headlineAlign: "center",
          headlineAngleDeg: -2.2,
          dateRect: { x: 0.57, y: 0.052, w: 0.36, h: 0.036 },
          headlineRect: { x: 0.06, y: 0.115, w: 0.88, h: 0.15 },
          chartRect: { x: 0.09, y: 0.295, w: 0.82, h: 0.30 },
          stickmanSlot: { x: 0.22, y: 0.86, heightRatio: 0.24, flipX: false, prop: "sweat" },
          ctaRect: { x: 0.49, y: 0.715, w: 0.44, h: 0.098 },
          calloutRail: [
            { x: 0.54, y: 0.31, w: 0.38, h: 0.065, angleDeg: 3.0 },
            { x: 0.49, y: 0.615, w: 0.43, h: 0.068, angleDeg: -2.4 },
          ],
        };
      }
      // Variant 0: Chaotic FOMO chase right + panicked/running stickman chased by red dump
      return {
        layoutId,
        variant: 0,
        aspect: "9:16",
        rayMode: "energetic",
        datePlacement: "above-headline-red",
        headlineAlign: "center",
        headlineAngleDeg: -2.5,
        dateRect: { x: 0.26, y: 0.112, w: 0.46, h: 0.035 },
        headlineRect: { x: 0.065, y: 0.152, w: 0.87, h: 0.145 },
        chartRect: { x: 0.11, y: 0.322, w: 0.78, h: 0.275 },
        stickmanSlot: { x: 0.225, y: 0.885, heightRatio: 0.268, flipX: false, prop: "sweat" },
        ctaRect: { x: 0.49, y: 0.725, w: 0.44, h: 0.102 },
        calloutRail: [
          { x: 0.075, y: 0.345, w: 0.37, h: 0.062, angleDeg: -3.2 },
          { x: 0.49, y: 0.618, w: 0.435, h: 0.064, angleDeg: 2.2 },
        ],
      };
    }

    case "bull-vs-bear": {
      if (v === 1) {
        return {
          layoutId,
          variant: 1,
          aspect: "9:16",
          rayMode: "energetic",
          datePlacement: "top-right-yellow",
          headlineAlign: "center",
          headlineAngleDeg: -1.6,
          dateRect: { x: 0.60, y: 0.048, w: 0.34, h: 0.04 },
          headlineRect: { x: 0.06, y: 0.115, w: 0.88, h: 0.145 },
          chartRect: { x: 0.10, y: 0.29, w: 0.80, h: 0.315 },
          stickmanSlot: { x: 0.25, y: 0.86, heightRatio: 0.225, flipX: false, prop: "sparkles" },
          ctaRect: { x: 0.51, y: 0.715, w: 0.43, h: 0.105 },
          calloutRail: [
            { x: 0.075, y: 0.30, w: 0.34, h: 0.065, angleDeg: -2.5 },
            { x: 0.57, y: 0.555, w: 0.35, h: 0.065, angleDeg: 2.5 },
          ],
        };
      }
      // Variant 0: Dramatic Pivot Duel Poster (NIFTY 50: CALL vs PUT! style)
      return {
        layoutId,
        variant: 0,
        aspect: "9:16",
        rayMode: "energetic",
        datePlacement: "above-headline-black",
        headlineAlign: "center",
        headlineAngleDeg: -3.2,
        dateRect: { x: 0.31, y: 0.088, w: 0.38, h: 0.036 },
        headlineRect: { x: 0.065, y: 0.132, w: 0.87, h: 0.155 },
        chartRect: { x: 0.06, y: 0.305, w: 0.86, h: 0.325 },
        stickmanSlot: { x: 0.235, y: 0.905, heightRatio: 0.278, flipX: false, prop: "" },
        ctaRect: { x: 0.515, y: 0.808, w: 0.425, h: 0.115 },
        calloutRail: [
          { x: 0.115, y: 0.328, w: 0.365, h: 0.082, angleDeg: -3.8 },
          { x: 0.56, y: 0.658, w: 0.365, h: 0.082, angleDeg: -2.8 },
        ],
      };
    }

    case "educational":
    default: {
      if (v === 1) {
        // Variant 1: Mini top chart + 3 numbered step pills + teacher bottom right
        return {
          layoutId: "educational",
          variant: 1,
          aspect: "9:16",
          rayMode: "subtle",
          datePlacement: "top-right-yellow",
          headlineAlign: "center",
          headlineAngleDeg: -1.4,
          dateRect: { x: 0.60, y: 0.048, w: 0.34, h: 0.04 },
          headlineRect: { x: 0.065, y: 0.112, w: 0.87, h: 0.14 },
          chartRect: { x: 0.09, y: 0.275, w: 0.82, h: 0.21 },
          stickmanSlot: { x: 0.765, y: 0.86, heightRatio: 0.225, flipX: true, prop: "" },
          ctaRect: { x: 0.075, y: 0.745, w: 0.45, h: 0.088 },
          calloutRail: [
            { x: 0.075, y: 0.505, w: 0.46, h: 0.058, angleDeg: -1.6 },
            { x: 0.075, y: 0.58, w: 0.46, h: 0.058, angleDeg: 1.2 },
            { x: 0.075, y: 0.655, w: 0.46, h: 0.058, angleDeg: -1.2 },
          ],
        };
      }
      // Variant 0: Split blueprint — left clean annotated setup chart, right 3 crisp numbered steps, bottom stickman + save CTA
      return {
        layoutId: "educational",
        variant: 0,
        aspect: "9:16",
        rayMode: "subtle",
        datePlacement: "above-headline-black",
        headlineAlign: "center",
        headlineAngleDeg: -1.6,
        dateRect: { x: 0.31, y: 0.115, w: 0.38, h: 0.034 },
        headlineRect: { x: 0.065, y: 0.155, w: 0.87, h: 0.145 },
        chartRect: { x: 0.065, y: 0.325, w: 0.49, h: 0.285 },
        stickmanSlot: { x: 0.23, y: 0.875, heightRatio: 0.255, flipX: false, prop: "sparkles" },
        ctaRect: { x: 0.505, y: 0.715, w: 0.43, h: 0.098 },
        calloutRail: [
          { x: 0.575, y: 0.33, w: 0.365, h: 0.074, angleDeg: -2.0 },
          { x: 0.575, y: 0.425, w: 0.365, h: 0.074, angleDeg: 1.8 },
          { x: 0.575, y: 0.52, w: 0.365, h: 0.074, angleDeg: -1.6 },
        ],
      };
    }
  }
}
