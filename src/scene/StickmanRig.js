import * as THREE from "three";
import { COLORS, addInkOutline } from "./palette.js";

const EXPRESSION_CACHE = new Map();

function buildExpressionTexture(expr, hairColor = "#3d2817", badge = "") {
  const key = `${expr}|${hairColor}|${badge}`;
  if (EXPRESSION_CACHE.has(key)) return EXPRESSION_CACHE.get(key);

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  // Pure white head base
  ctx.fillStyle = "#f7f7f7";
  ctx.fillRect(0, 0, 512, 256);

  // Hair cap along top/back (u=0.5 is front face center in SphereGeometry)
  if (hairColor !== "none") {
    ctx.fillStyle = hairColor;
    ctx.fillRect(0, 0, 512, 58);
    // Sideburns / swept bangs around front face
    ctx.beginPath();
    ctx.ellipse(210, 56, 56, 22, -0.18, 0, Math.PI * 2);
    ctx.ellipse(302, 56, 48, 18, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front face features centered at u=0.5 (x=256), v=0.5 (y=132)
  const cx = 256;
  const cy = 132;
  ctx.fillStyle = "#161416";
  ctx.strokeStyle = "#161416";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (expr === "deadpan") {
    // Half-lidded unbothered eyes
    for (const dx of [-24, 24]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 4, 11, 0, Math.PI);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx + dx - 14, cy + 2);
      ctx.lineTo(cx + dx + 14, cy + 2);
      ctx.stroke();
    }
    // Asymmetric eyebrows
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy - 18);
    ctx.lineTo(cx - 12, cy - 22);
    ctx.moveTo(cx + 12, cy - 19);
    ctx.lineTo(cx + 38, cy - 16);
    ctx.stroke();
    // Small oval/dash mouth
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 36, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === "smug") {
    for (const dx of [-24, 24]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 4, 11, 0, Math.PI);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx + dx - 14, cy + 2);
      ctx.lineTo(cx + dx + 14, cy + 2);
      ctx.stroke();
    }
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 36, cy - 17);
    ctx.lineTo(cx - 12, cy - 22);
    ctx.moveTo(cx + 12, cy - 22);
    ctx.lineTo(cx + 38, cy - 15);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx + 2, cy + 28, 16, 0.15, Math.PI * 0.72);
    ctx.stroke();
  } else if (expr === "happy") {
    ctx.lineWidth = 7;
    for (const dx of [-24, 24]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 6, 13, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy + 26, 18, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (expr === "angry") {
    for (const dx of [-24, 24]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + 2, 11, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 40, cy - 24);
    ctx.lineTo(cx - 10, cy - 11);
    ctx.moveTo(cx + 40, cy - 24);
    ctx.lineTo(cx + 10, cy - 11);
    ctx.stroke();
    // Clenched teeth grid
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#161416";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(cx - 24, cy + 24, 48, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 35);
    ctx.lineTo(cx + 24, cy + 35);
    ctx.moveTo(cx - 8, cy + 24);
    ctx.lineTo(cx - 8, cy + 46);
    ctx.moveTo(cx + 8, cy + 24);
    ctx.lineTo(cx + 8, cy + 46);
    ctx.stroke();
  } else if (expr === "panicked") {
    ctx.lineWidth = 7;
    // > < eyes
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy - 10);
    ctx.lineTo(cx - 14, cy);
    ctx.lineTo(cx - 38, cy + 10);
    ctx.moveTo(cx + 38, cy - 10);
    ctx.lineTo(cx + 14, cy);
    ctx.lineTo(cx + 38, cy + 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 34, 16, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#161416";
    ctx.fill();
  } else if (expr === "shady") {
    // Dark rounded sunglasses
    ctx.fillStyle = "#161416";
    ctx.beginPath();
    ctx.roundRect(cx - 48, cy - 14, 42, 30, 10);
    ctx.roundRect(cx + 6, cy - 14, 42, 30, 10);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy - 6);
    ctx.lineTo(cx + 56, cy - 6);
    ctx.stroke();
    // Glint on lenses
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(cx - 40, cy - 8, 12, 6);
    ctx.fillRect(cx + 14, cy - 8, 12, 6);
    // Raised brow + smirk
    ctx.strokeStyle = "#161416";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 36, cy - 26);
    ctx.lineTo(cx - 12, cy - 30);
    ctx.moveTo(cx + 12, cy - 24);
    ctx.lineTo(cx + 38, cy - 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 4, cy + 28, 15, 0.2, Math.PI * 0.72);
    ctx.stroke();
  } else if (expr === "ko") {
    ctx.lineWidth = 7;
    for (const dx of [-24, 24]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 10, cy - 10);
      ctx.lineTo(cx + dx + 10, cy + 10);
      ctx.moveTo(cx + dx + 10, cy - 10);
      ctx.lineTo(cx + dx - 10, cy + 10);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 34);
    ctx.quadraticCurveTo(cx - 6, cy + 24, cx, cy + 34);
    ctx.quadraticCurveTo(cx + 6, cy + 44, cx + 18, cy + 34);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  EXPRESSION_CACHE.set(key, tex);
  return tex;
}

function buildTorsoTexture(baseHex, accentHex, badgeText = "") {
  const key = `${baseHex}|${accentHex}|${badgeText}`;
  if (EXPRESSION_CACHE.has(key)) return EXPRESSION_CACHE.get(key);

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Vertical jacket zipper / collar stripes centered at u=0.5 (x=128)
  ctx.strokeStyle = "#161416";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 42);
  ctx.lineTo(128, 232);
  ctx.stroke();

  if (accentHex) {
    ctx.fillStyle = accentHex;
    ctx.fillRect(102, 56, 52, 170);
    ctx.strokeRect(102, 56, 52, 170);
  }

  if (badgeText) {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#161416";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(86, 98, 84, 46, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#161416";
    ctx.font = "900 26px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText, 128, 122);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  EXPRESSION_CACHE.set(key, tex);
  return tex;
}

const SHARED_LIMB_SEG_GEO = new THREE.CylinderGeometry(0.036, 0.036, 1, 8);
const SHARED_LIMB_JOINT_GEO = new THREE.SphereGeometry(0.036, 8, 8);
const SHARED_FOOT_GEO = new THREE.CapsuleGeometry(0.036, 0.11, 4, 8);
const SHARED_LIMB_MAT = new THREE.MeshBasicMaterial({ color: COLORS.ink });

const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/**
 * Reusable smooth Bezier noodle limb without per-frame allocations.
 */
class NoodleLimb {
  constructor(hasFoot = false) {
    this.group = new THREE.Group();
    this.segments = [];
    this.joints = [];
    this.segCount = 7;

    for (let i = 0; i < this.segCount; i++) {
      const seg = new THREE.Mesh(SHARED_LIMB_SEG_GEO, SHARED_LIMB_MAT);
      seg.castShadow = true;
      this.group.add(seg);
      this.segments.push(seg);

      if (i < this.segCount - 1) {
        const j = new THREE.Mesh(SHARED_LIMB_JOINT_GEO, SHARED_LIMB_MAT);
        this.group.add(j);
        this.joints.push(j);
      }
    }

    this.endCap = new THREE.Mesh(
      hasFoot ? SHARED_FOOT_GEO : new THREE.SphereGeometry(0.052, 10, 10),
      SHARED_LIMB_MAT
    );
    if (hasFoot) {
      this.endCap.rotation.z = Math.PI / 2;
      this.endCap.rotation.y = Math.PI / 2;
    }
    this.group.add(this.endCap);
    this.hasFoot = hasFoot;
    this.curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3()
    );
  }

  setCurve(start, ctrl, end, footYaw = 0) {
    this.curve.v0.copy(start);
    this.curve.v1.copy(ctrl);
    this.curve.v2.copy(end);

    for (let i = 0; i < this.segCount; i++) {
      const t0 = i / this.segCount;
      const t1 = (i + 1) / this.segCount;
      this.curve.getPoint(t0, _p0);
      this.curve.getPoint(t1, _p1);
      _dir.subVectors(_p1, _p0);
      const len = Math.max(0.001, _dir.length());
      _mid.addVectors(_p0, _p1).multiplyScalar(0.5);

      const seg = this.segments[i];
      seg.position.copy(_mid);
      seg.scale.set(1, len, 1);
      seg.quaternion.setFromUnitVectors(_up, _dir.normalize());

      if (i < this.segCount - 1) {
        this.joints[i].position.copy(_p1);
      }
    }

    this.endCap.position.copy(end);
    if (this.hasFoot) {
      this.endCap.position.z += 0.04;
      this.endCap.rotation.set(0, footYaw, Math.PI / 2);
      this.endCap.rotateX(Math.PI / 2);
    }
  }
}

/**
 * 2D-in-3D Comic Stickman matching the Style Bible.
 */
export class StickmanRig {
  constructor({
    name = "stickman",
    coatHex = "#18d983",
    accentHex = "#0f8c54",
    hairColor = "#3d2817",
    badge = "",
    headgear = "none", // none | headband | hardhat | bearears | cap | bowler
    scale = 1.0,
  } = {}) {
    this.root = new THREE.Group();
    this.root.name = name;
    this.root.scale.setScalar(scale);

    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.hairColor = hairColor;
    this.currentExpr = "deadpan";

    // Pill/capsule torso
    const torsoTex = buildTorsoTexture(coatHex, accentHex, badge);
    this.torsoMat = new THREE.MeshStandardMaterial({
      map: torsoTex,
      roughness: 0.42,
      metalness: 0.05,
    });
    const torsoGeo = new THREE.CapsuleGeometry(0.24, 0.34, 10, 20);
    // Rotate sphere UV so front aligns with +Z
    this.torso = new THREE.Mesh(torsoGeo, this.torsoMat);
    this.torso.rotation.y = -Math.PI / 2;
    this.torso.position.y = 0.88;
    this.torso.castShadow = true;
    this.torso.receiveShadow = true;
    addInkOutline(this.torso, 1.09);
    this.bodyPivot.add(this.torso);

    // Oversized white sphere head
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.56, 0);
    this.bodyPivot.add(this.headGroup);

    const headGeo = new THREE.SphereGeometry(0.42, 28, 22);
    this.headMat = new THREE.MeshStandardMaterial({
      map: buildExpressionTexture("deadpan", hairColor, badge),
      roughness: 0.68,
      metalness: 0.0,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0,
    });
    this.headMesh = new THREE.Mesh(headGeo, this.headMat);
    this.headMesh.rotation.y = -Math.PI / 2;
    this.headMesh.scale.set(0.95, 0.94, 1.04);
    this.headMesh.castShadow = true;
    addInkOutline(this.headMesh, 1.085);
    this.headGroup.add(this.headMesh);

    this.hatGroup = new THREE.Group();
    this.headGroup.add(this.hatGroup);
    this.#buildHeadgear(headgear);

    // Noodle limbs (2 arms, 2 legs)
    this.armL = new NoodleLimb(false);
    this.armR = new NoodleLimb(false);
    this.legL = new NoodleLimb(true);
    this.legR = new NoodleLimb(true);
    this.bodyPivot.add(
      this.armL.group,
      this.armR.group,
      this.legL.group,
      this.legR.group
    );

    // Optional handheld prop anchor (right hand)
    this.propGroup = new THREE.Group();
    this.bodyPivot.add(this.propGroup);

    this.applyPose("idle", 0);
  }

  #buildHeadgear(type) {
    if (type === "headband") {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.415, 0.42, 0.11, 24),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
      );
      band.position.y = 0.17;
      band.rotation.x = -0.14;
      addInkOutline(band, 1.06);
      this.hatGroup.add(band);
    } else if (type === "hardhat") {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: 0xffc425, roughness: 0.3 })
      );
      dome.position.y = 0.08;
      addInkOutline(dome, 1.06);
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.04, 24),
        new THREE.MeshStandardMaterial({ color: 0xffc425, roughness: 0.3 })
      );
      brim.position.set(0, 0.1, 0.06);
      addInkOutline(brim, 1.06);
      this.hatGroup.add(dome, brim);
    } else if (type === "bearears") {
      const earMat = new THREE.MeshStandardMaterial({ color: 0xc92a42, roughness: 0.45 });
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), earMat);
        ear.position.set(sx * 0.31, 0.34, 0);
        ear.scale.set(1, 1, 0.65);
        addInkOutline(ear, 1.12);
        this.hatGroup.add(ear);
      }
    } else if (type === "cap") {
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x224999, roughness: 0.4 });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.42, 0.22, 22), blueMat);
      crown.position.y = 0.28;
      addInkOutline(crown, 1.07);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.045, 0.28), new THREE.MeshBasicMaterial({ color: 0x161416 }));
      visor.position.set(0, 0.19, 0.34);
      visor.rotation.x = 0.18;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), new THREE.MeshStandardMaterial({ color: 0xffcf40, emissive: 0xffcf40, emissiveIntensity: 0.4 }));
      star.position.set(0, 0.3, 0.41);
      star.scale.set(1, 1, 0.3);
      this.hatGroup.add(crown, visor, star);
    } else if (type === "bowler") {
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x24262e, roughness: 0.4 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), darkMat);
      dome.position.y = 0.24;
      addInkOutline(dome, 1.08);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.04, 24), darkMat);
      brim.position.y = 0.24;
      addInkOutline(brim, 1.06);
      this.hatGroup.add(dome, brim);
    }
  }

  setExpression(expr) {
    if (this.currentExpr === expr) return;
    this.currentExpr = expr;
    this.headMat.map = buildExpressionTexture(expr, this.hairColor);
    this.headMat.needsUpdate = true;
  }

  /**
   * Apply deterministic stickman pose at normalized phase p.
   */
  applyPose(pose, phase = 0, hatPop = 0) {
    this.bodyPivot.position.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
    this.bodyPivot.scale.set(1, 1, 1);
    this.headGroup.position.set(0, 1.56, 0);
    this.headGroup.rotation.set(0, 0, 0);
    this.hatGroup.position.set(0, hatPop * 0.25, 0);
    this.hatGroup.rotation.set(-hatPop * 0.4, 0, hatPop * 0.3);

    const sL = new THREE.Vector3(-0.22, 1.08, 0);
    const sR = new THREE.Vector3(0.22, 1.08, 0);
    const hL = new THREE.Vector3(-0.12, 0.58, 0);
    const hR = new THREE.Vector3(0.12, 0.58, 0);

    if (pose === "coiled") {
      // Crouched in starting blocks ready to explode upward
      const pulse = Math.sin(phase * Math.PI * 4) * 0.025;
      this.bodyPivot.position.set(0, -0.18 + pulse, 0);
      this.torso.rotation.x = 0.55;
      this.headGroup.position.set(0, 1.38 + pulse, 0.28);
      this.headGroup.rotation.x = -0.15;
      this.armL.setCurve(
        new THREE.Vector3(-0.22, 1.0, 0.14),
        new THREE.Vector3(-0.32, 0.56, 0.42),
        new THREE.Vector3(-0.22, 0.22, 0.46)
      );
      this.armR.setCurve(
        new THREE.Vector3(0.22, 1.0, 0.14),
        new THREE.Vector3(0.32, 0.56, 0.42),
        new THREE.Vector3(0.22, 0.22, 0.46)
      );
      this.legL.setCurve(
        new THREE.Vector3(-0.12, 0.55, -0.05),
        new THREE.Vector3(-0.16, 0.36, 0.26),
        new THREE.Vector3(-0.14, 0.22, 0.08)
      );
      this.legR.setCurve(
        new THREE.Vector3(0.12, 0.55, -0.05),
        new THREE.Vector3(0.16, 0.32, -0.28),
        new THREE.Vector3(0.14, 0.22, -0.44)
      );
    } else if (pose === "sprint" || pose === "chasing") {
      const cyc = phase * Math.PI * 2;
      const swing = Math.sin(cyc);
      const bounce = Math.abs(Math.cos(cyc)) * 0.08;
      this.bodyPivot.position.y = bounce;
      this.bodyPivot.scale.set(1 - bounce * 0.4, 1 + bounce * 0.6, 1);
      this.torso.rotation.set(0.18, -Math.PI / 2, 0);
      this.headGroup.position.set(0, 1.54, 0.08);

      if (pose === "chasing") {
        // Waving arms frantically overhead
        this.armL.setCurve(sL, new THREE.Vector3(-0.46, 1.38 + swing * 0.14, 0.12), new THREE.Vector3(-0.34, 1.66 + swing * 0.18, 0.22));
        this.armR.setCurve(sR, new THREE.Vector3(0.46, 1.38 - swing * 0.14, 0.12), new THREE.Vector3(0.34, 1.66 - swing * 0.18, 0.22));
      } else {
        this.armL.setCurve(sL, new THREE.Vector3(-0.34, 0.86, -swing * 0.34), new THREE.Vector3(-0.28, 0.72, -swing * 0.42 + 0.14));
        this.armR.setCurve(sR, new THREE.Vector3(0.34, 0.86, swing * 0.34), new THREE.Vector3(0.28, 0.72, swing * 0.42 + 0.14));
      }
      this.legL.setCurve(hL, new THREE.Vector3(-0.14, 0.32, swing * 0.36 + 0.1), new THREE.Vector3(-0.14, 0.04 + Math.max(0, swing) * 0.14, swing * 0.42));
      this.legR.setCurve(hR, new THREE.Vector3(0.14, 0.32, -swing * 0.36 + 0.1), new THREE.Vector3(0.14, 0.04 + Math.max(0, -swing) * 0.14, -swing * 0.42));
    } else if (pose === "tumble") {
      const spin = phase * Math.PI * 4;
      this.bodyPivot.rotation.set(spin * 0.5, 0, Math.sin(spin) * 0.45);
      this.armL.setCurve(sL, new THREE.Vector3(-0.48, 1.32, 0.22), new THREE.Vector3(-0.56, 1.58, -0.1));
      this.armR.setCurve(sR, new THREE.Vector3(0.48, 1.32, -0.22), new THREE.Vector3(0.56, 1.58, 0.1));
      this.legL.setCurve(hL, new THREE.Vector3(-0.28, 0.34, 0.25), new THREE.Vector3(-0.36, 0.14, -0.2));
      this.legR.setCurve(hR, new THREE.Vector3(0.28, 0.34, -0.25), new THREE.Vector3(0.36, 0.14, 0.2));
    } else if (pose === "panic") {
      const jitter = Math.sin(phase * Math.PI * 12) * 0.03;
      this.bodyPivot.position.x = jitter;
      this.armL.setCurve(sL, new THREE.Vector3(-0.48, 1.36, 0.18), new THREE.Vector3(-0.38, 1.62, 0.18));
      this.armR.setCurve(sR, new THREE.Vector3(0.48, 1.36, 0.18), new THREE.Vector3(0.38, 1.62, 0.18));
      this.legL.setCurve(hL, new THREE.Vector3(-0.22, 0.3, 0.12), new THREE.Vector3(-0.18, 0.02, 0.05));
      this.legR.setCurve(hR, new THREE.Vector3(0.22, 0.3, 0.12), new THREE.Vector3(0.18, 0.02, 0.05));
    } else if (pose === "crossed") {
      this.torso.rotation.set(0, -Math.PI / 2, 0);
      this.armL.setCurve(sL, new THREE.Vector3(-0.34, 0.92, 0.26), new THREE.Vector3(0.14, 0.92, 0.28));
      this.armR.setCurve(sR, new THREE.Vector3(0.34, 0.88, 0.29), new THREE.Vector3(-0.14, 0.96, 0.3));
      this.legL.setCurve(hL, new THREE.Vector3(-0.14, 0.3, 0.04), new THREE.Vector3(-0.14, 0.02, 0));
      this.legR.setCurve(hR, new THREE.Vector3(0.18, 0.32, 0.12), new THREE.Vector3(0.16, 0.02, 0.18));
    } else if (pose === "rocket") {
      this.bodyPivot.scale.set(0.88, 1.16, 0.92);
      this.headGroup.position.set(0, 1.6, 0);
      this.armL.setCurve(sL, new THREE.Vector3(-0.28, 1.48, 0.08), new THREE.Vector3(-0.16, 1.98, 0.08));
      this.armR.setCurve(sR, new THREE.Vector3(0.28, 1.48, 0.08), new THREE.Vector3(0.16, 1.98, 0.08));
      this.legL.setCurve(hL, new THREE.Vector3(-0.14, 0.3, -0.05), new THREE.Vector3(-0.12, -0.04, -0.06));
      this.legR.setCurve(hR, new THREE.Vector3(0.14, 0.3, -0.05), new THREE.Vector3(0.12, -0.04, -0.06));
    } else if (pose === "chillSit") {
      this.bodyPivot.position.y = -0.35;
      const sway = Math.sin(phase * Math.PI * 2) * 0.05;
      this.armL.setCurve(sL, new THREE.Vector3(-0.34, 0.82, 0.08), new THREE.Vector3(-0.26, 0.62, 0.18));
      this.armR.setCurve(sR, new THREE.Vector3(0.38, 1.12, 0.24), new THREE.Vector3(0.22, 1.38 + sway, 0.28));
      this.legL.setCurve(hL, new THREE.Vector3(-0.14, 0.5, 0.38), new THREE.Vector3(-0.14, 0.08, 0.42 + sway));
      this.legR.setCurve(hR, new THREE.Vector3(0.14, 0.5, 0.38), new THREE.Vector3(0.14, 0.08, 0.42 - sway));
    } else if (pose === "pointing") {
      this.torso.rotation.set(0, -Math.PI / 2, 0);
      this.armL.setCurve(sL, new THREE.Vector3(-0.34, 0.86, 0.08), new THREE.Vector3(-0.24, 0.68, 0.12));
      this.armR.setCurve(sR, new THREE.Vector3(0.38, 1.32, 0.14), new THREE.Vector3(0.48, 1.66, 0.2));
      this.legL.setCurve(hL, new THREE.Vector3(-0.14, 0.3, 0), new THREE.Vector3(-0.14, 0.02, 0));
      this.legR.setCurve(hR, new THREE.Vector3(0.14, 0.3, 0), new THREE.Vector3(0.14, 0.02, 0));
    } else {
      // idle / clipboard
      this.torso.rotation.set(0, -Math.PI / 2, 0);
      const bob = Math.sin(phase * Math.PI * 2) * 0.015;
      this.headGroup.position.y = 1.56 + bob;
      if (pose === "clipboard") {
        this.armL.setCurve(sL, new THREE.Vector3(-0.32, 0.86, 0.28), new THREE.Vector3(-0.18, 0.82, 0.38));
        this.armR.setCurve(sR, new THREE.Vector3(0.32, 0.86, 0.28), new THREE.Vector3(0.18, 0.82, 0.38));
      } else {
        this.armL.setCurve(sL, new THREE.Vector3(-0.34, 0.85, 0.04), new THREE.Vector3(-0.28, 0.62, 0.06));
        this.armR.setCurve(sR, new THREE.Vector3(0.34, 0.85, 0.04), new THREE.Vector3(0.28, 0.62, 0.06));
      }
      this.legL.setCurve(hL, new THREE.Vector3(-0.14, 0.3, 0.02), new THREE.Vector3(-0.14, 0.02, 0));
      this.legR.setCurve(hR, new THREE.Vector3(0.14, 0.3, 0.02), new THREE.Vector3(0.14, 0.02, 0));
    }
  }
}
