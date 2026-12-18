/**
 * Strict validator for structured `chartConfig` JSON payloads.
 * Usage: node whiteboard/scripts/validate_chart_config.mjs --file <path/to/chart.json>
 */
import fs from "node:fs";
import path from "node:path";

export function validateChartConfig(payload, { minCandles = 25, maxCandles = 45 } = {}) {
  const cfg = payload?.chartConfig || payload;
  const errors = [];

  if (!cfg || typeof cfg !== "object") {
    return { valid: false, errors: ["Missing chartConfig object."] };
  }

  const candles = cfg.candles;
  if (!Array.isArray(candles) || candles.length < minCandles || candles.length > maxCandles) {
    errors.push(`candles[] must contain ${minCandles}-${maxCandles} OHLC items (got ${candles?.length ?? 0}).`);
  } else {
    candles.forEach((c, idx) => {
      if (
        !c ||
        !Number.isFinite(c.o) ||
        !Number.isFinite(c.h) ||
        !Number.isFinite(c.l) ||
        !Number.isFinite(c.c)
      ) {
        errors.push(`candles[${idx}] missing numeric o/h/l/c.`);
        return;
      }
      if (c.h < Math.max(c.o, c.c)) {
        errors.push(`candles[${idx}] high (${c.h}) < max(open, close) (${Math.max(c.o, c.c)}).`);
      }
      if (c.l > Math.min(c.o, c.c)) {
        errors.push(`candles[${idx}] low (${c.l}) > min(open, close) (${Math.min(c.o, c.c)}).`);
      }
    });
  }

  const nCandles = Array.isArray(candles) ? candles.length : 0;
  const annotations = cfg.annotations || [];
  annotations.forEach((ann, idx) => {
    if (!ann.id || !ann.type) {
      errors.push(`annotations[${idx}] missing id or type.`);
    }
    if (ann.triggerCandleIndex == null || ann.triggerCandleIndex < 0 || ann.triggerCandleIndex >= nCandles) {
      errors.push(`annotations[${idx}] (${ann.id}) triggerCandleIndex ${ann.triggerCandleIndex} out of bounds [0..${nCandles - 1}].`);
    }
    if (ann.label && !/^\d+\.\s+\S+/.test(ann.label.trim())) {
      errors.push(`annotations[${idx}] label "${ann.label}" must start with sequential numbering (e.g., "1. UPTREND").`);
    }
  });

  if (cfg.tradeSetup) {
    const ts = cfg.tradeSetup;
    if (!["short", "long"].includes(ts.direction)) {
      errors.push(`tradeSetup.direction must be "short" or "long" (got "${ts.direction}").`);
    }
    if (ts.entryIndex == null || ts.entryIndex < 0 || ts.entryIndex >= nCandles) {
      errors.push(`tradeSetup.entryIndex (${ts.entryIndex}) out of bounds.`);
    }
    if (ts.exitIndex == null || ts.exitIndex <= ts.entryIndex || ts.exitIndex >= nCandles) {
      errors.push(`tradeSetup.exitIndex (${ts.exitIndex}) must satisfy entryIndex < exitIndex < candles.length.`);
    }
    if (ts.direction === "short" && !(ts.slPrice > ts.entryPrice && ts.entryPrice > ts.tpPrice)) {
      errors.push(`Short tradeSetup requires slPrice (${ts.slPrice}) > entryPrice (${ts.entryPrice}) > tpPrice (${ts.tpPrice}).`);
    }
    if (ts.direction === "long" && !(ts.tpPrice > ts.entryPrice && ts.entryPrice > ts.slPrice)) {
      errors.push(`Long tradeSetup requires tpPrice (${ts.tpPrice}) > entryPrice (${ts.entryPrice}) > slPrice (${ts.slPrice}).`);
    }
  }

  return { valid: errors.length === 0, errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"))) {
  const fileArgIdx = process.argv.indexOf("--file");
  if (fileArgIdx === -1 || !process.argv[fileArgIdx + 1]) {
    console.error("Usage: node whiteboard/scripts/validate_chart_config.mjs --file <chart.json>");
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(process.argv[fileArgIdx + 1], "utf8"));
  const res = validateChartConfig(raw);
  if (!res.valid) {
    console.error("INVALID chartConfig:\n - " + res.errors.join("\n - "));
    process.exit(1);
  }
  console.log(`VALID chartConfig (${(raw.chartConfig || raw).candles.length} candles)`);
}
