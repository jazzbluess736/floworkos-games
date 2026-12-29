import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 22,
  id: "house",
  name: "Rumah Minimalis",
  category: "dekorasi",
  interaction: "static",
  defaultColor: "#d6c7b2",
  defaultScale: 1,
  halfExtents: { x: 3.8, y: 2.8, z: 3.2 },
  mass: 50000,
  maxSpeed: 0,
  tags: ["bangunan","rumah","kota"],
  description: "Rumah beratap miring dengan jendela dan teras.",
  build3D({ bodyGroup, paintMat, glassMat }) {
    const wall = shadow(new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 6.0), paintMat));
    wall.position.y = 1.8;
    bodyGroup.add(wall);
    const roof = shadow(new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.2, 4), mat('#7c2d12', 0.85, 0.05)));
    roof.position.y = 4.65;
    roof.rotation.y = Math.PI / 4;
    bodyGroup.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.12), mat('#451a03', 0.78, 0.05));
    door.position.set(0, 1.05, 3.02);
    bodyGroup.add(door);
    for (const sx of [-2.0, 2.0]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.05, 0.12), glassMat);
      win.position.set(sx, 2.05, 3.02);
      bodyGroup.add(win);
    }
    const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.0), mat('#94a3b8', 0.88, 0.05)));
    step.position.set(0, 0.11, 3.45);
    bodyGroup.add(step);
  },
};

export default objectPlugin;
