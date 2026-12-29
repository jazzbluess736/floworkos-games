import JSZip from 'jszip';
import type { LibraryItemMeta, PluggableManifest } from '../sim/types.ts';
import { validateManifest } from '../sim/pluggable.ts';

const DB_NAME = 'terradrive_library_v1';
const DB_VERSION = 1;
const STORE_META = 'items_meta';
const STORE_BLOB = 'items_blob';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di lingkungan ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOB)) {
        db.createObjectStore(STORE_BLOB);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka database aset lokal.'));
  });
}

export async function saveLibraryItem(meta: LibraryItemMeta, data: ArrayBuffer): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_META, STORE_BLOB], 'readwrite');
    tx.objectStore(STORE_META).put(meta);
    tx.objectStore(STORE_BLOB).put(data, meta.key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan aset ke IndexedDB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Penyimpanan aset dibatalkan (kapasitas mungkin penuh).'));
  });
  db.close();
}

export async function listLibraryItems(): Promise<LibraryItemMeta[]> {
  try {
    const db = await openDb();
    const list = await new Promise<LibraryItemMeta[]>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).getAll();
      req.onsuccess = () => resolve((req.result as LibraryItemMeta[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  } catch {
    return [];
  }
}

export async function getLibraryItemBlob(key: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openDb();
    const buf = await new Promise<ArrayBuffer | null>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOB, 'readonly');
      const req = tx.objectStore(STORE_BLOB).get(key);
      req.onsuccess = () => resolve((req.result as ArrayBuffer) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return buf;
  } catch {
    return null;
  }
}

export async function updateLibraryItemMeta(key: string, patch: Partial<LibraryItemMeta>): Promise<LibraryItemMeta | null> {
  const db = await openDb();
  const updated = await new Promise<LibraryItemMeta | null>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    const store = tx.objectStore(STORE_META);
    const getReq = store.get(key);
    getReq.onsuccess = () => {
      const existing = getReq.result as LibraryItemMeta | undefined;
      if (!existing) {
        resolve(null);
        return;
      }
      const next = { ...existing, ...patch, key };
      store.put(next);
      resolve(next);
    };
    getReq.onerror = () => reject(getReq.error);
  });
  db.close();
  return updated;
}

export async function deleteLibraryItem(key: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_META, STORE_BLOB], 'readwrite');
    tx.objectStore(STORE_META).delete(key);
    tx.objectStore(STORE_BLOB).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus aset.'));
  });
  db.close();
}

export function estimateLibraryBytes(items: LibraryItemMeta[]): number {
  return items.reduce((sum, it) => sum + (it.sizeBytes || 0), 0);
}

export async function inspectUploadedManifest(file: File): Promise<PluggableManifest | null> {
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  if (ext !== 'zip') return null;
  try {
    const zip = await JSZip.loadAsync(file);
    const manifestEntry = Object.keys(zip.files).find((p) => {
      if (zip.files[p].dir || p.includes('__MACOSX')) return false;
      const base = p.split('/').pop()?.toLowerCase() ?? '';
      return base === 'object.json' || base === 'map.json';
    });
    if (!manifestEntry) return null;
    const rawText = await zip.files[manifestEntry].async('string');
    const parsed = JSON.parse(rawText);
    return validateManifest(parsed);
  } catch {
    return null;
  }
}

export async function exportLibraryPackZip(item: LibraryItemMeta): Promise<Blob> {
  const rawBuffer = await getLibraryItemBlob(item.key);
  if (!rawBuffer) {
    throw new Error('Data biner aset tidak ditemukan di penyimpanan lokal.');
  }

  const zip = new JSZip();
  const manifestName = item.kind === 'map' ? 'map.json' : 'object.json';
  const manifest: PluggableManifest = {
    manifestType: item.kind,
    version: 1,
    name: item.name,
    category: item.category,
    interaction: item.interaction,
    forwardYawDeg: item.forwardYawDeg,
    targetSize: item.targetSize,
    maxSpeed: item.maxSpeed,
    soundClass: item.soundClass,
    color: item.color,
    eduColorName: item.eduColorName,
    eduLabelEn: item.eduLabelEn,
    waterLevel: item.waterLevel,
    skyHorizon: item.skyHorizon,
    spawn: item.spawn,
  };
  zip.file(manifestName, JSON.stringify(manifest, null, 2));

  // If original file was already a ZIP, extract inner files cleanly; otherwise store directly
  if (item.fileName.toLowerCase().endsWith('.zip')) {
    const innerZip = await JSZip.loadAsync(rawBuffer);
    for (const [entryPath, entry] of Object.entries(innerZip.files)) {
      if (entry.dir || entryPath.includes('__MACOSX')) continue;
      const base = entryPath.split('/').pop()?.toLowerCase() ?? '';
      if (base === 'object.json' || base === 'map.json' || base === 'thumb.png') continue;
      const buf = await entry.async('arraybuffer');
      zip.file(entryPath, buf);
    }
  } else {
    zip.file(item.fileName, rawBuffer);
  }

  if (item.thumbnail && item.thumbnail.startsWith('data:image/')) {
    const base64 = item.thumbnail.split(',')[1];
    if (base64) {
      zip.file('thumb.png', base64, { base64: true });
    }
  }

  return zip.generateAsync({ type: 'blob' });
}
