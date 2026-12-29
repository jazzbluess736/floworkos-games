import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

function addBikeWheel(
  rig: { wheels: THREE.Object3D[]; frontSteerPivots: THREE.Object3D[] },
  parent: THREE.Object3D,
  zPos: number,
  radius: number,
  width: number,
  steerable: boolean,
): void {
  const tireMat = mat('#111827', 0.92, 0.06);
  const rimMat = mat('#e2e8f0', 0.26, 0.8);
  const accentMat = mat('#ef4444', 0.3, 0.45);

  const pivot = new THREE.Group();
  pivot.position.set(0, radius, zPos);

  const spinGroup = new THREE.Group();
  const tire = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat));
  tire.rotation.z = Math.PI / 2;
  spinGroup.add(tire);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.04, 14),
    rimMat,
  );
  rim.rotation.z = Math.PI / 2;
  spinGroup.add(rim);

  const spoke = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, radius * 0.14, radius * 1.0),
    accentMat,
  );
  spinGroup.add(spoke);

  pivot.add(spinGroup);
  parent.add(pivot);
  rig.wheels.push(spinGroup);
  if (steerable) rig.frontSteerPivots.push(pivot);
}

const objectPlugin: ObjectPlugin = {
  order: 54,
  id: 'gank_motor',
  name: 'Motor Gank',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#f97316',
  defaultScale: 1.08,
  halfExtents: { x: 0.65, y: 0.92, z: 1.55 },
  mass: 360,
  maxSpeed: 34,
  soundClass: 'sedan',
  tags: ['motor', 'gank', 'geng', 'biker', 'chopper', 'balap', 'tempur'],
  description: 'Motor jalanan agresif lengkap dengan pengendara gank motor berhelm visor, knalpot ganda, dan SMG Gank (E).',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, glassMat }) {
    const chromeMat = mat('#cbd5e1', 0.2, 0.88);
    const jacketMat = mat('#18181b', 0.62, 0.25);
    const jeanMat = mat('#1e3a8a', 0.78, 0.05);
    const headLightMat = mat('#fffbeb', 0.15, 0.05, {
      emissive: new THREE.Color('#fef08a'),
      emissiveIntensity: 1.6,
    });
    const tailLightMat = mat('#dc2626', 0.2, 0.08, {
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 1.6,
    });

    // Wheels (front steerable & chunky rear street tire)
    addBikeWheel(rig, root, -1.08, 0.42, 0.22, true);
    addBikeWheel(rig, root, 1.05, 0.44, 0.34, false);

    // Lower chassis & V-twin engine block
    const frame = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 1.68), darkSteel));
    frame.position.set(0, 0.56, 0.02);
    bodyGroup.add(frame);

    const engineBlock = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.74), chromeMat));
    engineBlock.position.set(0, 0.58, -0.05);
    bodyGroup.add(engineBlock);

    // Sculpted street fuel tank (recolorable via paintMat!)
    const tank = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.92), paintMat));
    tank.position.set(0, 0.96, -0.22);
    tank.rotation.x = 0.12;
    bodyGroup.add(tank);

    // Front fairing cowl & aggressive windscreen facing -Z
    const fairing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.54), paintMat));
    fairing.position.set(0, 1.06, -0.82);
    fairing.rotation.x = -0.3;
    bodyGroup.add(fairing);

    const visorShield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.14), glassMat);
    visorShield.position.set(0, 1.32, -0.78);
    visorShield.rotation.x = -0.55;
    bodyGroup.add(visorShield);

    // Raked chrome front fork tubes
    for (const s of [-0.18, 0.18]) {
      const fork = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.98, 10), chromeMat));
      fork.position.set(s, 0.78, -0.94);
      fork.rotation.x = -0.32;
      bodyGroup.add(fork);
    }

    // Wide street handlebars
    const bar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.96, 10), darkSteel));
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.24, -0.62);
    bodyGroup.add(bar);

    // Rear seat & sporty upswept tail fender
    const seat = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.78), jacketMat));
    seat.position.set(0, 0.88, 0.46);
    bodyGroup.add(seat);

    const tailCowling = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.62), paintMat));
    tailCowling.position.set(0, 0.98, 1.02);
    tailCowling.rotation.x = 0.24;
    bodyGroup.add(tailCowling);

    // Twin chrome swept exhaust pipes
    for (const s of [-0.32, 0.32]) {
      const pipe = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.25, 10), chromeMat));
      pipe.rotation.x = Math.PI / 2 - 0.18;
      pipe.position.set(s, 0.56, 0.68);
      bodyGroup.add(pipe);
    }

    // Glowing headlight & sharp rear brake light
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.1), headLightMat);
    headlight.position.set(0, 1.02, -1.1);
    bodyGroup.add(headlight);
    rig.headlightMeshes.push(headlight);

    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.1), tailLightMat);
    taillight.position.set(0, 1.04, 1.32);
    bodyGroup.add(taillight);
    rig.taillightMeshes.push(taillight);

    // Biker Gang Rider leaning forward on the saddle!
    const rider = new THREE.Group();
    rider.position.set(0, 0.94, 0.34);

    // Bent legs hugging the tank
    for (const s of [-0.28, 0.28]) {
      const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.52, 0.24), jeanMat));
      leg.position.set(s, -0.02, -0.18);
      leg.rotation.x = 0.55;
      rider.add(leg);
    }

    // Dark leather jacket torso with gang color stripe across back
    const torso = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.34), jacketMat));
    torso.position.set(0, 0.38, -0.16);
    torso.rotation.x = 0.42;
    rider.add(torso);

    const gangStripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.06), paintMat);
    gangStripe.position.set(0, 0.42, 0.02);
    gangStripe.rotation.x = 0.42;
    rider.add(gangStripe);

    // Arms reaching forward to handlebars
    for (const s of [-0.34, 0.34]) {
      const arm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), jacketMat));
      arm.position.set(s, 0.44, -0.56);
      arm.rotation.x = 1.08;
      arm.rotation.z = s < 0 ? 0.14 : -0.14;
      rider.add(arm);
    }

    // Helmet with dark tinted visor + aggressive mohawk crest
    const helmet = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.46), jacketMat));
    helmet.position.set(0, 0.88, -0.34);
    helmet.rotation.x = 0.22;
    rider.add(helmet);

    const helmetVisor = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.16, 0.12),
      mat('#ef4444', 0.15, 0.35, { emissive: new THREE.Color('#dc2626'), emissiveIntensity: 0.7 }),
    );
    helmetVisor.position.set(0, 0.88, -0.56);
    helmetVisor.rotation.x = 0.22;
    rider.add(helmetVisor);

    const mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.46), paintMat);
    mohawk.position.set(0, 1.15, -0.32);
    mohawk.rotation.x = 0.22;
    rider.add(mohawk);

    bodyGroup.add(rider);
  },
};

export default objectPlugin;
