import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 28,
  id: "barrier",
  name: "Barrier Beton",
  category: "dekorasi",
  interaction: "static",
  defaultColor: "#cbd5e1",
  defaultScale: 1,
  halfExtents: { x: 1.6, y: 0.58, z: 0.45 },
  mass: 1200,
  maxSpeed: 0,
  tags: ["barrier","pembatas","solid"],
  description: "Pembatas jalan beton dengan strip peringatan.",
  build3D({ bodyGroup, paintMat }) {
    const bar = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.85), paintMat));
    bar.position.y = 0.525;
    bodyGroup.add(bar);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.22, 0.88), mat('#f59e0b', 0.5, 0.1));
    strip.position.y = 0.78;
    bodyGroup.add(strip);
  },
};

export default objectPlugin;
