import * as THREE from "three";
import { StickmanRig } from "../scene/StickmanRig.js";
import { HandMarkerRig, easeOutQuart } from "../scene/HandMarkerRig.js";
import { WB } from "../scene/palette.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / Math.max(0.0001, b - a));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpVec3(out, a, b, t) {
  out.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
  return out;
}

/**
 * Deterministic DirectorTimeline for Three.js + Crisp Whiteboard Hybrid.
 * Guarantees Frame 1 high density, fast 2x-2.5x HandMarker strokes with easeOutQuart exits,
 * pinned Y-axis compatibility, and strict forward/reverse seek determinism.
 */
export class DirectorTimeline {
  constructor({ scene, camera, world, post, hud, timings }) {
    this.scene = scene;
    this.camera = camera;
    this.world = world;
    this.post = post;
    this.hud = hud;
    this.timings = timings;
    this.beats = timings.beats || [];
    this.captions = timings.captions || [];
    this.duration = Number(timings.duration || 57.43);

    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();

    this.#setupStudioLighting();
    this.#setupCharactersAndHand();
    this.#setupTimedStrokes();
    this.#setupCameraPlan();
  }

  #beat(idx) {
    return this.beats[idx] || { start: idx * 4.5, end: idx * 4.5 + 4.5, duration: 4.5 };
  }

  #setupStudioLighting() {
    // Clean balanced studio fill without blowing out paper or darkening ink
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xeaeae2, 0.92);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight(0xfffdf8, 0.88);
    this.keyLight.position.set(1.6, 3.4, 16.0);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 30;
    this.keyLight.shadow.camera.left = -8;
    this.keyLight.shadow.camera.right = 8;
    this.keyLight.shadow.camera.top = 8;
    this.keyLight.shadow.camera.bottom = -8;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.015;
    this.scene.add(this.keyLight);
  }

  #setupCharactersAndHand() {
    this.trader = new StickmanRig({
      name: "NiftyEducator",
      coatHex: "#16A34A",
      accentHex: "#0f766e",
      hairColor: "#291d14",
      badge: "15M",
      headgear: "none",
      scale: 0.46,
    });
    // Positioned cleanly on studio tray below 25,347 (-2.25) and above safe-zone caption pill
    this.trader.root.position.set(-1.45, -3.14, 0.25);
    this.scene.add(this.trader.root);

    this.hand = new HandMarkerRig();
    this.scene.add(this.hand.root);
  }

  #setupTimedStrokes() {
    const b0 = this.#beat(0); // 0.00 - 3.80: Hook 25,666 + trapped
    const b2 = this.#beat(2); // 6.44 - 10.72: Weak low 25,467
    const b3 = this.#beat(3); // 10.72 - 16.12: Liquidity magnet pulling stops
    const b4 = this.#beat(4); // 16.12 - 20.70: S1 Bull Trap up 25,820
    const b5 = this.#beat(5); // 20.70 - 26.67: S1 flush & rip 26,048
    const b6 = this.#beat(6); // 26.67 - 33.04: S2 Two-sided whip
    const b7 = this.#beat(7); // 33.04 - 38.36: S2 purge 25,400 -> 25,820 -> 26,150
    const b8 = this.#beat(8); // 38.36 - 42.87: S3 Clean flush 25,400
    const b9 = this.#beat(9); // 42.87 - 49.66: S3 HL 25,547 -> 26,150

    // Fast 2x-2.5x Hand & Marker rapid stroke segments (every stroke <= 1.5s, exits immediately!)
    this.strokes = [
      {
        id: "stroke_weak_low_ring",
        start: b2.start + 0.55,
        end: b2.start + 1.35,
        color: WB.red,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.weakLowRing.samplePoint(u),
      },
      {
        id: "stroke_magnet_pull",
        start: b3.start + 1.45,
        end: b3.start + 2.25,
        color: WB.red,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.magnetSweepArrow.samplePoint(u),
      },
      {
        id: "stroke_s1_red_up",
        start: b4.start + 0.55,
        end: b4.start + 1.45,
        color: WB.red,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s1Red.samplePoint(u * 0.34),
      },
      {
        id: "stroke_s1_trap_ring",
        start: b4.start + 1.85,
        end: b4.start + 2.45,
        color: WB.red,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s1TrapRing.samplePoint(u),
      },
      {
        id: "stroke_s1_red_flush",
        start: b5.start + 0.20,
        end: b5.start + 1.65,
        color: WB.red,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s1Red.samplePoint(0.34 + u * 0.66),
      },
      {
        id: "stroke_s1_green_rally",
        start: b5.start + 3.45,
        end: b5.start + 4.45,
        color: WB.green,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s1Green.samplePoint(u),
      },
      {
        id: "stroke_s2_whip_red",
        start: b6.start + 0.55,
        end: b6.start + 2.05,
        color: WB.red,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s2Red.samplePoint(u * 0.72),
      },
      {
        id: "stroke_s2_whip_ring",
        start: b6.start + 2.75,
        end: b6.start + 3.35,
        color: WB.red,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s2WhipRing.samplePoint(u),
      },
      {
        id: "stroke_s2_purge",
        start: b7.start + 0.25,
        end: b7.start + 1.00,
        color: WB.red,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s2Red.samplePoint(0.72 + u * 0.28),
      },
      {
        id: "stroke_s2_green_break",
        start: b7.start + 1.55,
        end: b7.start + 2.95,
        color: WB.green,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s2Green.samplePoint(u),
      },
      {
        id: "stroke_s2_retest_ring",
        start: b7.start + 3.25,
        end: b7.start + 3.85,
        color: WB.green,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s2RetestRing.samplePoint(u),
      },
      {
        id: "stroke_s3_clean_flush",
        start: b8.start + 0.65,
        end: b8.start + 1.65,
        color: WB.red,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s3Red.samplePoint(u),
      },
      {
        id: "stroke_s3_hl_bounce",
        start: b9.start + 0.20,
        end: b9.start + 1.15,
        color: WB.green,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s3Green.samplePoint(u * 0.44),
      },
      {
        id: "stroke_s3_hl_ring",
        start: b9.start + 1.35,
        end: b9.start + 1.95,
        color: WB.green,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s3HlRing.samplePoint(u),
      },
      {
        id: "stroke_s3_launch",
        start: b9.start + 2.75,
        end: b9.start + 3.95,
        color: WB.green,
        easing: easeOutQuart,
        samplePoint: (u) => this.world.s3Green.samplePoint(0.44 + u * 0.56),
      },
    ];
  }

  #setupCameraPlan() {
    const b0 = this.#beat(0);
    const b2 = this.#beat(2);
    const b3 = this.#beat(3);
    const b4 = this.#beat(4);
    const b6 = this.#beat(6);
    const b8 = this.#beat(8);
    const b10 = this.#beat(10);

    // Smooth cinematic-skills camera choreography (keeping Left Y-Axis Rail & Zone margins crystal clear)
    this.camPlan = [
      { t: 0.0, pos: [0.35, 0.35, 17.8], look: [0.35, 0.35, 0.0], dof: false },
      { t: b0.end + 1.2, pos: [0.30, 0.25, 17.2], look: [0.30, 0.25, 0.0], dof: false },
      // Push-in gently to Weak Low (25,467) & Liquidity Magnet (keeping candles & labels clear of left rail!)
      { t: b2.start + 0.7, pos: [-0.22, -0.58, 15.2], look: [-0.22, -0.62, 0.0], dof: false },
      { t: b3.end - 0.3, pos: [-0.18, -0.62, 15.0], look: [-0.18, -0.66, 0.0], dof: false },
      // Pull cleanly into Scenario 1 Bull Trap lane
      { t: b4.start + 0.7, pos: [0.22, 0.42, 16.4], look: [0.22, 0.42, 0.0], dof: false },
      { t: b6.start - 0.1, pos: [0.22, 0.42, 16.4], look: [0.22, 0.42, 0.0], dof: false },
      // Lateral truck right into Scenario 2 Whip lane
      { t: b6.start + 0.75, pos: [0.88, 0.48, 16.2], look: [0.88, 0.48, 0.0], dof: false },
      { t: b8.start - 0.1, pos: [0.90, 0.50, 16.2], look: [0.90, 0.50, 0.0], dof: false },
      // Truck right into Scenario 3 Clean Flush lane
      { t: b8.start + 0.75, pos: [1.32, 0.46, 16.2], look: [1.32, 0.46, 0.0], dof: false },
      { t: b10.start - 0.1, pos: [1.32, 0.46, 16.2], look: [1.32, 0.46, 0.0], dof: false },
      // Overview Hold pulling back smoothly so all 3 paths + Gameplan Card read cleanly
      { t: b10.start + 0.85, pos: [0.42, 0.35, 18.0], look: [0.42, 0.35, 0.0], dof: false },
      { t: this.duration, pos: [0.42, 0.35, 18.0], look: [0.42, 0.35, 0.0], dof: false },
    ];
  }

  #evalCamera(t) {
    const kfs = this.camPlan;
    if (t <= kfs[0].t) {
      this._camPos.set(...kfs[0].pos);
      this._camLook.set(...kfs[0].look);
      return { dof: kfs[0].dof, dofFocus: kfs[0].dofFocus || 14.0, whip: 0 };
    }
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i];
      const b = kfs[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = smoothstep(a.t, b.t, t);
        lerpVec3(this._camPos, a.pos, b.pos, u);
        lerpVec3(this._camLook, a.look, b.look, u);
        const speed = Math.abs(b.pos[0] - a.pos[0]) + Math.abs(b.pos[2] - a.pos[2]);
        const whip = speed > 0.6 ? Math.sin(u * Math.PI) * 0.22 : 0;
        return {
          dof: a.dof && b.dof,
          dofFocus: lerp(a.dofFocus || 14.0, b.dofFocus || 14.0, u),
          whip,
        };
      }
    }
    const last = kfs[kfs.length - 1];
    this._camPos.set(...last.pos);
    this._camLook.set(...last.look);
    return { dof: false, dofFocus: 18.0, whip: 0 };
  }

  getStrokeIntervals() {
    return this.strokes.map((s) => ({
      id: s.id,
      start: Number(s.start.toFixed(3)),
      end: Number(s.end.toFixed(3)),
    }));
  }

  #resolveBadge(t) {
    const b2 = this.#beat(2);
    const b4 = this.#beat(4);
    const b6 = this.#beat(6);
    const b8 = this.#beat(8);
    const b10 = this.#beat(10);

    if (t < b2.start) return { text: "16 DEC CLOSE: 25,666.70  •  15M MAP", color: WB.inkHex, alpha: 1 };
    if (t < b4.start) return { text: "25,467 WEAK LOW  →  25,347 SUPPORT", color: WB.redHex, alpha: 1 };
    if (t < b6.start) return { text: "SCENARIO 1: BULL TRAP FIRST", color: WB.redHex, alpha: 1 };
    if (t < b8.start) return { text: "SCENARIO 2: TWO-SIDED WHIP", color: WB.redHex, alpha: 1 };
    if (t < b10.start) return { text: "SCENARIO 3: CLEAN FLUSH", color: WB.greenHex, alpha: 1 };
    return { text: "17 DEC • 3 PATHS → STRONG SUPPORT", color: WB.greenHex, alpha: 1 };
  }

  setTime(timeSec) {
    const t = Math.max(0, Math.min(this.duration, timeSec));

    const b2 = this.#beat(2);
    const b3 = this.#beat(3);
    const b4 = this.#beat(4);
    const b5 = this.#beat(5);
    const b6 = this.#beat(6);
    const b7 = this.#beat(7);
    const b8 = this.#beat(8);
    const b9 = this.#beat(9);
    const b10 = this.#beat(10);
    const b11 = this.#beat(11);

    // 1. Update Camera & Macro DOF
    const camState = this.#evalCamera(t);
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camLook);
    this.camera.updateMatrixWorld();

    // Subtle Close Beacon Pulse
    const pulsePhase = (t * 1.4) % 1;
    this.world.closePulseRing.scale.setScalar(1.0 + pulsePhase * 0.85);
    this.world.closePulseMat.opacity = 0.72 * (1 - pulsePhase);

    // 2. Weak Low, Label & 3D Magnet Reveal (weakLowLabel fades softly right when S1 draws across its lane)
    const weakRingP = easeOutQuart(clamp01((t - (b2.start + 0.55)) / 0.80));
    this.world.weakLowRing.setProgress(weakRingP, 1.0);
    const weakLabelAlpha = t < b4.start ? 1.0 : 1.0 - smoothstep(b4.start, b4.start + 0.45, t);
    this.world.weakLowLabel.setReveal(1.0, weakLabelAlpha);
    // Close badge swaps cleanly in finale to make room for Gameplan Card
    const closeBadgeAlpha = t < b10.start ? 1.0 : 1.0 - smoothstep(b10.start, b10.start + 0.35, t);
    this.world.closeBadge.setReveal(1.0, closeBadgeAlpha);

    const magAppear = smoothstep(b3.start + 0.25, b3.start + 0.65, t);
    this.world.magnetProp.visible = magAppear > 0.01;
    if (this.world.magnetProp.visible) {
      this.world.magnetProp.scale.setScalar(0.92 * (0.2 + 0.8 * easeOutQuart(magAppear)));
      this.world.magnetProp.position.y = -1.32 + Math.sin(t * 4.5) * 0.03;
    }
    const magArrowP = easeOutQuart(clamp01((t - (b3.start + 1.45)) / 0.80));
    this.world.magnetSweepArrow.setProgress(magArrowP, 1.0);

    // 3. Dimming & Emphasis across S1 -> S2 -> S3 -> All-3 Overview
    const s1Alpha = t >= b10.start ? 1.0 : t >= b6.start ? 0.26 : 1.0;
    const s2Alpha = t >= b10.start ? 1.0 : t >= b8.start ? 0.26 : 1.0;
    const s3Alpha = 1.0;

    // Scenario 1 Paths
    const s1RedP1 = easeOutQuart(clamp01((t - (b4.start + 0.55)) / 0.90)) * 0.34;
    const s1RedP2 = easeOutQuart(clamp01((t - (b5.start + 0.20)) / 1.45)) * 0.66;
    this.world.s1Red.setProgress(s1RedP1 + s1RedP2, s1Alpha);
    this.world.s1TrapRing.setProgress(easeOutQuart(clamp01((t - (b4.start + 1.85)) / 0.60)), s1Alpha);
    this.world.s1Green.setProgress(easeOutQuart(clamp01((t - (b5.start + 3.45)) / 1.00)), s1Alpha);
    this.world.s1Header.setReveal(smoothstep(b4.start + 0.15, b4.start + 0.45, t), s1Alpha);
    this.world.s1Inducement.setReveal(smoothstep(b5.start + 0.85, b5.start + 1.25, t), s1Alpha);

    // Scenario 2 Paths
    const s2RedP1 = easeOutQuart(clamp01((t - (b6.start + 0.55)) / 1.50)) * 0.72;
    const s2RedP2 = easeOutQuart(clamp01((t - (b7.start + 0.25)) / 0.75)) * 0.28;
    this.world.s2Red.setProgress(s2RedP1 + s2RedP2, s2Alpha);
    this.world.s2WhipRing.setProgress(easeOutQuart(clamp01((t - (b6.start + 2.75)) / 0.60)), s2Alpha);
    this.world.s2Green.setProgress(easeOutQuart(clamp01((t - (b7.start + 1.55)) / 1.40)), s2Alpha);
    this.world.s2RetestRing.setProgress(easeOutQuart(clamp01((t - (b7.start + 3.25)) / 0.60)), s2Alpha);
    this.world.s2Header.setReveal(smoothstep(b6.start + 0.15, b6.start + 0.45, t), s2Alpha);
    this.world.s2RetestTag.setReveal(smoothstep(b7.start + 2.15, b7.start + 2.55, t), s2Alpha);

    // Scenario 3 Paths
    this.world.s3Red.setProgress(easeOutQuart(clamp01((t - (b8.start + 0.65)) / 1.00)), s3Alpha);
    const s3GreenP1 = easeOutQuart(clamp01((t - (b9.start + 0.20)) / 0.95)) * 0.44;
    const s3GreenP2 = easeOutQuart(clamp01((t - (b9.start + 2.75)) / 1.20)) * 0.56;
    this.world.s3Green.setProgress(s3GreenP1 + s3GreenP2, s3Alpha);
    this.world.s3HlRing.setProgress(easeOutQuart(clamp01((t - (b9.start + 1.35)) / 0.60)), s3Alpha);
    this.world.s3Header.setReveal(smoothstep(b8.start + 0.15, b8.start + 0.45, t), s3Alpha);
    this.world.s3HlTag.setReveal(smoothstep(b9.start + 0.95, b9.start + 1.35, t), s3Alpha);

    // 4. Finale Takeaway Gameplan Card (placed cleanly in open upper-left chart quadrant)
    const cardRev = smoothstep(b10.start + 0.35, b10.start + 0.85, t);
    this.world.gameplanCard.visible = cardRev > 0.01;
    if (this.world.gameplanCard.visible) {
      this.world.gameplanCard.position.set(-0.74, 2.58, 0.18);
      this.world.gameplanCard.scale.setScalar(0.90 + 0.10 * easeOutQuart(cardRev));
      this.world.gameplanMat.opacity = cardRev;
    }

    // 5. Stickman Choreography (strictly valid StickmanRig poses & expressions!)
    let pose = "pointing";
    let expr = "smug";
    if (t < b2.start) {
      pose = "pointing";
      expr = "smug";
    } else if (t < b4.start) {
      pose = "panic";
      expr = "panicked";
    } else if (t < b5.start + 3.2) {
      pose = "crossed";
      expr = "angry";
    } else if (t < b6.start) {
      pose = "rocket";
      expr = "happy";
    } else if (t < b7.start + 1.4) {
      pose = "panic";
      expr = "angry";
    } else if (t < b8.start) {
      pose = "rocket";
      expr = "happy";
    } else if (t < b9.start + 2.4) {
      pose = "idle";
      expr = "deadpan";
    } else if (t < b10.start) {
      pose = "pointing";
      expr = "happy";
    } else {
      pose = t >= b11.start ? "pointing" : "crossed";
      expr = "shady";
    }
    this.trader.setExpression(expr);
    this.trader.applyPose(pose, t);
    // Keep trader comfortably clear right of pinned left Y-axis rail across all pans
    this.trader.root.position.x = this._camPos.x - 1.36;
    this.trader.root.rotation.y = 0.26;

    // 6. Fast Hand & Marker Rig (2x-2.5x speed + immediate zip exit!)
    this.lastHandState = this.hand.updateAtTime(t, this.strokes);

    // 7. Update WebGL Post-Processing (keep #FAFAF5 studio crisp — zero white bloom wash)
    this.post.setEffects({
      dofEnabled: camState.dof,
      dofFocus: camState.dofFocus,
      dofAperture: 0.00008,
      bloomStrength: 0.07,
      whipBlur: camState.whip,
      vignette: 0.04,
    });

    this.activeBadge = this.#resolveBadge(t);
  }
}
