import * as THREE from "three";
import rough from "roughjs";

export const WB = {
  paperHex: "#FAFAF5",
  paperColor: 0xfafaf5,
  inkHex: "#1A1A1A",
  ink: 0x1a1a1a,
  greenHex: "#16A34A",
  green: 0x16a34a,
  greenSoftHex: "#DCFCE7",
  redHex: "#EF4444",
  red: 0xef4444,
  redSoftHex: "#FEE2E2",
  charcoalHex: "#1E293B",
  charcoal: 0x1e293b,
  goldHex: "#D97706",
  gold: 0xd97706,
  slateMuted: "#64748B",
};

// Preserve backward-compatible COLORS keys for StickmanRig.js while tuning ink crispness
export const COLORS = {
  ink: WB.ink,
  whiteHead: 0xfafaf5,
  bullEmerald: WB.green,
  bearCrimson: WB.red,
  fomoAmber: 0xf59e0b,
};

function makeCanvas(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d") };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp #FAFAF5 whiteboard matte grain + faint architectural dot-grid texture.
 */
export function createWhiteboardPaperTexture() {
  const { canvas, ctx } = makeCanvas(1024, 1024);
  ctx.fillStyle = WB.paperHex;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle deterministic paper grain fibers
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4800; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    ctx.fillStyle = rand() > 0.5 ? "rgba(26, 26, 26, 0.016)" : "rgba(255, 255, 255, 0.35)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Ultra-faint studio blueprint dot grid (24px pitch)
  ctx.fillStyle = "rgba(100, 116, 139, 0.13)";
  const step = 64;
  for (let gx = step * 0.5; gx < 1024; gx += step) {
    for (let gy = step * 0.5; gy < 1024; gy += step) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(canvas, 3, 4);
}

/**
 * Hand-drawn rough placard/annotation texture rendered directly onto world planes.
 */
export function createPlacardTexture({
  w = 512,
  h = 160,
  title = "",
  subtitle = "",
  borderColor = WB.inkHex,
  fillColor = "rgba(250, 250, 245, 0.94)",
  titleColor = WB.inkHex,
  subColor = WB.slateMuted,
  roughBox = true,
  seed = 10,
} = {}) {
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  if (roughBox) {
    const rc = rough.canvas(canvas);
    rc.rectangle(10, 10, w - 20, h - 20, {
      stroke: borderColor,
      strokeWidth: 4.5,
      roughness: 1.15,
      fill: fillColor,
      fillStyle: "solid",
      seed,
    });
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (subtitle) {
    ctx.fillStyle = titleColor;
    ctx.font = `700 ${Math.round(h * 0.31)}px "Kalam", "Patrick Hand", sans-serif`;
    ctx.fillText(title, w / 2, h * 0.37);
    ctx.fillStyle = subColor;
    ctx.font = `700 ${Math.round(h * 0.23)}px "Patrick Hand", sans-serif`;
    ctx.fillText(subtitle, w / 2, h * 0.69);
  } else {
    ctx.fillStyle = titleColor;
    ctx.font = `700 ${Math.round(h * 0.36)}px "Kalam", "Patrick Hand", sans-serif`;
    ctx.fillText(title, w / 2, h * 0.52);
  }

  const tex = finalizeTexture(canvas, 1, 1);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Hand-sketched Gameplan Summary card texture for Beats 11-12 finale.
 */
export function createGameplanCardTexture() {
  const { canvas, ctx } = makeCanvas(920, 360);
  const rc = rough.canvas(canvas);

  rc.rectangle(10, 10, 900, 340, {
    stroke: WB.inkHex,
    strokeWidth: 7,
    roughness: 1.15,
    fill: "#FFFFFF",
    fillStyle: "solid",
    seed: 91,
  });

  rc.rectangle(36, 178, 840, 62, {
    stroke: "none",
    fill: "rgba(22, 163, 74, 0.16)",
    fillStyle: "solid",
    roughness: 0.6,
    seed: 92,
  });

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = WB.inkHex;
  ctx.font = '700 46px "Kalam", sans-serif';
  ctx.fillText("17 DEC • 15M GAMEPLAN:", 44, 66);

  ctx.fillStyle = WB.redHex;
  ctx.font = '700 40px "Kalam", sans-serif';
  ctx.fillText("✕ Skip middle (25,547 – 25,820)", 44, 134);

  ctx.fillStyle = WB.greenHex;
  ctx.font = '700 40px "Kalam", sans-serif';
  ctx.fillText("✓ Shift in Support (25,347 – 25,467)", 44, 208);

  ctx.fillStyle = WB.greenHex;
  ctx.font = '700 44px "Kalam", sans-serif';
  ctx.fillText("→ BSL Targets:    26,048  →  26,150+", 44, 286);

  rc.ellipse(672, 286, 444, 58, {
    stroke: WB.greenHex,
    strokeWidth: 5,
    roughness: 1.0,
    seed: 95,
  });

  return finalizeTexture(canvas, 1, 1);
}

/**
 * 3-step gradient map for crisp inked toon shading.
 */
export function createToonGradientMap() {
  const data = new Uint8Array([140, 210, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Attach an inverted-hull BackSide ink outline shell to a Mesh.
 */
export function addInkOutline(mesh, scale = 1.055, color = WB.ink) {
  const outlineMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(scale);
  outline.name = `${mesh.name || "mesh"}_outline`;
  mesh.add(outline);
  return outline;
}

/**
 * Attach crisp structural ink crease lines via EdgesGeometry.
 */
export function addCreaseLines(mesh, thresholdAngle = 22, color = WB.ink) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const lines = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color })
  );
  lines.scale.setScalar(1.003);
  mesh.add(lines);
  return lines;
}
