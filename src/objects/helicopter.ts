import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 9,
  id: "helicopter",
  name: "Helikopter",
  category: "pesawat",
  interaction: "aircraft",
  defaultColor: "#f59e0b",
  defaultScale: 1,
  halfExtents: { x: 2.2, y: 1.55, z: 3.4 },
  mass: 1800,
  maxSpeed: 32,
  soundClass: "heli",
  tags: ["heli","hover","terbang"],
  description: "Helikopter utilitas dengan mode melayang (Hover).",
  build3D({ rig, bodyGroup, paintMat, darkSteel, glassMat, trimMat }) {
    const pod = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.38, 2.95), paintMat));
    pod.position.set(0, 1.28, -0.5);
    bodyGroup.add(pod);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.82, 1.2), glassMat);
    glass.position.set(0, 1.42, -1.52);
    bodyGroup.add(glass);
    const boom = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 3.4), paintMat));
    boom.position.set(0, 1.42, 2.4);
    bodyGroup.add(boom);
    const fin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.55), darkSteel));
    fin.position.set(0, 1.72, 3.9);
    bodyGroup.add(fin);
    // Skids
    for (const s of [-0.85, 0.85]) {
      const skid = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 3.2), darkSteel));
      skid.position.set(s, 0.12, -0.4);
      bodyGroup.add(skid);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.1), darkSteel);
      leg.position.set(s, 0.42, -1.1);
      bodyGroup.add(leg);
      const leg2 = leg.clone();
      leg2.position.z = 0.3;
      bodyGroup.add(leg2);
    }
    // Main rotor
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.52, 8), darkSteel);
    mast.position.set(0, 2.22, -0.45);
    bodyGroup.add(mast);
    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 2.5, -0.45);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 0.24), darkSteel);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 6.2), darkSteel);
    mainRotor.add(b1, b2);
    bodyGroup.add(mainRotor);
    rig.propellers.push(mainRotor);
    // Tail rotor
    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.22, 1.75, 3.95);
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.25, 0.12), trimMat);
    tailRotor.add(tb);
    bodyGroup.add(tailRotor);
    rig.propellers.push(tailRotor);
  },
};

export default objectPlugin;
