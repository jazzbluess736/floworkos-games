import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 27,
  id: "traffic_cone",
  name: "Cone Lalu Lintas",
  category: "dekorasi",
  interaction: "destructible",
  defaultColor: "#f97316",
  defaultScale: 1,
  halfExtents: { x: 0.35, y: 0.45, z: 0.35 },
  mass: 5,
  maxSpeed: 0,
  tags: ["cone","hancur","rintangan"],
  description: "Kerucut pembatas yang dapat ditabrak/dihancurkan.",
  build3D({ bodyGroup, paintMat, trimMat }) {
    const base = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.62), mat('#1e293b', 0.85, 0.05)));
    base.position.y = 0.04;
    bodyGroup.add(base);
    const cone = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.82, 12), paintMat));
    cone.position.y = 0.49;
    bodyGroup.add(cone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.18, 12), trimMat);
    band.position.y = 0.5;
    bodyGroup.add(band);
  },
};

export default objectPlugin;
