import { easeInOutCubic, easeOutCubic, easeOutQuart, clamp01 } from "./RoughPrimitives.js";

/**
 * Mobile safe-zone constraints (keep bottom 24% clear for captions & right 12% clear of critical prices).
 */
export const SAFE_ZONES = {
  rightMarginRatio: 0.12,
  bottomMarginRatio: 0.24,
  getPanelBounds(width = 1080, height = 1920, boardIndex = 0) {
    const ox = boardIndex * width;
    const isVert = height > width;
    return {
      offsetX: ox,
      left: ox + (isVert ? 68 : 96),
      right: ox + width * (isVert ? 0.88 : 0.92),
      top: isVert ? 150 : 90,
      bottom: height * (isVert ? 0.76 : 0.82),
    };
  },
};

/**
 * Vector pan & zoom camera rig and ordered beat layer scheduler with 2x easeOutQuart stroke speed.
 */
export class WhiteboardStage {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.layers = [];
  }

  /**
   * Register a timed doodle element (`draw(ctx, progress)` + optional `getTip(progress)`).
   * Defaults to snappy 2x easeOutQuart stroke velocity so hand exits fast while narration stays calm.
   */
  addStrokeLayer({
    id,
    start,
    end,
    zIndex = 10,
    item,
    fadeInOnly = false,
    alphaFn = null,
    speed = 2.0,
    easing = "easeOutQuart",
    preReveal = false,
  }) {
    const span = Math.max(0.001, end - start);
    const activeEnd = start + span / Math.max(0.25, speed);
    this.layers.push({ id, start, end, activeEnd, speed, easing, preReveal, zIndex, item, fadeInOnly, alphaFn });
    return this;
  }

  /**
   * Resolve a beat-level focus target (`{ focusX, focusY, zoom, boardIndex, normalized, sweetX, sweetY }`)
   * into exact anchor-locked camera `{ x, y, zoom, worldFocusX, worldFocusY, effSweetX, effSweetY, ... }` coords.
   */
  static resolveShotTarget(shot, opts = {}) {
    const width = opts.width ?? 1080;
    const height = opts.height ?? 1920;
    const isVert = height > width;
    const boardIndex = shot.boardIndex ?? 0;
    const ox = boardIndex * width;
    const zoom = Math.max(0.5, shot.zoom ?? opts.defaultZoom ?? 1.0);

    let worldFocusX;
    let worldFocusY;
    if (shot.focusX != null && shot.focusY != null) {
      const autoNormalized =
        shot.normalized === true ||
        (shot.normalized !== false &&
          Math.abs(shot.focusX) <= 1.0001 &&
          Math.abs(shot.focusY) <= 1.0001 &&
          (shot.focusX !== 0 || shot.focusY !== 0));
      if (autoNormalized) {
        worldFocusX = ox + shot.focusX * width;
        worldFocusY = shot.focusY * height;
      } else if (shot.local === true) {
        worldFocusX = ox + shot.focusX;
        worldFocusY = shot.focusY;
      } else {
        worldFocusX = shot.focusX;
        worldFocusY = shot.focusY;
      }
    } else {
      worldFocusX = shot.x ?? ox + width * 0.5;
      worldFocusY = shot.y ?? height * 0.5;
    }

    // Overview shots (zoom ~ 1.0) stay squarely board-aligned; zoomed-in shots isolate into clean focal sweet spot
    const zoomInBlend = clamp01((zoom - 1.0) / 0.12);
    const baseSweetX = shot.sweetX ?? opts.sweetX ?? width * (isVert ? 0.535 : 0.52);
    const baseSweetY = shot.sweetY ?? opts.sweetY ?? height * (isVert ? 0.445 : 0.47);
    const effSweetX = width * 0.5 + (baseSweetX - width * 0.5) * zoomInBlend;
    const effSweetY = height * 0.5 + (baseSweetY - height * 0.5) * zoomInBlend;

    const camX = worldFocusX - (effSweetX - width * 0.5) / zoom;
    const camY = worldFocusY - (effSweetY - height * 0.5) / zoom;

    return {
      x: camX,
      y: camY,
      zoom,
      worldFocusX,
      worldFocusY,
      effSweetX,
      effSweetY,
    };
  }

  /**
   * Purely deterministic anchor-locked camera director (`setTime(t)` safe).
   * - Eases zoom + pan smoothly over 0.35s-0.55s via easeOutQuart / easeOutCubic (zero overshoot)
   * - Holds with subtle micro-drift (clamped strictly <= +/-2% scale change) around locked focus anchor
   * - Supports clean 1.0x overview zoom-outs and forward/reverse seek determinism
   */
  static sampleCameraDirector(shots, t, opts = {}) {
    const width = opts.width ?? 1080;
    const height = opts.height ?? 1920;
    const defaultCam = { x: width * 0.5, y: height * 0.5, zoom: opts.defaultZoom ?? 1.0 };
    if (!shots || shots.length === 0) return defaultCam;

    const ordered = [...shots].sort((a, b) => a.t - b.t);
    const defaultTrans = Math.max(0.35, Math.min(0.55, opts.defaultTransition ?? 0.45));

    const evalHoldState = (shot, resolved, holdEnd, timeVal) => {
      const safeDrift = Math.max(-0.02, Math.min(0.02, shot.holdDrift ?? (resolved.zoom > 1.04 ? 0.015 : 0)));
      const transDur = Math.max(0.35, Math.min(0.55, shot.transitionDur ?? defaultTrans));
      const span = Math.max(0.001, holdEnd - shot.t);
      const effTrans = shot.instant ? 0 : Math.min(transDur, span);
      const elapsed = Math.max(0, timeVal - shot.t);
      const holdSpan = Math.max(0.001, holdEnd - (shot.t + effTrans));
      const holdU = clamp01((elapsed - effTrans) / holdSpan);
      const driftedZoom = resolved.zoom * (1 + safeDrift * holdU);
      return {
        x: resolved.worldFocusX - (resolved.effSweetX - width * 0.5) / driftedZoom,
        y: resolved.worldFocusY - (resolved.effSweetY - height * 0.5) / driftedZoom,
        zoom: driftedZoom,
      };
    };

    // Pure iterative evaluation from shot 0 guarantees zero mutable state & exact reverse-seek determinism
    let prevCam = defaultCam;
    for (let i = 0; i < ordered.length; i++) {
      const shot = ordered[i];
      const nextShot = ordered[i + 1];
      const holdEnd = shot.end ?? nextShot?.t ?? Math.max(shot.t + 4.0, t + 1.0);
      const resolved = WhiteboardStage.resolveShotTarget(shot, opts);

      if (i === 0 && t <= shot.t) {
        return { x: resolved.x, y: resolved.y, zoom: resolved.zoom };
      }

      const transDur = Math.max(0.35, Math.min(0.55, shot.transitionDur ?? defaultTrans));
      const span = Math.max(0.001, holdEnd - shot.t);
      const effTrans = (i === 0 && shot.t <= 0.001) || shot.instant ? 0 : Math.min(transDur, span);

      const sampleAt = (evalT) => {
        const elapsed = Math.max(0, evalT - shot.t);
        if (effTrans > 0 && elapsed < effTrans) {
          const easeFn = shot.easing === "easeOutCubic" ? easeOutCubic : easeOutQuart;
          const u = easeFn(clamp01(elapsed / effTrans));
          return {
            x: prevCam.x + (resolved.x - prevCam.x) * u,
            y: prevCam.y + (resolved.y - prevCam.y) * u,
            zoom: prevCam.zoom + (resolved.zoom - prevCam.zoom) * u,
          };
        }
        return evalHoldState(shot, resolved, holdEnd, evalT);
      };

      if (!nextShot || t < nextShot.t) {
        return sampleAt(t);
      }

      // Compute exact entry camera for next shot deterministically from its start timestamp
      prevCam = sampleAt(nextShot.t);
    }

    return prevCam;
  }

  /**
   * Smoothly interpolate `{ t, x, y, zoom }` keyframes (or route focus shots through `sampleCameraDirector`).
   */
  static sampleCamera(keyframes, t, defaultCam = { x: 540, y: 960, zoom: 1 }) {
    if (!keyframes || keyframes.length === 0) return defaultCam;
    if (keyframes.some((k) => k.focusX != null || k.holdDrift != null || k.transitionDur != null)) {
      return WhiteboardStage.sampleCameraDirector(keyframes, t, {
        width: defaultCam.width ?? 1080,
        height: defaultCam.height ?? 1920,
        defaultZoom: defaultCam.zoom ?? 1,
      });
    }
    if (t <= keyframes[0].t) return { ...keyframes[0] };
    const last = keyframes[keyframes.length - 1];
    if (t >= last.t) return { ...last };

    for (let i = 0; i < keyframes.length - 1; i++) {
      const a = keyframes[i];
      const b = keyframes[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = easeInOutCubic((t - a.t) / Math.max(0.0001, b.t - a.t));
        return {
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u,
          zoom: a.zoom + (b.zoom - a.zoom) * u,
        };
      }
    }
    return { ...last };
  }

  applyCamera(ctx, cam) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    ctx.setTransform(cam.zoom, 0, 0, cam.zoom, cx - cam.x * cam.zoom, cy - cam.y * cam.zoom);
  }

  boardToScreen(cam, bx, by) {
    return {
      x: this.width * 0.5 + (bx - cam.x) * cam.zoom,
      y: this.height * 0.5 + (by - cam.y) * cam.zoom,
    };
  }

  rectBoardToScreen(cam, rect) {
    const tl = this.boardToScreen(cam, rect.left, rect.top);
    const br = this.boardToScreen(cam, rect.right, rect.bottom);
    return { left: tl.x, top: tl.y, right: br.x, bottom: br.y };
  }

  /**
   * Draw all layers up to time `t` (or `progress = 1` when `forceComplete` is true),
   * returning the active drawing pen tip in board coords if a stroke is mid-flight.
   */
  drawLayers(ctx, t, forceComplete = false) {
    const sorted = [...this.layers].sort((a, b) => a.zIndex - b.zIndex);
    let activeTip = null;
    let activeStart = -1;

    for (const layer of sorted) {
      let progress = 0;
      const drawEnd = layer.activeEnd || layer.end;
      if (forceComplete || (layer.preReveal && t >= 0 && layer.start <= 0.05)) {
        progress = 1;
      } else if (t >= drawEnd) {
        progress = 1;
      } else if (t > layer.start) {
        const raw = clamp01((t - layer.start) / Math.max(0.001, drawEnd - layer.start));
        progress = layer.easing === "linear" ? raw : easeOutQuart(raw);
      }

      if (progress <= 0.001) continue;
      const layerAlpha = layer.alphaFn ? layer.alphaFn(t, forceComplete) : 1;
      if (layerAlpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha *= layerAlpha;
      layer.item.draw(ctx, progress, t, forceComplete);
      ctx.restore();

      const midFlight = !(layer.preReveal && t <= 0.05 && layer.start <= 0.05) && progress > 0.005 && progress < 0.992;
      if (!forceComplete && midFlight && layer.item.getTip) {
        const tip = layer.item.getTip(progress);
        if (tip && layer.start >= activeStart) {
          activeStart = layer.start;
          activeTip = tip;
        }
      }
    }

    return activeTip;
  }
}
