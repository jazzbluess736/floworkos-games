import type { KidsPresetId, MapPresetId, SceneObject, TerrainState, VisualSettings } from './types.ts';
import { getKidsMapPlugin, KIDS_MAP_PLUGINS } from '../maps/registry.ts';
import { createTerrainForPreset } from './physics.ts';

export interface KidsLivePresetMeta {
  id: KidsPresetId;
  title: string;
  subtitle: string;
  accent: string;
  terrainPreset: MapPresetId;
}

/**
 * Auto-populated from all `kind: 'kids'` plugins in `src/maps/*.ts`.
 * Drop a new kids live map file into `src/maps/` and it appears automatically in Live Studio & #operator!
 */
export const KIDS_LIVE_PRESETS: KidsLivePresetMeta[] = KIDS_MAP_PLUGINS.map((m) => ({
  id: m.id,
  title: m.title,
  subtitle: m.subtitle,
  accent: m.accent,
  terrainPreset: m.terrainPreset,
}));

export function buildKidsLivePreset(id: KidsPresetId): {
  name: string;
  terrain: TerrainState;
  objects: SceneObject[];
  visual: VisualSettings;
  runSpeed: number;
} {
  const plugin = getKidsMapPlugin(id) ?? KIDS_MAP_PLUGINS[0];
  return plugin.buildScene((presetId) => createTerrainForPreset(presetId));
}
