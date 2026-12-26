import fs from "node:fs";
import path from "node:path";

const ASPECT_PRESETS = {
  "9:16": { width: 1080, height: 1920 },
  "16:9": { width: 1920, height: 1080 },
  "1:1": { width: 1080, height: 1080 },
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const key = argv[i].slice(2);
      args[key] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const slug = args.slug || args.project;
if (!slug) {
  console.error("Usage: node whiteboard/scripts/create_project.mjs --slug <slug> [--aspect 9:16] [--title \"...\"]");
  process.exit(1);
}

const aspect = ASPECT_PRESETS[args.aspect] ? args.aspect : "9:16";
const { width, height } = ASPECT_PRESETS[aspect];
const title = args.title || slug.replace(/-/g, " ").toUpperCase();
const voice = args.voice || "hi-IN-MadhurNeural";
const maxDuration = args["max-duration"] ? Number(args["max-duration"]) : 75;

const rootDir = path.resolve(process.cwd());
const projDir = path.join(rootDir, "whiteboard", "projects", slug);
if (fs.existsSync(projDir)) {
  console.error(`Project already exists: ${projDir}`);
  process.exit(1);
}

fs.mkdirSync(path.join(projDir, "audio"), { recursive: true });

const config = {
  slug,
  title,
  subtitle: "TRAP OR BREAKOUT?",
  aspect,
  width,
  height,
  fps: 30,
  voice,
  rate: "+3%",
  maxDuration,
  captions: true,
  notebookLines: false,
  paperColor: "#F6F2E4",
  brandLogo: true,
  strictContact: true,
  bgBed: true,
  cover: {
    layout: "auto",
    variationSeed: 1726,
    tag: "TRADING SETUP",
    headlineTop: title.slice(0, 18),
    headlineBottom: "TRAP OR BREAKOUT?",
    preset: "trap-sweep-magnet",
    crashLabel: "RETAIL SL HUNT",
    breakoutLabel: "REAL MOVE ↑",
    badges: [
      { text: "1. KEY SUPPORT", tone: "red-outline" },
      { text: "2. WAIT FOR SHIFT", tone: "red-solid" },
      { text: "3. WHICH PATH ???", tone: "curiosity" },
    ],
    ctaSticker: "WATCH FULL PLAN!",
  },
};

const script = {
  voice,
  rate: "+3%",
  beats: [
    {
      id: "beat_01_hook",
      pose: "THINKING",
      pauseAfter: 0.30,
      tts: "Watch this key level before entering on open.",
      caption: "Watch this key level before entering on open.",
      cue: { sfx: "tap" },
    },
    {
      id: "beat_02_dip",
      pose: "WARNING",
      pauseAfter: 0.28,
      rate: "+0%",
      tts: "In scenario one, a quick dip sweeps stops and breaks higher.",
      caption: "Scenario 1: Dip sweeps stops and breaks higher.",
      cue: { sfx: "highlight" },
    },
    {
      id: "beat_03_sweep",
      pose: "ASKING_VIEWER",
      pauseAfter: 0.30,
      tts: "In scenario two, institutional demand absorbs the sweep — which scenario plays out?",
      caption: "Scenario 2: Demand absorbs the sweep — 1 or 2?",
      cue: { sfx: "breakout" },
    },
  ],
};

const starterScene = `const smoothstep = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / Math.max(0.0001, b - a)));
  return t * t * (3 - 2 * t);
};

export function createScene({
  timings,
  config,
  stage,
  Stickman2D,
  brand,
  primitives,
  CandlestickChart,
  WhiteboardStage,
  SAFE_ZONES,
  PALETTE,
  drawLabel,
  drawDisplayTitle,
}) {
  const { width, height } = config;
  const { createHighlighterSwipe, createSketchSparkles } = primitives;
  const beats = timings.beats || [];
  const b0 = beats[0] || { start: 0, end: 4 };
  const b1 = beats[1] || { start: 4, end: 8 };
  const b2 = beats[2] || { start: 8, end: 12 };

  const safe = SAFE_ZONES.getPanelBounds(width, height, 0);
  const ohlc = CandlestickChart.synthesizeSwings(25740, [
    { steps: 4, end: 26060, wick: 35 },
    { steps: 3, end: 25880, wick: 30 },
    { steps: 4, end: 26040, wick: 28 },
    { steps: 2, end: 25940, wick: 24 },
  ], 17);

  const chart = new CandlestickChart({
    canvasWidth: width,
    canvasHeight: height,
    boardIndex: 0,
    axisX: height > width ? 188 : 225,
    right: Math.min(safe.right, height > width ? 940 : width - 110),
    top: 375,
    bottom: 985,
    priceRange: [25680, 26380],
    candles: ohlc,
    totalSlots: 17,
    keyLevels: [
      { price: 26150, label: "26,150", color: PALETTE.ink, showFrom: 0, dash: [11, 9] },
      { price: 25940, label: "25,940", color: PALETTE.blue, showFrom: 0 },
      { price: 25750, label: "25,750", color: PALETTE.red, showFrom: b2.start + 0.1 },
    ],
    xLabels: [
      { slot: 0, text: "09:15" },
      { slot: 4.5, text: "11:30" },
      { slot: 9, text: "13:45" },
      { slot: 13.5, text: "NEXT →", highlight: true, color: PALETTE.blue },
    ],
  });

  const axesLayer = chart.buildAxesLayer({ seed: 199 });
  const histCandles = chart.buildHistoricalCandles(ohlc, { startSlot: 0, seed: 201 });
  const resBand = chart.buildZoneBand(26140, 26170, { color: PALETTE.ink, hatchGap: 11, seed: 205 });
  const box = chart.buildConsolidationBox(3, 12, 25860, 26080, { seed: 209 });
  const trend = chart.buildTrendline(1, 25740, 12, 25930, { strokeWidth: 3.4, seed: 212 });
  const hiSwipe = createHighlighterSwipe(width * 0.055, 254, width * 0.56, 48, {
    color: PALETTE.highlight,
    seed: 12,
  });
  const ctaBrandStamp = brand.createCtaStampItem(width * 0.80, 206, Math.round(Math.min(width, height) * 0.138), {
    frameColor: PALETTE.highlight,
    seed: 912,
  });

  const sc1Candles = chart.buildProjectedCandles(12, 25940, [
    { steps: 2, end: 25870, wick: 18 },
    { steps: 3, end: 26310, wick: 22 },
  ], { color: PALETTE.blue, seed: 301 });
  const sc1Arrow = chart.buildScenarioArrow([[12, 25940], [13.5, 25870], [15.5, 26310]], {
    color: PALETTE.blue,
    seed: 305,
  });

  const sc2Arrow = chart.buildScenarioArrow([[12, 25940], [14.2, 25750], [16.2, 26350]], {
    color: PALETTE.red,
    seed: 405,
  });
  const sparks = createSketchSparkles(chart.indexToX(16.2), chart.priceToY(26365), {
    color: PALETTE.green,
    seed: 410,
  });

  const dimSc1 = CandlestickChart.spotlightAlpha((t) => t < b2.start);
  const dimSc2 = CandlestickChart.spotlightAlpha((t) => t >= b2.start);

  // Open Frame 1 cleanly with hand-drawn X/Y axes & key candlestick structure already visible
  stage
    .addStrokeLayer({ id: "swipe", start: 0, end: 0.7, preReveal: true, zIndex: 2, item: hiSwipe })
    .addStrokeLayer({ id: "axes", start: 0, end: 0.8, preReveal: true, zIndex: 3, item: axesLayer })
    .addStrokeLayer({ id: "res", start: 0, end: 0.9, preReveal: true, zIndex: 4, item: resBand })
    .addStrokeLayer({ id: "candles", start: 0, end: 1.2, preReveal: true, zIndex: 5, item: histCandles })
    .addStrokeLayer({ id: "box", start: b0.start + 0.2, end: b0.start + 1.4, zIndex: 6, item: box })
    .addStrokeLayer({ id: "trend", start: b0.start + 1.5, end: b0.end - 0.3, zIndex: 6, item: trend })
    .addStrokeLayer({ id: "sc1_c", start: b1.start + 0.1, end: b1.start + 1.3, zIndex: 7, item: sc1Candles, alphaFn: dimSc1 })
    .addStrokeLayer({ id: "sc1_a", start: b1.start + 1.35, end: b1.end - 0.3, zIndex: 8, item: sc1Arrow, alphaFn: dimSc1 })
    .addStrokeLayer({ id: "sc2_a", start: b2.start + 0.2, end: b2.end - 0.4, zIndex: 9, item: sc2Arrow, alphaFn: dimSc2 })
    .addStrokeLayer({ id: "sparks", start: b2.end - 0.38, end: b2.end - 0.05, zIndex: 10, item: sparks })
    .addStrokeLayer({ id: "cta_brand", start: b2.start + 0.35, end: b2.end - 0.2, zIndex: 11, item: ctaBrandStamp });

  const camShots = [
    { t: 0, boardIndex: 0, focusX: width * 0.5, focusY: height * 0.5, zoom: 1.0 },
    { t: b1.start + 0.1, boardIndex: 0, focusX: 0.56, focusY: 0.39, normalized: true, sweetY: height * 0.38, zoom: 1.24, holdDrift: 0.015, transitionDur: 0.45 },
    { t: b2.start + 0.1, boardIndex: 0, focusX: 0.58, focusY: 0.42, normalized: true, sweetY: height * 0.38, zoom: 1.24, holdDrift: 0.015, transitionDur: 0.45, easing: "easeOutCubic" },
    { t: Math.max(b2.start + 0.6, (timings.duration || 12) - 1.2), boardIndex: 0, focusX: width * 0.5, focusY: height * 0.5, zoom: 1.0, transitionDur: 0.45 },
  ];

  const getCam = (t) => WhiteboardStage.sampleCameraDirector(camShots, t, { width, height });
  const headerZoomFade = (t, force) => (force ? 1 : 1 - smoothstep(1.04, 1.16, getCam(t).zoom));
  const swLayer = stage.layers.find((l) => l.id === "swipe");
  if (swLayer) swLayer.alphaFn = headerZoomFade;

  const narratorAnchor = Stickman2D.getSafeAnchor(config, 0);

  return {
    getCamera: (t) => getCam(t),
    getStickman: (t, speechState) => ({
      ...narratorAnchor,
      pose: "auto",
      speechState,
      thought: t < b1.start ? "?" : t < b2.start ? "!" : "",
      speech: t >= b2.start ? "1 or 2?" : "",
      pointTarget: { x: chart.indexToX(14), y: chart.priceToY(25900) },
    }),
    getPinnedChart: (t) => ({ chart, opacity: 1 }),
    getCoverPinnedChart: () => ({ chart, opacity: 1 }),
    renderBoardExtras: (ctx, t, forceComplete) => {
      const hFade = headerZoomFade(t, forceComplete);
      drawDisplayTitle(ctx, config.title || "TITLE", width * 0.06, 206, { size: 66, align: "left" }, hFade);
      drawDisplayTitle(ctx, config.subtitle || "TRAP OR BREAKOUT?", width * 0.06, 276, { size: 58, align: "left" }, hFade);
      chart.renderAxisLabelsAndLevels(ctx, t, forceComplete, { skipYLabels: true });
      drawLabel(ctx, "26,150 RESISTANCE", chart.axisX + 180, chart.priceToY(26195), { size: 32 });
      if (forceComplete || t >= b1.start + 0.6) {
        drawLabel(ctx, "Scenario 1: Dip & Breakout", chart.indexToX(12.2), chart.priceToY(26345), { size: 32, color: PALETTE.blue }, dimSc1(t, forceComplete));
      }
      if (forceComplete || t >= b2.start + 0.6) {
        drawLabel(ctx, "Scenario 2: Sweep", chart.indexToX(13.8), chart.priceToY(25705), { size: 32, color: PALETTE.red }, dimSc2(t, forceComplete));
      }
    },
    getCoverCamera: () => ({ x: width * 0.5, y: height * 0.5, zoom: 1.0 }),
    getCoverStickman: () => ({
      ...narratorAnchor,
      pose: "ASKING_VIEWER",
      mouth: "smile",
      speech: "1 or 2?",
    }),
  };
}
`;

fs.writeFileSync(path.join(projDir, "config.json"), JSON.stringify(config, null, 2));
fs.writeFileSync(path.join(projDir, "script.json"), JSON.stringify(script, null, 2));
fs.writeFileSync(path.join(projDir, "scene.js"), starterScene);

console.log(`Scaffolded whiteboard project -> ${projDir}`);
