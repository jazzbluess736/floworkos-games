import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, addWheelPair, addVehicleLights, addDecalPlate } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 1,
  id: "dump_truck",
  name: "Truk Dump",
  category: "kendaraan",
  interaction: "vehicle",
  defaultColor: "#e08b1a",
  defaultScale: 1,
  halfExtents: { x: 1.35, y: 1.45, z: 3.35 },
  mass: 6500,
  maxSpeed: 22,
  soundClass: "truck",
  tags: ["truk","berat","dump","proyek"],
  description: "Truk angkut material bak kuning berat dengan lampu kabin.",
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, glassMat, trimMat }) {
    // Chassis rails
    const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.36, 6.2), chassisMat));
    chassis.position.set(0, 0.68, 0);
    bodyGroup.add(chassis);
    // Cab
    const cab = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.75, 2.05), paintMat));
    cab.position.set(0, 1.72, -1.85);
    bodyGroup.add(cab);
    // Windshield
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.72, 0.12), glassMat);
    wind.position.set(0, 2.05, -2.86);
    bodyGroup.add(wind);
    // Side windows
    const sideW = new THREE.Mesh(new THREE.BoxGeometry(2.39, 0.65, 1.2), glassMat);
    sideW.position.set(0, 2.05, -1.9);
    bodyGroup.add(sideW);
    // Grille + Bumper
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.55, 0.12), darkSteel);
    grille.position.set(0, 1.2, -2.88);
    bodyGroup.add(grille);
    const bumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.32, 0.25), darkSteel));
    bumper.position.set(0, 0.72, -3.02);
    bodyGroup.add(bumper);
    // Exhaust stack
    const exhaust = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.1, 8), trimMat));
    exhaust.position.set(1.12, 1.9, -0.78);
    bodyGroup.add(exhaust);
    // Dump bed
    const bedFloor = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.28, 3.85), mat('#475569', 0.72, 0.35)));
    bedFloor.position.set(0, 1.0, 1.25);
    bodyGroup.add(bedFloor);
    const bedL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 3.85), paintMat));
    bedL.position.set(-1.14, 1.66, 1.25);
    bodyGroup.add(bedL);
    const bedR = bedL.clone();
    bedR.position.x = 1.14;
    bodyGroup.add(bedR);
    const bedFront = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.4, 0.18), paintMat));
    bedFront.position.set(0, 1.78, -0.58);
    bodyGroup.add(bedFront);
    const bedRear = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.1, 0.16), darkSteel));
    bedRear.position.set(0, 1.62, 3.1);
    bodyGroup.add(bedRear);
    // Sand load inside bed
    const load = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.55, 3.2), mat('#c2a16d', 0.96, 0)));
    load.position.set(0, 1.38, 1.25);
    bodyGroup.add(load);
    // Beacon light on roof
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.18, 10),
      mat('#f59e0b', 0.2, 0.1, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.7 }),
    );
    beacon.position.set(0, 2.68, -1.9);
    bodyGroup.add(beacon);

    addWheelPair(rig, root, 1.18, 0.52, -2.1, 0.52, 0.36, true);
    addWheelPair(rig, root, 1.18, 0.52, 0.75, 0.52, 0.42, false);
    addWheelPair(rig, root, 1.18, 0.52, 2.05, 0.52, 0.42, false);
    addVehicleLights(rig, bodyGroup, 1.18, 1.08, -2.92, 0.92, 3.15);
    addDecalPlate(rig, bodyGroup, 2.6, 0.65, new THREE.Vector3(1.26, 1.68, 1.25), Math.PI / 2);
  },
};

export default objectPlugin;
