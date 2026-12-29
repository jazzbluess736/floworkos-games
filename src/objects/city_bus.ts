import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, addWheelPair, addVehicleLights, addDecalPlate } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 3,
  id: "city_bus",
  name: "Bus Kota",
  category: "kendaraan",
  interaction: "vehicle",
  defaultColor: "#dc2626",
  defaultScale: 1,
  halfExtents: { x: 1.35, y: 1.65, z: 4.9 },
  mass: 8800,
  maxSpeed: 23,
  soundClass: "truck",
  tags: ["bus","penumpang","kota"],
  description: "Bus penumpang panjang berjendela panoramik.",
  build3D({ rig, root, bodyGroup, paintMat, glassMat, trimMat }) {
    const body = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.52, 2.28, 9.4), paintMat));
    body.position.set(0, 1.72, 0);
    bodyGroup.add(body);
    const skirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.52, 9.42), mat('#e2e8f0', 0.48, 0.2)));
    skirt.position.set(0, 0.82, 0);
    bodyGroup.add(skirt);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.92, 8.6), glassMat);
    winBand.position.set(0, 2.1, -0.05);
    bodyGroup.add(winBand);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.15, 0.14), glassMat);
    wind.position.set(0, 2.02, -4.7);
    bodyGroup.add(wind);
    const acUnit = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 2.6), trimMat));
    acUnit.position.set(0, 2.98, 0.2);
    bodyGroup.add(acUnit);
    const destSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.26, 0.1),
      mat('#0f172a', 0.3, 0.2, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.5 }),
    );
    destSign.position.set(0, 2.72, -4.71);
    bodyGroup.add(destSign);

    addWheelPair(rig, root, 1.24, 0.52, -2.95, 0.52, 0.34, true);
    addWheelPair(rig, root, 1.24, 0.52, 2.2, 0.52, 0.38, false);
    addVehicleLights(rig, bodyGroup, 1.22, 0.92, -4.73, 0.95, 4.73);
    addDecalPlate(rig, bodyGroup, 4.2, 0.85, new THREE.Vector3(1.29, 1.35, 0), Math.PI / 2);
  },
};

export default objectPlugin;
