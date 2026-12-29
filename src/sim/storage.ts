import type {
  MapBackupPayload,
  MapPresetId,
  SavedMapSlot,
  SceneObject,
  TerrainState,
  VisualSettings,
} from './types.ts';
import { DEFAULT_VISUAL_SETTINGS } from './catalog.ts';

export const AUTOSAVE_KEY = 'terradrive_studio_autosave_v1';
export const SAVED_MAPS_KEY = 'terradrive_studio_saved_maps_v1';
export const BACKUP_VERSION = 1;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getSafeStorage(custom?: StorageLike): StorageLike | null {
  if (custom) return custom;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function buildBackupPayload(
  name: string,
  terrain: TerrainState,
  visual: VisualSettings,
  objects: SceneObject[],
  runSpeed: number,
): MapBackupPayload {
  return {
    version: BACKUP_VERSION,
    name: name.trim() || 'Peta Tanpa Nama',
    savedAt: new Date().toISOString(),
    terrain: {
      ...terrain,
      heights: terrain.heights.slice(),
      paint: terrain.paint.slice(),
    },
    visual: { ...visual },
    objects: objects.map((obj) => ({
      ...obj,
      position: { ...obj.position },
      halfExtents: { ...obj.halfExtents },
      waypoints: obj.waypoints.map((w) => ({ ...w })),
    })),
    runSpeed,
  };
}

export function parseBackupPayload(raw: string): MapBackupPayload | null {
  try {
    const parsed = JSON.parse(raw) as Partial<MapBackupPayload>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.terrain || !Array.isArray(parsed.terrain.heights) || !Array.isArray(parsed.terrain.paint)) {
      return null;
    }
    if (!Array.isArray(parsed.objects)) return null;

    const res = Number(parsed.terrain.res);
    if (!Number.isFinite(res) || res < 4 || parsed.terrain.heights.length !== res * res) {
      return null;
    }

    const validPresets: MapPresetId[] = ['padang', 'pesisir', 'ladang', 'sirkuit'];
    const presetId: MapPresetId = validPresets.includes(parsed.terrain.presetId as MapPresetId)
      ? (parsed.terrain.presetId as MapPresetId)
      : 'padang';

    return {
      version: typeof parsed.version === 'number' ? parsed.version : BACKUP_VERSION,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Peta Impor',
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      terrain: {
        presetId,
        size: Number.isFinite(parsed.terrain.size) ? parsed.terrain.size : 160,
        res,
        heights: parsed.terrain.heights.map((v) => (Number.isFinite(v) ? v : 0)),
        paint: parsed.terrain.paint.map((v) => (Number.isFinite(v) ? Math.round(v) : 0)),
        groundTint:
          typeof parsed.terrain.groundTint === 'string' ? parsed.terrain.groundTint : '#6c9c52',
      },
      visual: {
        ...DEFAULT_VISUAL_SETTINGS,
        ...(parsed.visual ?? {}),
      },
      objects: parsed.objects.filter(
        (obj): obj is SceneObject =>
          Boolean(obj && typeof obj.id === 'string' && typeof obj.assetId === 'string' && obj.position),
      ),
      runSpeed:
        typeof parsed.runSpeed === 'number' && Number.isFinite(parsed.runSpeed)
          ? Math.max(2, Math.min(40, parsed.runSpeed))
          : 12,
    };
  } catch {
    return null;
  }
}

export function saveAutosave(payload: MapBackupPayload, storage?: StorageLike): boolean {
  const s = getSafeStorage(storage);
  if (!s) return false;
  try {
    s.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadAutosave(storage?: StorageLike): MapBackupPayload | null {
  const s = getSafeStorage(storage);
  if (!s) return null;
  const raw = s.getItem(AUTOSAVE_KEY);
  if (!raw) return null;
  return parseBackupPayload(raw);
}

export function listSavedMaps(storage?: StorageLike): SavedMapSlot[] {
  const s = getSafeStorage(storage);
  if (!s) return [];
  try {
    const raw = s.getItem(SAVED_MAPS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((item): item is SavedMapSlot => Boolean(item && item.id && item.data));
  } catch {
    return [];
  }
}

export function persistSavedMaps(slots: SavedMapSlot[], storage?: StorageLike): boolean {
  const s = getSafeStorage(storage);
  if (!s) return false;
  try {
    s.setItem(SAVED_MAPS_KEY, JSON.stringify(slots));
    return true;
  } catch {
    return false;
  }
}

export function upsertSavedMap(
  name: string,
  payload: MapBackupPayload,
  thumbnail?: string,
  existingId?: string,
  storage?: StorageLike,
): SavedMapSlot[] {
  const slots = listSavedMaps(storage);
  const now = new Date().toISOString();
  const id = existingId ?? `map_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`;
  const entry: SavedMapSlot = {
    id,
    name: name.trim() || payload.name,
    updatedAt: now,
    presetId: payload.terrain.presetId,
    objectCount: payload.objects.length,
    thumbnail,
    data: { ...payload, name: name.trim() || payload.name, savedAt: now },
  };
  const next = existingId
    ? slots.map((s) => (s.id === existingId ? entry : s))
    : [entry, ...slots];
  persistSavedMaps(next, storage);
  return next;
}

export function deleteSavedMap(id: string, storage?: StorageLike): SavedMapSlot[] {
  const next = listSavedMaps(storage).filter((s) => s.id !== id);
  persistSavedMaps(next, storage);
  return next;
}

export function renameSavedMap(id: string, newName: string, storage?: StorageLike): SavedMapSlot[] {
  const clean = newName.trim();
  if (!clean) return listSavedMaps(storage);
  const next = listSavedMaps(storage).map((s) =>
    s.id === id
      ? { ...s, name: clean, updatedAt: new Date().toISOString(), data: { ...s.data, name: clean } }
      : s,
  );
  persistSavedMaps(next, storage);
  return next;
}

export function duplicateSavedMap(id: string, storage?: StorageLike): SavedMapSlot[] {
  const slots = listSavedMaps(storage);
  const src = slots.find((s) => s.id === id);
  if (!src) return slots;
  const copyId = `map_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`;
  const copy: SavedMapSlot = {
    ...src,
    id: copyId,
    name: `${src.name} (Salinan)`,
    updatedAt: new Date().toISOString(),
    data: { ...src.data, name: `${src.name} (Salinan)` },
  };
  const next = [copy, ...slots];
  persistSavedMaps(next, storage);
  return next;
}

export function estimateStorageUsageBytes(storage?: StorageLike): number {
  const s = getSafeStorage(storage);
  if (!s) return 0;
  let bytes = 0;
  const a = s.getItem(AUTOSAVE_KEY);
  const b = s.getItem(SAVED_MAPS_KEY);
  if (a) bytes += a.length * 2;
  if (b) bytes += b.length * 2;
  return bytes;
}
