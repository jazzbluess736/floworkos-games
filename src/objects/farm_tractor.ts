import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { shadow, addWheelPair, addVehicleLights } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 10,
  id: "farm_tractor",
  name: "Traktor Pertanian",
  category: "tractor",
  interaction: "vehicle",
  defaultColor: "#15803d",
  defaultScale: 1,
  halfExtents: { x: 1.15, y: 1.35, z: 2.15 },
  mass: 3600,
  maxSpeed: 15,
  soundClass: "tractor",
  tags: ["traktor","tani","ladang"],
  description: "Traktor roda belakang besar siap menarik trailer bak.",
  build3D({ obj, rig, root, bodyGroup, paintMat, darkSteel, chassisMat, glassMat }) {
    const isHeavy = obj.assetId === 'heavy_tractor';
    const hood = shadow(new THREE.Mesh(new THREE.BoxGeometry(isHeavy ? 1.45 : 1.15, 0.92, 2.2), paintMat));
    hood.position.set(0, 1.18, -0.95);
    bodyGroup.add(hood);
    const cab = shadow(new THREE.Mesh(new THREE.BoxGeometry(isHeavy ? 1.65 : 1.38, 1.25, 1.45), paintMat));
    cab.position.set(0, 1.88, 0.55);
    bodyGroup.add(cab);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(isHeavy ? 1.69 : 1.42, 0.78, 1.22), glassMat);
    cabWin.position.set(0, 1.98, 0.55);
    bodyGroup.add(cabWin);
    const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 3.3), chassisMat));
    chassis.position.set(0, 0.68, -0.1);
    bodyGroup.add(chassis);
    const exhaust = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.25, 8), darkSteel));
    exhaust.position.set(0.55, 2.0, -1.05);
    bodyGroup.add(exhaust);

    if (isHeavy) {
      // Front dozer blade
      const blade = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.78, 0.22), darkSteel));
      blade.position.set(0, 0.56, -2.55);
      bodyGroup.add(blade);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.2), darkSteel);
      armL.position.set(-0.7, 0.6, -2.0);
      bodyGroup.add(armL);
      const armR = armL.clone();
      armR.position.x = 0.7;
      bodyGroup.add(armR);
    }

    addWheelPair(rig, root, isHeavy ? 1.05 : 0.92, 0.44, -1.35, 0.44, 0.28, true);
    addWheelPair(rig, root, isHeavy ? 1.15 : 1.0, 0.78, 0.78, 0.78, 0.48, false);
    addVehicleLights(rig, bodyGroup, 0.62, 1.28, -2.08, 1.12, 1.32);
  },
};

export default objectPlugin;
