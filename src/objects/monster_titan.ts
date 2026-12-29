import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 53,
  id: 'monster_titan',
  name: 'Monster Raksasa',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#7f1d1d',
  defaultScale: 1.15,
  halfExtents: { x: 1.35, y: 2.35, z: 1.35 },
  mass: 480,
  maxSpeed: 13,
  tags: ['monster', 'raksasa', 'boss', 'tanduk', 'api', 'lava', 'tempur'],
  description: 'Sosok monster raksasa bertanduk dengan mata menyala, cakar berat, duri punggung, dan Semburan Lava (E).',
  build3D({ rig, bodyGroup, paintMat }) {
    const obsidianMat = mat('#111827', 0.45, 0.38);
    const hornMat = mat('#e7e5e4', 0.38, 0.12);
    const glowEyeMat = mat('#facc15', 0.18, 0.05, {
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 2.2,
    });
    const magmaMat = mat('#f97316', 0.25, 0.08, {
      emissive: new THREE.Color('#ea580c'),
      emissiveIntensity: 1.7,
    });
    const fangMat = mat('#f8fafc', 0.28, 0.05);

    // Heavy stomping legs (pivoted at hip y = 1.65 so clawed feet rest cleanly at y = 0)
    [-0.58, 0.58].forEach((xOff) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(xOff, 1.65, 0);

      const thigh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.0, 0.8), paintMat));
      thigh.position.set(0, -0.46, 0);
      legPivot.add(thigh);

      const shin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.74), obsidianMat));
      shin.position.set(0, -1.24, 0.04);
      legPivot.add(shin);

      const foot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.32, 1.15), obsidianMat));
      foot.position.set(0, -1.49, -0.18);
      legPivot.add(foot);

      // Front foot claws
      for (const cx of [-0.26, 0, 0.26]) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), hornMat);
        claw.rotation.x = -Math.PI / 2;
        claw.position.set(cx, -1.55, -0.82);
        legPivot.add(claw);
      }

      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    });

    // Hulking waist / pelvis
    const waist = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.7, 1.15), obsidianMat));
    waist.position.set(0, 1.85, 0);
    bodyGroup.add(waist);

    // Massive broad chest
    const chest = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 1.48), paintMat));
    chest.position.set(0, 2.86, -0.06);
    bodyGroup.add(chest);

    // Glowing magma core on the monster chest
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), magmaMat);
    core.scale.set(1.15, 0.9, 0.45);
    core.position.set(0, 2.88, -0.78);
    bodyGroup.add(core);

    // Armored shoulder plates + sharp spikes
    for (const s of [-1, 1]) {
      const shoulder = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 1.18), obsidianMat));
      shoulder.position.set(s * 1.45, 3.45, 0);
      shoulder.rotation.z = s * -0.18;
      bodyGroup.add(shoulder);

      const sSpike = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.78, 7), hornMat));
      sSpike.position.set(s * 1.68, 3.98, 0);
      sSpike.rotation.z = s * -0.45;
      bodyGroup.add(sSpike);
    }

    // Back spine spikes
    [3.4, 2.9, 2.4, 1.95].forEach((sy, idx) => {
      const sp = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.18 - idx * 0.02, 0.75 - idx * 0.08, 6), magmaMat));
      sp.rotation.x = Math.PI * 0.36;
      sp.position.set(0, sy, 0.92 + idx * 0.04);
      bodyGroup.add(sp);
    });

    // Thick spiked tail extending backward (+Z)
    const tail1 = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 1.25), paintMat));
    tail1.position.set(0, 1.72, 1.05);
    tail1.rotation.x = -0.22;
    bodyGroup.add(tail1);

    const tail2 = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 7), obsidianMat));
    tail2.rotation.x = Math.PI * 0.44;
    tail2.position.set(0, 1.56, 2.15);
    bodyGroup.add(tail2);

    // Towering horned monster head facing -Z
    const head = new THREE.Group();
    head.position.set(0, 3.98, -0.34);

    const skull = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.08, 1.28), paintMat));
    head.add(skull);

    const brow = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.28, 0.56), obsidianMat));
    brow.position.set(0, 0.28, -0.5);
    head.add(brow);

    // Glowing fierce eyes
    for (const ex of [-0.36, 0.36]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.17, 0.12), glowEyeMat);
      eye.position.set(ex, 0.08, -0.66);
      eye.rotation.z = ex < 0 ? -0.22 : 0.22;
      head.add(eye);
    }

    // Open roaring lower jaw + glowing throat + white fangs
    const mouthGlow = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.22), magmaMat);
    mouthGlow.position.set(0, -0.26, -0.56);
    head.add(mouthGlow);

    const jaw = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.3, 0.96), obsidianMat));
    jaw.position.set(0, -0.52, -0.24);
    head.add(jaw);

    for (const fx of [-0.38, -0.14, 0.14, 0.38]) {
      const upFang = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.2, 6), fangMat);
      upFang.rotation.x = Math.PI;
      upFang.position.set(fx, -0.17, -0.64);
      head.add(upFang);
    }
    for (const fx of [-0.34, 0.34]) {
      const loFang = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 6), fangMat);
      loFang.position.set(fx, -0.34, -0.68);
      head.add(loFang);
    }

    // Swept giant curved horns
    for (const s of [-1, 1]) {
      const hornBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.62, 8), hornMat));
      hornBase.position.set(s * 0.68, 0.56, 0.06);
      hornBase.rotation.z = s * -0.58;
      hornBase.rotation.x = 0.28;
      head.add(hornBase);

      const hornTip = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 8), hornMat));
      hornTip.position.set(s * 1.04, 1.02, -0.02);
      hornTip.rotation.z = s * -0.22;
      hornTip.rotation.x = -0.35;
      head.add(hornTip);
    }

    bodyGroup.add(head);

    // Massive muscular arms swinging at shoulder pivots
    [-1.62, 1.62].forEach((ax) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(ax, 3.22, 0);

      const upper = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.22, 0.78), paintMat));
      upper.position.set(0, -0.58, 0);
      armPivot.add(upper);

      const forearm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.94), obsidianMat));
      forearm.position.set(0, -1.62, -0.14);
      armPivot.add(forearm);

      const fistBand = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.16, 1.0), magmaMat);
      fistBand.position.set(0, -1.28, -0.14);
      armPivot.add(fistBand);

      // Claws on fist
      for (const cz of [-0.28, 0, 0.28]) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 6), hornMat);
        claw.rotation.x = Math.PI;
        claw.position.set(0, -2.32, -0.22 + cz);
        armPivot.add(claw);
      }

      bodyGroup.add(armPivot);
      rig.limbs.push(armPivot);
    });
  },
};

export default objectPlugin;
