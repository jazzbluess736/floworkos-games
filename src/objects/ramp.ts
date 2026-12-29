import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 24,
  id: "ramp",
  name: "Tanjakan / Ramp",
  category: "dekorasi",
  interaction: "surface",
  defaultColor: "#d97706",
  defaultScale: 1,
  halfExtents: { x: 2.5, y: 1.15, z: 4.5 },
  mass: 4000,
  maxSpeed: 0,
  tags: ["ramp","tanjakan","lompat","permukaan"],
  description: "Tanjakan miring yang dapat dilalui kendaraan.",
  build3D({ bodyGroup, paintMat }) {
    const shape = new THREE.Shape();
    shape.moveTo(-4.5, 0);
    shape.lineTo(4.5, 0);
    shape.lineTo(4.5, 2.3);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 5.0, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-2.5, 0, 0);
    const mesh = shadow(new THREE.Mesh(geo, paintMat));
    bodyGroup.add(mesh);
    // Warning stripe top edge
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.04, 0.12, 0.35), mat('#0f172a', 0.75, 0.1));
    stripe.position.set(0, 2.26, -4.32);
    bodyGroup.add(stripe);
  },
};

export default objectPlugin;
