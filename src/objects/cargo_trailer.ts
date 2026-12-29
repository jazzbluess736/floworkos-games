import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { shadow, addWheelPair, addDecalPlate } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 6,
  id: "cargo_trailer",
  name: "Trailer Kontainer",
  category: "kendaraan",
  interaction: "trailer",
  defaultColor: "#cbd5e1",
  defaultScale: 1,
  halfExtents: { x: 1.3, y: 1.7, z: 3.4 },
  mass: 4200,
  maxSpeed: 20,
  tags: ["trailer","gandeng","kontainer"],
  description: "Trailer gandeng yang bisa disambungkan dengan tombol C.",
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, trimMat }) {
    const frame = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 6.4), chassisMat));
    frame.position.set(0, 0.68, 0);
    bodyGroup.add(frame);
    const drawbar = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 1.4), darkSteel));
    drawbar.position.set(0, 0.62, -3.55);
    bodyGroup.add(drawbar);
    const container = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.48, 2.38, 6.1), paintMat));
    container.position.set(0, 1.98, 0.1);
    bodyGroup.add(container);
    // Corrugation ribs
    for (let z = -2.2; z <= 2.4; z += 1.15) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(2.54, 2.25, 0.12), trimMat);
      rib.position.set(0, 1.98, z);
      bodyGroup.add(rib);
    }
    addWheelPair(rig, root, 1.18, 0.48, 1.45, 0.48, 0.36, false);
    addWheelPair(rig, root, 1.18, 0.48, 2.55, 0.48, 0.36, false);
    addDecalPlate(rig, bodyGroup, 3.6, 0.9, new THREE.Vector3(1.29, 2.0, 0.1), Math.PI / 2);
  },
};

export default objectPlugin;
