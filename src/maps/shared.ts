import type { SceneObject, TerrainState, VisualSettings, Waypoint } from '../sim/types.ts';
import { getObjectPlugin, OBJECT_PLUGINS } from '../objects/registry.ts';
import { ALPHABET_LETTERS, generateMapWideScatterPoints, SHAPE_DEFS } from '../sim/pluggable.ts';
import { getNumberWordEn, getNumberWordId, NUMBER_VALUES } from '../sim/edu.ts';

export const DEFAULT_MAP_VISUAL: VisualSettings = {
  timeOfDay: 'siang',
  weather: 'cerah',
  exposure: 1.08,
  contrast: 1.04,
  saturation: 1.08,
  sunAzimuth: 52,
  sunElevation: 48,
  sunIntensity: 2.1,
  shadowStrength: 0.72,
  shadowSoftness: 3,
  fogDistance: 320,
  tiltShift: false,
};

let mapIdCounter = 1;
export function createMapObjectId(prefix: string): string {
  mapIdCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${mapIdCounter}`;
}

export function spawnObj(
  assetId: string,
  pos: { x: number; y: number; z: number },
  overrides: Partial<SceneObject> = {},
): SceneObject {
  const item = getObjectPlugin(assetId) ?? OBJECT_PLUGINS[0];
  return {
    id: overrides.id ?? createMapObjectId(item.id),
    name: overrides.name ?? item.name,
    assetId: item.id,
    category: overrides.category ?? item.category,
    interaction: overrides.interaction ?? item.interaction,
    position: { ...pos },
    rotationY: overrides.rotationY ?? 0,
    scale: overrides.scale ?? item.defaultScale,
    color: overrides.color ?? item.defaultColor,
    decalText: overrides.decalText ?? '',
    visible: overrides.visible ?? true,
    isMainVehicle: overrides.isMainVehicle ?? false,
    isSecondaryVehicle: overrides.isSecondaryVehicle ?? false,
    customModelKey: overrides.customModelKey,
    eduColorName: overrides.eduColorName,
    eduLabelEn: overrides.eduLabelEn,
    waypoints: overrides.waypoints ? overrides.waypoints.map((w) => ({ ...w })) : [],
    halfExtents: { ...item.halfExtents },
    mass: item.mass,
    maxSpeed: item.maxSpeed,
    soundClass: item.soundClass,
    hitchedToId: overrides.hitchedToId ?? null,
  };
}

export const RAINBOW_HEX = [
  '#ef4444',
  '#f97316',
  '#facc15',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#a855f7',
  '#ec4899',
];

function bilinearHeight(terrain: TerrainState, x: number, z: number): number {
  const half = terrain.size * 0.5;
  const u = Math.max(0, Math.min(1, (x + half) / terrain.size));
  const v = Math.max(0, Math.min(1, (z + half) / terrain.size));
  const maxIdx = terrain.res - 1;
  const gx = u * maxIdx;
  const gz = v * maxIdx;
  const x0 = Math.floor(gx);
  const z0 = Math.floor(gz);
  const x1 = Math.min(maxIdx, x0 + 1);
  const z1 = Math.min(maxIdx, z0 + 1);
  const fx = gx - x0;
  const fz = gz - z0;
  const h00 = terrain.heights[z0 * terrain.res + x0] ?? 0;
  const h10 = terrain.heights[z0 * terrain.res + x1] ?? 0;
  const h01 = terrain.heights[z1 * terrain.res + x0] ?? 0;
  const h11 = terrain.heights[z1 * terrain.res + x1] ?? 0;
  const a = h00 + (h10 - h00) * fx;
  const b = h01 + (h11 - h01) * fx;
  return a + (b - a) * fz;
}

export function makeOvalLoop(
  rx: number,
  rz: number,
  count: number,
  yOffset = 0,
  terrain?: TerrainState,
): Waypoint[] {
  const pts: Waypoint[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const x = Number((Math.cos(a) * rx).toFixed(1));
    const z = Number((Math.sin(a) * rz).toFixed(1));
    const y = yOffset > 0 ? yOffset : terrain ? bilinearHeight(terrain, x, z) : 0;
    pts.push({ x, y, z });
  }
  return pts;
}

export function rotateWaypoints(pts: Waypoint[], offset: number): Waypoint[] {
  const n = pts.length;
  const k = ((offset % n) + n) % n;
  return [...pts.slice(k), ...pts.slice(0, k)];
}

export function populateStandardMapProps(
  list: SceneObject[],
  mapSize: number,
  seedBase: number,
  tunnelSpec: { x: number; z: number; rotationY: number },
): SceneObject[] {
  const findClearPropSpot = (baseX: number, baseZ: number, pad: number): { x: number; z: number } => {
    const isBlocked = (tx: number, tz: number) =>
      list.some((o) => {
        if (o.assetId === 'road_strip' || o.assetId === 'hot_air_balloon' || o.assetId === 'ring_gate') return false;
        const r = Math.max(o.halfExtents.x, o.halfExtents.z) * o.scale + pad;
        return Math.hypot(o.position.x - tx, o.position.z - tz) < r;
      });
    if (!isBlocked(baseX, baseZ)) return { x: baseX, z: baseZ };
    for (let step = 1; step <= 18; step++) {
      const ang = step * 0.9;
      const dist = 2.8 + step * 1.4;
      const tx = Number((baseX + Math.cos(ang) * dist).toFixed(1));
      const tz = Number((baseZ + Math.sin(ang) * dist).toFixed(1));
      if (!isBlocked(tx, tz)) return { x: tx, z: tz };
    }
    return { x: baseX, z: baseZ };
  };

  // 48 colorful giant physics balls
  generateMapWideScatterPoints(48, mapSize, seedBase + 101, 10).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 1.9);
    list.push(
      spawnObj('physics_ball', { x: spot.x, y: 0, z: spot.z }, {
        name: `Bola Warna #${i + 1}`,
        color: RAINBOW_HEX[i % RAINBOW_HEX.length],
        scale: i % 4 === 0 ? 1.45 : i % 2 === 0 ? 1.18 : 1.0,
      }),
    );
  });

  // 64 destructible colorful crates
  generateMapWideScatterPoints(64, mapSize, seedBase + 207, 11).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 1.6);
    list.push(
      spawnObj('crate', { x: spot.x, y: 0, z: spot.z }, {
        name: `Kotak Warna #${i + 1}`,
        color: RAINBOW_HEX[(i * 3) % RAINBOW_HEX.length],
        rotationY: (i * 0.7) % Math.PI,
      }),
    );
  });

  // 22 trees
  generateMapWideScatterPoints(22, mapSize, seedBase + 313, 18).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 2.8);
    list.push(
      spawnObj(i % 2 === 0 ? 'oak_tree' : 'pine_tree', { x: spot.x, y: 0, z: spot.z }, {
        name: i % 2 === 0 ? `Pohon Rindang #${i + 1}` : `Pohon Pinus #${i + 1}`,
        scale: 0.9 + (i % 4) * 0.14,
      }),
    );
  });

  // 16 animals
  const animalKinds = ['cow', 'sheep', 'horse', 'dog'] as const;
  const animalNames: Record<string, string> = { cow: 'Sapi', sheep: 'Domba', horse: 'Kuda', dog: 'Anjing' };
  generateMapWideScatterPoints(16, mapSize, seedBase + 419, 13).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 2.0);
    const kind = animalKinds[i % animalKinds.length];
    list.push(
      spawnObj(kind, { x: spot.x, y: 0, z: spot.z }, {
        name: `${animalNames[kind]} #${i + 1}`,
        rotationY: (i * 1.1) % (Math.PI * 2),
      }),
    );
  });

  // 12 people & robots
  const shirtColors = ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#ec4899', '#a855f7', '#f97316', '#06b6d4'];
  generateMapWideScatterPoints(12, mapSize, seedBase + 521, 12).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 1.5);
    list.push(
      spawnObj(i % 4 === 0 ? 'robot_unit' : 'citizen', { x: spot.x, y: 0, z: spot.z }, {
        name: i % 4 === 0 ? `Robot #${i + 1}` : `Warga #${i + 1}`,
        color: shirtColors[i % shirtColors.length],
        rotationY: (i * 0.8) % (Math.PI * 2),
      }),
    );
  });

  // 52 Alphabet Blocks (2 FULL A–Z sets)
  generateMapWideScatterPoints(52, mapSize, seedBase + 617, 13).forEach((pt, i) => {
    const ch = ALPHABET_LETTERS[i % ALPHABET_LETTERS.length];
    const spot = findClearPropSpot(pt.x, pt.z, 2.2);
    list.push(
      spawnObj('letter_block', { x: spot.x, y: 0, z: spot.z }, {
        name: `Huruf ${ch}`,
        decalText: ch,
        color: RAINBOW_HEX[i % RAINBOW_HEX.length],
        eduColorName: `HURUF ${ch}`,
        eduLabelEn: `LETTER ${ch}`,
        rotationY: (i * 0.45) % (Math.PI * 2),
      }),
    );
  });

  // Starter A, B, C row
  const starterLetters: [string, number, number, string][] = [
    ['A', -7.8, -3.5, '#ef4444'],
    ['B', 7.2, -6.0, '#3b82f6'],
    ['C', -7.8, -13.0, '#22c55e'],
  ];
  starterLetters.forEach(([ch, lx, lz, col]) => {
    const spot = findClearPropSpot(lx, lz, 1.4);
    list.push(
      spawnObj('letter_block', { x: spot.x, y: 0, z: spot.z }, {
        name: `Letter ${ch}`,
        decalText: ch,
        color: col,
        eduColorName: `LETTER ${ch}`,
        eduLabelEn: `LETTER ${ch}`,
        rotationY: 0.12,
      }),
    );
  });

  // 30 3D Educational Shapes
  generateMapWideScatterPoints(30, mapSize, seedBase + 733, 14).forEach((pt, i) => {
    const def = SHAPE_DEFS[i % SHAPE_DEFS.length];
    const spot = findClearPropSpot(pt.x, pt.z, 2.2);
    list.push(
      spawnObj('shape_block', { x: spot.x, y: 0, z: spot.z }, {
        name: def.labelEn,
        decalText: def.id,
        color: def.defaultColor,
        eduColorName: def.labelId.toUpperCase(),
        eduLabelEn: def.labelEn.toUpperCase(),
        rotationY: (i * 0.55) % (Math.PI * 2),
      }),
    );
  });

  // Starter shapes
  const starterShapes: [string, number, number][] = [
    ['triangle', 7.8, -14.5],
    ['star', -10.5, -20.0],
    ['heart', 8.5, -23.0],
  ];
  starterShapes.forEach(([shapeId, sx, sz]) => {
    const def = SHAPE_DEFS.find((d) => d.id === shapeId) ?? SHAPE_DEFS[0];
    const spot = findClearPropSpot(sx, sz, 1.6);
    list.push(
      spawnObj('shape_block', { x: spot.x, y: 0, z: spot.z }, {
        name: def.labelEn,
        decalText: def.id,
        color: def.defaultColor,
        eduColorName: def.labelId.toUpperCase(),
        eduLabelEn: def.labelEn.toUpperCase(),
        scale: 1.15,
      }),
    );
  });

  // 20 Number Blocks (1–20)
  generateMapWideScatterPoints(20, mapSize, seedBase + 859, 14).forEach((pt, i) => {
    const n = NUMBER_VALUES[i % NUMBER_VALUES.length];
    const spot = findClearPropSpot(pt.x, pt.z, 2.2);
    list.push(
      spawnObj('number_block', { x: spot.x, y: 0, z: spot.z }, {
        name: `Number ${n}`,
        decalText: String(n),
        color: RAINBOW_HEX[(i + 1) % RAINBOW_HEX.length],
        eduColorName: getNumberWordId(n).toUpperCase(),
        eduLabelEn: getNumberWordEn(n).toUpperCase(),
        rotationY: (i * 0.4) % (Math.PI * 2),
      }),
    );
  });

  // Starter Numbers 1, 2, 3
  const starterNums: [number, number, number, string][] = [
    [1, -6.5, -18.5, '#3b82f6'],
    [2, 6.8, -21.5, '#f97316'],
    [3, -6.5, -27.0, '#a855f7'],
  ];
  starterNums.forEach(([n, nx, nz, col]) => {
    const spot = findClearPropSpot(nx, nz, 1.4);
    list.push(
      spawnObj('number_block', { x: spot.x, y: 0, z: spot.z }, {
        name: `Number ${n}`,
        decalText: String(n),
        color: col,
        eduColorName: getNumberWordId(n).toUpperCase(),
        eduLabelEn: getNumberWordEn(n).toUpperCase(),
        rotationY: 0.08,
      }),
    );
  });

  // Rainbow Color Tunnel / Car Wash
  list.push(
    spawnObj('color_tunnel', { x: tunnelSpec.x, y: 0, z: tunnelSpec.z }, {
      name: 'Terowongan Warna',
      color: '#ec4899',
      rotationY: tunnelSpec.rotationY,
    }),
  );

  return list;
}

export function enrichKidsPreset(
  objs: SceneObject[],
  terrain: TerrainState,
  trackRx: number,
  trackRz: number,
): SceneObject[] {
  const findClearSpot = (bx: number, bz: number, pad: number): { x: number; z: number } => {
    const blocked = (tx: number, tz: number) =>
      objs.some((o) => {
        if (o.assetId === 'road_strip' || o.assetId === 'hot_air_balloon' || o.assetId === 'ring_gate') return false;
        const r = Math.max(o.halfExtents.x, o.halfExtents.z) * o.scale + pad;
        return Math.hypot(o.position.x - tx, o.position.z - tz) < r;
      });
    if (!blocked(bx, bz)) return { x: bx, z: bz };
    for (let s = 1; s <= 12; s++) {
      const ang = s * 0.9;
      const dist = 2.4 + s * 0.9;
      const tx = Number((bx + Math.cos(ang) * dist).toFixed(1));
      const tz = Number((bz + Math.sin(ang) * dist).toFixed(1));
      if (!blocked(tx, tz)) return { x: tx, z: tz };
    }
    return { x: bx, z: bz };
  };

  generateMapWideScatterPoints(40, terrain.size, Math.round(trackRx * 13 + trackRz * 7), 8).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 1.8);
    objs.push(
      spawnObj('physics_ball', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: `Bola Ceria #${i + 1}`,
        color: RAINBOW_HEX[i % RAINBOW_HEX.length],
        scale: i % 3 === 0 ? 1.45 : 1.12,
      }),
    );
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const offset = i % 2 === 0 ? -5.8 : 6.2;
    const spot = findClearSpot(Math.cos(a) * (trackRx + offset), Math.sin(a) * (trackRz + offset), 1.8);
    objs.push(
      spawnObj('physics_ball', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: `Bola Jalur #${i + 1}`,
        color: RAINBOW_HEX[(i + 2) % RAINBOW_HEX.length],
        scale: 1.35,
      }),
    );
  }

  generateMapWideScatterPoints(56, terrain.size, Math.round(trackRx * 19 + trackRz * 11), 8).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 1.6);
    objs.push(
      spawnObj('crate', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: `Kotak #${i + 1}`,
        color: RAINBOW_HEX[(i * 3) % RAINBOW_HEX.length],
        rotationY: (i * 0.65) % Math.PI,
      }),
    );
  });

  generateMapWideScatterPoints(20, terrain.size, Math.round(trackRx * 23 + trackRz * 5), 14).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 2.8);
    objs.push(
      spawnObj(i % 2 === 0 ? 'oak_tree' : 'pine_tree', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: i % 2 === 0 ? `Pohon #${i + 1}` : `Pinus #${i + 1}`,
        scale: 0.92 + (i % 4) * 0.14,
      }),
    );
  });

  const animals = ['cow', 'sheep', 'horse', 'dog'] as const;
  generateMapWideScatterPoints(14, terrain.size, Math.round(trackRx * 29 + trackRz * 3), 10).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 2.0);
    objs.push(
      spawnObj(animals[i % animals.length], { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: `Hewan #${i + 1}`,
        rotationY: (i * 1.1) % (Math.PI * 2),
      }),
    );
  });

  generateMapWideScatterPoints(12, terrain.size, Math.round(trackRx * 31 + trackRz * 17), 9).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 1.6);
    objs.push(
      spawnObj(i % 3 === 0 ? 'robot_unit' : 'citizen', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: `Warga #${i + 1}`,
        color: RAINBOW_HEX[(i + 2) % RAINBOW_HEX.length],
        rotationY: (i * 0.9) % (Math.PI * 2),
      }),
    );
  });

  generateMapWideScatterPoints(52, terrain.size, Math.round(trackRx * 37 + trackRz * 19), 9).forEach((pt, i) => {
    const ch = ALPHABET_LETTERS[i % ALPHABET_LETTERS.length];
    const spot = findClearSpot(pt.x, pt.z, 2.1);
    objs.push(
      spawnObj('letter_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: `Huruf ${ch}`,
        decalText: ch,
        color: RAINBOW_HEX[i % RAINBOW_HEX.length],
        eduColorName: `HURUF ${ch}`,
        eduLabelEn: `LETTER ${ch}`,
        rotationY: (i * 0.5) % (Math.PI * 2),
      }),
    );
  });

  for (let i = 0; i < 4; i++) {
    const ch = ALPHABET_LETTERS[i];
    const a = (i / 4) * Math.PI * 2 + 0.08;
    const offset = i % 2 === 0 ? 5.2 : -5.2;
    const spot = findClearSpot(Math.cos(a) * (trackRx + offset), Math.sin(a) * (trackRz + offset), 1.8);
    objs.push(
      spawnObj('letter_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: `Huruf ${ch}`,
        decalText: ch,
        color: RAINBOW_HEX[(i * 2) % RAINBOW_HEX.length],
        eduColorName: `HURUF ${ch}`,
        eduLabelEn: `LETTER ${ch}`,
        scale: 1.15,
      }),
    );
  }

  generateMapWideScatterPoints(30, terrain.size, Math.round(trackRx * 43 + trackRz * 23), 9).forEach((pt, i) => {
    const def = SHAPE_DEFS[i % SHAPE_DEFS.length];
    const spot = findClearSpot(pt.x, pt.z, 2.2);
    objs.push(
      spawnObj('shape_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: def.labelEn,
        decalText: def.id,
        color: def.defaultColor,
        eduColorName: def.labelId.toUpperCase(),
        eduLabelEn: def.labelEn.toUpperCase(),
        rotationY: (i * 0.6) % (Math.PI * 2),
      }),
    );
  });

  ['triangle', 'star', 'diamond', 'heart'].forEach((sid, i) => {
    const def = SHAPE_DEFS.find((d) => d.id === sid) ?? SHAPE_DEFS[0];
    const a = (i / 4) * Math.PI * 2 + 0.45;
    const offset = i % 2 === 0 ? -5.0 : 5.0;
    const spot = findClearSpot(Math.cos(a) * (trackRx + offset), Math.sin(a) * (trackRz + offset), 1.9);
    objs.push(
      spawnObj('shape_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: def.labelEn,
        decalText: def.id,
        color: def.defaultColor,
        eduColorName: def.labelId.toUpperCase(),
        eduLabelEn: def.labelEn.toUpperCase(),
        scale: 1.2,
      }),
    );
  });

  generateMapWideScatterPoints(20, terrain.size, Math.round(trackRx * 53 + trackRz * 29), 9).forEach((pt, i) => {
    const n = NUMBER_VALUES[i % NUMBER_VALUES.length];
    const spot = findClearSpot(pt.x, pt.z, 2.1);
    objs.push(
      spawnObj('number_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, {
        name: `Number ${n}`,
        decalText: String(n),
        color: RAINBOW_HEX[(i + 4) % RAINBOW_HEX.length],
        eduColorName: getNumberWordId(n).toUpperCase(),
        eduLabelEn: getNumberWordEn(n).toUpperCase(),
        rotationY: (i * 0.45) % (Math.PI * 2),
      }),
    );
  });

  objs.push(
    spawnObj('color_tunnel', { x: 0, y: bilinearHeight(terrain, 0, -trackRz), z: -trackRz }, {
      name: 'Terowongan Warna',
      color: '#a855f7',
      rotationY: Math.PI / 2,
    }),
  );

  return objs;
}
