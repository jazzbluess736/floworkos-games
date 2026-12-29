import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

let sharedRobloxFaceTex: THREE.CanvasTexture | null = null;

function getRobloxClassicFaceTex(): THREE.CanvasTexture {
  if (sharedRobloxFaceTex) return sharedRobloxFaceTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Transparent background so the yellow rounded head base shows cleanly
    ctx.clearRect(0, 0, size, size);

    // Iconic classic Roblox smile face: two crisp vertical dark oval eyes
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(size * 0.36, size * 0.38, size * 0.068, size * 0.115, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(size * 0.64, size * 0.38, size * 0.068, size * 0.115, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle tiny eye highlights (makes face crisp even at a distance)
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(size * 0.34, size * 0.33, size * 0.018, 0, Math.PI * 2);
    ctx.arc(size * 0.62, size * 0.33, size * 0.018, 0, Math.PI * 2);
    ctx.fill();

    // Wide iconic curved classic Roblox smile
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = size * 0.056;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.52, size * 0.225, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sharedRobloxFaceTex = tex;
  return tex;
}

const objectPlugin: ObjectPlugin = {
  order: 51,
  id: 'roblox_avatar',
  name: 'Karakter Roblox',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#0284c7',
  defaultScale: 1,
  halfExtents: { x: 0.55, y: 1.32, z: 0.55 },
  mass: 85,
  maxSpeed: 12,
  tags: ['roblox', 'noob', 'karakter', 'blok', 'bazoka', 'roket', 'pukul'],
  description: 'Karakter blok klasik bergaya Roblox lengkap dengan jalan khas, pukulan otomatis, dan Bazoka Blok (E).',
  build3D({ rig, bodyGroup, paintMat }) {
    // Authentic classic Roblox Noob palette (torso uses paintMat so color picker works too!)
    const yellowMat = mat('#facc15', 0.42, 0.04);
    const greenLegMat = mat('#65a30d', 0.48, 0.04);
    const gunMetal = mat('#1f2937', 0.35, 0.72);
    const oliveMat = mat('#3f6212', 0.55, 0.25);

    // Legs (classic R6 boxy green legs pivoted at hip y = 1.0 so feet sit cleanly at y = 0)
    const legOffsets = [-0.26, 0.26];
    const legNames = ['roblox_leg_l', 'roblox_leg_r'];
    legOffsets.forEach((xOff, i) => {
      const legPivot = new THREE.Group();
      legPivot.name = legNames[i];
      legPivot.position.set(xOff, 1.0, 0);
      const legMesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.49, 1.0, 0.5), greenLegMat));
      legMesh.position.y = -0.5;
      legPivot.add(legMesh);
      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    });

    // Torso (iconic classic bright blue blocky chest)
    const torso = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.0, 0.52), paintMat));
    torso.position.set(0, 1.5, 0);
    bodyGroup.add(torso);

    // Neck peg so head connects cleanly
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), yellowMat);
    neck.position.set(0, 2.04, 0);
    bodyGroup.add(neck);

    // Classic rounded cylindrical Roblox Head (with crisp top & bottom bevel rings)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.34, 0);
    const headCore = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 22), yellowMat));
    headGroup.add(headCore);
    const headTop = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.08, 22), yellowMat));
    headTop.position.y = 0.29;
    headGroup.add(headTop);
    const headBot = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.08, 22), yellowMat));
    headBot.position.y = -0.29;
    headGroup.add(headBot);

    // Classic smiling face decal wrapped seamlessly across the -Z forward side (theta centered at PI)
    const faceMat = new THREE.MeshBasicMaterial({
      map: getRobloxClassicFaceTex(),
      transparent: true,
      depthWrite: false,
    });
    const faceGeo = new THREE.CylinderGeometry(0.326, 0.326, 0.5, 18, 1, true, Math.PI - 0.88, 1.76);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    headGroup.add(faceMesh);
    bodyGroup.add(headGroup);

    // Arms (classic R6 yellow arms pivoted at shoulders y = 1.92)
    // Left arm (swings opposite legL)
    const armLPivot = new THREE.Group();
    armLPivot.name = 'roblox_arm_l';
    armLPivot.position.set(-0.77, 1.92, 0);
    const armLMesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.98, 0.48), yellowMat));
    armLMesh.position.y = -0.44;
    armLPivot.add(armLMesh);
    bodyGroup.add(armLPivot);
    rig.limbs.push(armLPivot);

    // Right arm (holds heavy shoulder-mounted Bazoka Blok aimed straight ahead when rotation.x = +1.46!)
    const armRPivot = new THREE.Group();
    armRPivot.name = 'roblox_arm_r';
    armRPivot.position.set(0.77, 1.92, 0);
    const armRMesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.98, 0.48), yellowMat));
    armRMesh.position.y = -0.44;
    armRPivot.add(armRMesh);

    // Heavy Bazoka Blok aligned along armRPivot local Y (when arm rotates +PI/2: -Y -> forward -Z, -Z -> up +Y!)
    const bazooka = new THREE.Group();
    bazooka.name = 'roblox_bazooka';
    bazooka.position.set(0.02, -0.42, -0.34);

    // Main olive-drab steel launcher tube
    const tube = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.05, 16), oliveMat));
    bazooka.add(tube);

    // Heavy front muzzle collar
    const frontCollar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 16), gunMetal));
    frontCollar.position.set(0, -0.96, 0);
    bazooka.add(frontCollar);

    // Bold yellow/orange hazard stripe ring near muzzle
    const hazardBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.195, 0.16, 16),
      mat('#f59e0b', 0.35, 0.18),
    );
    hazardBand.position.set(0, -0.66, 0);
    bazooka.add(hazardBand);

    // Middle grip collar + trigger grip clutched by right yellow hand
    const midBand = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.24, 14), gunMetal));
    midBand.position.set(0, -0.22, 0);
    bazooka.add(midBand);

    const gripRear = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.34), gunMetal));
    gripRear.position.set(0, -0.22, 0.2);
    bazooka.add(gripRear);

    const gripFront = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.28), gunMetal));
    gripFront.position.set(0, -0.58, 0.2);
    bazooka.add(gripFront);

    // Flared rear exhaust blast cone (RPG-style backblast vent)
    const rearCone = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.38, 16), gunMetal));
    rearCone.position.set(0, 1.16, 0);
    bazooka.add(rearCone);

    // Top iron/reflex sight rail (local -Z points UP +Y when arm raised!)
    const sightBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.16), gunMetal));
    sightBase.position.set(-0.08, -0.35, -0.22);
    bazooka.add(sightBase);
    const sightLens = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.1),
      mat('#ef4444', 0.2, 0.1, { emissive: new THREE.Color('#ef4444'), emissiveIntensity: 1.4 }),
    );
    sightLens.position.set(-0.08, -0.5, -0.25);
    bazooka.add(sightLens);

    // Oversized glowing rocket warhead peeking boldly out the front muzzle (-Y = forward -Z!)
    const warheadShaft = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 12), mat('#cbd5e1', 0.25, 0.78)));
    warheadShaft.position.set(0, -1.16, 0);
    bazooka.add(warheadShaft);

    const warheadTip = shadow(
      new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.42, 14),
        mat('#dc2626', 0.25, 0.2, { emissive: new THREE.Color('#f97316'), emissiveIntensity: 0.9 }),
      ),
    );
    // Point cone tip toward local -Y (becomes forward -Z!)
    warheadTip.rotation.x = Math.PI;
    warheadTip.position.set(0, -1.44, 0);
    bazooka.add(warheadTip);

    armRPivot.add(bazooka);
    // Start in bold Roblox bazooka-aiming stance (straight forward toward -Z!)
    armRPivot.rotation.x = 1.46;
    bodyGroup.add(armRPivot);
    rig.limbs.push(armRPivot);
  },
};

export default objectPlugin;
