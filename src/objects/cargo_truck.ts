import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, addWheelPair, addVehicleLights, addDecalPlate } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 2,
  id: "cargo_truck",
  name: "Truk Kargo",
  category: "kendaraan",
  interaction: "vehicle",
  defaultColor: "#2563eb",
  defaultScale: 1,
  halfExtents: { x: 1.3, y: 1.85, z: 3.8 },
  mass: 7200,
  maxSpeed: 24,
  soundClass: "truck",
  tags: ["truk","box","logistik","kargo"],
  description: "Truk box tertutup untuk pengiriman jarak jauh.",
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, glassMat }) {
    const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.36, 7.1), chassisMat));
    chassis.position.set(0, 0.66, 0);
    bodyGroup.add(chassis);
    const cab = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.85, 2.0), paintMat));
    cab.position.set(0, 1.72, -2.45);
    bodyGroup.add(cab);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.78, 0.12), glassMat);
    wind.position.set(0, 2.1, -3.44);
    bodyGroup.add(wind);
    const cargoBox = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.46, 2.5, 4.95), mat('#f1f5f9', 0.45, 0.12)));
    cargoBox.position.set(0, 2.12, 1.08);
    bodyGroup.add(cargoBox);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.32, 4.96), paintMat);
    stripe.position.set(0, 1.8, 1.08);
    bodyGroup.add(stripe);
    const roofCap = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.42, 0.8), paintMat));
    roofCap.position.set(0, 2.86, -2.15);
    roofCap.rotation.x = 0.25;
    bodyGroup.add(roofCap);
    const bumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.3, 0.2), darkSteel));
    bumper.position.set(0, 0.7, -3.48);
    bodyGroup.add(bumper);

    addWheelPair(rig, root, 1.15, 0.5, -2.5, 0.5, 0.34, true);
    addWheelPair(rig, root, 1.15, 0.5, 1.1, 0.5, 0.38, false);
    addWheelPair(rig, root, 1.15, 0.5, 2.4, 0.5, 0.38, false);
    addVehicleLights(rig, bodyGroup, 1.15, 1.08, -3.47, 0.82, 3.58);
    addDecalPlate(rig, bodyGroup, 3.4, 0.85, new THREE.Vector3(1.26, 2.38, 1.08), Math.PI / 2);
  },
};

export default objectPlugin;
