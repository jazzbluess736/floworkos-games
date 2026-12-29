import * as THREE from 'three';

/** Generates a subtle tileable terrain micro-detail bump & albedo texture */
export function createTerrainDetailTexture(maxAnisotropy = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#e5e5e5';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Seeded pseudo-random speckles for organic micro-relief
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    const shade = 212 + Math.floor(rand() * 38);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, y, r, r);

    const bShade = 95 + Math.floor(rand() * 70);
    bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bCtx.fillRect(x, y, r, r);
  }

  // Soft organic patches
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 8 + rand() * 20;
    const alpha = 0.05 + rand() * 0.08;
    const isLight = rand() > 0.5;
    ctx.fillStyle = isLight ? `rgba(255,255,255,${alpha})` : `rgba(180,180,180,${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 22);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(22, 22);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/** Generates asphalt road texture with crisp center dashed line and shoulder stripes */
export function createRoadTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#313742';
  ctx.fillRect(0, 0, w, h);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4000; i++) {
    const shade = 42 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // Side shoulder stripes
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(16, 0, 8, h);
  ctx.fillRect(w - 24, 0, 8, h);

  // Dashed center line
  ctx.fillStyle = '#fbbf24';
  for (let y = 18; y < h; y += 96) {
    ctx.fillRect(w / 2 - 5, y, 10, 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Generates wooden crate slats texture */
export function createCrateTexture(): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b47b3d';
  ctx.fillRect(0, 0, s, s);

  ctx.fillStyle = '#9a652d';
  for (let y = 0; y < s; y += 22) {
    ctx.fillRect(0, y, s, 3);
  }

  ctx.strokeStyle = '#7c4d1e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, s - 10, s - 10);

  ctx.beginPath();
  ctx.moveTo(10, 10);
  ctx.lineTo(s - 10, s - 10);
  ctx.moveTo(s - 10, 10);
  ctx.lineTo(10, s - 10);
  ctx.lineWidth = 7;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generates radial contact shadow texture for grounded objects */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generates dynamic 3D decal label texture for vehicles/objects */
export function createDecalTexture(text: string, bgHex = '#111827'): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.globalAlpha = 0.0;
  ctx.clearRect(0, 0, w, h);
  ctx.globalAlpha = 1.0;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(10, 18, w - 20, h - 36);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 18, w - 20, h - 36);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 50px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 18), w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
