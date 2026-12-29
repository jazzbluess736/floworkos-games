import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, addWheelPair, addVehicleLights, addDecalPlate } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 4,
  id: "suv_offroad",
  name: "Mobil Off-Road",
  category: "kendaraan",
  interaction: "vehicle",
  defaultColor: "#16a34a",
  defaultScale: 1,
  halfExtents: { x: 1.05, y: 0.98, z: 2.3 },
  mass: 2100,
  maxSpeed: 30,
  soundClass: "sedan",
  tags: ["suv","4x4","offroad","mobil"],
  description: "SUV 4x4 tangguh dengan ban besar dan roof rack.",
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, glassMat }) {
    const lower = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.78, 4.4), paintMat));
    lower.position.set(0, 0.86, 0);
    bodyGroup.add(lower);
    const cabin = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.72, 2.75), paintMat));
    cabin.position.set(0, 1.58, 0.32);
    bodyGroup.add(cabin);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.54, 2.38), glassMat);
    win.position.set(0, 1.56, 0.3);
    bodyGroup.add(win);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.58, 0.14), glassMat);
    wind.position.set(0, 1.56, -1.06);
    wind.rotation.x = 0.28;
    bodyGroup.add(wind);
    const bumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.26, 0.24), darkSteel));
    bumper.position.set(0, 0.62, -2.22);
    bodyGroup.add(bumper);
    const spare = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14), mat('#1f242c', 0.9, 0.05)));
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 1.08, 2.28);
    bodyGroup.add(spare);
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 1.9), darkSteel);
    rack.position.set(0, 1.99, 0.45);
    bodyGroup.add(rack);

    addWheelPair(rig, root, 0.98, 0.46, -1.42, 0.46, 0.32, true);
    addWheelPair(rig, root, 0.98, 0.46, 1.42, 0.46, 0.32, false);
    addVehicleLights(rig, bodyGroup, 0.95, 0.94, -2.22, 0.98, 2.22);
    addDecalPlate(rig, bodyGroup, 1.9, 0.46, new THREE.Vector3(1.0, 0.9, 0.2), Math.PI / 2);
  },
};

export default objectPlugin;
