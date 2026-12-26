import { getSafeZones } from "../config/BrandConfig.js";
import { normRectToPx } from "../config/LayoutConfig.js";
import { HeadlineGenerator } from "../analyzer/HeadlineGenerator.js";
import { VisualMetaphorSelector } from "../analyzer/VisualMetaphorSelector.js";
import { LayoutSelector } from "./LayoutSelector.js";
import { CompositionValidator } from "./CompositionValidator.js";

function hashStringSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1726;
}

function makeSeededPrng(seed) {
  let s = Math.max(1, seed % 2147483647);
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function detectAspect(width, height) {
  const ratio = width / Math.max(1, height);
  if (ratio > 1.2) return "16:9";
  if (ratio >= 0.85) return "1:1";
  return "9:16";
}

function mapToneToPill(kp, idx, category) {
  if (category === "market-scenarios") {
    if (idx === 0 && (kp.tone === "bullish" || kp.tone === "curiosity" || kp.tone === "green-solid")) return "green-soft";
    if (kp.tone === "red-solid") return "red-solid";
    if (kp.tone === "red-outline" || kp.tone === "bearish") return "red-soft";
    if (kp.tone === "blue-outline" || kp.tone === "neutral") return "blue-soft";
    return idx === 0 ? "green-soft" : idx === 1 ? "blue-soft" : "red-soft";
  }
  if (kp.tone === "green-solid" || kp.tone === "red-solid" || kp.tone === "red-outline" || kp.tone === "blue-outline") {
    return kp.tone;
  }
  if (category === "news-impact") {
    if (kp.tone === "bullish" || kp.tone === "green") return "green";
    if (kp.tone === "bearish" || kp.tone === "red") return "red";
    return idx === 0 ? "green" : "red";
  }
  if (kp.tone === "bullish") return "green-soft";
  if (kp.tone === "neutral") return "blue-soft";
  if (kp.tone === "bearish") return "red-soft";
  return idx === 0 ? "green-soft" : idx === 1 ? "blue-soft" : "red-soft";
}

function splitMetricTitleSubtext(text) {
  const m = String(text || "").match(/^(.+?)\s*[:|]\s*(.+)$/);
  if (m) return { title: m[1].trim(), subtext: m[2].trim() };
  const arrowM = String(text || "").match(/^([A-Z&\s+\-%\d.]+?)\s+([₹$][\d,]+(?:\s*[→>-]+\s*[₹$]?[\d,]+)?)$/);
  if (arrowM) return { title: arrowM[1].trim(), subtext: arrowM[2].trim() };
  return { title: text.trim(), subtext: "" };
}

/**
 * Dynamic responsive ScenePlanner:
 * Combines ContentAnalyzer semantics + seeded variation + safe-zone rules + CompositionValidator
 * to produce non-overlapping, unique visual blueprints for every Reel cover.
 */
export class ScenePlanner {
  static plan(analysis, spec = {}, env = {}) {
    const outW = spec.output?.width || env.width || 1080;
    const outH = spec.output?.height || env.height || 1920;
    const aspect = detectAspect(outW, outH);
    const safeZones = getSafeZones(outW, outH);

    const rawSeed =
      spec.variationSeed != null
        ? Number(spec.variationSeed)
        : hashStringSeed(`${analysis.topic}|${analysis.headline}|${analysis.date}|${env.config?.slug || ""}`);
    const seed = Number.isFinite(rawSeed) && rawSeed > 0 ? rawSeed : 1726;
    const rng = makeSeededPrng(seed);

    const skeleton = LayoutSelector.select(analysis, spec, rng, aspect);
    const metaphor = VisualMetaphorSelector.select(analysis, skeleton.variant);
    const headline = HeadlineGenerator.generate(analysis);

    const dateRect = normRectToPx(skeleton.dateRect, outW, outH);
    const headlineRect = normRectToPx(skeleton.headlineRect, outW, outH);
    const chartRect = normRectToPx(skeleton.chartRect, outW, outH);
    const ctaRect = normRectToPx(skeleton.ctaRect, outW, outH);

    // Stickman configuration
    const stickSlot = skeleton.stickmanSlot;
    const stickScale = Number(((outH * (stickSlot.heightRatio || 0.23)) / 350).toFixed(3));
    const stickCfg = spec.stickman || {};

    // Chart contextual annotations sourced ONLY from verified input
    const weakPt = analysis.keyPoints.find((p) => /weak|level|support|pivot/i.test(p.text));
    const strongPt = analysis.keyPoints.find((p) => /strong|bedrock|demand|target|26|reclaim/i.test(p.text));

    const branchTargets = (skeleton.calloutRail || []).map((nr) => {
      const r = normRectToPx(nr, outW, outH);
      return { x: r.left - 8, y: r.cy };
    });

    // Order directional scenario points semantically unless explicitly numbered (1., 2., 3.)
    let orderedKeyPoints = analysis.keyPoints.slice(0, skeleton.calloutRail.length);
    const hasExplicitNumbers = orderedKeyPoints.some((kp) => /^\s*\d+[.)]\s*/.test(kp.text));
    if (skeleton.layoutId === "market-scenarios" && orderedKeyPoints.length >= 2 && !hasExplicitNumbers) {
      const polarityRank = (kp) => {
        if (/\b(bull|bullish|target|reclaim|bounce|upside|call|above)\b|>|↑|\+/i.test(kp.text) && !/\bbear/i.test(kp.text)) return 0;
        if (/\b(bear|bearish|weak|trap|sl|stop|put|downside|below|red)\b|<|↓/i.test(kp.text) || kp.tone === "red-solid") return 2;
        return 1;
      };
      orderedKeyPoints = [...orderedKeyPoints].sort((a, b) => polarityRank(a) - polarityRank(b));
    }

    // Build max 2-3 clean concise callouts matching skeleton rail pockets
    const callouts = orderedKeyPoints.map((kp, idx) => {
      const railRect = normRectToPx(skeleton.calloutRail[idx], outW, outH);
      const { title, subtext } = splitMetricTitleSubtext(kp.text);
      return {
        title,
        subtext: kp.subtext || subtext,
        rawText: kp.text,
        tone: mapToneToPill(kp, idx, skeleton.layoutId),
        rect: railRect,
        angleDeg: kp.angleDeg ?? skeleton.calloutRail[idx].angleDeg ?? 0,
      };
    });

    // Split bottom CTA headline/subtext for crisp dual hook (`₹5,100 ↑ TARGET?` OR `15m RULE!` + `CALL or PUT?`)
    let ctaText = analysis.curiosityHook;
    let ctaSubtext = "";
    if (analysis.ruleTag) {
      ctaText = analysis.ruleTag;
      ctaSubtext = analysis.curiosityHook;
    } else {
      const targetSplit = ctaText.match(/^([₹$\d,]+\s*[↑↓+]*)\s+(TARGET\??)$/i);
      if (targetSplit) {
        ctaText = targetSplit[1].trim();
        ctaSubtext = targetSplit[2].trim();
      }
    }

    const plan = {
      width: outW,
      height: outH,
      aspect,
      seed,
      safeZones,
      analysis,
      skeleton,
      metaphor,
      headline,
      headlineRect,
      dateText: analysis.kickerTag,
      dateRect,
      dateBadgeStyle: metaphor.dateBadgeStyle,
      chart: {
        kind: metaphor.chartKind,
        rect: chartRect,
        branchTargets,
        annotations: {
          bearish: metaphor.bearish,
          zoneLabel: analysis.pivotLabel || (weakPt ? "KEY LEVEL" : "KEY ZONE"),
          weakLabel:
            analysis.crashLabel ||
            (metaphor.chartKind === "liquidity-sweep-trap" ? "WEAK FLOOR" : weakPt ? weakPt.text.toUpperCase() : ""),
          strongLabel:
            analysis.breakoutLabel ||
            (metaphor.chartKind === "liquidity-sweep-trap" ? "DEMAND BEDROCK" : strongPt ? strongPt.text.toUpperCase() : ""),
          pivotLabel: analysis.pivotLabel || (weakPt ? weakPt.text.toUpperCase() : "KEY PIVOT"),
          resistanceLabel: /resistance|breakout/i.test(analysis.corpus) ? "RESISTANCE" : "",
          entryLabel: "RETEST ✓",
          trapTag: /fomo|chase/i.test(analysis.corpus) ? "CHASING TOP ✕" : "RETAIL BUY ✕",
          bosLabel: /\bchoch\b/i.test(analysis.corpus) ? "CHOCH BREAK" : "BOS BREAK ↑",
          obLabel: /\bfvg\b/i.test(analysis.corpus) ? "FVG DEMAND" : "ORDER BLOCK",
        },
      },
      stickman: {
        x: Math.round((stickSlot.x ?? 0.24) * outW),
        y: Math.round((stickSlot.y ?? 0.86) * outH),
        scale: stickCfg.scale || stickScale,
        pose: stickCfg.pose || metaphor.stickmanPose,
        mouth: stickCfg.mouth || null,
        flipX: Boolean(stickSlot.flipX),
        thought: stickCfg.thought !== undefined ? stickCfg.thought : metaphor.stickmanThought,
        speech: stickCfg.speech || "",
        prop: stickSlot.prop || metaphor.stickmanProp,
        pointTarget: { x: chartRect.cx, y: chartRect.cy },
      },
      callouts,
      ctaRect,
      cta: {
        text: ctaText,
        subtext: ctaSubtext,
        style: metaphor.ctaStyle,
      },
      rayMode: skeleton.rayMode || metaphor.rayMode,
    };

    plan.validationReport = CompositionValidator.validateAndResolve(plan);
    return plan;
  }
}
