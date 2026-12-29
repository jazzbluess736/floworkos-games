import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 23,
  id: "barn",
  name: "Gudang / Barn",
  category: "dekorasi",
  interaction: "static",
  defaultColor: "#991b1b",
  defaultScale: 1,
  halfExtents: { x: 4.5, y: 3.4, z: 5.5 },
  mass: 65000,
  maxSpeed: 0,
  tags: ["bangunan","gudang","ladang"],
  description: "Gudang pertanian besar beratap pelana.",
  build3D({ bodyGroup, paintMat }) {
    const base = shadow(new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.4, 10.6), paintMat));
    base.position.y = 2.2;
    bodyGroup.add(base);
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-4.85, 0);
    roofShape.lineTo(0, 2.55);
    roofShape.lineTo(4.85, 0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 11.2, bevelEnabled: false });
    roofGeo.translate(0, 4.38, -5.6);
    const roof = shadow(new THREE.Mesh(roofGeo, mat('#334155', 0.85, 0.15)));
    bodyGroup.add(roof);
    const gate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.1, 0.16), mat('#f8fafc', 0.68, 0.04));
    gate.position.set(0, 1.55, 5.32);
    bodyGroup.add(gate);
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 0.2), paintMat);
    cross1.position.set(0, 1.55, 5.35);
    cross1.rotation.z = 0.72;
    bodyGroup.add(cross1);
    const cross2 = cross1.clone();
    cross2.rotation.z = -0.72;
    bodyGroup.add(cross2);
  },
};

export default objectPlugin;
