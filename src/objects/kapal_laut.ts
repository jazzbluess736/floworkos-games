import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { addDecalPlate, mat, shadow } from './shared.ts';

function createBoatHullGeometry(
  length: number,
  halfBeam: number,
  height: number,
  bowTaper = 0.42,
): THREE.ExtrudeGeometry {
  // 2D plan shape in (x, y) extruded along +Z then rotated so bow points toward -Z
  const halfL = length / 2;
  const bowStart = halfL * (1 - bowTaper);
  const shape = new THREE.Shape();
  shape.moveTo(-halfBeam * 0.88, -halfL); // stern left
  shape.lineTo(halfBeam * 0.88, -halfL); // stern right
  shape.lineTo(halfBeam, -halfL + 0.9);
  shape.lineTo(halfBeam, bowStart);
  shape.quadraticCurveTo(halfBeam * 0.88, halfL * 0.72, 0, halfL); // sleek pointed bow
  shape.quadraticCurveTo(-halfBeam * 0.88, halfL * 0.72, -halfBeam, bowStart);
  shape.lineTo(-halfBeam, -halfL + 0.9);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  // Extrude is in XY with depth along +Z; rotate -90° around X so shape +Y becomes -Z (bow forward)
  geo.rotateX(-Math.PI / 2);
  return geo;
}

const objectPlugin: ObjectPlugin = {
  order: 50,
  id: 'kapal_laut',
  name: 'Kapal Laut',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#f8fafc',
  defaultScale: 1,
  halfExtents: { x: 1.55, y: 1.45, z: 3.9 },
  mass: 8500,
  maxSpeed: 28,
  soundClass: 'truck',
  tags: ['kapal', 'laut', 'perahu', 'ship', 'boat', 'cruise'],
  description: 'Kapal laut modern dengan kabin anjungan, radar berputar, dan meriam haluan.',
  build3D({ rig, bodyGroup, paintMat, darkSteel, glassMat }) {
    // Red waterline keel (bottom hull)
    const keelGeo = createBoatHullGeometry(7.35, 1.38, 0.42, 0.44);
    const keel = shadow(new THREE.Mesh(keelGeo, mat('#b91c1c', 0.45, 0.12)));
    keel.position.set(0, 0.04, 0);
    bodyGroup.add(keel);

    // Main hull body (white/paintable freeboard)
    const hullGeo = createBoatHullGeometry(7.65, 1.52, 0.78, 0.44);
    const hull = shadow(new THREE.Mesh(hullGeo, paintMat));
    hull.position.set(0, 0.44, 0);
    bodyGroup.add(hull);

    // Navy accent hull stripe along upper shear line
    const stripeGeo = createBoatHullGeometry(7.68, 1.55, 0.16, 0.44);
    const stripe = new THREE.Mesh(stripeGeo, mat('#0c4a6e', 0.35, 0.25));
    stripe.position.set(0, 1.08, 0);
    bodyGroup.add(stripe);

    // Non-slip teak main deck inset
    const deckGeo = createBoatHullGeometry(7.0, 1.32, 0.08, 0.42);
    const deck = shadow(new THREE.Mesh(deckGeo, mat('#92623a', 0.78, 0.04)), false, true);
    deck.position.set(0, 1.24, 0.08);
    bodyGroup.add(deck);

    // Lower cabin superstructure
    const lowerCabin = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 2.9), paintMat));
    lowerCabin.position.set(0, 1.66, 0.75);
    bodyGroup.add(lowerCabin);

    // Upper bridge house
    const bridge = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.68, 1.75), paintMat));
    bridge.position.set(0, 2.34, 0.32);
    bodyGroup.add(bridge);

    // Panoramic dark tinted bridge windows (forward + sides)
    const winFront = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.36, 0.1), glassMat);
    winFront.position.set(0, 2.42, -0.54);
    bodyGroup.add(winFront);

    for (const s of [-1, 1]) {
      const winSide = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 1.35), glassMat);
      winSide.position.set(s * 0.88, 2.42, 0.35);
      bodyGroup.add(winSide);

      // Lower cabin portholes
      for (const pz of [0.1, 0.85, 1.6]) {
        const port = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10),
          glassMat,
        );
        port.rotation.z = Math.PI / 2;
        port.position.set(s * 1.07, 1.72, pz);
        bodyGroup.add(port);
      }

      // Stainless bow safety rail posts + bar
      for (const rz of [-1.2, -1.9, -2.5]) {
        const rx = s * (rz < -2.2 ? 0.68 : rz < -1.6 ? 1.1 : 1.32);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), mat('#e2e8f0', 0.2, 0.85));
        post.position.set(rx, 1.5, rz);
        bodyGroup.add(post);
      }

      // Twin exhaust funnels at rear deck
      const stack = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.48), mat('#1e293b', 0.5, 0.55)));
      stack.position.set(s * 0.58, 2.15, 2.15);
      bodyGroup.add(stack);
      const stackBand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.5), mat('#ef4444', 0.35, 0.2));
      stackBand.position.set(s * 0.58, 2.38, 2.15);
      bodyGroup.add(stackBand);
    }

    // Bridge roof cap
    const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.12, 1.98), mat('#0f172a', 0.4, 0.3)));
    roof.position.set(0, 2.72, 0.28);
    bodyGroup.add(roof);

    // Radar mast + rotating bar (pushed to rig.propellers)
    const mast = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.15, 8), mat('#cbd5e1', 0.28, 0.72)));
    mast.position.set(0, 3.3, 0.38);
    bodyGroup.add(mast);

    const radarPivot = new THREE.Group();
    radarPivot.position.set(0, 3.72, 0.38);
    const radarBar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.18), mat('#f8fafc', 0.25, 0.5));
    radarPivot.add(radarBar);
    bodyGroup.add(radarPivot);
    rig.propellers.push(radarPivot);

    // Glowing navigation lights: port red, starboard green, masthead white
    const navRed = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      mat('#ef4444', 0.2, 0.1, { emissive: new THREE.Color('#ef4444'), emissiveIntensity: 1.5 }),
    );
    navRed.position.set(-1.0, 2.74, -0.52);
    bodyGroup.add(navRed);

    const navGreen = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      mat('#22c55e', 0.2, 0.1, { emissive: new THREE.Color('#22c55e'), emissiveIntensity: 1.5 }),
    );
    navGreen.position.set(1.0, 2.74, -0.52);
    bodyGroup.add(navGreen);

    const mastLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      mat('#fefce8', 0.2, 0.1, { emissive: new THREE.Color('#fef08a'), emissiveIntensity: 1.8 }),
    );
    mastLight.position.set(0, 3.92, 0.38);
    bodyGroup.add(mastLight);
    rig.headlightMeshes.push(mastLight);

    // Bow spotlight
    const bowLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.18, 0.12),
      mat('#fffbe6', 0.2, 0.1, { emissive: new THREE.Color('#fff4cc'), emissiveIntensity: 0.6 }),
    );
    bowLight.position.set(0, 2.78, -0.68);
    bodyGroup.add(bowLight);
    rig.headlightMeshes.push(bowLight);

    // Bow-mounted Naval Cannon turret (matches Meriam Kapal weapon!)
    const turretBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.36, 12), darkSteel));
    turretBase.position.set(0, 1.44, -2.02);
    bodyGroup.add(turretBase);

    const turretDome = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.86), mat('#334155', 0.38, 0.68)));
    turretDome.position.set(0, 1.76, -2.0);
    bodyGroup.add(turretDome);

    for (const bx of [-0.14, 0.14]) {
      const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 1.55, 8), mat('#1e293b', 0.25, 0.85)));
      barrel.rotation.x = Math.PI / 2 - 0.12;
      barrel.position.set(bx, 1.82, -2.92);
      bodyGroup.add(barrel);
    }

    // Twin underwater stern propellers
    for (const px of [-0.52, 0.52]) {
      const propPivot = new THREE.Group();
      propPivot.position.set(px, 0.22, 3.82);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 8), mat('#d97706', 0.3, 0.8));
      hub.rotation.x = Math.PI / 2;
      propPivot.add(hub);
      const bladeA = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.04), mat('#d97706', 0.3, 0.8));
      const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.04), mat('#d97706', 0.3, 0.8));
      propPivot.add(bladeA, bladeB);
      bodyGroup.add(propPivot);
      rig.propellers.push(propPivot);
    }

    // White life ring buoy on side cabin
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 8, 16), mat('#f97316', 0.45, 0.05));
    buoy.rotation.y = Math.PI / 2;
    buoy.position.set(1.12, 1.72, 1.5);
    bodyGroup.add(buoy);

    addDecalPlate(rig, bodyGroup, 1.9, 0.45, new THREE.Vector3(1.56, 0.82, 0.35), Math.PI / 2);
  },
};

export default objectPlugin;
