import type { KidsMapPlugin } from './types.ts';
import {
  DEFAULT_MAP_VISUAL,
  enrichKidsPreset,
  makeOvalLoop,
  rotateWaypoints,
  spawnObj,
} from './shared.ts';

const kebunTraktorMap: KidsMapPlugin = {
  kind: 'kids',
  id: 'kebun_traktor',
  order: 3,
  title: 'Kebun Traktor & Hewan',
  subtitle: 'Traktor gandeng mengelilingi ladang, sapi, domba & kuda',
  accent: '#22c55e',
  terrainPreset: 'ladang',
  buildScene(createTerrain) {
    const terrain = createTerrain('ladang');
    const loop = makeOvalLoop(42, 30, 14, 0, terrain);

    const t1 = spawnObj('farm_tractor', loop[0], {
      name: 'Traktor Hijau',
      color: '#22c55e',
      eduLabelEn: 'GREEN TRACTOR',
      eduColorName: 'HIJAU',
      isMainVehicle: true,
      waypoints: loop,
    });
    const t2 = spawnObj('heavy_tractor', loop[7], {
      name: 'Traktor Merah',
      color: '#ef4444',
      eduLabelEn: 'RED TRACTOR',
      eduColorName: 'MERAH',
      waypoints: rotateWaypoints(loop, 7),
    });
    const tr = spawnObj('farm_trailer', { x: loop[0].x + 6, y: loop[0].y, z: loop[0].z }, {
      name: 'Trailer Jerami',
      color: '#eab308',
      hitchedToId: t1.id,
    });

    const objs = [
      t1,
      tr,
      t2,
      spawnObj('barn', { x: -12, y: 0, z: -8 }, { color: '#b91c1c' }),
      spawnObj('house', { x: 14, y: 0, z: -6 }, { color: '#fef3c7' }),
      spawnObj('ring_gate', { x: 0, y: 0.4, z: 30 }, { name: 'Gerbang Ladang', color: '#facc15', rotationY: Math.PI / 2 }),
    ];

    const animalDefs: [string, number, number, string, string][] = [
      ['cow', -4, 6, '#f8fafc', 'Sapi'],
      ['cow', 4, 8, '#f8fafc', 'Sapi Putih'],
      ['sheep', -10, 12, '#fef9c3', 'Domba'],
      ['sheep', -7, 14, '#fef9c3', 'Domba Kecil'],
      ['horse', 10, 10, '#92400e', 'Kuda Cokelat'],
      ['dog', 1, 2, '#f97316', 'Anjing Ladang'],
    ];
    for (const [asset, x, z, color, name] of animalDefs) {
      objs.push(spawnObj(asset, { x, y: 0, z }, { name, color }));
    }

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      objs.push(spawnObj('oak_tree', { x: Math.cos(a) * 58, y: 0, z: Math.sin(a) * 44 }, { color: '#4d8b31' }));
    }

    return {
      name: 'Kebun Traktor & Hewan',
      terrain,
      objects: enrichKidsPreset(objs, terrain, 42, 30),
      visual: { ...DEFAULT_MAP_VISUAL, exposure: 1.14, saturation: 1.18, fogDistance: 420 },
      runSpeed: 10,
    };
  },
};

export default kebunTraktorMap;
