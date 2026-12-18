import * as THREE from "three";
import {
  COLORS,
  addCreaseLines,
  addInkOutline,
  createCanyonStrataTexture,
  createCheckeredRugTexture,
  createClipboardTexture,
  createIronWallTexture,
  createPriceSignTexture,
  createToonGradientMap,
  createVoronoiRockTexture,
  createWoodPlankTexture,
} from "./palette.js";

function makeLabelBoard(text, bgHex, fgHex, sublabel = "", width = 2.6, height = 1.1) {
  const tex = createPriceSignTexture(text, bgHex, fgHex, sublabel);
  const geo = new THREE.BoxGeometry(width, height, 0.14);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.45,
    metalness: 0.08,
    emissive: new THREE.Color(bgHex),
    emissiveMap: tex,
    emissiveIntensity: 0.22,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  addInkOutline(mesh, 1.045);
  return mesh;
}

/**
 * Custom animated stylized ocean/energy shader plane for the 25,758 abyss floor & sky backdrop.
 */
function createSkyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(COLORS.skyTop) },
      uBottomColor: { value: new THREE.Color(COLORS.skyHorizon) },
      uStormMix: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uBottomColor;
      uniform float uStormMix;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp((vWorldPos.y + 8.0) / 36.0, 0.0, 1.0);
        vec3 dayCol = mix(uBottomColor, uTopColor, smoothstep(0.0, 1.0, h));
        vec3 stormCol = mix(vec3(0.11, 0.16, 0.36), vec3(0.03, 0.05, 0.15), smoothstep(0.0, 1.0, h));
        vec3 col = mix(dayCol, stormCol, uStormMix);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 28, 18), mat);
  return { dome, mat };
}

/**
 * Build the complete ink-outlined painted 3D Chart Arena.
 */
export class ChartWorld {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.toonGradient = createToonGradientMap();
    const { dome, mat: skyMat } = createSkyDome();
    this.skyDome = dome;
    this.skyMat = skyMat;
    this.root.add(dome);

    this.#buildEnvironment();
    this.#buildConsolidationBox();
    this.#buildTrendlineAndPads();
    this.#buildCeiling26150();
    this.#buildTrap25758();
    this.#buildSkyCloudsAndBeacons();
    this.#buildGagPropsAndVfx();
    this.#buildDualPaths();
  }

  #buildEnvironment() {
    const rockTex = createVoronoiRockTexture(6, 6);
    const strataTex = createCanyonStrataTexture(3, 1);

    // Main canyon ground around 25,900 level (y = -0.35), cut open in center for 25,758 pit
    const groundMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      roughness: 0.85,
      metalness: 0.04,
    });
    const cliffMat = new THREE.MeshStandardMaterial({
      map: strataTex,
      roughness: 0.78,
      metalness: 0.02,
    });

    // Left, right, back terraces around central pit
    const ledgeSpecs = [
      [-11, -0.45, 0, 14, 0.8, 36],
      [11, -0.45, 0, 14, 0.8, 36],
      [0, -0.45, -13, 12, 0.8, 16],
      [0, -0.45, 13, 12, 0.8, 16],
    ];
    for (const [x, y, z, w, h, d] of ledgeSpecs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), groundMat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      addCreaseLines(m, 30);
      this.root.add(m);
    }

    // Canyon stepped strata walls left & right & distant mesa
    const wallSpecs = [
      [-18, 4.5, -6, 6, 22, 48, 0.06],
      [18, 4.5, -6, 6, 22, 48, -0.06],
      [0, 3.2, -30, 44, 18, 8, 0],
    ];
    for (const [x, y, z, w, h, d, rz] of wallSpecs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cliffMat);
      wall.position.set(x, y, z);
      wall.rotation.z = rz;
      wall.receiveShadow = true;
      addCreaseLines(wall, 24);
      this.root.add(wall);
    }

    // Wide dark abyss floor under central pit so sky never leaks under 25,900
    const alleyFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 54),
      new THREE.MeshStandardMaterial({
        color: 0x161d38,
        roughness: 0.22,
        metalness: 0.28,
      })
    );
    alleyFloor.rotation.x = -Math.PI / 2;
    alleyFloor.position.set(0, -5.88, 0);
    alleyFloor.receiveShadow = true;
    this.root.add(alleyFloor);
  }

  #buildConsolidationBox() {
    this.boxGroup = new THREE.Group();
    this.root.add(this.boxGroup);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xffb830,
      emissive: 0xff981a,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.16,
      roughness: 0.12,
      metalness: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const bw = 5.4;
    const bh = 3.5;
    const bd = 4.2;

    // Glass walls (front/back/sides)
    const wallGeo = new THREE.PlaneGeometry(bw, bh);
    for (const zSign of [-1, 1]) {
      const p = new THREE.Mesh(wallGeo, glassMat);
      p.position.set(0, bh / 2, (zSign * bd) / 2);
      this.boxGroup.add(p);
    }
    const sideGeo = new THREE.PlaneGeometry(bd, bh);
    for (const xSign of [-1, 1]) {
      const p = new THREE.Mesh(sideGeo, glassMat);
      p.position.set((xSign * bw) / 2, bh / 2, 0);
      p.rotation.y = Math.PI / 2;
      this.boxGroup.add(p);
    }

    // Inked glowing corner beams
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(bw, bh, bd));
    const lineFrame = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: COLORS.ink })
    );
    lineFrame.position.y = bh / 2;
    this.boxGroup.add(lineFrame);

    // 4 vertical corner posts
    const postGeo = new THREE.BoxGeometry(0.16, bh, 0.16);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, frameMat);
        post.position.set((sx * bw) / 2, bh / 2, (sz * bd) / 2);
        post.castShadow = true;
        addInkOutline(post, 1.12);
        this.boxGroup.add(post);
      }
    }

    // Top rim beams
    const topFrontBack = new THREE.BoxGeometry(bw + 0.16, 0.16, 0.16);
    for (const sz of [-1, 1]) {
      const beam = new THREE.Mesh(topFrontBack, frameMat);
      beam.position.set(0, bh, (sz * bd) / 2);
      addInkOutline(beam, 1.1);
      this.boxGroup.add(beam);
    }

    // Hinged trapdoor floor at y = 0 inside the consolidation box
    this.trapdoorPivot = new THREE.Group();
    this.trapdoorPivot.position.set(-bw / 2, 0.0, 0);
    const woodTex = createWoodPlankTexture(2, 2);
    const floorDoor = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.2, bd),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 })
    );
    floorDoor.position.set(bw / 2, -0.05, 0);
    floorDoor.receiveShadow = true;
    floorDoor.castShadow = true;
    addCreaseLines(floorDoor, 25);
    this.trapdoorPivot.add(floorDoor);
    this.boxGroup.add(this.trapdoorPivot);

    // 25,900 range sign on front-left corner
    this.sign25900 = makeLabelBoard("25,900", "#ffb830", "#161416", "RANGE BASE", 2.0, 0.85);
    this.sign25900.position.set(-3.3, 1.35, 2.2);
    this.boxGroup.add(this.sign25900);

    // Starting blocks inside box
    this.startingBlocks = new THREE.Group();
    this.startingBlocks.position.set(0, 0.05, -0.35);
    const blockMat = new THREE.MeshStandardMaterial({ color: 0xe64848, roughness: 0.4 });
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 1.0), new THREE.MeshStandardMaterial({ color: 0x3f475c, roughness: 0.5 }));
    addInkOutline(spine, 1.08);
    this.startingBlocks.add(spine);
    for (const sx of [-0.22, 0.22]) {
      const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.22), blockMat);
      pedal.position.set(sx, 0.12, sx < 0 ? 0.05 : -0.35);
      pedal.rotation.x = 0.45;
      addInkOutline(pedal, 1.09);
      this.startingBlocks.add(pedal);
    }
    this.boxGroup.add(this.startingBlocks);
  }

  #buildTrendlineAndPads() {
    // Rising trendline steel beam angling upward left->right beneath 25,900 box
    this.trendlineGroup = new THREE.Group();
    const beamMat = new THREE.MeshStandardMaterial({
      color: 0xffc83d,
      emissive: 0xffa61a,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.45,
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(24, 0.34, 1.15), beamMat);
    beam.rotation.z = 0.21;
    beam.position.set(0, -0.35, 0.55);
    beam.castShadow = true;
    beam.receiveShadow = true;
    addInkOutline(beam, 1.05);
    this.trendlineGroup.add(beam);

    // Cross-ties along the rising trendline beam
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x454d66, roughness: 0.6 });
    for (let x = -10; x <= 10; x += 2.0) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, 1.5), tieMat);
      tie.position.set(x, -0.35 + x * Math.tan(0.21), 0.55);
      tie.rotation.z = 0.21;
      addInkOutline(tie, 1.07);
      this.trendlineGroup.add(tie);
    }
    this.root.add(this.trendlineGroup);

    // 25,979 Surgical Dip Fuel Pad (sitting cleanly on the rising trendline)
    this.pad25979 = new THREE.Group();
    this.pad25979.position.set(-2.2, 0.62, 1.25);
    const padDish = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.3, 0.24, 24),
      new THREE.MeshStandardMaterial({
        color: 0x16d983,
        emissive: 0x16d983,
        emissiveIntensity: 0.4,
        roughness: 0.3,
      })
    );
    addInkOutline(padDish, 1.06);
    this.sign25979 = makeLabelBoard("25,979", "#16d983", "#161416", "TRENDLINE FUEL", 2.0, 0.85);
    this.sign25979.position.set(0.0, 1.95, -1.4);
    this.pad25979.add(padDish, this.sign25979);
    this.root.add(this.pad25979);

    // 25,934 Calm Retest Step atop the right edge of the consolidation zone
    this.step25934 = new THREE.Group();
    this.step25934.position.set(2.8, 3.6, 0.4);
    const stepBlock = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.42, 2.4),
      new THREE.MeshStandardMaterial({
        color: 0x1ce589,
        emissive: 0x0e9e5c,
        emissiveIntensity: 0.32,
        roughness: 0.35,
      })
    );
    stepBlock.receiveShadow = true;
    stepBlock.castShadow = true;
    addInkOutline(stepBlock, 1.05);
    this.sign25934 = makeLabelBoard("25,934", "#1ce589", "#161416", "RETEST SUPPORT", 2.1, 0.58);
    this.sign25934.position.set(0.0, -0.02, 1.24);
    this.step25934.add(stepBlock, this.sign25934);
    this.root.add(this.step25934);

    // FOMO Candle Ramp leading toward 26,150 (shown only during Scenario 1 chase/rugpull)
    this.candleRamp = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const h = 0.65 + i * 0.52;
      const c = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, h, 0.66),
        new THREE.MeshStandardMaterial({
          color: 0x16d983,
          emissive: 0x0b6b40,
          emissiveIntensity: 0.14,
          roughness: 0.38,
        })
      );
      c.position.set(-3.4 + i * 0.98, h / 2 - 0.1, 2.25);
      c.castShadow = true;
      c.receiveShadow = true;
      addInkOutline(c, 1.06);
      this.candleRamp.add(c);
    }
    this.root.add(this.candleRamp);
  }

  #buildCeiling26150() {
    this.ceilingGroup = new THREE.Group();
    this.ceilingGroup.position.set(0, 7.2, 0);
    this.root.add(this.ceilingGroup);

    const wallTex = createIronWallTexture("26,150", "HEAVY RESISTANCE CEILING");
    this.mainCeilingSlab = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 2.2, 3.6),
      new THREE.MeshStandardMaterial({
        map: wallTex,
        roughness: 0.55,
        metalness: 0.38,
      })
    );
    this.mainCeilingSlab.castShadow = true;
    this.mainCeilingSlab.receiveShadow = true;
    addInkOutline(this.mainCeilingSlab, 1.03);
    this.ceilingGroup.add(this.mainCeilingSlab);

    // 16 pre-allocated shatter chunks for deterministic Beat 12 & Beat 19 explosions
    this.shatterChunks = [];
    const chunkMat = new THREE.MeshStandardMaterial({
      color: 0x3b4358,
      roughness: 0.5,
      metalness: 0.4,
    });
    const goldChunkMat = new THREE.MeshStandardMaterial({
      color: 0xffb830,
      emissive: 0xff8a1a,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });

    for (let i = 0; i < 16; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const isGold = row === 0;
      const chunk = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.55, 1.4),
        isGold ? goldChunkMat : chunkMat
      );
      addInkOutline(chunk, 1.07);
      const bx = -3.5 + col * 2.35;
      const by = -0.8 + row * 0.55;
      const bz = (i % 2 === 0 ? 1 : -1) * 0.5;
      chunk.userData = {
        base: new THREE.Vector3(bx, by, bz),
        vel: new THREE.Vector3((bx * 1.6) + Math.sin(i * 2.1) * 2.2, 4.5 + row * 2.4, bz * 3.5 + Math.cos(i) * 2.5),
        rotVel: new THREE.Vector3(2.5 + (i % 3), 3.1 - (i % 2) * 5, 2.0 + (i % 4)),
      };
      chunk.visible = false;
      this.ceilingGroup.add(chunk);
      this.shatterChunks.push(chunk);
    }
  }

  /**
   * Deterministically position ceiling intact vs shattered chunks for any progress [0..1].
   */
  setCeilingShatter(progress) {
    if (progress <= 0.001) {
      this.mainCeilingSlab.visible = true;
      for (const c of this.shatterChunks) c.visible = false;
      return;
    }
    this.mainCeilingSlab.visible = false;
    const t = progress * 1.45;
    for (const c of this.shatterChunks) {
      c.visible = true;
      const { base, vel, rotVel } = c.userData;
      c.position.set(
        base.x + vel.x * t,
        base.y + vel.y * t - 4.8 * t * t,
        base.z + vel.z * t
      );
      c.rotation.set(rotVel.x * t, rotVel.y * t, rotVel.z * t);
      const fadeScale = Math.max(0.01, 1.0 - Math.max(0, progress - 0.65) * 2.6);
      c.scale.setScalar(fadeScale);
    }
  }

  #buildTrap25758() {
    this.trapGroup = new THREE.Group();
    this.trapGroup.position.set(0, -5.8, 0);
    this.root.add(this.trapGroup);

    // Glowing pit floor circle
    const pitPad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.1, 0.25, 32),
      new THREE.MeshStandardMaterial({
        color: 0x19234a,
        roughness: 0.45,
        metalness: 0.25,
      })
    );
    pitPad.receiveShadow = true;
    addInkOutline(pitPad, 1.04);
    this.trapGroup.add(pitPad);

    // Coiled golden spring coil at center of the 25,758 Liquidity Trap
    const points = [];
    const turns = 5;
    const pts = 64;
    for (let i = 0; i <= pts; i++) {
      const f = i / pts;
      const ang = f * Math.PI * 2 * turns;
      points.push(new THREE.Vector3(Math.cos(ang) * 0.78, 0.14 + f * 0.85, Math.sin(ang) * 0.78));
    }
    const springCurve = new THREE.CatmullRomCurve3(points);
    this.trapSpring = new THREE.Mesh(
      new THREE.TubeGeometry(springCurve, 64, 0.11, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0xffc83d,
        emissive: 0xff9d00,
        emissiveIntensity: 0.32,
        roughness: 0.3,
        metalness: 0.6,
      })
    );
    addInkOutline(this.trapSpring, 1.08);
    this.trapGroup.add(this.trapSpring);

    // Steel bear-trap jaws (animated open/snap via setTrapState)
    this.jawLeft = new THREE.Group();
    this.jawRight = new THREE.Group();
    const jawMat = new THREE.MeshStandardMaterial({
      color: 0xffb830,
      emissive: 0xff7b00,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.65,
    });
    for (const [grp, sx] of [
      [this.jawLeft, -1],
      [this.jawRight, 1],
    ]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.16, 10, 24, Math.PI),
        jawMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.rotation.z = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      addInkOutline(ring, 1.08);
      grp.add(ring);
      grp.position.set(0, 0.35, 0);
      this.trapGroup.add(grp);
    }

    // 25,758 sign & LIQUIDITY TRAP sign (positioned high above trap & characters)
    this.sign25758 = makeLabelBoard("25,758", "#ff3b53", "#ffffff", "LIQUIDITY TRAP", 2.5, 1.05);
    this.sign25758.position.set(0, 2.55, -2.6);
    this.trapGroup.add(this.sign25758);
  }

  setTrapState(springScaleY = 1.0, jawSnap = 0.0) {
    this.trapSpring.scale.set(1, Math.max(0.28, springScaleY), 1);
    const angle = (1 - jawSnap) * 1.15;
    this.jawLeft.rotation.z = angle;
    this.jawRight.rotation.z = -angle;
  }

  #buildSkyCloudsAndBeacons() {
    this.skyGroup = new THREE.Group();
    this.root.add(this.skyGroup);

    const cloudMat = new THREE.MeshToonMaterial({
      color: 0xf4f8ff,
      gradientMap: this.toonGradient,
    });

    const cloudSpots = [
      [-8, 12.5, -14, 1.4],
      [7, 13.8, -16, 1.6],
      [-4, 16.5, -12, 1.2],
      [9, 10.5, -12, 1.1],
      [0, 18.2, -18, 1.9],
    ];
    for (const [cx, cy, cz, s] of cloudSpots) {
      const cluster = new THREE.Group();
      cluster.position.set(cx, cy, cz);
      cluster.scale.setScalar(s);
      for (const [ox, oy, r] of [
        [-0.9, 0, 0.72],
        [0, 0.35, 0.95],
        [0.95, 0.05, 0.75],
      ]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), cloudMat);
        puff.position.set(ox, oy, 0);
        addInkOutline(puff, 1.06);
        cluster.add(puff);
      }
      this.skyGroup.add(cluster);
    }

    // Diagonal Volumetric Golden God-Rays above 26,150
    this.godRays = new THREE.Group();
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0xffe08a,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 4; i++) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(2.6, 22, 12, 1, true), rayMat);
      ray.position.set(-4 + i * 2.8, 13.5, -6 - i * 1.5);
      ray.rotation.z = -0.34;
      this.godRays.add(ray);
    }
    this.skyGroup.add(this.godRays);

    // 26,300 and 26,350 Glowing Sky Beacons + Summit Platform
    this.beacon26300 = makeLabelBoard("26,300", "#18df87", "#161416", "TARGET 1", 2.7, 1.15);
    this.beacon26300.position.set(-2.3, 12.2, -2.2);
    this.skyGroup.add(this.beacon26300);

    this.beacon26350 = makeLabelBoard("26,350", "#ffd147", "#161416", "OPEN SKY", 2.9, 1.22);
    this.beacon26350.position.set(2.3, 14.2, -2.2);
    this.skyGroup.add(this.beacon26350);

    // Conquered Sky Ledge for Beat 22 Payoff
    this.summitLedge = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.7, 3.6),
      new THREE.MeshStandardMaterial({
        map: createWoodPlankTexture(2, 1),
        roughness: 0.65,
      })
    );
    this.summitLedge.position.set(0, 8.6, 0);
    this.summitLedge.receiveShadow = true;
    addInkOutline(this.summitLedge, 1.04);
    this.skyGroup.add(this.summitLedge);
  }

  #buildGagPropsAndVfx() {
    // Checkered "pulls the rug" comic prop
    this.rugMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.12, 2.2),
      new THREE.MeshStandardMaterial({
        map: createCheckeredRugTexture(),
        roughness: 0.68,
      })
    );
    this.rugMesh.position.set(0, 3.65, 1.9);
    addInkOutline(this.rugMesh, 1.05);
    this.root.add(this.rugMesh);

    // Comic Clipboard ("TOMORROW'S SCRIPT" / "PATIENCE [✓]")
    this.patrolClipboard = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.48, 0.08),
      new THREE.MeshStandardMaterial({
        map: createClipboardTexture("TRADING LOG", "PATIENCE:", "READY", true),
        roughness: 0.5,
      })
    );
    addInkOutline(this.patrolClipboard, 1.06);
    this.patrolClipboard.visible = false;
    this.root.add(this.patrolClipboard);

    // Vertical Energy Surge Beam (glowing emerald pillar behind runner)
    this.surgeBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.42, 16, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x18df87,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.surgeBeam.position.set(0, 6.5, 0.5);
    this.surgeBeam.visible = false;
    this.root.add(this.surgeBeam);

    // Toon Explosion / Impact Cloud Puffs (10 ink-outlined cel spheres)
    this.smokePuffs = [];
    const puffMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      gradientMap: this.toonGradient,
      emissive: 0xffd166,
      emissiveIntensity: 0.28,
    });
    for (let i = 0; i < 10; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), puffMat);
      addInkOutline(puff, 1.08);
      puff.visible = false;
      this.root.add(puff);
      this.smokePuffs.push(puff);
    }

    // Golden Kiss/Fuel Sparks (12 glowing octahedra around 25,979 pad)
    this.sparks = [];
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe169 });
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), sparkMat);
      sp.visible = false;
      this.root.add(sp);
      this.sparks.push(sp);
    }
  }

  setSmokeBurst(origin, progress, maxRadius = 2.6) {
    if (progress <= 0 || progress >= 1) {
      for (const p of this.smokePuffs) p.visible = false;
      return;
    }
    for (let i = 0; i < this.smokePuffs.length; i++) {
      const p = this.smokePuffs[i];
      p.visible = true;
      const ang = (i / this.smokePuffs.length) * Math.PI * 2;
      const r = progress * maxRadius * (0.65 + (i % 3) * 0.25);
      p.position.set(
        origin.x + Math.cos(ang) * r,
        origin.y + Math.sin(ang * 1.7) * 0.7 + progress * 1.4,
        origin.z + Math.sin(ang) * r * 0.65
      );
      const sc = Math.sin(progress * Math.PI) * (1.25 - (i % 2) * 0.35);
      p.scale.setScalar(Math.max(0.01, sc));
    }
  }

  setSparkBurst(origin, progress) {
    if (progress <= 0 || progress >= 1) {
      for (const s of this.sparks) s.visible = false;
      return;
    }
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      s.visible = true;
      const ang = (i / this.sparks.length) * Math.PI * 2;
      const dist = progress * 2.1;
      s.position.set(
        origin.x + Math.cos(ang) * dist,
        origin.y + Math.sin(progress * Math.PI) * 1.1 + (i % 3) * 0.2,
        origin.z + Math.sin(ang) * dist
      );
      s.rotation.set(progress * 8, i, progress * 6);
      s.scale.setScalar(Math.max(0.01, 1 - progress));
    }
  }

  #buildDualPaths() {
    this.dualPathsGroup = new THREE.Group();
    this.root.add(this.dualPathsGroup);

    // Path 1 (Golden Amber): 25,900 -> 26,150 tease -> 25,979 fuel kiss -> 26,300
    const path1Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.4, 0.5, 0.2),
      new THREE.Vector3(-2.4, 4.0, 0.6),
      new THREE.Vector3(-2.2, 0.85, 1.25),
      new THREE.Vector3(-1.8, 6.2, -0.5),
      new THREE.Vector3(-2.4, 10.6, -1.8),
    ]);
    const tube1 = new THREE.Mesh(
      new THREE.TubeGeometry(path1Curve, 64, 0.16, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0xffc83d,
        emissive: 0xffa61a,
        emissiveIntensity: 0.9,
      })
    );
    addInkOutline(tube1, 1.12);

    // Path 2 (Crimson Trap -> Emerald Breakout): 25,900 -> 25,758 trap -> 25,934 retest -> 26,350
    const path2Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.2, 0.5, 0.2),
      new THREE.Vector3(0.4, -5.2, 0.1),
      new THREE.Vector3(2.8, 3.85, 0.4),
      new THREE.Vector3(1.8, 7.2, -0.6),
      new THREE.Vector3(2.4, 12.6, -1.8),
    ]);
    const tube2 = new THREE.Mesh(
      new THREE.TubeGeometry(path2Curve, 64, 0.16, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0x18df87,
        emissive: 0x18df87,
        emissiveIntensity: 0.9,
      })
    );
    addInkOutline(tube2, 1.12);

    this.dualPathsGroup.add(tube1, tube2);
    this.dualPathsGroup.visible = false;
  }
}
