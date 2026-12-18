import * as THREE from "three";
import {
  WB,
  addCreaseLines,
  addInkOutline,
  createGameplanCardTexture,
  createPlacardTexture,
  createToonGradientMap,
  createWhiteboardPaperTexture,
} from "./palette.js";

export const PRICE_MIN = 25347;
export const PRICE_MAX = 26175;
export const WORLD_Y_MIN = -2.25;
export const WORLD_Y_MAX = 3.55;

export function priceToWorldY(price) {
  const ratio = (price - PRICE_MIN) / (PRICE_MAX - PRICE_MIN);
  return WORLD_Y_MIN + ratio * (WORLD_Y_MAX - WORLD_Y_MIN);
}

export const KEY_LEVELS = [
  { price: 26150, label: "26,150+", tag: "BSL+", color: WB.greenHex },
  { price: 26048, label: "26,048", tag: "BSL", color: WB.greenHex },
  { price: 25820, label: "25,820", tag: "BSL", color: WB.inkHex },
  { price: 25666.7, label: "25,666.7", tag: "CLOSE", color: WB.inkHex },
  { price: 25547, label: "25,547", tag: "SSL", color: WB.redHex },
  { price: 25467, label: "25,467", tag: "WEAK", color: WB.redHex },
  { price: 25347, label: "25,347", tag: "STRONG", color: WB.greenHex },
];

const HISTORICAL_CANDLES = [
  { o: 25595, h: 25625, l: 25530, c: 25542 },
  { o: 25542, h: 25555, l: 25347, c: 25410 }, // Strong Low 25,347
  { o: 25410, h: 25560, l: 25402, c: 25545 },
  { o: 25545, h: 25710, l: 25532, c: 25695 },
  { o: 25695, h: 25848, l: 25680, c: 25825 }, // Broke prior 1H high -> Strong Support anchored
  { o: 25825, h: 25862, l: 25765, c: 25780 },
  { o: 25780, h: 25792, l: 25665, c: 25682 },
  { o: 25682, h: 25705, l: 25590, c: 25615 },
  { o: 25615, h: 25632, l: 25547, c: 25575 }, // Dec 11 Internal SSL 25,547
  { o: 25575, h: 25695, l: 25565, c: 25678 },
  { o: 25678, h: 25725, l: 25610, c: 25622 },
  { o: 25622, h: 25640, l: 25467, c: 25495 }, // Weak Low 25,467
  { o: 25495, h: 25645, l: 25474, c: 25630 },
  { o: 25630, h: 25772, l: 25615, c: 25745 }, // Failed previous 1H high (25,820)
  { o: 25745, h: 25758, l: 25655, c: 25672 },
  { o: 25672, h: 25702, l: 25638, c: 25685 },
  { o: 25685, h: 25692, l: 25645, c: 25654 },
  { o: 25654, h: 25684, l: 25642, c: 25666.7 }, // 16 Dec Close: 25,666.70
];

/**
 * Progressive marker spline with CONCENTRIC outer ink tube (never scaled around world origin!).
 */
function buildProgressiveSpline({
  points,
  color,
  radius = 0.036,
  tubularSegments = 110,
  radialSegments = 8,
  withArrowhead = false,
  arrowScale = 1.0,
}) {
  const vecs = points.map(([x, p, z = 0.075]) => new THREE.Vector3(x, priceToWorldY(p), z));
  const curve = new THREE.CatmullRomCurve3(vecs, false, "centripetal", 0.25);

  // Inner vivid ink core
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
  const mesh = new THREE.Mesh(geo, mat);

  // Concentric black ink outline tube slightly behind core using BackSide culling so vivid red/green shows cleanly in front!
  const outlineGeo = new THREE.TubeGeometry(curve, tubularSegments, radius * 1.44, radialSegments, false);
  const outlineMat = new THREE.MeshBasicMaterial({
    color: WB.ink,
    side: THREE.BackSide,
    transparent: true,
    opacity: 1,
  });
  const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);

  const group = new THREE.Group();
  group.add(outlineMesh, mesh);

  let arrowMesh = null;
  let arrowOutlineMesh = null;
  if (withArrowhead) {
    const endPt = curve.getPointAt(1.0);
    const tangent = curve.getTangentAt(1.0).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);

    arrowOutlineMesh = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 2.95 * arrowScale, radius * 6.7 * arrowScale, 12),
      outlineMat
    );
    arrowOutlineMesh.position.copy(endPt);
    arrowOutlineMesh.quaternion.copy(quat);
    arrowOutlineMesh.visible = false;

    arrowMesh = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 2.4 * arrowScale, radius * 5.6 * arrowScale, 12),
      mat
    );
    arrowMesh.position.copy(endPt);
    arrowMesh.quaternion.copy(quat);
    arrowMesh.visible = false;

    group.add(arrowOutlineMesh, arrowMesh);
  }

  geo.setDrawRange(0, 0);
  outlineGeo.setDrawRange(0, 0);

  return {
    group,
    curve,
    setProgress(u, opacity = 1.0) {
      const clamped = Math.max(0, Math.min(1, u));
      group.visible = clamped > 0.005 && opacity > 0.02;
      const count = Math.floor(clamped * tubularSegments) * radialSegments * 6;
      geo.setDrawRange(0, count);
      outlineGeo.setDrawRange(0, count);
      mat.opacity = opacity;
      outlineMat.opacity = opacity;
      if (arrowMesh) {
        const showHead = clamped >= 0.96 && opacity > 0.05;
        arrowMesh.visible = showHead;
        arrowOutlineMesh.visible = showHead;
        const headPulse = clamped >= 0.96 ? Math.min(1, (clamped - 0.96) / 0.04) : 0;
        arrowMesh.scale.setScalar(0.4 + 0.6 * headPulse);
        arrowOutlineMesh.scale.setScalar(0.4 + 0.6 * headPulse);
      }
    },
    samplePoint(u) {
      const pt = curve.getPointAt(Math.max(0, Math.min(1, u)));
      return { x: pt.x, y: pt.y, z: pt.z + 0.035 };
    },
  };
}

/**
 * Progressive sketched circle callout with concentric ink outline tube.
 */
function buildProgressiveRing({ cx, priceCenter, rx = 0.22, ry = 0.16, z = 0.08, color = WB.red }) {
  const cy = priceToWorldY(priceCenter);
  const pts = [];
  const N = 24;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2 + 0.35;
    pts.push(new THREE.Vector3(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false);
  const tubularSegments = 72;
  const radialSegments = 7;

  const geo = new THREE.TubeGeometry(curve, tubularSegments, 0.024, radialSegments, false);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
  const mesh = new THREE.Mesh(geo, mat);

  const outlineGeo = new THREE.TubeGeometry(curve, tubularSegments, 0.036, radialSegments, false);
  const outlineMat = new THREE.MeshBasicMaterial({
    color: WB.ink,
    side: THREE.BackSide,
    transparent: true,
    opacity: 1,
  });
  const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);

  const group = new THREE.Group();
  group.add(outlineMesh, mesh);
  geo.setDrawRange(0, 0);
  outlineGeo.setDrawRange(0, 0);

  return {
    mesh: group,
    setProgress(u, opacity = 1.0) {
      const clamped = Math.max(0, Math.min(1, u));
      group.visible = clamped > 0.01 && opacity > 0.02;
      const count = Math.floor(clamped * tubularSegments) * radialSegments * 6;
      geo.setDrawRange(0, count);
      outlineGeo.setDrawRange(0, count);
      mat.opacity = opacity;
      outlineMat.opacity = opacity;
    },
    samplePoint(u) {
      const pt = curve.getPointAt(Math.max(0, Math.min(1, u)));
      return { x: pt.x, y: pt.y, z: pt.z + 0.03 };
    },
  };
}

function createDashedLevel(y, color, xStart = -1.85, xEnd = 3.28) {
  const pts = [new THREE.Vector3(xStart, y, 0.032), new THREE.Vector3(xEnd, y, 0.032)];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.14,
    gapSize: 0.09,
    transparent: true,
    opacity: 0.85,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

function makePlacardMesh(texOpts, worldWidth, worldHeight, x, priceOrWorldY, z = 0.08, isPrice = true) {
  const tex = createPlacardTexture(texOpts);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldWidth, worldHeight), mat);
  const wy = isPrice ? priceToWorldY(priceOrWorldY) : priceOrWorldY;
  mesh.position.set(x, wy, z);
  return {
    mesh,
    mat,
    setReveal(reveal, alpha = 1.0) {
      const vis = reveal > 0.02 && alpha > 0.02;
      mesh.visible = vis;
      if (!vis) return;
      const pop = 0.88 + 0.12 * Math.min(1, reveal * 1.4);
      mesh.scale.setScalar(pop);
      mat.opacity = Math.min(1, reveal) * alpha;
    },
  };
}

function buildLiquidityMagnetProp() {
  const group = new THREE.Group();
  group.position.set(-0.28, priceToWorldY(25475), 0.22);

  const toon = createToonGradientMap();
  const redMat = new THREE.MeshToonMaterial({ color: WB.red, gradientMap: toon });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.3 });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.052, 12, 24, Math.PI), redMat);
  arch.position.y = 0.04;
  arch.castShadow = true;
  addInkOutline(arch, 1.13);
  group.add(arch);

  for (const sx of [-0.15, 0.15]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.12, 14), redMat);
    leg.position.set(sx, -0.02, 0);
    leg.castShadow = true;
    addInkOutline(leg, 1.13);
    group.add(leg);

    const poleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 14), silverMat);
    poleTip.position.set(sx, -0.10, 0);
    poleTip.castShadow = true;
    addInkOutline(poleTip, 1.13);
    group.add(poleTip);
  }

  const dollarTex = createPlacardTexture({
    w: 220,
    h: 96,
    title: "$ $ $ STOPS",
    borderColor: WB.redHex,
    fillColor: "#FEE2E2",
    titleColor: WB.redHex,
    seed: 61,
  });
  const dollarChip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.31),
    new THREE.MeshBasicMaterial({ map: dollarTex, transparent: true, opacity: 1.0 })
  );
  dollarChip.position.set(0.0, 0.34, 0.02);
  group.add(dollarChip);

  group.scale.setScalar(0.001);
  group.visible = false;
  return group;
}

/**
 * Complete #FAFAF5 Crisp Studio Whiteboard World with OHLC Candles, Key Levels, Magnet, and 3 Paths.
 */
export class ChartBoardWorld {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.#buildStudioWhiteboard();
    this.#buildKeyZonesAndLevels();
    this.#buildOHLCCandlesticks();
    this.#buildScenarioPaths();
    this.#buildPlacardsAndProps();
  }

  #buildStudioWhiteboard() {
    const paperTex = createWhiteboardPaperTexture();
    const boardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: paperTex,
      emissive: new THREE.Color(WB.paperColor),
      emissiveMap: paperTex,
      emissiveIntensity: 0.74,
      roughness: 0.96,
      metalness: 0.0,
    });
    this.boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 32), boardMat);
    this.boardMesh.position.set(0, 0, 0);
    this.boardMesh.receiveShadow = true;
    this.root.add(this.boardMesh);

    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.09, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    tray.position.set(0.4, -3.20, 0.22);
    tray.receiveShadow = true;
    addCreaseLines(tray, 25);
    this.root.add(tray);
  }

  #buildKeyZonesAndLevels() {
    const yStrongBottom = priceToWorldY(25347);
    const yStrongTop = priceToWorldY(25467);
    const strongHeight = yStrongTop - yStrongBottom;
    const yStrongMid = (yStrongBottom + yStrongTop) * 0.5;

    const zoneWidth = 5.13;
    const zoneCenterX = 0.715;
    const strongSlabGeo = new THREE.BoxGeometry(zoneWidth, strongHeight, 0.015);
    const strongSlabMat = new THREE.MeshBasicMaterial({
      color: 0xdcfce7,
      transparent: true,
      opacity: 0.92,
    });
    this.strongZoneMesh = new THREE.Mesh(strongSlabGeo, strongSlabMat);
    this.strongZoneMesh.position.set(zoneCenterX, yStrongMid, 0.012);
    this.root.add(this.strongZoneMesh);

    const borderGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(zoneWidth, strongHeight));
    const borderLines = new THREE.LineSegments(borderGeo, new THREE.LineBasicMaterial({ color: WB.green }));
    borderLines.position.set(zoneCenterX, yStrongMid, 0.025);
    this.root.add(borderLines);

    const hatchPts = [];
    for (let hx = zoneCenterX - zoneWidth / 2 + 0.16; hx < zoneCenterX + zoneWidth / 2; hx += 0.20) {
      hatchPts.push(new THREE.Vector3(hx, yStrongBottom + 0.02, 0.026), new THREE.Vector3(hx, yStrongTop - 0.02, 0.026));
    }
    const hatchLines = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(hatchPts),
      new THREE.LineBasicMaterial({ color: WB.green, transparent: true, opacity: 0.30 })
    );
    this.root.add(hatchLines);

    const weakShelfGeo = new THREE.BoxGeometry(zoneWidth, 0.26, 0.014);
    const weakShelfMat = new THREE.MeshBasicMaterial({
      color: 0xfee2e2,
      transparent: true,
      opacity: 0.88,
    });
    this.weakShelfMesh = new THREE.Mesh(weakShelfGeo, weakShelfMat);
    this.weakShelfMesh.position.set(zoneCenterX, yStrongTop + 0.13, 0.012);
    this.root.add(this.weakShelfMesh);

    const crackPts = [
      new THREE.Vector3(-0.35, yStrongTop + 0.25, 0.032),
      new THREE.Vector3(-0.22, yStrongTop + 0.12, 0.032),
      new THREE.Vector3(-0.22, yStrongTop + 0.12, 0.032),
      new THREE.Vector3(-0.29, yStrongTop + 0.01, 0.032),
      new THREE.Vector3(-0.22, yStrongTop + 0.12, 0.032),
      new THREE.Vector3(-0.08, yStrongTop + 0.07, 0.032),
      new THREE.Vector3(0.55, yStrongTop + 0.24, 0.032),
      new THREE.Vector3(0.46, yStrongTop + 0.09, 0.032),
      new THREE.Vector3(0.46, yStrongTop + 0.09, 0.032),
      new THREE.Vector3(0.58, yStrongTop + 0.02, 0.032),
    ];
    this.crackLines = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(crackPts),
      new THREE.LineBasicMaterial({ color: WB.red, transparent: true, opacity: 0.82 })
    );
    this.root.add(this.crackLines);

    this.root.add(createDashedLevel(priceToWorldY(26150), WB.green));
    this.root.add(createDashedLevel(priceToWorldY(26048), WB.green));
    this.root.add(createDashedLevel(priceToWorldY(25820), WB.ink));
    this.root.add(createDashedLevel(priceToWorldY(25547), WB.red));
    this.root.add(createDashedLevel(priceToWorldY(25467), WB.red));

    const yClose = priceToWorldY(25666.7);
    this.closeBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 18, 14),
      new THREE.MeshBasicMaterial({ color: WB.ink })
    );
    this.closeBeacon.position.set(-0.62, yClose, 0.08);
    this.root.add(this.closeBeacon);

    const ringGeo = new THREE.RingGeometry(0.082, 0.112, 24);
    this.closePulseMat = new THREE.MeshBasicMaterial({
      color: WB.red,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    this.closePulseRing = new THREE.Mesh(ringGeo, this.closePulseMat);
    this.closePulseRing.position.set(-0.62, yClose, 0.075);
    this.root.add(this.closePulseRing);
  }

  #buildOHLCCandlesticks() {
    this.candleGroup = new THREE.Group();
    this.root.add(this.candleGroup);

    // Candles positioned cleanly right of Left Y-Axis Rail [-1.72 .. -0.75]
    const startX = -1.70;
    const spacing = 0.056;
    const bodyWidth = 0.038;
    const bodyDepth = 0.036;

    const bullMat = new THREE.MeshBasicMaterial({ color: WB.green });
    const bearMat = new THREE.MeshBasicMaterial({ color: WB.red });
    const wickMat = new THREE.MeshBasicMaterial({ color: WB.charcoal });

    HISTORICAL_CANDLES.forEach((c, idx) => {
      const x = startX + idx * spacing;
      const isBull = c.c >= c.o;
      const yO = priceToWorldY(c.o);
      const yC = priceToWorldY(c.c);
      const yH = priceToWorldY(c.h);
      const yL = priceToWorldY(c.l);

      const wickH = Math.max(0.04, yH - yL);
      const wick = new THREE.Mesh(new THREE.BoxGeometry(0.010, wickH, 0.012), wickMat);
      wick.position.set(x, (yH + yL) * 0.5, 0.045);
      this.candleGroup.add(wick);

      const bodyH = Math.max(0.045, Math.abs(yC - yO));
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(bodyWidth, bodyH, bodyDepth),
        isBull ? bullMat : bearMat
      );
      body.position.set(x, (yO + yC) * 0.5, 0.06);
      // Local geometry centered around (0,0,0) -> addInkOutline works pixel-exact!
      addInkOutline(body, 1.16, WB.ink);
      this.candleGroup.add(body);
    });
  }

  #buildScenarioPaths() {
    this.s1Red = buildProgressiveSpline({
      points: [
        [-0.46, 25666.7],
        [-0.32, 25790],
        [-0.22, 25855],
        [-0.10, 25640],
        [-0.02, 25535],
        [0.08, 25711],
        [0.20, 25560],
        [0.30, 25410],
      ],
      color: WB.red,
      radius: 0.036,
      withArrowhead: true,
      arrowScale: 0.9,
    });
    this.s1Green = buildProgressiveSpline({
      points: [
        [0.30, 25410, 0.09],
        [0.40, 25690, 0.09],
        [0.49, 25895, 0.09],
        [0.58, 26048, 0.09],
      ],
      color: WB.green,
      radius: 0.044,
      withArrowhead: true,
      arrowScale: 1.0,
    });
    this.root.add(this.s1Red.group, this.s1Green.group);

    this.s2Red = buildProgressiveSpline({
      points: [
        [0.76, 25666.7],
        [0.90, 25500],
        [1.06, 25848],
        [1.16, 25750],
        [1.28, 25855],
        [1.42, 25400],
      ],
      color: WB.red,
      radius: 0.036,
      withArrowhead: true,
      arrowScale: 0.9,
    });
    this.s2Green = buildProgressiveSpline({
      points: [
        [1.42, 25400, 0.09],
        [1.56, 25780, 0.09],
        [1.66, 25990, 0.09],
        [1.77, 25820, 0.09],
        [1.92, 26158, 0.09],
      ],
      color: WB.green,
      radius: 0.044,
      withArrowhead: true,
      arrowScale: 1.0,
    });
    this.root.add(this.s2Red.group, this.s2Green.group);

    this.s3Red = buildProgressiveSpline({
      points: [
        [2.10, 25666.7],
        [2.20, 25540],
        [2.32, 25400],
      ],
      color: WB.red,
      radius: 0.038,
      withArrowhead: true,
      arrowScale: 0.9,
    });
    this.s3Green = buildProgressiveSpline({
      points: [
        [2.32, 25400, 0.09],
        [2.50, 25663, 0.09],
        [2.65, 25547, 0.09],
        [2.80, 25880, 0.09],
        [2.90, 25820, 0.09],
        [3.10, 26158, 0.09],
      ],
      color: WB.green,
      radius: 0.044,
      withArrowhead: true,
      arrowScale: 1.0,
    });
    this.root.add(this.s3Red.group, this.s3Green.group);

    // Circle around Weak Low candle 12 (-1.70 + 11*0.056 = -1.084)
    this.weakLowRing = buildProgressiveRing({ cx: -1.08, priceCenter: 25482, rx: 0.19, ry: 0.15, color: WB.red });
    this.s1TrapRing = buildProgressiveRing({ cx: -0.22, priceCenter: 25845, rx: 0.17, ry: 0.14, color: WB.red });
    this.s2WhipRing = buildProgressiveRing({ cx: 1.17, priceCenter: 25845, rx: 0.23, ry: 0.14, color: WB.red });
    this.s2RetestRing = buildProgressiveRing({ cx: 1.77, priceCenter: 25820, rx: 0.16, ry: 0.14, color: WB.green });
    this.s3HlRing = buildProgressiveRing({ cx: 2.65, priceCenter: 25547, rx: 0.16, ry: 0.14, color: WB.green });

    this.root.add(
      this.weakLowRing.mesh,
      this.s1TrapRing.mesh,
      this.s2WhipRing.mesh,
      this.s2RetestRing.mesh,
      this.s3HlRing.mesh
    );

    this.magnetSweepArrow = buildProgressiveSpline({
      points: [
        [-0.24, 25445, 0.10],
        [-0.12, 25410, 0.10],
        [-0.02, 25380, 0.10],
      ],
      color: WB.red,
      radius: 0.026,
      tubularSegments: 42,
      withArrowhead: true,
      arrowScale: 0.85,
    });
    this.root.add(this.magnetSweepArrow.group);
  }

  #buildPlacardsAndProps() {
    this.magnetProp = buildLiquidityMagnetProp();
    this.root.add(this.magnetProp);

    // Clear of candle 2 wick (-1.64) and clear of S1 (+0.30)!
    this.strongSupportLabel = makePlacardMesh(
      {
        w: 520,
        h: 108,
        title: "STRONG SUPPORT • DEMAND",
        subtitle: "25,347 Strong Low — 25,467",
        borderColor: WB.greenHex,
        fillColor: "#F0FDF4",
        titleColor: WB.greenHex,
        subColor: WB.inkHex,
        seed: 12,
      },
      1.26,
      0.34,
      -0.96,
      -1.92,
      0.06,
      false
    );
    this.strongSupportLabel.setReveal(1, 1);

    // Weak Low label cleanly in open space right of candles during Setup (fades politely when S1 arrives!)
    this.weakLowLabel = makePlacardMesh(
      {
        w: 520,
        h: 112,
        title: "WEAK LOW (25,467)",
        subtitle: "Failed 1H High • Liquidity Magnet",
        borderColor: WB.redHex,
        fillColor: "#FEF2F2",
        titleColor: WB.redHex,
        subColor: WB.inkHex,
        seed: 14,
      },
      1.48,
      0.36,
      0.24,
      25555,
      0.07,
      true
    );
    this.weakLowLabel.setReveal(1, 1);

    // Close badge cleanly ABOVE all historical OHLC candles (wider box fits text comfortably!)
    this.closeBadge = makePlacardMesh(
      {
        w: 440,
        h: 92,
        title: "16 DEC CLOSE: 25,666.7",
        borderColor: WB.inkHex,
        fillColor: "#FFFFFF",
        titleColor: WB.inkHex,
        seed: 16,
      },
      1.36,
      0.29,
      -1.08,
      25925,
      0.07,
      true
    );
    this.closeBadge.setReveal(1, 1);

    // Scenario headers placed cleanly clear of every arrow climb!
    this.s1Header = makePlacardMesh(
      { w: 420, h: 108, title: "S1: BULL TRAP", subtitle: "25,820 Trap → 26,048", borderColor: WB.redHex, titleColor: WB.redHex, subColor: WB.greenHex, fillColor: "#FFFFFF", seed: 21 },
      1.20, 0.31, 0.14, 26128, 0.12
    );
    this.s1Inducement = makePlacardMesh(
      { w: 320, h: 86, title: "Bounce 25,711", borderColor: WB.redHex, titleColor: WB.redHex, fillColor: "#FFFFFF", seed: 22 },
      0.76, 0.20, -0.02, 25772, 0.12
    );

    this.s2Header = makePlacardMesh(
      { w: 440, h: 108, title: "S2: 2-SIDED WHIP", subtitle: "Sweep Both → 26,150+", borderColor: WB.redHex, titleColor: WB.redHex, subColor: WB.greenHex, fillColor: "#FFFFFF", seed: 31 },
      1.24, 0.31, 1.24, 26085, 0.12
    );
    this.s2RetestTag = makePlacardMesh(
      { w: 280, h: 82, title: "Retest 25,820", borderColor: WB.greenHex, titleColor: WB.greenHex, fillColor: "#FFFFFF", seed: 32 },
      0.78, 0.21, 1.26, 25925, 0.12
    );

    this.s3Header = makePlacardMesh(
      { w: 420, h: 108, title: "S3: CLEAN FLUSH", subtitle: "Direct 25,400 → 26,150+", borderColor: WB.greenHex, titleColor: WB.greenHex, subColor: WB.inkHex, fillColor: "#FFFFFF", seed: 41 },
      1.12, 0.30, 2.38, 25955, 0.12
    );
    this.s3HlTag = makePlacardMesh(
      { w: 290, h: 84, title: "15m HL 25,547", borderColor: WB.greenHex, titleColor: WB.greenHex, fillColor: "#FFFFFF", seed: 42 },
      0.78, 0.21, 2.86, 25500, 0.12
    );

    const gpTex = createGameplanCardTexture();
    this.gameplanMat = new THREE.MeshBasicMaterial({ map: gpTex, transparent: true, opacity: 0, depthWrite: false });
    this.gameplanCard = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.75), this.gameplanMat);
    // Clean upper-left quadrant right of Y-axis, above candles (25,862), left of S1 green (0.49)
    this.gameplanCard.position.set(-0.74, 2.58, 0.18);
    this.gameplanCard.visible = false;

    this.root.add(
      this.strongSupportLabel.mesh,
      this.weakLowLabel.mesh,
      this.closeBadge.mesh,
      this.s1Header.mesh,
      this.s1Inducement.mesh,
      this.s2Header.mesh,
      this.s2RetestTag.mesh,
      this.s3Header.mesh,
      this.s3HlTag.mesh,
      this.gameplanCard
    );
  }
}
