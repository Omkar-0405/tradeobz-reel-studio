import { COVER_PALETTE, COVER_FONTS } from "../config/BrandConfig.js";
import { drawTradingLaptop } from "./FinancialMetaphors.js";

function drawGroundScribbleShadow(ctx, y = 4) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(23, 23, 23, 0.34)";
  ctx.lineWidth = 2.4;
  for (let i = -84; i <= 88; i += 9) {
    ctx.beginPath();
    ctx.moveTo(i - 6, y + (i % 3));
    ctx.lineTo(i + 10, y + 3 - (i % 2));
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(23, 23, 23, 0.62)";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-92, y + 2);
  ctx.quadraticCurveTo(0, y + 7, 94, y + 1);
  ctx.stroke();
  ctx.restore();
}

function drawTaperedInkLimb(ctx, x0, y0, cx, cy, x1, y1, thickness = 11.5) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();

  // Subtle cream highlighter edge glint matching felt-tip comic illustration style
  ctx.strokeStyle = "rgba(255, 249, 233, 0.34)";
  ctx.lineWidth = Math.max(1.8, thickness * 0.2);
  ctx.beginPath();
  ctx.moveTo(x0 - 1.5, y0 - 1);
  ctx.quadraticCurveTo(cx - 1.5, cy - 1, x1 - 1.5, y1 - 1);
  ctx.stroke();
  ctx.restore();
}

function drawCartoonSneaker(ctx, x, y, dir = 1, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(dir, 1);

  // Cream/white cartoon sneaker silhouette with bold ink rim & sole trim
  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-18, -14, -4, -15);
  ctx.quadraticCurveTo(16, -15, 26, -3);
  ctx.quadraticCurveTo(28, 5, 16, 6);
  ctx.lineTo(-10, 6);
  ctx.quadraticCurveTo(-16, 6, -14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner sneaker cuff shading tick
  ctx.strokeStyle = "rgba(23, 23, 23, 0.28)";
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-9, 1);
  ctx.lineTo(20, 1);
  ctx.stroke();
  ctx.restore();
}

/**
 * Chunky white cartoon glove hands (`pointIndex`, `openPalmSpread`, `scratchHead`, `holdMarker`, `fist`).
 */
function drawCartoonGlove(ctx, x, y, angle, handType = "openPalmSpread", mirror = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (mirror) ctx.scale(1, -1);

  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.0;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (handType === "pointIndex") {
    // Assertive large comic pointing glove (extended index, raised thumb, 3 curled knuckle bumps!)
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.quadraticCurveTo(-10, -10, 2, -13);
    ctx.quadraticCurveTo(10, -28, 19, -24); // raised thumb
    ctx.quadraticCurveTo(21, -14, 15, -8);
    ctx.lineTo(44, -8); // index finger top edge
    ctx.quadraticCurveTo(52, -3, 44, 4); // index tip
    ctx.lineTo(20, 5);
    // Stacked curled finger knuckles
    ctx.quadraticCurveTo(25, 12, 16, 15);
    ctx.quadraticCurveTo(21, 21, 11, 22);
    ctx.quadraticCurveTo(13, 27, 2, 24);
    ctx.quadraticCurveTo(-6, 21, -8, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Knuckle crease arcs
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(14, 5);
    ctx.quadraticCurveTo(17, 10, 12, 13);
    ctx.moveTo(10, 14);
    ctx.quadraticCurveTo(13, 18, 7, 20);
    ctx.stroke();
  } else if (handType === "scratchHead") {
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 13, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const fy of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(10, fy, 5.5, -0.65, Math.PI * 0.85);
      ctx.stroke();
    }
  } else if (handType === "holdMarker") {
    ctx.save();
    ctx.rotate(0.18);
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.lineTo(20, -6);
    ctx.lineTo(20, 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-28, -7, 48, 14, 4);
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(2, 1, 15, 12, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(2, -5);
    ctx.lineTo(10, -2);
    ctx.moveTo(2, 2);
    ctx.lineTo(11, 5);
    ctx.stroke();
  } else if (handType === "fist") {
    ctx.beginPath();
    ctx.ellipse(2, 0, 16, 14, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(9, -3);
    ctx.moveTo(-4, 3);
    ctx.lineTo(10, 5);
    ctx.stroke();
  } else {
    // Bold expressive 4-finger open splayed cartoon palm matching rear hand of NIFTY CALL vs PUT!
    ctx.beginPath();
    ctx.moveTo(-8, 9);
    ctx.quadraticCurveTo(-8, -9, 3, -12);
    ctx.quadraticCurveTo(9, -29, 17, -25); // splayed thumb
    ctx.quadraticCurveTo(18, -14, 14, -7);
    ctx.lineTo(35, -13); // index
    ctx.quadraticCurveTo(42, -9, 36, -3);
    ctx.lineTo(41, 1); // middle
    ctx.quadraticCurveTo(46, 6, 37, 9);
    ctx.lineTo(33, 12); // ring
    ctx.quadraticCurveTo(37, 17, 26, 16);
    ctx.lineTo(22, 20); // pinky
    ctx.quadraticCurveTo(22, 25, 11, 21);
    ctx.quadraticCurveTo(-1, 21, -8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawHollowExclamation(ctx, x, y, rot = 0.08, s = 1.0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 3.8;
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(-9, -46);
  ctx.lineTo(9, -44);
  ctx.lineTo(5, -6);
  ctx.lineTo(-5, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 10, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHollowBurstCone(ctx, x, y, ang = 0, len = 36) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, -8);
  ctx.lineTo(len, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBeanTorso(ctx, hipX, hipY, neckX, neckY, halfW = 19, filledDark = false) {
  const midX = (hipX + neckX) * 0.5;
  const midY = (hipY + neckY) * 0.5;

  const torsoPath = new Path2D();
  torsoPath.moveTo(neckX - halfW * 0.72, neckY + 4);
  torsoPath.quadraticCurveTo(midX - halfW * 1.12, midY, hipX - halfW, hipY);
  torsoPath.quadraticCurveTo(hipX, hipY + 12, hipX + halfW, hipY);
  torsoPath.quadraticCurveTo(midX + halfW * 1.12, midY, neckX + halfW * 0.72, neckY + 4);
  torsoPath.quadraticCurveTo(neckX, neckY - 6, neckX - halfW * 0.72, neckY + 4);
  torsoPath.closePath();

  ctx.save();
  ctx.fillStyle = filledDark ? COVER_PALETTE.ink : COVER_PALETTE.paperBright;
  ctx.fill(torsoPath);

  // Smooth marker cel-shading crescent along left torso rim (clipped cleanly without mutating main path!)
  if (!filledDark) {
    ctx.save();
    ctx.clip(torsoPath);
    ctx.fillStyle = "rgba(216, 208, 190, 0.58)";
    ctx.fillRect(hipX - halfW * 1.35, neckY - 12, halfW * 0.95, hipY - neckY + 30);
    ctx.restore();
  }

  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 5.4;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke(torsoPath);
  ctx.restore();
}

function drawHeroHead(ctx, cx, cy, r, tilt, cfg) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Subtle organic sketchy paper sphere
  ctx.fillStyle = COVER_PALETTE.paperBright;
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Clean smooth warm-taupe cel shadow crescent inside left skull rim (zero spoke lines)
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(216, 208, 190, 0.65)";
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(-5, 2, r - 6, Math.PI * 0.54, Math.PI * 1.46);
  ctx.stroke();
  ctx.restore();

  // Double contour crisp ink ring
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha *= 0.35;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(1.8, -1.5, r + 1.5, 0.15, Math.PI * 1.72);
  ctx.stroke();
  ctx.restore();

  // Big expressive overlapping white eyes + pupils + white glints
  const f = cfg.facing ?? 0.25;
  const eyeY = -12 + (cfg.lookY ?? -1) * 2;
  const lx = -16 + f * 16;
  const rx = 18 + f * 13;
  const eyeRx = 14.5;
  const eyeRy = cfg.eyeTall ? 21.5 : 19.5;

  // Brows
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.2;
  ctx.lineCap = "round";
  if (cfg.browMode === "furrowed") {
    ctx.beginPath();
    ctx.moveTo(lx - 13, eyeY - eyeRy - 11);
    ctx.quadraticCurveTo(lx + 2, eyeY - eyeRy - 5, lx + 11, eyeY - eyeRy - 2);
    ctx.moveTo(rx - 10, eyeY - eyeRy - 4);
    ctx.quadraticCurveTo(rx + 2, eyeY - eyeRy - 14, rx + 14, eyeY - eyeRy - 7);
    ctx.stroke();
  } else if (cfg.browMode === "shock") {
    ctx.beginPath();
    ctx.moveTo(lx - 13, eyeY - eyeRy - 8);
    ctx.quadraticCurveTo(lx, eyeY - eyeRy - 20, lx + 11, eyeY - eyeRy - 10);
    ctx.moveTo(rx - 10, eyeY - eyeRy - 10);
    ctx.quadraticCurveTo(rx, eyeY - eyeRy - 20, rx + 13, eyeY - eyeRy - 8);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(lx - 12, eyeY - eyeRy - 7);
    ctx.quadraticCurveTo(lx, eyeY - eyeRy - 16, lx + 10, eyeY - eyeRy - 7);
    ctx.moveTo(rx - 9, eyeY - eyeRy - 7);
    ctx.quadraticCurveTo(rx, eyeY - eyeRy - 16, rx + 12, eyeY - eyeRy - 7);
    ctx.stroke();
  }

  // White sclera ovals with crisp borders
  for (const ex of [lx, rx]) {
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupil aimed cleanly toward chart focus
    const px = ex + (cfg.lookX ?? 4.2);
    const py = eyeY + (cfg.lookY ?? -1.5) * 1.4;
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.beginPath();
    ctx.ellipse(px, py, cfg.pupilSmall ? 5.2 : 6.4, cfg.pupilSmall ? 6.8 : 8.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy cartoon specular dot
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(px - 2.2, py - 3.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hero expressive mouths
  const mx = f * 15;
  const my = 24;
  ctx.save();
  ctx.translate(mx, my);
  ctx.strokeStyle = COVER_PALETTE.ink;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = "round";

  if (cfg.mouth === "wideSmile") {
    // Huge ecstatic grin with crisp white tooth row & tongue (matches NIFTY CALL vs PUT!)
    ctx.beginPath();
    ctx.moveTo(-25, -4);
    ctx.quadraticCurveTo(0, -1, 27, -6);
    ctx.quadraticCurveTo(23, 25, 0, 26);
    ctx.quadraticCurveTo(-22, 25, -25, -4);
    ctx.closePath();
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(1, -2, 26, 9.5, -0.04, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "#E4625A";
    ctx.beginPath();
    ctx.ellipse(-1, 22, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else if (cfg.mouth === "dismay" || cfg.mouth === "confused") {
    ctx.beginPath();
    ctx.moveTo(-18, 9);
    ctx.quadraticCurveTo(-2, -11, 20, 6);
    ctx.quadraticCurveTo(16, 19, 0, 14);
    ctx.quadraticCurveTo(-15, 19, -18, 9);
    ctx.closePath();
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(0, 15, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else if (cfg.mouth === "panicO") {
    ctx.beginPath();
    ctx.ellipse(0, 6, 15, 19, 0, 0, Math.PI * 2);
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-15, -14, 30, 8);
    ctx.fillStyle = "#E4625A";
    ctx.beginPath();
    ctx.ellipse(0, 21, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-20, -2);
    ctx.quadraticCurveTo(0, -1, 21, -4);
    ctx.quadraticCurveTo(17, 17, 0, 18);
    ctx.quadraticCurveTo(-17, 17, -20, -2);
    ctx.closePath();
    ctx.fillStyle = COVER_PALETTE.ink;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-20, -5, 40, 8);
    ctx.restore();
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

const HERO_POSES = {
  EXCITED: {
    bodyLean: 0.08,
    headTilt: -0.05,
    facing: 0.28,
    lookX: 4.5,
    lookY: -1.6,
    eyeTall: true,
    browMode: "warm",
    mouth: "wideSmile",
    leftKnee: [-48, -68],
    leftFoot: [-66, -2],
    leftFootDir: -1,
    rightKnee: [40, -64],
    rightFoot: [32, 0],
    rightFootDir: 1,
    leftArm: { sh: [-14, -220], el: [-64, -184], wr: [-90, -142], hand: "openPalmSpread", angle: 2.35, mirror: true },
    rightArm: { sh: [16, -224], el: [78, -238], wr: [132, -284], hand: "pointIndex", angle: -0.58, mirror: false },
    defaultBursts: "actionCones",
  },
  POINTING: {
    bodyLean: 0.12,
    headTilt: -0.04,
    facing: 0.30,
    lookX: 4.8,
    lookY: -1.5,
    eyeTall: true,
    browMode: "warm",
    mouth: "wideSmile",
    leftKnee: [-46, -68],
    leftFoot: [-68, -2],
    leftFootDir: -1,
    rightKnee: [42, -62],
    rightFoot: [28, 0],
    rightFootDir: 1,
    leftArm: { sh: [-12, -218], el: [-64, -186], wr: [-94, -150], hand: "openPalmSpread", angle: 2.22, mirror: true },
    rightArm: { sh: [18, -222], el: [80, -234], wr: [138, -278], hand: "pointIndex", angle: -0.52, mirror: false },
    defaultBursts: "actionCones",
  },
  CONFUSED: {
    bodyLean: 0.06,
    headTilt: -0.06,
    facing: 0.25,
    lookX: 4.2,
    lookY: -2.2,
    eyeTall: false,
    browMode: "furrowed",
    mouth: "confused",
    leftKnee: [-30, -68],
    leftFoot: [-40, 0],
    leftFootDir: -1,
    rightKnee: [28, -66],
    rightFoot: [38, 0],
    rightFootDir: 1,
    leftArm: { sh: [-15, -220], el: [-96, -264], wr: [-52, -338], hand: "scratchHead", angle: 0.42, mirror: false },
    rightArm: { sh: [16, -222], el: [78, -242], wr: [134, -274], hand: "pointIndex", angle: -0.45, mirror: false },
    defaultBursts: "questionMarks",
  },
  THINKING: {
    bodyLean: -0.02,
    headTilt: -0.07,
    facing: 0.16,
    lookX: 3.5,
    lookY: -3.0,
    eyeTall: false,
    browMode: "furrowed",
    mouth: "confused",
    leftKnee: [-28, -68],
    leftFoot: [-34, 0],
    leftFootDir: -1,
    rightKnee: [26, -68],
    rightFoot: [34, 0],
    rightFootDir: 1,
    leftArm: { sh: [-14, -220], el: [-68, -206], wr: [-22, -252], hand: "scratchHead", angle: -0.5, mirror: false },
    rightArm: { sh: [16, -216], el: [64, -172], wr: [22, -134], hand: "fist", angle: 2.2, mirror: true },
    defaultBursts: "questionMarks",
  },
  WARNING: {
    bodyLean: -0.10,
    headTilt: -0.08,
    facing: 0.28,
    lookX: 4.5,
    lookY: -1.4,
    eyeTall: true,
    pupilSmall: true,
    browMode: "shock",
    mouth: "confused",
    leftKnee: [-42, -68],
    leftFoot: [-56, 0],
    leftFootDir: -1,
    rightKnee: [34, -68],
    rightFoot: [44, 0],
    rightFootDir: 1,
    leftArm: { sh: [-14, -220], el: [-66, -184], wr: [-96, -144], hand: "openPalmSpread", angle: 2.25, mirror: true },
    rightArm: { sh: [16, -224], el: [78, -248], wr: [134, -286], hand: "pointIndex", angle: -0.48, mirror: false },
    defaultBursts: "actionCones",
  },
  PANIC: {
    bodyLean: -0.14,
    headTilt: -0.09,
    facing: 0.20,
    lookX: 3.6,
    lookY: -1.0,
    eyeTall: true,
    pupilSmall: true,
    browMode: "shock",
    mouth: "panicO",
    leftKnee: [-46, -64],
    leftFoot: [-62, 0],
    leftFootDir: -1,
    rightKnee: [38, -66],
    rightFoot: [52, 0],
    rightFootDir: 1,
    leftArm: { sh: [-14, -224], el: [-74, -258], wr: [-106, -308], hand: "openPalmSpread", angle: -2.05, mirror: true },
    rightArm: { sh: [14, -224], el: [74, -258], wr: [106, -308], hand: "openPalmSpread", angle: -1.08, mirror: false },
    defaultBursts: "exclamations",
  },
  RUNNING: {
    bodyLean: 0.24,
    headTilt: -0.08,
    facing: 0.30,
    lookX: 4.8,
    lookY: -1.2,
    eyeTall: true,
    pupilSmall: true,
    browMode: "shock",
    mouth: "panicO",
    leftKnee: [-56, -54],
    leftFoot: [-86, -18],
    leftFootDir: 1,
    rightKnee: [46, -66],
    rightFoot: [70, -4],
    rightFootDir: 1,
    leftArm: { sh: [-8, -220], el: [-64, -186], wr: [-30, -148], hand: "fist", angle: 0.4, mirror: false },
    rightArm: { sh: [18, -222], el: [74, -206], wr: [122, -256], hand: "openPalmSpread", angle: -0.58, mirror: false },
    defaultBursts: "exclamations",
  },
  SHOCKED: {
    bodyLean: -0.06,
    headTilt: -0.04,
    facing: 0.16,
    lookX: 3.4,
    lookY: -1.2,
    eyeTall: true,
    pupilSmall: true,
    browMode: "shock",
    mouth: "panicO",
    leftKnee: [-38, -66],
    leftFoot: [-50, 0],
    leftFootDir: -1,
    rightKnee: [34, -66],
    rightFoot: [46, 0],
    rightFootDir: 1,
    leftArm: { sh: [-14, -224], el: [-78, -242], wr: [-64, -280], hand: "openPalmSpread", angle: -1.85, mirror: true },
    rightArm: { sh: [14, -224], el: [78, -242], wr: [64, -280], hand: "openPalmSpread", angle: -1.3, mirror: false },
    defaultBursts: "exclamations",
  },
  CELEBRATING: {
    bodyLean: 0.02,
    headTilt: -0.04,
    facing: 0.16,
    lookX: 2.2,
    lookY: -1.8,
    eyeTall: true,
    browMode: "warm",
    mouth: "wideSmile",
    leftKnee: [-40, -72],
    leftFoot: [-50, -6],
    leftFootDir: -1,
    rightKnee: [38, -72],
    rightFoot: [48, -6],
    rightFootDir: 1,
    leftArm: { sh: [-14, -224], el: [-70, -264], wr: [-98, -326], hand: "openPalmSpread", angle: -2.05, mirror: true },
    rightArm: { sh: [14, -224], el: [72, -268], wr: [102, -328], hand: "fist", angle: -1.05, mirror: false },
    defaultBursts: "none",
  },
  EXPLAINING: {
    bodyLean: 0.08,
    headTilt: 0.03,
    facing: 0.25,
    lookX: 4.0,
    lookY: -0.8,
    eyeTall: true,
    browMode: "warm",
    mouth: "wideSmile",
    leftKnee: [-38, -68],
    leftFoot: [-48, 0],
    leftFootDir: -1,
    rightKnee: [34, -68],
    rightFoot: [44, 0],
    rightFootDir: 1,
    leftArm: { sh: [-12, -222], el: [-58, -176], wr: [24, -158], hand: "holdMarker", angle: 0.42, mirror: false },
    rightArm: { sh: [16, -224], el: [78, -222], wr: [128, -268], hand: "openPalmSpread", angle: -0.52, mirror: false },
    defaultBursts: "actionCones",
  },
  ASKING_VIEWER: {
    bodyLean: 0.04,
    headTilt: -0.02,
    facing: 0.14,
    lookX: 2.8,
    lookY: -1.0,
    eyeTall: true,
    browMode: "warm",
    mouth: "wideSmile",
    leftKnee: [-42, -68],
    leftFoot: [-56, 0],
    leftFootDir: -1,
    rightKnee: [38, -68],
    rightFoot: [48, 0],
    rightFootDir: 1,
    leftArm: { sh: [-14, -222], el: [-68, -188], wr: [-98, -148], hand: "openPalmSpread", angle: 2.28, mirror: true },
    rightArm: { sh: [16, -224], el: [76, -242], wr: [130, -284], hand: "pointIndex", angle: -0.52, mirror: false },
    defaultBursts: "actionCones",
  },
};

export function drawHeroCharacter(ctx, spec = {}) {
  const {
    x = 240,
    y = 1660,
    scale = 1.35,
    pose = "EXCITED",
    flipX = false,
    thought,
    prop = null,
    pointTarget = null,
    seed = 400,
  } = spec;

  const key = String(pose || "EXCITED").toUpperCase();
  const rig = HERO_POSES[key] || HERO_POSES.EXCITED;
  const dirX = flipX ? -1 : 1;

  // Dynamic aim adjustment for pointing / right-side presenting hand toward live chart zone!
  let rightArm = { ...rig.rightArm };
  if (pointTarget && (rightArm.hand === "pointIndex" || rightArm.hand === "openPalmSpread")) {
    const sh = rightArm.sh;
    const localTx = ((pointTarget.x - x) / scale) * dirX;
    const localTy = (pointTarget.y - y) / scale;
    const dx = localTx - sh[0];
    const dy = localTy - sh[1];
    const rawAng = Math.atan2(dy, dx);
    // Assertive natural upward diagonal pointing reach (-50deg .. -22deg, clear of head & question marks!)
    const clampedAng = Math.max(-0.88, Math.min(-0.34, rawAng));
    const reach = 154;
    rightArm.wr = [sh[0] + Math.cos(clampedAng) * reach, sh[1] + Math.sin(clampedAng) * reach];
    rightArm.el = [sh[0] + Math.cos(clampedAng) * (reach * 0.52), sh[1] + Math.sin(clampedAng) * (reach * 0.52) + 14];
    rightArm.angle = clampedAng;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * dirX, scale);

  // 1. Ground pencil shadow beneath shoes
  drawGroundScribbleShadow(ctx, 4);

  // 2. Running motion speed streaks
  if (prop === "motionLines" || key === "RUNNING") {
    ctx.save();
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 3.6;
    ctx.lineCap = "round";
    for (const [dy, len] of [
      [-236, 76],
      [-182, 92],
      [-122, 62],
    ]) {
      ctx.beginPath();
      ctx.moveTo(-78, dy);
      ctx.lineTo(-78 - len, dy + 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Action-bent legs & chunky cartoon sneakers
  const hipX = Math.sin(rig.bodyLean) * -14;
  const hipY = -124;
  drawTaperedInkLimb(ctx, hipX - 6, hipY, rig.leftKnee[0], rig.leftKnee[1], rig.leftFoot[0], rig.leftFoot[1] - 4, 12.2);
  drawCartoonSneaker(ctx, rig.leftFoot[0], rig.leftFoot[1], rig.leftFootDir, -0.05);

  drawTaperedInkLimb(ctx, hipX + 6, hipY, rig.rightKnee[0], rig.rightKnee[1], rig.rightFoot[0], rig.rightFoot[1] - 4, 12.2);
  drawCartoonSneaker(ctx, rig.rightFoot[0], rig.rightFoot[1], rig.rightFootDir, 0.04);

  const neckX = hipX + Math.sin(rig.bodyLean) * 116;
  const neckY = hipY - 108;
  const headR = 66;
  const headCx = neckX + 4;
  const headCy = neckY - headR + 10;

  // 4. Back arm behind torso (or pointing arm behind torso slightly before glove pops forward!)
  drawTaperedInkLimb(
    ctx,
    rightArm.sh[0] + hipX,
    rightArm.sh[1] + (hipY + 124),
    rightArm.el[0],
    rightArm.el[1],
    rightArm.wr[0],
    rightArm.wr[1],
    11.0
  );

  // 5. Shaded cream Cartoon Capsule Torso
  drawBeanTorso(ctx, hipX, hipY, neckX, neckY, 20, false);

  // 6. Big expressive cartoon head
  drawHeroHead(ctx, headCx, headCy, headR, rig.headTilt, rig);

  // 7. Draw foreground pointing glove OVER right arm tip cleanly
  drawCartoonGlove(ctx, rightArm.wr[0], rightArm.wr[1], rightArm.angle, rightArm.hand, rightArm.mirror);

  // 8. Front/Rear expressive arm & cartoon glove
  drawTaperedInkLimb(
    ctx,
    rig.leftArm.sh[0] + hipX,
    rig.leftArm.sh[1] + (hipY + 124),
    rig.leftArm.el[0],
    rig.leftArm.el[1],
    rig.leftArm.wr[0],
    rig.leftArm.wr[1],
    11.0
  );
  drawCartoonGlove(ctx, rig.leftArm.wr[0], rig.leftArm.wr[1], rig.leftArm.angle, rig.leftArm.hand, rig.leftArm.mirror);

  // 9. Sweat drops on panic/fomo
  if (prop === "sweat" || key === "PANIC") {
    ctx.save();
    ctx.fillStyle = COVER_PALETTE.blueSoft;
    ctx.strokeStyle = COVER_PALETTE.ink;
    ctx.lineWidth = 3.0;
    for (const [dx, dy, rad] of [
      [-82, -26, 12],
      [-98, 12, 8.5],
    ]) {
      ctx.beginPath();
      ctx.ellipse(headCx + dx, headCy + dy, rad * 0.72, rad, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 10. Hollow comic exclamations (`!!`) + triangular burst cones OR `???` cluster
  const burstStyle = thought === "???" ? "questionMarks" : thought === "!!" || thought === "!" ? "actionCones" : rig.defaultBursts;
  if (burstStyle === "actionCones" || burstStyle === "exclamations") {
    drawHollowExclamation(ctx, headCx - 86, headCy - 46, -0.26, 0.94);
    drawHollowExclamation(ctx, headCx - 58, headCy - 60, -0.1, 0.94);
    if (burstStyle === "actionCones") {
      // Three hollow burst cones behind/right of head matching NIFTY CALL vs PUT!
      drawHollowBurstCone(ctx, headCx + 84, headCy - 56, -0.68, 34);
      drawHollowBurstCone(ctx, headCx + 96, headCy - 24, -0.24, 38);
      drawHollowBurstCone(ctx, headCx + 86, headCy + 10, 0.16, 30);
      drawHollowBurstCone(ctx, headCx - 96, headCy + 18, Math.PI - 0.15, 38);
    }
  } else if (burstStyle === "questionMarks") {
    const qOffsets = [
      { dx: -52, dy: -82, rot: -0.26, sz: 52 },
      { dx: -2, dy: -100, rot: -0.02, sz: 60 },
      { dx: 42, dy: -88, rot: 0.22, sz: 50 },
    ];
    for (const q of qOffsets) {
      ctx.save();
      ctx.translate(headCx + q.dx, headCy + q.dy);
      if (flipX) ctx.scale(-1, 1);
      ctx.rotate(q.rot);
      ctx.font = `700 ${q.sz}px ${COVER_FONTS.marker}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = COVER_PALETTE.paperBright;
      ctx.lineWidth = 10;
      ctx.strokeText("?", 0, 0);
      ctx.fillStyle = COVER_PALETTE.ink;
      ctx.fillText("?", 0, 0);
      ctx.restore();
    }
  }

  ctx.restore();

  // Optional trading laptop cleanly layered lower-front for Scenario breakdowns
  const bounds = {
    left: x - (flipX ? 148 : 112) * scale,
    right: x + (flipX ? 112 : 148) * scale,
    top: y - 375 * scale,
    bottom: y + 14 * scale,
  };

  if (prop === "laptop" || prop === "laptop-bearish") {
    const lapX = x + (flipX ? -48 : 48) * scale;
    const lapY = y - 18 * scale;
    const lapScale = scale * 0.78;
    drawTradingLaptop(ctx, lapX, lapY, lapScale, {
      mode: prop === "laptop-bearish" ? "bearish" : "bullish",
      seed: seed + 55,
    });
    bounds.bottom = Math.max(bounds.bottom, lapY + 52 * lapScale);
  }

  return bounds;
}
