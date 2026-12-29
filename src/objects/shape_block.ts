import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';
import { normalizeShapeKind } from '../sim/pluggable.ts';

const objectPlugin: ObjectPlugin = {
  order: 32,
  id: "shape_block",
  name: "Bentuk Edukasi 3D",
  category: "dekorasi",
  interaction: "destructible",
  defaultColor: "#22c55e",
  defaultScale: 1,
  halfExtents: { x: 1.15, y: 1.15, z: 1.15 },
  mass: 50,
  maxSpeed: 0,
  tags: ["bentuk","shape","segitiga","bintang","edukasi","anak"],
  description: "10 bentuk 3D warna-warni (Triangle, Star, Heart, Pyramid, Cone, Cylinder, Diamond, Donut, Cube, Sphere) bersuara bahasa Inggris.",
  build3D({ obj, bodyGroup }) {
    const kind = normalizeShapeKind(obj.decalText ?? obj.name);
    const shapeMat = mat(obj.color || '#22c55e', 0.28, 0.12);
    const rimMat = mat('#f8fafc', 0.32, 0.12);
    if (kind === 'triangle') {
      const tri = new THREE.Shape();
      tri.moveTo(0, 1.35);
      tri.lineTo(-1.25, -0.82);
      tri.lineTo(1.25, -0.82);
      tri.closePath();
      const geo = new THREE.ExtrudeGeometry(tri, {
        depth: 0.95,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.1,
        bevelSegments: 2,
      });
      geo.center();
      const mesh = shadow(new THREE.Mesh(geo, shapeMat));
      mesh.position.y = 1.12;
      bodyGroup.add(mesh);
    } else if (kind === 'pyramid') {
      const mesh = shadow(new THREE.Mesh(new THREE.ConeGeometry(1.38, 2.25, 4), shapeMat));
      mesh.position.y = 1.125;
      mesh.rotation.y = Math.PI / 4;
      bodyGroup.add(mesh);
    } else if (kind === 'cube') {
      const mesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.9), shapeMat));
      mesh.position.y = 0.95;
      bodyGroup.add(mesh);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.93, 1.93, 1.93)),
        new THREE.LineBasicMaterial({ color: '#ffffff' }),
      );
      edges.position.y = 0.95;
      bodyGroup.add(edges);
    } else if (kind === 'sphere') {
      bodyGroup.position.y = 1.05;
      const mesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.05, 22, 18), shapeMat));
      bodyGroup.add(mesh);
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.055, 8, 26), rimMat);
      bodyGroup.add(band);
    } else if (kind === 'cylinder') {
      const mesh = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.15, 22), shapeMat));
      mesh.position.y = 1.075;
      bodyGroup.add(mesh);
      const cap = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 24), rimMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.y = 2.14;
      bodyGroup.add(cap);
    } else if (kind === 'cone') {
      const mesh = shadow(new THREE.Mesh(new THREE.ConeGeometry(1.12, 2.35, 22), shapeMat));
      mesh.position.y = 1.175;
      bodyGroup.add(mesh);
      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.065, 8, 24), rimMat);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.08;
      bodyGroup.add(baseRing);
    } else if (kind === 'diamond') {
      const mesh = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(1.26, 0), shapeMat));
      mesh.scale.set(1, 1.18, 1);
      mesh.position.y = 1.48;
      bodyGroup.add(mesh);
    } else if (kind === 'star') {
      const star = new THREE.Shape();
      const outerR = 1.32;
      const innerR = 0.56;
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        const sx = Math.cos(a) * r;
        const sy = Math.sin(a) * r;
        if (i === 0) star.moveTo(sx, sy);
        else star.lineTo(sx, sy);
      }
      star.closePath();
      const geo = new THREE.ExtrudeGeometry(star, {
        depth: 0.62,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.08,
        bevelSegments: 2,
      });
      geo.center();
      const mesh = shadow(new THREE.Mesh(geo, shapeMat));
      mesh.position.y = 1.35;
      bodyGroup.add(mesh);
    } else if (kind === 'donut') {
      const mesh = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.38, 14, 26), shapeMat));
      mesh.position.y = 1.28;
      bodyGroup.add(mesh);
    } else {
      // heart
      const heart = new THREE.Shape();
      heart.moveTo(0, -1.0);
      heart.bezierCurveTo(0.15, -0.82, 1.25, -0.1, 1.25, 0.52);
      heart.bezierCurveTo(1.25, 1.12, 0.45, 1.32, 0, 0.72);
      heart.bezierCurveTo(-0.45, 1.32, -1.25, 1.12, -1.25, 0.52);
      heart.bezierCurveTo(-1.25, -0.1, -0.15, -0.82, 0, -1.0);
      const geo = new THREE.ExtrudeGeometry(heart, {
        depth: 0.66,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.08,
        bevelSegments: 2,
      });
      geo.center();
      const mesh = shadow(new THREE.Mesh(geo, shapeMat));
      mesh.position.y = 1.26;
      bodyGroup.add(mesh);
    }
  },
};

export default objectPlugin;
