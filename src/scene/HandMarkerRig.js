import * as THREE from "three";
import { WB, addInkOutline } from "./palette.js";

export function easeOutQuart(x) {
  const clamped = Math.max(0, Math.min(1, x));
  const inv = 1 - clamped;
  return 1 - inv * inv * inv * inv;
}

/**
 * Compulsory Fast 3D Hand & Dry-Erase Marker Rig.
 * Proportioned studio hand gripping a sleek felt-tip marker; draws at 2x-2.5x speed with
 * easeOutQuart acceleration and immediately zips away off-screen so labels stay unobstructed.
 */
export class HandMarkerRig {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = "FastHandMarkerRig";

    // Marker pivot is strictly at exact felt nib tip (0, 0, 0)
    this.markerGroup = new THREE.Group();
    this.markerGroup.rotation.set(0.28, 0.0, -0.56);
    this.root.add(this.markerGroup);

    // 1. Sleek Felt Nib Tip + White Ferrule + Clean Matte Barrel
    this.tipMat = new THREE.MeshStandardMaterial({
      color: WB.red,
      roughness: 0.42,
    });
    const tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.19, 16), this.tipMat);
    tipMesh.position.y = 0.095;
    tipMesh.rotation.x = Math.PI;
    tipMesh.castShadow = true;
    addInkOutline(tipMesh, 1.14);
    this.markerGroup.add(tipMesh);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.045, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    collar.position.y = 0.27;
    collar.castShadow = true;
    addInkOutline(collar, 1.08);
    this.markerGroup.add(collar);

    const colorRing = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.080, 0.08, 16), this.tipMat);
    colorRing.position.y = 0.39;
    addInkOutline(colorRing, 1.07);
    this.markerGroup.add(colorRing);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.084, 1.25, 18),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 })
    );
    barrel.position.y = 1.05;
    barrel.castShadow = true;
    addInkOutline(barrel, 1.06);
    this.markerGroup.add(barrel);

    const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.22, 18), this.tipMat);
    endCap.position.y = 1.76;
    endCap.castShadow = true;
    addInkOutline(endCap, 1.06);
    this.markerGroup.add(endCap);

    // 2. Crisp Anatomical Stylized Artist Hand gripping cleanly around y = 0.65..0.95
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf6cfb2,
      roughness: 0.62,
      metalness: 0.0,
    });
    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.72,
    });

    const handCluster = new THREE.Group();
    handCluster.position.set(0.14, 0.72, 0.06);
    this.markerGroup.add(handCluster);

    // Sleek flattened oval palm (not bulbous)
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), skinMat);
    palm.scale.set(0.95, 1.28, 0.56);
    palm.position.set(0.08, 0.14, 0.04);
    palm.castShadow = true;
    addInkOutline(palm, 1.07);
    handCluster.add(palm);

    // Thumb gently pinching front-left of marker
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.22, 6, 12), skinMat);
    thumb.position.set(-0.14, -0.06, 0.08);
    thumb.rotation.set(0.25, 0.0, 0.88);
    thumb.castShadow = true;
    addInkOutline(thumb, 1.09);
    handCluster.add(thumb);

    // Index finger angled smoothly down along marker grip
    const indexF = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.30, 6, 12), skinMat);
    indexF.position.set(-0.08, -0.15, 0.12);
    indexF.rotation.set(0.32, 0.12, 0.45);
    indexF.castShadow = true;
    addInkOutline(indexF, 1.09);
    handCluster.add(indexF);

    // Wrapped middle & ring fingers tucked naturally across barrel side
    for (const [fy, fz, fs] of [
      [-0.02, 0.14, 0.94],
      [0.10, 0.13, 0.88],
      [0.21, 0.11, 0.80],
    ]) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.20, 6, 12), skinMat);
      f.scale.setScalar(fs);
      f.position.set(-0.01, fy, fz);
      f.rotation.set(0.35, 0.0, 1.15);
      f.castShadow = true;
      addInkOutline(f, 1.09);
      handCluster.add(f);
    }

    // Tapered forearm & clean fitted charcoal sleeve cuff
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 8, 14), skinMat);
    forearm.position.set(0.18, 0.50, 0.02);
    forearm.rotation.set(0.08, 0, -0.22);
    addInkOutline(forearm, 1.06);
    handCluster.add(forearm);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.65, 18), cuffMat);
    sleeve.position.set(0.27, 0.90, 0.0);
    sleeve.rotation.set(0.08, 0, -0.22);
    addInkOutline(sleeve, 1.06);
    handCluster.add(sleeve);

    // Park completely outside right-bottom edge of visible canvas
    this.parkPos = new THREE.Vector3(6.8, -5.8, 2.2);
    this.root.position.copy(this.parkPos);
    this.root.visible = false;
  }

  setMarkerColor(hexColor) {
    this.tipMat.color.setHex(hexColor);
  }

  /**
   * Evaluate crisp 2x-2.5x stroke position with easeOutQuart entry/draw & rapid zip exit.
   */
  updateAtTime(t, strokes) {
    const EXIT_DUR = 0.18;
    const ENTER_DUR = 0.14;

    let chosen = null;
    for (const s of strokes) {
      if (t >= s.start - ENTER_DUR && t <= s.end + EXIT_DUR) {
        chosen = s;
        break;
      }
    }

    if (!chosen) {
      this.root.visible = false;
      this.root.position.copy(this.parkPos);
      return { drawing: false, strokeId: null };
    }

    this.root.visible = true;
    this.setMarkerColor(chosen.color);

    if (t < chosen.start) {
      const u = easeOutQuart((t - (chosen.start - ENTER_DUR)) / ENTER_DUR);
      const p0 = chosen.samplePoint(0);
      this.root.position.set(
        THREE.MathUtils.lerp(this.parkPos.x, p0.x, u),
        THREE.MathUtils.lerp(this.parkPos.y, p0.y, u),
        THREE.MathUtils.lerp(this.parkPos.z, p0.z + 0.18, u)
      );
      this.markerGroup.rotation.z = THREE.MathUtils.lerp(-0.88, -0.56, u);
      return { drawing: false, strokeId: chosen.id };
    }

    if (t <= chosen.end) {
      const rawU = (t - chosen.start) / Math.max(0.05, chosen.end - chosen.start);
      const u = chosen.easing ? chosen.easing(rawU) : easeOutQuart(rawU);
      const pt = chosen.samplePoint(u);
      const nextPt = chosen.samplePoint(Math.min(1, u + 0.03));
      const dx = nextPt.x - pt.x;
      this.root.position.set(pt.x, pt.y, pt.z);
      this.markerGroup.rotation.set(0.28, 0.0, THREE.MathUtils.clamp(-0.54 + dx * 0.22, -0.76, -0.34));
      return { drawing: true, strokeId: chosen.id };
    }

    const exitU = easeOutQuart((t - chosen.end) / EXIT_DUR);
    const pEnd = chosen.samplePoint(1);
    this.root.position.set(
      THREE.MathUtils.lerp(pEnd.x, this.parkPos.x, exitU),
      THREE.MathUtils.lerp(pEnd.y, this.parkPos.y, exitU),
      THREE.MathUtils.lerp(pEnd.z, this.parkPos.z, exitU)
    );
    this.markerGroup.rotation.z = THREE.MathUtils.lerp(-0.56, -0.96, exitU);
    return { drawing: false, strokeId: null };
  }
}
