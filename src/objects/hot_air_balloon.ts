import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 34,
  id: "hot_air_balloon",
  name: "Balon Udara",
  category: "dekorasi",
  interaction: "decor",
  defaultColor: "#f43f5e",
  defaultScale: 1,
  halfExtents: { x: 2.5, y: 5, z: 2.5 },
  mass: 300,
  maxSpeed: 0,
  tags: ["balon","wahana","langit"],
  description: "Balon udara warna-warni melayang lembut di angkasa.",
  build3D({ bodyGroup, paintMat, darkSteel }) {
    const envelope = shadow(new THREE.Mesh(new THREE.SphereGeometry(2.8, 18, 14), paintMat));
    envelope.scale.set(1, 1.25, 1);
    envelope.position.y = 5.4;
    bodyGroup.add(envelope);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.24, 8, 24), mat('#facc15', 0.55, 0.05));
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 5.2;
    bodyGroup.add(stripe);
    const basket = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), mat('#92400e', 0.9, 0)));
    basket.position.y = 0.55;
    bodyGroup.add(basket);
    for (const sx of [-0.55, 0.55]) {
      for (const sz of [-0.55, 0.55]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 6), darkSteel);
        rope.position.set(sx, 2.2, sz);
        bodyGroup.add(rope);
      }
    }
  },
};

export default objectPlugin;
