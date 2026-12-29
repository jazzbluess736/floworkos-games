import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 18,
  id: "sheep",
  name: "Domba",
  category: "animal",
  interaction: "animal",
  defaultColor: "#e2e8f0",
  defaultScale: 1,
  halfExtents: { x: 0.38, y: 0.55, z: 0.65 },
  mass: 65,
  maxSpeed: 3.5,
  tags: ["hewan","domba","ternak"],
  description: "Domba berbulu tebal yang berkumpul di padang rumput.",
  build3D({ obj, rig, bodyGroup, paintMat }) {
    const cfg =
      obj.assetId === 'cow'
        ? { bw: 0.88, bh: 0.78, bl: 1.65, lh: 0.62, hy: 1.15, hw: 0.46, spot: '#1e293b' }
        : obj.assetId === 'horse'
          ? { bw: 0.7, bh: 0.68, bl: 1.75, lh: 0.88, hy: 1.48, hw: 0.34, spot: null }
          : obj.assetId === 'sheep'
            ? { bw: 0.68, bh: 0.56, bl: 1.0, lh: 0.42, hy: 0.78, hw: 0.3, spot: null }
            : { bw: 0.4, bh: 0.36, bl: 0.86, lh: 0.34, hy: 0.58, hw: 0.26, spot: null };

    const torso = shadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(cfg.bw, cfg.bh, cfg.bl),
        obj.assetId === 'sheep' ? mat(obj.color, 0.96, 0) : paintMat,
      ),
    );
    torso.position.set(0, cfg.lh + cfg.bh * 0.5, 0);
    bodyGroup.add(torso);

    if (cfg.spot) {
      const spot = new THREE.Mesh(new THREE.BoxGeometry(cfg.bw + 0.02, 0.34, 0.52), mat(cfg.spot, 0.85, 0));
      spot.position.set(0, cfg.lh + cfg.bh * 0.56, -0.1);
      bodyGroup.add(spot);
    }

    const head = shadow(new THREE.Mesh(new THREE.BoxGeometry(cfg.hw, cfg.hw * 0.95, cfg.hw * 1.15), obj.assetId === 'sheep' ? mat('#334155', 0.85, 0) : paintMat));
    head.position.set(0, cfg.hy, -cfg.bl * 0.56);
    bodyGroup.add(head);

    if (obj.assetId === 'horse') {
      const neck = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.32), paintMat));
      neck.position.set(0, cfg.lh + cfg.bh * 0.7, -cfg.bl * 0.42);
      neck.rotation.x = 0.45;
      bodyGroup.add(neck);
    }

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), mat('#334155', 0.8, 0));
    tail.position.set(0, cfg.lh + cfg.bh * 0.52, cfg.bl * 0.54);
    tail.rotation.x = 0.35;
    bodyGroup.add(tail);

    const legW = Math.max(0.09, cfg.bw * 0.2);
    for (const sx of [-cfg.bw * 0.34, cfg.bw * 0.34]) {
      for (const sz of [-cfg.bl * 0.36, cfg.bl * 0.36]) {
        const lp = new THREE.Group();
        lp.position.set(sx, cfg.lh, sz);
        const l = shadow(new THREE.Mesh(new THREE.BoxGeometry(legW, cfg.lh, legW), obj.assetId === 'sheep' ? mat('#334155', 0.85, 0) : paintMat));
        l.position.y = -cfg.lh * 0.5;
        lp.add(l);
        bodyGroup.add(lp);
        rig.limbs.push(lp);
      }
    }
  },
};

export default objectPlugin;
