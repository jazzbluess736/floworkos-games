import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, getRoadTex } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 25,
  id: "road_strip",
  name: "Jalan Aspal",
  category: "dekorasi",
  interaction: "surface",
  defaultColor: "#374151",
  defaultScale: 1,
  halfExtents: { x: 3.6, y: 0.08, z: 6 },
  mass: 10000,
  maxSpeed: 0,
  tags: ["jalan","aspal","permukaan"],
  description: "Segmen jalan aspal lurus dengan garis marka.",
  build3D({ bodyGroup }) {
    const roadMat = mat('#ffffff', 0.96, 0.0, {
      map: getRoadTex(),
      envMapIntensity: 0.18,
    });
    const sideMat = mat('#3b424d', 0.96, 0.0, { envMapIntensity: 0.15 });
    const slab = shadow(
      new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 12.0), [
        sideMat,
        sideMat,
        roadMat,
        sideMat,
        sideMat,
        sideMat,
      ]),
      false,
      true,
    );
    slab.position.y = 0.09;
    bodyGroup.add(slab);
  },
};

export default objectPlugin;
