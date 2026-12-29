import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBackupPayload,
  deleteSavedMap,
  duplicateSavedMap,
  listSavedMaps,
  loadAutosave,
  parseBackupPayload,
  renameSavedMap,
  saveAutosave,
  upsertSavedMap,
  type StorageLike,
} from './storage.ts';
import { buildPresetObjects, DEFAULT_VISUAL_SETTINGS } from './catalog.ts';
import { createTerrainForPreset } from './physics.ts';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => { map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
  };
}

test('backup payload serialization and validation', () => {
  const terrain = createTerrainForPreset('padang');
  const objects = buildPresetObjects('padang');
  const payload = buildBackupPayload('Uji Peta', terrain, DEFAULT_VISUAL_SETTINGS, objects, 14);
  const raw = JSON.stringify(payload);
  const parsed = parseBackupPayload(raw);
  assert.ok(parsed);
  assert.equal(parsed.name, 'Uji Peta');
  assert.equal(parsed.objects.length, objects.length);
  assert.equal(parsed.runSpeed, 14);

  // Rejects malformed JSON / schema
  assert.equal(parseBackupPayload('{invalid'), null);
  assert.equal(parseBackupPayload(JSON.stringify({ name: 'bad' })), null);
});

test('autosave and SAVING MAPS CRUD lifecycle', () => {
  const mem = createMemoryStorage();
  const terrain = createTerrainForPreset('ladang');
  const objects = buildPresetObjects('ladang');
  const payload = buildBackupPayload('Ladang Pagi', terrain, DEFAULT_VISUAL_SETTINGS, objects, 10);

  assert.equal(saveAutosave(payload, mem), true);
  const loaded = loadAutosave(mem);
  assert.ok(loaded);
  assert.equal(loaded.terrain.presetId, 'ladang');

  upsertSavedMap('Slot 1', payload, 'data:image/jpeg;base64,abc', undefined, mem);
  let slots = listSavedMaps(mem);
  assert.equal(slots.length, 1);
  assert.equal(slots[0].name, 'Slot 1');

  const firstId = slots[0].id;
  slots = renameSavedMap(firstId, 'Ladang Baru', mem);
  assert.equal(slots[0].name, 'Ladang Baru');

  slots = duplicateSavedMap(firstId, mem);
  assert.equal(slots.length, 2);

  slots = deleteSavedMap(firstId, mem);
  assert.equal(slots.length, 1);
});
