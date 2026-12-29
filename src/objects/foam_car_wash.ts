import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

function createWashSignTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0c4a6e');
  bg.addColorStop(0.5, '#0369a1');
  bg.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Subtle diagonal gloss sheen
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, w, h * 0.44);

  ctx.fillStyle = '#f0f9ff';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
  ctx.shadowBlur = 12;
  ctx.fillText('CUCI MOBIL  •  CAR WASH', w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWashFloorGrateTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark wet concrete bay floor
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, h);

  // Recessed drain channels
  ctx.fillStyle = '#090d14';
  for (let y = 20; y < h - 16; y += 26) {
    ctx.fillRect(18, y, w - 36, 10);
  }

  // Brushed stainless grate slats
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  for (let x = 22; x < w - 18; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, h - 18);
    ctx.stroke();
  }

  // Wet cyan-white glossy reflection sheen
  const sheen = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.5);
  sheen.addColorStop(0.0, 'rgba(186, 230, 253, 0.42)');
  sheen.addColorStop(0.65, 'rgba(56, 189, 248, 0.22)');
  sheen.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Safety yellow entry wheel guide rails
  ctx.fillStyle = '#facc15';
  ctx.fillRect(8, 0, 10, h);
  ctx.fillRect(w - 18, 0, 10, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFoamCurtainTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Vertical cascading bubbly soap foam streaks
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, 'rgba(248, 252, 255, 0.92)');
  baseGrad.addColorStop(0.32, 'rgba(224, 242, 254, 0.72)');
  baseGrad.addColorStop(0.75, 'rgba(240, 249, 255, 0.45)');
  baseGrad.addColorStop(1.0, 'rgba(248, 252, 255, 0.12)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Dense organic soap suds & cascading rivulets
  let s = 777;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 42; i++) {
    const x = rand() * w;
    const width = 4 + rand() * 14;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + rand() * 0.45})`;
    ctx.fillRect(x, 0, width, h * (0.5 + rand() * 0.5));
  }
  for (let i = 0; i < 160; i++) {
    const bx = rand() * w;
    const by = rand() * h;
    const br = 3 + rand() * 11;
    const g = ctx.createRadialGradient(bx - br * 0.25, by - br * 0.25, 1, bx, by, br);
    g.addColorStop(0.0, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.65, 'rgba(224,242,254,0.55)');
    g.addColorStop(1.0, 'rgba(224,242,254,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createSprayFanTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Soft pressurized fan mist cone (tight at nozzle top -> wide frothy mist bottom)
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
  vGrad.addColorStop(0.28, 'rgba(224, 247, 255, 0.78)');
  vGrad.addColorStop(0.72, 'rgba(186, 230, 253, 0.44)');
  vGrad.addColorStop(1.0, 'rgba(186, 230, 253, 0.0)');
  ctx.fillStyle = vGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.44, 0);
  ctx.lineTo(w * 0.56, 0);
  ctx.lineTo(w * 0.98, h);
  ctx.lineTo(w * 0.02, h);
  ctx.closePath();
  ctx.fill();

  // High-velocity white spray streak fibers
  let s = 919;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 36; i++) {
    const spread = (rand() - 0.5) * 0.9;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.32 + rand() * 0.5})`;
    ctx.lineWidth = 1.5 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + spread * 12, rand() * 14);
    ctx.lineTo(w * 0.5 + spread * (w * 0.95), h * (0.65 + rand() * 0.35));
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createFloorSoapFoamTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  let s = 313;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 95; i++) {
    const x = 18 + rand() * (size - 36);
    const y = 18 + rand() * (size - 36);
    const r = 8 + rand() * 28;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0.0, 'rgba(248, 252, 255, 0.85)');
    g.addColorStop(0.6, 'rgba(224, 242, 254, 0.45)');
    g.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

const objectPlugin: ObjectPlugin = {
  order: 44,
  id: 'foam_car_wash',
  name: 'Cuci Mobil Berbusa',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#0284c7',
  defaultScale: 1,
  halfExtents: { x: 4.8, y: 4.4, z: 4.2 },
  mass: 2400,
  maxSpeed: 0,
  tags: ['cuci', 'busa', 'carwash', 'sabun', 'semprot', 'air', 'padam'],
  description: 'Terowongan cuci mobil otomatis dengan tirai busa sabun aktif, semprotan air bertekanan dari segala sisi, sikat rol berputar, serta pemadam asap/api.',
  build3D({ bodyGroup, trimMat }) {
    const steelMat = mat('#cbd5e1', 0.25, 0.78);
    const frameMat = mat('#1e293b', 0.36, 0.56);
    const fasciaMat = mat('#0284c7', 0.24, 0.35);
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.1,
      metalness: 0.25,
      transparent: true,
      opacity: 0.36,
    });
    const ledStripMat = mat('#38bdf8', 0.18, 0.1, {
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 1.0,
    });
    const nozzleMat = mat('#eab308', 0.25, 0.72); // realistic brass spray tips

    // Dark steel structural portal columns + concrete plinths
    for (const sx of [-4.35, 4.35]) {
      for (const sz of [-3.15, 0, 3.15]) {
        const plinth = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.86), mat('#475569', 0.78, 0.1)));
        plinth.position.set(sx, 0.17, sz);
        bodyGroup.add(plinth);

        const col = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.25, 0.46), frameMat));
        col.position.set(sx, 2.75, sz);
        bodyGroup.add(col);
      }

      // Side top longitudinal steel beam
      const beam = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 7.2), fasciaMat));
      beam.position.set(sx, 5.25, 0);
      bodyGroup.add(beam);

      // Tempered glass side splash guard panel
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.7, 5.9), glassMat);
      sideGlass.position.set(sx, 2.48, 0);
      bodyGroup.add(sideGlass);
    }

    // Sleek layered steel overhead canopy
    const roofDeck = shadow(new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.28, 7.4), frameMat));
    roofDeck.position.set(0, 5.05, 0);
    bodyGroup.add(roofDeck);

    const roofCanopy = shadow(new THREE.Mesh(new THREE.BoxGeometry(9.75, 0.58, 7.65), fasciaMat));
    roofCanopy.position.set(0, 5.45, 0);
    bodyGroup.add(roofCanopy);

    // Metallic overhead manifold unit housing water & soap tanks
    const pumpBox = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.68, 2.6), steelMat));
    pumpBox.position.set(0, 6.02, 0);
    bodyGroup.add(pumpBox);
    const soapTank = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.5, 14), mat('#38bdf8', 0.25, 0.25));
    soapTank.rotation.z = Math.PI / 2;
    soapTank.position.set(-1.3, 6.45, 0);
    bodyGroup.add(soapTank);
    const waterTank = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.5, 14), mat('#0284c7', 0.25, 0.25));
    waterTank.rotation.z = Math.PI / 2;
    waterTank.position.set(1.3, 6.45, 0);
    bodyGroup.add(waterTank);

    // Illuminated front & back "CUCI MOBIL • CAR WASH" sign fascia
    const signTex = createWashSignTexture();
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.22,
      metalness: 0.12,
      emissive: new THREE.Color('#38bdf8'),
      emissiveMap: signTex,
      emissiveIntensity: 0.42,
    });
    for (const sz of [-3.86, 3.86]) {
      const signPanel = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.05), signMat);
      signPanel.position.set(0, 5.46, sz);
      if (sz < 0) signPanel.rotation.y = Math.PI;
      bodyGroup.add(signPanel);

      const led = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.12, 0.08), ledStripMat);
      led.position.set(0, 4.92, sz);
      bodyGroup.add(led);
    }

    // ZONE 1 (Front Arch, z = +2.35): ACTIVE CASCADING SOAP FOAM CURTAIN ("SABUN")
    const foamPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 7.8, 12), steelMat);
    foamPipe.rotation.z = Math.PI / 2;
    foamPipe.position.set(0, 4.8, 2.35);
    bodyGroup.add(foamPipe);

    const foamCurtainTex = createFoamCurtainTexture();
    const foamCurtainMat = new THREE.MeshBasicMaterial({
      map: foamCurtainTex,
      color: '#f0f9ff',
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const foamCurtain = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.15), foamCurtainMat);
    foamCurtain.name = 'wash_foam_curtain';
    foamCurtain.position.set(0, 2.7, 2.35);
    bodyGroup.add(foamCurtain);

    // Subtle secondary angled foam waterfall sheet for depth
    const foamCurtainBack = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.6), foamCurtainMat);
    foamCurtainBack.position.set(0, 2.85, 2.02);
    bodyGroup.add(foamCurtainBack);

    // ZONE 2 (Center Bay, z = 0): Spinning Microfiber Scrub Brushes
    const makeBrush = (name: string, colorHex: string, x: number) => {
      const g = new THREE.Group();
      g.name = name;
      g.position.set(x, 2.28, 0);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.15, 10), trimMat);
      g.add(core);
      for (let i = 0; i < 7; i++) {
        const y = -1.75 + i * 0.58;
        const disc = shadow(
          new THREE.Mesh(
            new THREE.CylinderGeometry(0.88, 0.88, 0.46, 12),
            mat(i % 2 === 0 ? colorHex : '#f1f5f9', 0.62, 0.04),
          ),
        );
        disc.position.y = y;
        g.add(disc);
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(1.92, 0.2, 0.26),
          mat(colorHex, 0.55, 0.05),
        );
        fin.position.y = y;
        fin.rotation.y = (i * Math.PI) / 4;
        g.add(fin);
      }
      return g;
    };

    bodyGroup.add(makeBrush('wash_brush_l', '#0284c7', -3.05));
    bodyGroup.add(makeBrush('wash_brush_r', '#0284c7', 3.05));

    const topBrush = new THREE.Group();
    topBrush.name = 'wash_brush_top';
    topBrush.position.set(0, 4.22, 0);
    const tCore = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 6.2, 14), mat('#0ea5e9', 0.52, 0.08));
    tCore.rotation.z = Math.PI / 2;
    topBrush.add(tCore);
    for (let i = 0; i < 5; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.22, 1.72), mat('#f1f5f9', 0.62, 0.04));
      fin.rotation.x = (i * Math.PI) / 5;
      topBrush.add(fin);
    }
    bodyGroup.add(topBrush);

    // ZONE 3 (Rear & Side Arches, z = -2.15 & z = +1.1): PERMANENT VISIBLE HIGH-PRESSURE WATER SPRAY JETS!
    const sprayFanTex = createSprayFanTexture();
    const sprayFanMat = new THREE.MeshBasicMaterial({
      map: sprayFanTex,
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    const sprayGroup = new THREE.Group();
    sprayGroup.name = 'wash_spray_group';
    bodyGroup.add(sprayGroup);

    const addSprayJet = (pos: THREE.Vector3, rotX: number, rotZ: number, len = 3.2, width = 1.45) => {
      const jet = new THREE.Group();
      jet.position.copy(pos);
      jet.rotation.set(rotX, 0, rotZ);

      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(width, len), sprayFanMat);
      p1.position.y = -len * 0.5;
      const p2 = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.8, len), sprayFanMat);
      p2.position.y = -len * 0.5;
      p2.rotation.y = Math.PI / 2;
      jet.add(p1, p2);
      sprayGroup.add(jet);
    };

    // Left & Right stainless nozzle pipes + visible angled pressurized water fan jets shooting INWARD
    for (const sx of [-3.92, 3.92]) {
      const sign = sx < 0 ? 1 : -1;
      for (const sz of [-2.15, 1.15]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.6, 10), steelMat);
        pipe.position.set(sx, 2.55, sz);
        bodyGroup.add(pipe);

        for (let i = 0; i < 3; i++) {
          const ny = 1.25 + i * 1.15;
          const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.24, 8), nozzleMat);
          nozzle.rotation.z = sign * (Math.PI / 2);
          nozzle.position.set(sx + sign * 0.14, ny, sz);
          bodyGroup.add(nozzle);

          // Visible high-pressure water fan shooting straight inward toward vehicle center!
          addSprayJet(
            new THREE.Vector3(sx + sign * 0.22, ny, sz),
            0,
            sign * (Math.PI / 2 - 0.18),
            3.3,
            1.45,
          );
        }
      }
    }

    // Overhead cross rinse bar + 4 visible downward pressurized spray fan sheets
    const topPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 7.9, 12), steelMat);
    topPipe.rotation.z = Math.PI / 2;
    topPipe.position.set(0, 4.78, -2.15);
    bodyGroup.add(topPipe);
    for (const nx of [-2.4, -0.8, 0.8, 2.4]) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.24, 8), nozzleMat);
      tip.position.set(nx, 4.64, -2.15);
      bodyGroup.add(tip);

      addSprayJet(new THREE.Vector3(nx, 4.56, -2.15), 0.14, 0, 3.85, 1.8);
    }

    // Wet stainless steel drain grate floor + animated swirling soapy white foam layer
    const grateTex = createWashFloorGrateTexture();
    const wetPad = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 7.8),
      new THREE.MeshStandardMaterial({
        map: grateTex,
        roughness: 0.14,
        metalness: 0.38,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    wetPad.rotation.x = -Math.PI / 2;
    wetPad.position.y = 0.205;
    wetPad.receiveShadow = true;
    bodyGroup.add(wetPad);

    const floorFoamTex = createFloorSoapFoamTexture();
    const floorFoam = new THREE.Mesh(
      new THREE.PlaneGeometry(7.9, 7.2),
      new THREE.MeshBasicMaterial({
        map: floorFoamTex,
        color: '#f8fafc',
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    floorFoam.name = 'wash_floor_foam';
    floorFoam.rotation.x = -Math.PI / 2;
    floorFoam.position.y = 0.225;
    bodyGroup.add(floorFoam);
  },
};

export default objectPlugin;
