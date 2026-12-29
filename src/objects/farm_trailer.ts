import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, addWheelPair } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 12,
  id: "farm_trailer",
  name: "Trailer Bak",
  category: "tractor",
  interaction: "trailer",
  defaultColor: "#9a3412",
  defaultScale: 1,
  halfExtents: { x: 1.15, y: 0.95, z: 2.4 },
  mass: 1800,
  maxSpeed: 16,
  tags: ["trailer","bak","gandeng","ladang"],
  description: "Gerobak bak terbuka untuk traktor (sambung: C).",
  build3D({ rig, root, bodyGroup, paintMat, darkSteel }) {
    const floor = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 4.1), darkSteel));
    floor.position.set(0, 0.68, 0.2);
    bodyGroup.add(floor);
    const sideL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 4.1), paintMat));
    sideL.position.set(-1.0, 1.16, 0.2);
    bodyGroup.add(sideL);
    const sideR = sideL.clone();
    sideR.position.x = 1.0;
    bodyGroup.add(sideR);
    const front = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 0.14), paintMat));
    front.position.set(0, 1.16, -1.8);
    bodyGroup.add(front);
    const rear = front.clone();
    rear.position.z = 2.2;
    bodyGroup.add(rear);
    const tongue = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.5), darkSteel));
    tongue.position.set(0, 0.62, -2.55);
    bodyGroup.add(tongue);
    const hay = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 3.4), mat('#eab308', 0.95, 0)));
    hay.position.set(0, 1.08, 0.2);
    bodyGroup.add(hay);
    addWheelPair(rig, root, 1.12, 0.44, 0.35, 0.44, 0.32, false);
  },
};

export default objectPlugin;
