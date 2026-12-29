import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 29,
  id: "street_lamp",
  name: "Lampu Jalan",
  category: "dekorasi",
  interaction: "static",
  defaultColor: "#475569",
  defaultScale: 1,
  halfExtents: { x: 0.35, y: 3, z: 0.35 },
  mass: 300,
  maxSpeed: 0,
  tags: ["lampu","malam","jalan"],
  description: "Tiang lampu jalan yang menyala saat sore/malam.",
  build3D({ rig, bodyGroup, paintMat }) {
    const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.8, 10), paintMat));
    pole.position.y = 2.9;
    bodyGroup.add(pole);
    const arm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.4), paintMat));
    arm.position.set(0, 5.75, 0.6);
    bodyGroup.add(arm);
    const bulbMat = mat('#fef08a', 0.2, 0.05, {
      emissive: new THREE.Color('#fde047'),
      emissiveIntensity: 0.4,
    });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.52), bulbMat);
    bulb.position.set(0, 5.66, 1.15);
    bodyGroup.add(bulb);
    rig.lampBulbMeshes.push(bulb);
  },
};

export default objectPlugin;
