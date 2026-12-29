import type { MapPreset, SceneObject, TerrainState, VisualSettings } from '../sim/types.ts';

export interface TerrainSample {
  height: number;
  paint: number; // 0=reset, 1=grass, 2=soil, 3=sand, 4=asphalt, 5=gravel
}

/**
 * Standard selectable map shown in the PETA editor tab.
 * Copy any standard map file in `src/maps/`, edit `id`, `preset`, `sampleTerrain`, and `buildObjects`.
 */
export interface StandardMapPlugin {
  kind: 'standard';
  id: string;
  order?: number;
  preset: MapPreset;
  sampleTerrain?: (x: number, z: number, size: number) => TerrainSample;
  buildObjects: () => SceneObject[];
}

/**
 * Kids Live preset map shown in Live Studio & Remote Operator (#operator).
 */
export interface KidsMapPlugin {
  kind: 'kids';
  id: string;
  order?: number;
  title: string;
  subtitle: string;
  accent: string;
  terrainPreset: string;
  buildScene: (createTerrain: (presetId: string) => TerrainState) => {
    name: string;
    terrain: TerrainState;
    objects: SceneObject[];
    visual: VisualSettings;
    runSpeed: number;
  };
}

export type MapPlugin = StandardMapPlugin | KidsMapPlugin;
