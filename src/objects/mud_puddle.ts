import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';

function createMudRoadTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Rich thick chocolate-brown muddy road patch with feathered outer edge
  const bankGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.16, w * 0.5, h * 0.5, h * 0.49);
  bankGrad.addColorStop(0.0, 'rgba(72, 42, 18, 1.0)');
  bankGrad.addColorStop(0.45, 'rgba(98, 60, 28, 0.98)');
  bankGrad.addColorStop(0.76, 'rgba(116, 76, 40, 0.85)');
  bankGrad.addColorStop(0.92, 'rgba(116, 76, 40, 0.35)');
  bankGrad.addColorStop(1.0, 'rgba(116, 76, 40, 0.0)');
  ctx.fillStyle = bankGrad;
  ctx.fillRect(0, 0, w, h);

  // Organic mud splatters splayed across asphalt entrance & exit
  let s = 421;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 48; i++) {
    const sx = w * (0.14 + rand() * 0.72);
    const sy = h * (0.06 + rand() * 0.88);
    const r = 6 + rand() * 20;
    const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
    sg.addColorStop(0, i % 3 === 0 ? 'rgba(54, 31, 13, 0.95)' : 'rgba(128, 86, 46, 0.72)');
    sg.addColorStop(1, 'rgba(72, 42, 18, 0.0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.1, r * (0.7 + rand() * 0.7), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep glossy water-filled tire ruts running along the road
  for (const rx of [w * 0.33, w * 0.67]) {
    const rut = ctx.createLinearGradient(rx - 28, 0, rx + 28, 0);
    rut.addColorStop(0, 'rgba(38,22,10,0)');
    rut.addColorStop(0.28, 'rgba(42,24,10,0.88)');
    rut.addColorStop(0.5, 'rgba(24,14,6,0.96)');
    rut.addColorStop(0.72, 'rgba(42,24,10,0.88)');
    rut.addColorStop(1, 'rgba(38,22,10,0)');
    ctx.fillStyle = rut;
    ctx.fillRect(rx - 28, h * 0.05, 56, h * 0.9);

    // Subtle murky sky-reflection highlight down center of wet rut
    ctx.fillStyle = 'rgba(166, 138, 108, 0.48)';
    ctx.fillRect(rx - 6, h * 0.14, 12, h * 0.72);
  }

  // Standing murky reflective water puddles inside the trench
  const pools: [number, number, number, number][] = [
    [w * 0.48, h * 0.34, 54, 72],
    [w * 0.38, h * 0.62, 48, 60],
    [w * 0.63, h * 0.56, 42, 54],
  ];
  for (const [px, py, prx, pry] of pools) {
    const pg = ctx.createRadialGradient(px - 10, py - 12, 4, px, py, Math.max(prx, pry));
    pg.addColorStop(0.0, 'rgba(176, 154, 126, 0.72)');
    pg.addColorStop(0.45, 'rgba(58, 36, 18, 0.88)');
    pg.addColorStop(1.0, 'rgba(58, 36, 18, 0.0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(px, py, prx, pry, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMudSignTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('JALAN', 0, -24);
  ctx.fillText('BECEK', 0, 24);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const objectPlugin: ObjectPlugin = {
  order: 45,
  id: 'mud_puddle',
  name: 'Jalan Becek',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#6b4226',
  defaultScale: 1,
  halfExtents: { x: 5.0, y: 0.3, z: 7.8 },
  mass: 500,
  maxSpeed: 0,
  tags: ['becek', 'lumpur', 'kotor', 'mud', 'jalan', 'genangan'],
  description: 'Jalan tanah becek berlumpur lengkap dengan rambu peringatan — mobil yang lewat akan memercikkan lumpur dan berubah kotor.',
  build3D({ bodyGroup }) {
    const tex = createMudRoadTexture();
    const mudMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      roughness: 0.08,
      metalness: 0.32,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 16.5), mudMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 0.22;
    plane.receiveShadow = true;
    bodyGroup.add(plane);

    // Compact yellow/black road warning sign "JALAN BECEK" mounted on the outer shoulder (clear of traffic)
    const signGroup = new THREE.Group();
    signGroup.position.set(4.8, 0.18, 4.6);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 2.7, 8),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.75 }),
    );
    post.position.y = 1.35;
    signGroup.add(post);

    const signTex = createMudSignTexture();
    const diamond = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.45, 0.09),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.32, metalness: 0.1 }),
    );
    diamond.position.y = 2.85;
    diamond.rotation.z = -Math.PI / 4;
    signGroup.add(diamond);
    bodyGroup.add(signGroup);
  },
};

export default objectPlugin;
