import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 19,
  id: "oak_tree",
  name: "Pohon Rindang",
  category: "dekorasi",
  interaction: "decor",
  defaultColor: "#3d7a37",
  defaultScale: 1,
  halfExtents: { x: 1.8, y: 3.2, z: 1.8 },
  mass: 1000,
  maxSpeed: 0,
  tags: ["pohon","alam","daun"],
  description: "Pohon rindang multi-kanopi untuk lanskap alami.",
  build3D({ obj, rig, bodyGroup }) {
    const leafMat = mat(obj.color, 0.9, 0.0);
    rig.paintMaterials.length = 0;
    rig.paintMaterials.push(leafMat);
    const trunk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.44, 2.7, 10), mat('#6b4423', 0.94, 0)));
    trunk.position.y = 1.35;
    bodyGroup.add(trunk);
    const crown1 = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 1), leafMat));
    crown1.position.set(0, 3.6, 0);
    bodyGroup.add(crown1);
    const crown2 = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), leafMat));
    crown2.position.set(0.95, 3.1, 0.65);
    bodyGroup.add(crown2);
    const crown3 = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), leafMat));
    crown3.position.set(-0.9, 3.2, -0.5);
    bodyGroup.add(crown3);
  },
};

export default objectPlugin;
