import chartPayload from "./chart.json";

export function createScene({
  timings,
  config,
  stage,
  brand,
  CandlestickChart,
  WhiteboardStage,
  PALETTE,
  drawDisplayTitle,
  primitives,
}) {
  const { width, height } = config;
  const chartConfig = chartPayload.chartConfig || chartPayload;
  const totalDur = Math.max(12, Number(timings.duration || 15));
  const candles = chartConfig.candles || [];
  const cps = Math.max(1.2, (candles.length + 1) / Math.max(6, totalDur - 1.8));

  const chart = CandlestickChart.fromChartConfig(
    { ...chartConfig, candlesPerSecond: cps },
    {
      canvasWidth: width,
      canvasHeight: height,
      bottom: 1045,
      paperColor: config.paperColor || "#E7D9C4",
      xLabels: [
        { slot: 0, text: "OPEN" },
        { slot: 15, text: "SWEEP", highlight: true, color: "#c93b2b" },
        { slot: 22, text: "ENTRY", highlight: true, color: "#1a1a1a" },
        { slot: 34, text: "TP HIT", highlight: true, color: "#2e7d4f" },
      ],
    }
  );

  const timelineOpts = { fps: config.fps || 30, startOffset: 0.25 };
  chart.registerChartConfigLayers(stage, { ...timelineOpts, skipYLabels: false });

  // Title header left-shifted cleanly clear of both top-left & top-right TRADEOBZ stamps
  const swipe = primitives.createHighlighterSwipe(64, 240, 690, 48, {
    color: PALETTE.highlight,
    seed: 101,
  });
  stage.addStrokeLayer({
    id: "setup_title_swipe",
    start: 0,
    end: 0.6,
    zIndex: 4,
    preReveal: true,
    item: swipe,
  });
  stage.addStrokeLayer({
    id: "setup_title_text",
    start: 0,
    end: 0.6,
    zIndex: 12,
    preReveal: true,
    item: {
      draw: (ctx, p) => {
        drawDisplayTitle(
          ctx,
          config.title || "SMART MONEY SHORT SETUP",
          68,
          246,
          { size: 64, align: "left", color: chart.inkColor, haloColor: chart.paperColor, haloWidth: 5 },
          p
        );
      },
    },
  });

  // Closing stacked TRADEOBZ stamp on final beat + cover
  const stamp = brand.createCtaStampItem(width - 178, 138, 146, totalDur - 1.2, totalDur, {
    ringColor: PALETTE.highlight,
  });
  stage.addStrokeLayer({
    id: "setup_cta_stamp",
    start: Math.max(0, totalDur - 2.6),
    end: Math.max(0.5, totalDur - 0.8),
    zIndex: 55,
    item: stamp,
  });

  const shots = chart.buildSetupCameraShots(timelineOpts);
  const getCam = (t) => WhiteboardStage.sampleCamera(shots, t, { width, height, zoom: 1 });

  return {
    getCamera: getCam,
    getCoverCamera: () => ({ x: width * 0.5, y: height * 0.5, zoom: 1 }),
    getPinnedChart: (t) => ((getCam(t).zoom ?? 1) > 1.015 ? { chart, pinnedX: 156, gutterMinX: 54 } : null),
    getStickman: (_t, speechState) => ({
      x: 156,
      y: 1455,
      scale: 0.78,
      pose: "auto",
      speechState,
      bubbleText: speechState.beatPose === "ASKING_VIEWER" ? "SHORT?" : null,
    }),
    getCoverStickman: () => ({
      x: 156,
      y: 1455,
      scale: 0.78,
      pose: "ASKING_VIEWER",
      bubbleText: "SHORT?",
    }),
  };
}
