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
  order: 8,
  id: 'ambulance',
  name: 'Ambulans',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#f8fafc',
  defaultScale: 1,
  halfExtents: { x: 1.12, y: 1.32, z: 2.85 },
  mass: 3200,
  maxSpeed: 30,
  soundClass: 'sedan',
  tags: ['ambulans', 'medis', 'rescue', 'sirine'],
  description: 'Mobil ambulans penyelamat yang otomatis mendatangi kendaraan rusak untuk memulihkannya.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, glassMat }) {
    const redMat = mat('#ef4444', 0.3, 0.08);
    const blueStripeMat = mat('#0284c7', 0.35, 0.08);

    // Front van nose/cab
    const cab = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.08, 1.32, 1.85), paintMat));
    cab.position.set(0, 1.24, -1.72);
    bodyGroup.add(cab);
    const hood = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.68, 0.7), paintMat));
    hood.position.set(0, 0.88, -2.55);
    bodyGroup.add(hood);

    // Tall rear rescue box
    const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.92, 3.5), paintMat));
    box.position.set(0, 1.56, 0.96);
    bodyGroup.add(box);

    // Red & blue side stripes
    const stripeRed = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.22, 5.2), redMat);
    stripeRed.position.set(0, 0.96, 0.14);
    bodyGroup.add(stripeRed);
    const stripeBlue = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.12, 3.54), blueStripeMat);
    stripeBlue.position.set(0, 1.15, 0.96);
    bodyGroup.add(stripeBlue);

    // Side red cross emblems
    for (const s of [-1, 1]) {
      const cv = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.22), redMat);
      cv.position.set(s * 1.11, 1.76, 0.95);
      bodyGroup.add(cv);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.68), redMat);
      ch.position.set(s * 1.11, 1.76, 0.95);
      bodyGroup.add(ch);
    }

    // Windshield & side windows
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 0.12), glassMat);
    wind.position.set(0, 1.54, -2.6);
    wind.rotation.x = 0.24;
    bodyGroup.add(wind);
    const sideW = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.56, 1.1), glassMat);
    sideW.position.set(0, 1.5, -1.65);
    bodyGroup.add(sideW);

    // Front bumper
    const bumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.28, 0.24), darkSteel));
    bumper.position.set(0, 0.56, -2.86);
    bodyGroup.add(bumper);

    // Emergency siren bar on cab + rear corner beacons
    addEmergencyLightbar(rig, bodyGroup, 2.55, -0.45, 1.38);

    addWheelPair(rig, root, 1.04, 0.44, -1.85, 0.44, 0.3, true);
    addWheelPair(rig, root, 1.04, 0.44, 1.68, 0.44, 0.32, false);
    addVehicleLights(rig, bodyGroup, 1.02, 0.92, -2.9, 0.92, 2.74);
    addDecalPlate(rig, bodyGroup, 1.8, 0.48, new THREE.Vector3(1.12, 2.28, 0.95), Math.PI / 2);
  },
};

export default objectPlugin;
