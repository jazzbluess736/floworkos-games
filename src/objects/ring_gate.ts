import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 35,
  id: "ring_gate",
  name: "Ring Udara",
  category: "dekorasi",
  interaction: "decor",
  defaultColor: "#facc15",
  defaultScale: 1,
  halfExtents: { x: 3.8, y: 3.8, z: 0.6 },
  mass: 500,
  maxSpeed: 0,
  tags: ["ring","pesawat","gate","balap"],
  description: "Gerbang cincin udara untuk tantangan terbang atau balap.",
  build3D({ bodyGroup, paintMat }) {
    const ring = shadow(new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.34, 12, 32), paintMat));
    ring.position.y = 3.94;
    bodyGroup.add(ring);
    const innerGlow = new THREE.Mesh(
      new THREE.TorusGeometry(3.26, 0.08, 8, 28),
      mat('#fef08a', 0.2, 0.1, { emissive: new THREE.Color('#facc15'), emissiveIntensity: 0.7 }),
    );
    innerGlow.position.y = 3.94;
    bodyGroup.add(innerGlow);
  },
};

export default objectPlugin;
