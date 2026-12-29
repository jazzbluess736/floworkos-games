import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 20,
  id: "pine_tree",
  name: "Pohon Pinus",
  category: "dekorasi",
  interaction: "decor",
  defaultColor: "#1f5e3b",
  defaultScale: 1,
  halfExtents: { x: 1.4, y: 3.8, z: 1.4 },
  mass: 800,
  maxSpeed: 0,
  tags: ["pohon","pinus","hutan"],
  description: "Pohon pinus tinggi bertingkat.",
  build3D({ obj, rig, bodyGroup }) {
    const leafMat = mat(obj.color, 0.92, 0.0);
    rig.paintMaterials.length = 0;
    rig.paintMaterials.push(leafMat);
    const trunk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.2, 8), mat('#5c3a21', 0.95, 0)));
    trunk.position.y = 1.1;
    bodyGroup.add(trunk);
    for (let i = 0; i < 3; i++) {
      const cone = shadow(new THREE.Mesh(new THREE.ConeGeometry(1.65 - i * 0.36, 2.2, 10), leafMat));
      cone.position.y = 2.4 + i * 1.45;
      bodyGroup.add(cone);
    }
  },
};

export default objectPlugin;
