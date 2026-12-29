import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, addWheelPair } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 8,
  id: "light_jet",
  name: "Jet Ringan",
  category: "pesawat",
  interaction: "aircraft",
  defaultColor: "#38bdf8",
  defaultScale: 1,
  halfExtents: { x: 4.2, y: 1.1, z: 4 },
  mass: 2400,
  maxSpeed: 56,
  soundClass: "aircraft",
  tags: ["jet","cepat","terbang"],
  description: "Pesawat jet sayap delta dengan mesin ganda.",
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, glassMat }) {
    const fuse = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 6.2, 12), paintMat));
    fuse.rotation.x = Math.PI / 2;
    fuse.position.set(0, 1.12, 0.2);
    bodyGroup.add(fuse);
    const nose = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.9, 12), darkSteel));
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 1.12, -3.8);
    bodyGroup.add(nose);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.45, 2.0), glassMat);
    canopy.position.set(0, 1.56, -1.25);
    bodyGroup.add(canopy);
    const wings = shadow(new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.14, 1.85), paintMat));
    wings.position.set(0, 1.05, 0.5);
    bodyGroup.add(wings);
    const tailH = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.95), paintMat));
    tailH.position.set(0, 1.2, 2.9);
    bodyGroup.add(tailH);
    const tailV = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.55, 1.2), mat('#0f172a', 0.35, 0.5)));
    tailV.position.set(0, 1.9, 2.75);
    bodyGroup.add(tailV);
    // Afterburner glow
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.42, 0.5, 10),
      mat('#1e293b', 0.4, 0.8, { emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 0.9 }),
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 1.12, 3.45);
    bodyGroup.add(nozzle);
    addWheelPair(rig, root, 0.9, 0.25, 0.4, 0.25, 0.16, false);
  },
};

export default objectPlugin;
