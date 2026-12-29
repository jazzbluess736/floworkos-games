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
  order: 6,
  id: 'fire_truck',
  name: 'Truk Pemadam',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#dc2626',
  defaultScale: 1,
  halfExtents: { x: 1.32, y: 1.55, z: 3.45 },
  mass: 7200,
  maxSpeed: 26,
  soundClass: 'truck',
  tags: ['pemadam', 'kebakaran', 'air', 'rescue', 'sirine'],
  description: 'Truk pemadam kebakaran dengan tangga atas, sirine merah-biru, dan meriam semprot air otomatis.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, glassMat, trimMat }) {
    const whiteStripeMat = mat('#f8fafc', 0.4, 0.05);
    const yellowMat = mat('#facc15', 0.35, 0.1);

    // Chassis
    const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.36, 6.4), chassisMat));
    chassis.position.set(0, 0.68, 0);
    bodyGroup.add(chassis);

    // Front cab
    const cab = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.82, 2.2), paintMat));
    cab.position.set(0, 1.74, -1.95);
    bodyGroup.add(cab);

    // White safety stripe
    const cabStripe = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.24, 2.22), whiteStripeMat);
    cabStripe.position.set(0, 1.24, -1.95);
    bodyGroup.add(cabStripe);

    // Windshield & side windows
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.72, 0.12), glassMat);
    wind.position.set(0, 2.1, -3.04);
    bodyGroup.add(wind);
    const sideW = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.62, 1.3), glassMat);
    sideW.position.set(0, 2.1, -1.92);
    bodyGroup.add(sideW);

    // Heavy yellow rescue bumper
    const bumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.34, 0.28), yellowMat));
    bumper.position.set(0, 0.72, -3.14);
    bodyGroup.add(bumper);

    // Rear water tank / equipment body
    const rearBody = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.68, 3.85), paintMat));
    rearBody.position.set(0, 1.68, 1.18);
    bodyGroup.add(rearBody);
    const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.24, 3.88), whiteStripeMat);
    rearStripe.position.set(0, 1.24, 1.18);
    bodyGroup.add(rearStripe);

    // Roller shutter compartments
    const shutterMat = mat('#cbd5e1', 0.45, 0.55);
    for (const s of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 1.2), shutterMat);
      sh.position.set(s * 1.2, 1.68, 0.55);
      bodyGroup.add(sh);
      const sh2 = sh.clone();
      sh2.position.z = 2.05;
      bodyGroup.add(sh2);
    }

    // Roof extension ladder
    const ladderGroup = new THREE.Group();
    for (const s of [-1, 1]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 4.1), trimMat));
      rail.position.set(s * 0.36, 0, 0);
      ladderGroup.add(rail);
    }
    for (let i = -1.7; i <= 1.71; i += 0.48) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.08), trimMat);
      rung.position.set(0, 0, i);
      ladderGroup.add(rung);
    }
    ladderGroup.position.set(0, 2.66, 0.85);
    ladderGroup.rotation.x = -0.06;
    bodyGroup.add(ladderGroup);

    // Water cannon turret on top of cab
    const turretBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.26, 12), darkSteel));
    turretBase.position.set(0.52, 2.74, -1.65);
    bodyGroup.add(turretBase);
    const cannon = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.82, 10), trimMat));
    cannon.rotation.x = Math.PI / 2 - 0.22;
    cannon.position.set(0.52, 2.86, -1.96);
    bodyGroup.add(cannon);

    // Emergency lightbar
    addEmergencyLightbar(rig, bodyGroup, 2.69, -2.35, 1.48);

    addWheelPair(rig, root, 1.18, 0.52, -2.18, 0.52, 0.36, true);
    addWheelPair(rig, root, 1.18, 0.52, 0.72, 0.52, 0.4, false);
    addWheelPair(rig, root, 1.18, 0.52, 2.02, 0.52, 0.4, false);
    addVehicleLights(rig, bodyGroup, 1.18, 1.12, -3.06, 0.94, 3.12);
    addDecalPlate(rig, bodyGroup, 2.2, 0.58, new THREE.Vector3(1.22, 1.72, 1.3), Math.PI / 2);
  },
};

export default objectPlugin;
