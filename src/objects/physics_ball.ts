import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 33,
  id: "physics_ball",
  name: "Bola Fisika",
  category: "dekorasi",
  interaction: "dynamic",
  defaultColor: "#ec4899",
  defaultScale: 1,
  halfExtents: { x: 1, y: 1, z: 1 },
  mass: 160,
  maxSpeed: 0,
  tags: ["bola","dinamis","main"],
  description: "Bola besar yang menggelinding ketika didorong kendaraan.",
  build3D({ bodyGroup, paintMat }) {
    // Pivot bodyGroup at the sphere center (y = radius = 1.0) so rolling NEVER swings the ball underground!
    bodyGroup.position.y = 1.0;
    const ball = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.0, 22, 18), paintMat));
    bodyGroup.add(ball);
    const band1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.99, 0.055, 8, 26),
      mat('#f8fafc', 0.3, 0.15),
    );
    bodyGroup.add(band1);
    const band2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.99, 0.045, 8, 26),
      mat('#f8fafc', 0.3, 0.15),
    );
    band2.rotation.y = Math.PI / 2;
    bodyGroup.add(band2);
  },
};

export default objectPlugin;
