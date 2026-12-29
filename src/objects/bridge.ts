import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 26,
  id: "bridge",
  name: "Jembatan",
  category: "dekorasi",
  interaction: "surface",
  defaultColor: "#94a3b8",
  defaultScale: 1,
  halfExtents: { x: 3.2, y: 1.2, z: 7 },
  mass: 20000,
  maxSpeed: 0,
  tags: ["jembatan","permukaan"],
  description: "Jembatan datar berpagar samping.",
  build3D({ bodyGroup, paintMat, darkSteel }) {
    const deck = shadow(new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 14.0), paintMat), true, true);
    deck.position.y = 1.0;
    bodyGroup.add(deck);
    for (const sx of [-3.05, 3.05]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.9, 14.0), darkSteel));
      rail.position.set(sx, 1.55, 0);
      bodyGroup.add(rail);
    }
    for (const sz of [-5.2, 5.2]) {
      const pillar = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.9, 0.6), mat('#64748b', 0.88, 0.05)));
      pillar.position.set(0, 0.45, sz);
      bodyGroup.add(pillar);
    }
  },
};

export default objectPlugin;
