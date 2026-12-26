import { SketchPaper } from "./SketchPaper.js";
import { Stickman2D, normalizeNarrativePose } from "./Stickman2D.js";
import { DrawingPen } from "./DrawingPen.js";
import { CaptionsOverlay } from "./CaptionsOverlay.js";
import { WhiteboardStage, SAFE_ZONES } from "./WhiteboardStage.js";
import { BrandWatermark } from "./BrandWatermark.js";
import { CoverComposer } from "./CoverComposer.js";
import * as RoughPrimitives from "./RoughPrimitives.js";
import { CandlestickChart, CandlestickEngine } from "./CandlestickEngine.js";

function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / Math.max(0.0001, b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic player binding SketchPaper, Stage layers, Stickman2D, DrawingPen, CaptionsOverlay,
 * plus fast Canvas2D RGBA extraction for zero-disk FFmpeg streaming.
 */
export class WhiteboardPlayer {
  constructor({ canvas, config, timings, sceneFactory }) {
    this.canvas = canvas;
    this.config = config;
    this.timings = timings;
    this.width = config.width || 1080;
    this.height = config.height || 1920;
    this.fps = config.fps || 30;
    this.duration = Number(timings.duration || 30);

    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true, alpha: false });

    this.paper = new SketchPaper({
      baseColor: config.paperColor || RoughPrimitives.PALETTE.paper,
      notebookLines: Boolean(config.notebookLines),
    });
    this.stickman = new Stickman2D({
      ink: RoughPrimitives.PALETTE.ink,
      paperFill: config.paperColor || RoughPrimitives.PALETTE.paper,
    });
    this.pen = new DrawingPen();
    this.captions = new CaptionsOverlay(timings.captions || []);
    this.stage = new WhiteboardStage(this.width, this.height);
    this.brand = new BrandWatermark({ enabled: config.brandLogo !== false });

    this.sceneHooks = sceneFactory({
      timings,
      config,
      stage: this.stage,
      stickman: this.stickman,
      Stickman2D,
      brand: this.brand,
      BrandWatermark,
      pen: this.pen,
      primitives: RoughPrimitives,
      CandlestickChart,
      CandlestickEngine,
      WhiteboardStage,
      SAFE_ZONES,
      PALETTE: RoughPrimitives.PALETTE,
      drawLabel: RoughPrimitives.drawTextWithHalo,
      drawDisplayTitle: RoughPrimitives.drawDisplayTitle,
    });

    this.lastStickmanScreenBounds = null;
    this.lastStickmanState = null;
    this.lastPenState = null;
    this.lastHeaderBugBounds = null;
    this.lastCam = { x: this.width * 0.5, y: this.height * 0.5, zoom: 1 };
  }

  #resolvePenState(t, activeTip) {
    if (activeTip) {
      return { ...activeTip, presence: 1, writing: true };
    }

    // Fast snappy travel across ultra-tight sub-strokes (<= 0.42s), otherwise exit off-screen immediately!
    const layers = this.stage.layers;
    let prevLayer = null;
    let nextLayer = null;
    for (const l of layers) {
      if (!l.item?.getTip) continue;
      const effEnd = l.activeEnd || l.end;
      if (effEnd <= t && (!prevLayer || effEnd > (prevLayer.activeEnd || prevLayer.end))) prevLayer = l;
      if (l.start >= t && (!nextLayer || l.start < nextLayer.start)) nextLayer = l;
    }

    const prevEnd = prevLayer ? prevLayer.activeEnd || prevLayer.end : 0;

    if (prevLayer && nextLayer) {
      const gap = nextLayer.start - prevEnd;
      if (gap > 0 && gap <= 0.42) {
        const u = smoothstep(prevEnd, nextLayer.start, t);
        const pTip = prevLayer.item.getTip(0.99);
        const nTip = nextLayer.item.getTip(0.01);
        if (pTip && nTip) {
          const arcLift = Math.sin(u * Math.PI);
          return {
            x: pTip.x + (nTip.x - pTip.x) * u,
            y: pTip.y + (nTip.y - pTip.y) * u,
            liftHeight: 10 + arcLift * 28,
            color: u < 0.5 ? pTip.color : nTip.color,
            presence: 0.92 - arcLift * 0.14,
            writing: false,
          };
        }
      }
    }

    // Zip hand & marker rapidly off-screen top-right right after stroke ends so it never blocks text/candles!
    if (prevLayer && t - prevEnd < 0.24) {
      const tip = prevLayer.item.getTip(0.99);
      if (tip) {
        const exitU = RoughPrimitives.easeOutQuart((t - prevEnd) / 0.24);
        return {
          ...tip,
          x: tip.x + exitU * 360,
          y: tip.y - exitU * 420,
          liftHeight: 12 + exitU * 38,
          presence: Math.max(0, 1 - exitU * 1.15),
          writing: false,
        };
      }
    }

    // Swoop cleanly in from top-right right before next stroke begins
    if (nextLayer && nextLayer.start - t < 0.20) {
      const tip = nextLayer.item.getTip(0.01);
      if (tip) {
        const enterU = smoothstep(0, 0.20, nextLayer.start - t);
        return {
          ...tip,
          x: tip.x + enterU * 300,
          y: tip.y - enterU * 360,
          liftHeight: 8 + enterU * 32,
          presence: Math.max(0, 1 - enterU * 1.1),
          writing: false,
        };
      }
    }

    return null;
  }

  setTime(t, options = {}) {
    return this.renderFrame(t, options);
  }

  renderFrame(t, options = {}) {
    const time = Math.max(0, Math.min(this.duration, t));
    const showCaptions = options.showCaptions !== false && this.config.captions !== false;
    const penEnabled = options.penEnabled !== false;
    const ctx = this.ctx;

    this.paper.drawBackground(ctx, this.width, this.height);
    this.brand.drawCenterWatermark(ctx, this.width, this.height);

    const cam = this.sceneHooks.getCamera
      ? this.sceneHooks.getCamera(time)
      : { x: this.width * 0.5, y: this.height * 0.5, zoom: 1 };
    this.lastCam = cam;

    const camZoom = cam.zoom ?? 1;
    const zoomInBlend = Math.max(0, Math.min(1, (camZoom - 1.02) / 0.14));

    ctx.save();
    this.stage.applyCamera(ctx, cam);

    const activeTip = this.stage.drawLayers(ctx, time, false);

    if (this.sceneHooks.renderBoardExtras) {
      this.sceneHooks.renderBoardExtras(ctx, time, false);
    }

    const speechState = Stickman2D.sampleSpeechState(this.timings, time);
    const stickProps = this.sceneHooks.getStickman ? this.sceneHooks.getStickman(time, speechState) : null;
    let resolvedStickProps = null;
    let stickHudDraw = null;

    if (stickProps) {
      let mergedStick = {
        ...stickProps,
        speechState: stickProps.speechState ?? speechState,
        phase: time,
      };
      if (!stickProps.allowZoomBloat && (zoomInBlend > 0.001 || Math.abs(cam.y - this.height * 0.5) > 2)) {
        const rawScr = this.stage.boardToScreen(cam, stickProps.x, stickProps.y);
        const baseScale = stickProps.scale ?? 1.05;
        const hudScrX = this.width < this.height ? 136 : 165;
        const hudScrY = this.height * (this.width < this.height ? 0.744 : 0.805);
        const hudScrScale = baseScale * 0.78;
        const scrX = rawScr.x + (hudScrX - rawScr.x) * zoomInBlend;
        const scrY = Math.min(rawScr.y + (hudScrY - rawScr.y) * zoomInBlend, hudScrY);
        const scrScale = Math.min(
          baseScale * camZoom + (hudScrScale - baseScale * camZoom) * zoomInBlend,
          baseScale
        );
        mergedStick = {
          ...mergedStick,
          x: cam.x + (scrX - this.width * 0.5) / camZoom,
          y: cam.y + (scrY - this.height * 0.5) / camZoom,
          scale: scrScale / camZoom,
        };
      }
      resolvedStickProps = mergedStick;
      const bRect = this.stickman.getBounds(mergedStick);
      this.lastStickmanScreenBounds = this.stage.rectBoardToScreen(cam, bRect);
      const resolvedPose =
        mergedStick.pose === "auto"
          ? speechState.beatPose
          : normalizeNarrativePose(mergedStick.pose);
      this.lastStickmanState = {
        pose: resolvedPose,
        mouth: mergedStick.mouth || mergedStick.speechState?.mouth || "closed",
        isSpeaking: Boolean(mergedStick.speechState?.isSpeaking),
        wordText: mergedStick.speechState?.wordText || "",
      };

      if (zoomInBlend > 0.01 && !stickProps.allowZoomBloat) {
        // Draw HUD-locked Stickman after pinned Y-axis gutter veil so the veil never washes him out
        const scrPt = this.stage.boardToScreen(cam, mergedStick.x, mergedStick.y);
        const scrTarget = mergedStick.pointTarget
          ? this.stage.boardToScreen(cam, mergedStick.pointTarget.x, mergedStick.pointTarget.y)
          : null;
        stickHudDraw = {
          ...mergedStick,
          x: scrPt.x,
          y: scrPt.y,
          scale: (mergedStick.scale ?? 1.05) * camZoom,
          pointTarget: scrTarget,
        };
      } else {
        this.stickman.draw(ctx, mergedStick);
      }
    } else {
      this.lastStickmanScreenBounds = null;
      this.lastStickmanState = null;
    }

    const penState = this.#resolvePenState(time, activeTip);
    this.lastPenState = penState ? { ...penState, screen: this.stage.boardToScreen(cam, penState.x, penState.y) } : null;
    if (penEnabled && penState && penState.presence > 0.02) {
      this.pen.draw(ctx, { ...penState, zoom: cam.zoom, phase: time });
    }

    ctx.restore();

    // Soft top paper scrim keeps persistent TRADEOBZ header bug spotless during vertical/zoom shifts
    if (camZoom > 1.015 || Math.abs(cam.y - this.height * 0.5) > 2) {
      const topH = this.width < this.height ? 182 : 96;
      const topGrad = ctx.createLinearGradient(0, 0, 0, topH);
      topGrad.addColorStop(0, "rgba(246, 242, 228, 0.99)");
      topGrad.addColorStop(0.84, "rgba(246, 242, 228, 0.97)");
      topGrad.addColorStop(1, "rgba(246, 242, 228, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, this.width, topH);
    }

    // Screen-space pinned Y-axis gutter during horizontal pans or macro zooms, Stickman HUD, TRADEOBZ bug & captions
    const pinnedCfg = this.sceneHooks.getPinnedChart ? this.sceneHooks.getPinnedChart(time) : null;
    if (pinnedCfg?.chart && typeof pinnedCfg.chart.drawPinnedYAxis === "function") {
      const defaultHudBot = this.height * (this.width < this.height ? 0.74 : 0.84);
      const stickClearBot =
        camZoom > 1.015 && this.lastStickmanScreenBounds && this.lastStickmanScreenBounds.left < 250
          ? Math.min(defaultHudBot, this.lastStickmanScreenBounds.top - 12)
          : defaultHudBot;
      pinnedCfg.chart.drawPinnedYAxis(ctx, cam, this.width, time, false, {
        ...pinnedCfg,
        hudBot: pinnedCfg.hudBot ?? stickClearBot,
      });
    }
    if (stickHudDraw) {
      this.stickman.draw(ctx, stickHudDraw);
    }
    this.lastHeaderBugBounds = this.brand.drawHeaderBug(ctx, this.width, this.height);
    this.captions.draw(ctx, time, this.width, this.height, showCaptions);
  }

  renderCover(overrideSpec = null) {
    const ctx = this.ctx;
    const viralSpec =
      overrideSpec ||
      (this.sceneHooks.getViralCover
        ? this.sceneHooks.getViralCover()
        : this.config?.cover || null);

    if (viralSpec && viralSpec.enabled !== false) {
      const targetW = viralSpec.output?.width || this.width;
      const targetH = viralSpec.output?.height || this.height;
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
      if (typeof document !== "undefined") {
        document.documentElement.style.setProperty("--target-width", `${targetW}px`);
        document.documentElement.style.setProperty("--target-height", `${targetH}px`);
      }

      const report = CoverComposer.render(ctx, viralSpec, {
        width: targetW,
        height: targetH,
        stickman: this.stickman,
        paper: this.paper,
        brand: this.brand,
        config: this.config,
        timings: this.timings,
      });
      this.lastHeaderBugBounds = report?.rects?.logo || null;
      this.captions.lastBounds = null;
      return report;
    }

    if (this.canvas.width !== this.width || this.canvas.height !== this.height) {
      this.canvas.width = this.width;
      this.canvas.height = this.height;
    }

    this.paper.drawBackground(ctx, this.width, this.height);
    this.brand.drawCenterWatermark(ctx, this.width, this.height);

    const cam = this.sceneHooks.getCoverCamera
      ? this.sceneHooks.getCoverCamera()
      : { x: this.width * 0.5, y: this.height * 0.5, zoom: 1 };

    ctx.save();
    this.stage.applyCamera(ctx, cam);

    this.stage.drawLayers(ctx, this.duration, true);

    if (this.sceneHooks.renderBoardExtras) {
      this.sceneHooks.renderBoardExtras(ctx, this.duration, true);
    }

    const stickProps = this.sceneHooks.getCoverStickman
      ? this.sceneHooks.getCoverStickman()
      : this.sceneHooks.getStickman
      ? this.sceneHooks.getStickman(0, Stickman2D.sampleSpeechState(this.timings, 0))
      : null;

    if (stickProps) {
      this.stickman.draw(ctx, { mouth: "smile", ...stickProps, phase: 0 });
    }

    if (this.sceneHooks.renderCoverOverlay) {
      this.sceneHooks.renderCoverOverlay(ctx);
    }

    ctx.restore();
    const coverPinned = this.sceneHooks.getCoverPinnedChart ? this.sceneHooks.getCoverPinnedChart() : null;
    if (coverPinned?.chart && typeof coverPinned.chart.drawPinnedYAxis === "function") {
      coverPinned.chart.drawPinnedYAxis(ctx, cam, this.width, this.duration, true, coverPinned);
    }
    this.lastHeaderBugBounds = this.brand.drawHeaderBug(ctx, this.width, this.height);
    this.captions.lastBounds = null;
  }

  getRgbaBytes() {
    return this.ctx.getImageData(0, 0, this.width, this.height).data;
  }

  getContactIntervals() {
    const raw = this.stage.layers
      .filter((l) => l.item && typeof l.item.getTip === "function" && (l.activeEnd || l.end) > l.start && !l.preReveal)
      .map((l) => ({
        id: l.id,
        start: Number(l.start.toFixed(4)),
        end: Number((l.activeEnd || l.end).toFixed(4)),
      }))
      .sort((a, b) => a.start - b.start);

    const merged = [];
    for (const iv of raw) {
      const prev = merged[merged.length - 1];
      if (prev && iv.start <= prev.end + 0.035) {
        prev.end = Math.max(prev.end, iv.end);
      } else {
        merged.push({ start: iv.start, end: iv.end });
      }
    }
    return merged;
  }

  getLayoutReport(t) {
    const sb = this.lastStickmanScreenBounds;
    const cb = this.captions.lastBounds;
    let captionStickmanOverlap = false;
    if (sb && cb) {
      captionStickmanOverlap = !(
        sb.right < cb.left ||
        sb.left > cb.right ||
        sb.bottom < cb.top ||
        sb.top > cb.bottom
      );
    }
    return {
      time: t,
      camera: this.lastCam
        ? {
            x: Number(this.lastCam.x.toFixed(2)),
            y: Number(this.lastCam.y.toFixed(2)),
            zoom: Number((this.lastCam.zoom ?? 1).toFixed(4)),
          }
        : null,
      stickmanBounds: sb,
      stickmanState: this.lastStickmanState,
      brandLoaded: this.brand.ensureAssets(),
      headerBugBounds: this.lastHeaderBugBounds,
      captionBounds: cb,
      captionStickmanOverlap,
      penPhase: this.lastPenState ? (this.lastPenState.writing ? "contact" : "travel") : "idle",
      penScreen: this.lastPenState ? this.lastPenState.screen : null,
      activeBeat:
        (this.timings.beats || []).find((b) => t >= b.start && t < b.end)?.id || null,
    };
  }
}
