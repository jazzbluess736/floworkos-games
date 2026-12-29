import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, addWheelPair } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 7,
  id: "prop_plane",
  name: "Pesawat Propeller",
  category: "pesawat",
  interaction: "aircraft",
  defaultColor: "#f8fafc",
  defaultScale: 1,
  halfExtents: { x: 4.5, y: 1.35, z: 3.4 },
  mass: 1200,
  maxSpeed: 44,
  soundClass: "aircraft",
  tags: ["pesawat","baling-baling","terbang"],
  description: "Pesawat latih sayap tinggi dengan baling-baling depan.",
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, glassMat, trimMat }) {
    // Fuselage
    const fuselage = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 5.4), paintMat));
    fuselage.position.set(0, 1.25, 0.2);
    bodyGroup.add(fuselage);
    const nose = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.1, 12), mat('#ef4444', 0.3, 0.25)));
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 1.25, -2.95);
    bodyGroup.add(nose);
    const wing = shadow(new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.14, 1.35), paintMat));
    wing.position.set(0, 1.88, -0.55);
    bodyGroup.add(wing);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 1.25), glassMat);
    wind.position.set(0, 1.62, -0.85);
    bodyGroup.add(wind);
    const tailWing = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.8), paintMat));
    tailWing.position.set(0, 1.48, 2.55);
    bodyGroup.add(tailWing);
    const fin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 1.05), mat('#ef4444', 0.3, 0.25)));
    fin.position.set(0, 2.1, 2.52);
    bodyGroup.add(fin);
    // Landing gear struts
    for (const s of [-0.85, 0.85]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.12), darkSteel);
      strut.position.set(s * 0.7, 0.65, -0.7);
      strut.rotation.z = s * 0.35;
      bodyGroup.add(strut);
    }
    addWheelPair(rig, root, 0.92, 0.28, -0.7, 0.28, 0.18, false);
    // Propeller
    const prop = new THREE.Group();
    prop.position.set(0, 1.25, -3.52);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.06), darkSteel);
    prop.add(blade);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), trimMat);
    prop.add(hub);
    bodyGroup.add(prop);
    rig.propellers.push(prop);
  },
};

export default objectPlugin;
