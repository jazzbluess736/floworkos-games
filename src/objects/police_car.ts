import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import {
  mat,
  shadow,
  addWheelPair,
  addVehicleLights,
  addEmergencyLightbar,
  addDecalPlate,
} from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 7,
  id: 'police_car',
  name: 'Mobil Polisi',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#1e3a8a',
  defaultScale: 1,
  halfExtents: { x: 1.02, y: 0.9, z: 2.32 },
  mass: 1850,
  maxSpeed: 38,
  soundClass: 'sedan',
  tags: ['polisi', 'patroli', 'sirine', 'mobil'],
  description: 'Mobil patroli polisi cepat dengan sirine merah-biru dan bumper depan taktis.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, glassMat }) {
    const whiteMat = mat('#f8fafc', 0.35, 0.08);

    // Lower navy patrol chassis
    const lower = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.62, 4.46), paintMat));
    lower.position.set(0, 0.72, 0);
    bodyGroup.add(lower);

    // White patrol doors band
    const doorBand = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.54, 1.85), whiteMat);
    doorBand.position.set(0, 0.76, -0.05);
    bodyGroup.add(doorBand);

    // White roof cabin
    const cabin = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.58, 2.2), whiteMat));
    cabin.position.set(0, 1.3, 0.14);
    bodyGroup.add(cabin);

    // Windows
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.44, 1.85), glassMat);
    win.position.set(0, 1.28, 0.14);
    bodyGroup.add(win);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.5, 0.12), glassMat);
    wind.position.set(0, 1.28, -0.98);
    wind.rotation.x = 0.42;
    bodyGroup.add(wind);

    // Tactical push bar
    const pushBar = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.48, 0.2), darkSteel));
    pushBar.position.set(0, 0.72, -2.32);
    bodyGroup.add(pushBar);

    // Rear spoiler lip
    const wing = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.28), darkSteel));
    wing.position.set(0, 1.14, 2.04);
    bodyGroup.add(wing);

    // Emergency siren bar
    addEmergencyLightbar(rig, bodyGroup, 1.62, 0.08, 1.24);

    addWheelPair(rig, root, 0.96, 0.4, -1.42, 0.4, 0.28, true);
    addWheelPair(rig, root, 0.96, 0.4, 1.4, 0.4, 0.28, false);
    addVehicleLights(rig, bodyGroup, 0.92, 0.76, -2.24, 0.8, 2.24);
    addDecalPlate(rig, bodyGroup, 1.5, 0.42, new THREE.Vector3(1.0, 0.78, -0.05), Math.PI / 2);
  },
};

export default objectPlugin;
