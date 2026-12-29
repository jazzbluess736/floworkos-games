import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 14,
  id: "citizen",
  name: "Karakter Warga",
  category: "karakter",
  interaction: "character",
  defaultColor: "#f97316",
  defaultScale: 1,
  halfExtents: { x: 0.35, y: 0.92, z: 0.35 },
  mass: 75,
  maxSpeed: 8,
  tags: ["orang","warga","pengemudi"],
  description: "Karakter pejalan kaki yang dapat masuk/keluar kendaraan (F).",
  build3D({ obj, rig, bodyGroup, paintMat }) {
    const isRobot = obj.assetId === 'robot_unit';
    const skinMat = isRobot ? mat('#cbd5e1', 0.3, 0.7) : mat('#f1c29b', 0.7, 0.02);
    const legMat = isRobot ? mat('#334155', 0.4, 0.65) : mat('#1e3a8a', 0.85, 0.05);

    const torso = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.36), paintMat));
    torso.position.set(0, 1.12, 0);
    bodyGroup.add(torso);

    const head = shadow(new THREE.Mesh(new THREE.BoxGeometry(isRobot ? 0.44 : 0.36, 0.38, 0.36), skinMat));
    head.position.set(0, 1.7, 0);
    bodyGroup.add(head);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(isRobot ? 0.38 : 0.26, 0.12, 0.06),
      isRobot
        ? mat('#38bdf8', 0.15, 0.1, { emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 0.9 })
        : mat('#0f172a', 0.3, 0.1),
    );
    visor.position.set(0, 1.72, -0.19);
    bodyGroup.add(visor);

    // Legs
    for (const s of [-0.16, 0.16]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(s, 0.76, 0);
      const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.76, 0.22), legMat));
      leg.position.y = -0.38;
      legPivot.add(leg);
      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    }
    // Arms
    for (const s of [-0.42, 0.42]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(s, 1.4, 0);
      const arm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), paintMat));
      arm.position.y = -0.31;
      armPivot.add(arm);
      bodyGroup.add(armPivot);
      rig.limbs.push(armPivot);
    }
  },
};

export default objectPlugin;
