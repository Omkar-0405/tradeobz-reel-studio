import { clamp01, easeOutCubic, easeOutQuart, NOIR_PALETTE } from "./DarkDocPalette.js";

function evalEase(mode, u) {
  const c = clamp01(u);
  if (mode === "easeOutCubic") return easeOutCubic(c);
  if (mode === "linear") return c;
  return easeOutQuart(c);
}

/**
 * Shot Director camera engine inspired by shot-director & still-to-film (`vx, vy, lz, pz, holdDrift`).
 * Ensures smooth bounded camera moves and clean Frame 0 composition.
 */
export function sampleShotCamera(shots, t) {
  if (!shots || shots.length === 0) {
    return {
      vx: 0.5,
      vy: 0.5,
      zoom: 1.04,
      pz: 0.14,
      shakeAmp: 0,
      plateKey: "bg",
      vignette: 0.34,
    };
  }

  let idx = 0;
  for (let i = 0; i < shots.length; i++) {
    if (t >= (shots[i].t ?? 0)) idx = i;
  }

  const cur = shots[idx];
  const prev = idx > 0 ? shots[idx - 1] : cur;
  const startT = cur.t ?? 0;
  const transDur = idx === 0 ? 0 : Math.max(0.05, cur.transitionDur ?? 0.55);
  const elapsed = Math.max(0, t - startT);

  const curBaseZoom = cur.zoom ?? 1.04;
  const curVx = cur.vx ?? 0.5;
  const curVy = cur.vy ?? 0.5;
  const curPz = cur.pz ?? 0.14;

  const samePlate = prev.plateKey === cur.plateKey;
  if (idx > 0 && samePlate && elapsed < transDur) {
    const u = evalEase(cur.easing || "easeOutQuart", elapsed / transDur);
    const pZoom = (prev.zoom ?? 1.04) + (prev.holdDrift ?? 0.016);
    const pVx = (prev.vx ?? 0.5) + (prev.driftVx ?? 0);
    const pVy = (prev.vy ?? 0.5) + (prev.driftVy ?? 0);
    return {
      vx: pVx + (curVx - pVx) * u,
      vy: pVy + (curVy - pVy) * u,
      zoom: pZoom + (curBaseZoom - pZoom) * u,
      pz: (prev.pz ?? 0.14) + (curPz - (prev.pz ?? 0.14)) * u,
      shakeAmp: cur.shakeAmp ?? 0,
      plateKey: cur.plateKey || "bg",
      vignette: cur.vignette ?? 0.38,
    };
  }

  const nextT = idx + 1 < shots.length ? shots[idx + 1].t : startT + 6.0;
  const holdSpan = Math.max(0.25, nextT - startT - (samePlate ? transDur : 0));
  const holdU = clamp01((elapsed - (samePlate ? transDur : 0)) / holdSpan);
  const drift = Math.max(-0.02, Math.min(0.035, cur.holdDrift ?? 0.022));

  return {
    vx: curVx + (cur.driftVx ?? 0) * holdU,
    vy: curVy + (cur.driftVy ?? 0) * holdU,
    zoom: curBaseZoom + drift * holdU,
    pz: curPz,
    shakeAmp: cur.shakeAmp ?? 0,
    plateKey: cur.plateKey || "bg",
    vignette: cur.vignette ?? 0.38,
  };
}

/**
 * 2.5D multi-depth plate renderer (`still-to-film` inspired):
 * - Background base layer + slight depth-zoomed midground luminescence layer
 * - Continuous deterministic ambient particles & volumetric beam motion inside every frame
 * - Cool-shadow / warm-highlight grade + soft vignette + deterministic subtle grain
 */
export function renderParallaxPlate(ctx, plateImg, t, cam, width, height, overlayDim = 0.44) {
  ctx.save();
  ctx.fillStyle = NOIR_PALETTE.bg;
  ctx.fillRect(0, 0, width, height);

  const shakeX = cam.shakeAmp ? Math.sin(t * 27.3) * cam.shakeAmp : 0;
  const shakeY = cam.shakeAmp ? Math.cos(t * 21.7) * cam.shakeAmp * 0.7 : 0;

  if (plateImg && plateImg.width > 0 && plateImg.height > 0) {
    const coverScale = Math.max(width / plateImg.width, height / plateImg.height);
    const drawLayer = (zoomFactor, parallaxMul, alpha) => {
      const s = coverScale * (1.02 + (cam.zoom - 1) * zoomFactor);
      const dw = plateImg.width * s;
      const dh = plateImg.height * s;
      const shiftX = (0.5 - cam.vx) * width * 0.45 * parallaxMul + shakeX * parallaxMul;
      const shiftY = (0.5 - cam.vy) * height * 0.45 * parallaxMul + shakeY * parallaxMul;
      const dx = (width - dw) * 0.5 + shiftX;
      const dy = (height - dh) * 0.5 + shiftY;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(plateImg, dx, dy, dw, dh);
      ctx.restore();
    };

    // Far plane + softly shifted midground relief plane
    drawLayer(0.85, 0.75, 1.0);
    drawLayer(1.0 + (cam.pz ?? 0.14), 1.35, 0.28);
  }

  // Cool shadows / warm highlights veil (still-to-film finishing aesthetic)
  const veil = ctx.createLinearGradient(0, 0, 0, height);
  veil.addColorStop(0, `rgba(6, 9, 17, ${Math.min(0.88, overlayDim + 0.22)})`);
  veil.addColorStop(0.32, `rgba(6, 9, 17, ${overlayDim})`);
  veil.addColorStop(0.75, `rgba(6, 9, 17, ${overlayDim + 0.12})`);
  veil.addColorStop(1, "rgba(6, 9, 17, 0.90)");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient dust motes so every frame lives deterministically
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const seedX = ((i * 197 + 41) % 100) / 100;
    const seedY = ((i * 313 + 73) % 100) / 100;
    const speed = 0.015 + (i % 5) * 0.005;
    const px = ((seedX + Math.sin(t * 0.4 + i) * 0.015) * width + (0.5 - cam.vx) * 140) % width;
    const py = (((seedY - t * speed) % 1 + 1) % 1) * height;
    const r = 1.4 + (i % 3) * 0.9;
    const a = 0.12 + 0.14 * Math.sin(t * 1.9 + i * 1.3);
    ctx.fillStyle = i % 4 === 0 ? `rgba(245, 158, 11, ${a})` : `rgba(248, 250, 252, ${a})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Edge cinematic vignette
  const rad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.46,
    width * 0.24,
    width * 0.5,
    height * 0.5,
    height * 0.68
  );
  rad.addColorStop(0, "rgba(6, 9, 17, 0)");
  rad.addColorStop(1, `rgba(3, 5, 10, ${Math.min(0.92, (cam.vignette ?? 0.38) + 0.28)})`);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}
