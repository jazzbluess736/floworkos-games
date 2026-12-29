import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, getCrateTex } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 30,
  id: "crate",
  name: "Peti Kayu",
  category: "dekorasi",
  interaction: "destructible",
  defaultColor: "#b47b3d",
  defaultScale: 1,
  halfExtents: { x: 0.65, y: 0.65, z: 0.65 },
  mass: 40,
  maxSpeed: 0,
  tags: ["peti","kayu","hancur"],
  description: "Peti kayu yang pecah berkeping-keping saat ditabrak.",
  build3D({ obj, bodyGroup }) {
    const crateMat = mat(obj.color || '#d97706', 0.8, 0.04, { map: getCrateTex() });
    const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateMat));
    box.position.y = 0.65;
    bodyGroup.add(box);
  },
};

export default objectPlugin;
