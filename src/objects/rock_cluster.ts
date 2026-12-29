import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 21,
  id: "rock_cluster",
  name: "Batu Alam",
  category: "dekorasi",
  interaction: "static",
  defaultColor: "#6b7280",
  defaultScale: 1,
  halfExtents: { x: 1.5, y: 0.9, z: 1.3 },
  mass: 2400,
  maxSpeed: 0,
  tags: ["batu","alam","solid"],
  description: "Gugusan batu kokoh sebagai pembatas atau rintangan.",
  build3D({ obj, rig, bodyGroup }) {
    const rockMat = mat(obj.color, 0.94, 0.04);
    rig.paintMaterials.length = 0;
    rig.paintMaterials.push(rockMat);
    const r1 = shadow(new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rockMat));
    r1.position.set(0, 0.72, 0);
    r1.scale.set(1.25, 0.75, 1.0);
    bodyGroup.add(r1);
    const r2 = shadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), rockMat));
    r2.position.set(0.95, 0.45, 0.45);
    bodyGroup.add(r2);
    const r3 = shadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), rockMat));
    r3.position.set(-0.78, 0.38, -0.52);
    bodyGroup.add(r3);
  },
};

export default objectPlugin;
