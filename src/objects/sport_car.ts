import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, addWheelPair, addVehicleLights, addDecalPlate } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 5,
  id: "sport_car",
  name: "Mobil Sport",
  category: "kendaraan",
  interaction: "vehicle",
  defaultColor: "#ef4444",
  defaultScale: 1,
  halfExtents: { x: 1.02, y: 0.68, z: 2.25 },
  mass: 1400,
  maxSpeed: 40,
  soundClass: "sedan",
  tags: ["sport","balap","cepat","mobil"],
  description: "Coupe sport aerodinamis dengan spoiler belakang.",
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, glassMat }) {
    const hull = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.52, 4.35), paintMat));
    hull.position.set(0, 0.56, 0);
    bodyGroup.add(hull);
    const canopy = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 2.0), glassMat));
    canopy.position.set(0, 1.0, 0.15);
    bodyGroup.add(canopy);
    const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 1.3), paintMat));
    roof.position.set(0, 1.24, 0.22);
    bodyGroup.add(roof);
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.1, 0.4), darkSteel);
    splitter.position.set(0, 0.3, -2.08);
    bodyGroup.add(splitter);
    const spoilerWing = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.36), darkSteel));
    spoilerWing.position.set(0, 1.08, 1.98);
    bodyGroup.add(spoilerWing);
    for (const s of [-0.62, 0.62]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.14), darkSteel);
      strut.position.set(s, 0.92, 1.96);
      bodyGroup.add(strut);
    }
    const intake = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 0.12), mat('#0f172a', 0.8, 0.2));
    intake.position.set(0, 0.45, -2.18);
    bodyGroup.add(intake);

    addWheelPair(rig, root, 0.96, 0.36, -1.36, 0.36, 0.28, true);
    addWheelPair(rig, root, 0.96, 0.36, 1.34, 0.36, 0.32, false);
    addVehicleLights(rig, bodyGroup, 0.94, 0.62, -2.19, 0.66, 2.19);
    addDecalPlate(rig, bodyGroup, 1.7, 0.4, new THREE.Vector3(0.99, 0.58, 0.05), Math.PI / 2);
  },
};

export default objectPlugin;
