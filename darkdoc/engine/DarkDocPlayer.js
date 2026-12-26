import { IG_SAFE, NOIR_PALETTE } from "./DarkDocPalette.js";
import * as HUD from "./DocumentaryHUD.js";
import { renderParallaxPlate, sampleShotCamera } from "./ShotDirector2D.js";
import { DarkCaptions } from "./DarkCaptions.js";
import { DarkBrandWatermark } from "./DarkBrandWatermark.js";
import { DarkCoverComposer } from "./DarkCoverComposer.js";

export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load plate: ${url}`));
    img.src = url;
  });
}

export class DarkDocPlayer {
  constructor({ canvas, config, timings, plates = {}, sceneFactory }) {
    this.canvas = canvas;
    this.config = config;
    this.timings = timings;
    this.plates = plates;
    this.width = config.width || 1080;
    this.height = config.height || 1920;
    this.fps = config.fps || 30;
    this.duration = Number(timings.duration || 32);

    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true, alpha: false });

    this.captions = new DarkCaptions(timings.captions || []);
    this.brand = new DarkBrandWatermark(
      config.brandName || "TRADEOBZ",
      config.brandHandle || "@tradeobz"
    );

    this.sceneHooks = sceneFactory({
      timings,
      config,
      plates,
      brand: this.brand,
      HUD,
      PALETTE: NOIR_PALETTE,
      SAFE: IG_SAFE,
      sampleShotCamera,
      renderParallaxPlate,
    });

    this.lastCam = null;
  }

  renderFrame(tRaw, opts = {}) {
    const t = Math.max(0, Math.min(this.duration, tRaw));
    const ctx = this.ctx;
    const { width, height } = this;
    const suppressCaptions = Boolean(opts.suppressCaptions);

    const cam = this.sceneHooks.getCamera ? this.sceneHooks.getCamera(t) : sampleShotCamera([], t);
    this.lastCam = cam;
    const activePlate = this.plates[cam.plateKey] || Object.values(this.plates)[0] || null;

    renderParallaxPlate(ctx, activePlate, t, cam, width, height, cam.overlayDim ?? 0.44);
    this.brand.drawSubtleCenterMark(ctx, width, height);

    if (this.sceneHooks.renderForeground) {
      this.sceneHooks.renderForeground(ctx, t, { cam, width, height, suppressCaptions });
    }

    if (this.config.brandLogo !== false) {
      this.brand.drawTopBug(ctx, IG_SAFE.left, 138);
    }

    if (this.config.captions !== false && !suppressCaptions) {
      this.captions.draw(ctx, t, width, height, true);
    } else {
      this.captions.lastBounds = null;
    }
  }

  renderCover() {
    const coverSpec = this.config.cover || {};
    const plateKey = coverSpec.plateKey || "trap";
    const plateImg = this.plates[plateKey] || Object.values(this.plates)[0] || null;
    DarkCoverComposer.render(this.ctx, {
      width: this.width,
      height: this.height,
      coverSpec,
      plateImg,
      brand: this.brand,
    });
  }

  getLayoutReport(t) {
    const cap = this.captions.lastBounds;
    return {
      t: Number(t.toFixed(3)),
      camera: this.lastCam,
      captionsInsideSafeZone: cap
        ? cap.bottom <= IG_SAFE.bottom && cap.top >= IG_SAFE.top && cap.right <= IG_SAFE.right + 16
        : true,
      captionBounds: cap,
      platesLoaded: Object.keys(this.plates).length,
    };
  }
}
