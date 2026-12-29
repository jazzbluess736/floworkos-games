import * as THREE from 'three';
import JSZip from 'jszip';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { classifySocketName, summarizeSockets, type DetectedSockets } from '../sim/pluggable.ts';

export interface CachedCustomModelEntry {
  group: THREE.Group;
  animations: THREE.AnimationClip[];
  sockets: DetectedSockets;
  socketSummary: string[];
  halfExtents: { x: number; y: number; z: number };
}

export interface LoadedCustomModel {
  key: string;
  name: string;
  format: string;
  group: THREE.Group;
  animations: THREE.AnimationClip[];
  sockets: DetectedSockets;
  socketSummary: string[];
  halfExtents: { x: number; y: number; z: number };
}

const modelCache = new Map<string, CachedCustomModelEntry>();

export function hasCachedCustomModel(key: string): boolean {
  return modelCache.has(key);
}

export function removeCachedCustomModel(key: string): void {
  modelCache.delete(key);
}

export function getCachedCustomModelEntry(key: string): CachedCustomModelEntry | null {
  const src = modelCache.get(key);
  if (!src) return null;
  return {
    group: src.group.clone(true),
    animations: src.animations,
    sockets: src.sockets,
    socketSummary: src.socketSummary,
    halfExtents: { ...src.halfExtents },
  };
}

export function getCachedCustomModel(key: string): THREE.Group | null {
  return getCachedCustomModelEntry(key)?.group ?? null;
}

function detectModelSockets(root: THREE.Object3D): DetectedSockets {
  const sockets: DetectedSockets = {
    wheelNames: [],
    propellerNames: [],
    headlightNames: [],
    taillightNames: [],
    lampNames: [],
  };
  const seen = new Set<string>();
  root.traverse((child) => {
    if (!child.name || seen.has(child.name)) return;
    const kind = classifySocketName(child.name);
    if (kind) {
      seen.add(child.name);
      sockets[kind].push(child.name);
    }
  });
  return sockets;
}

function normalizeAndGroundGroup(
  raw: THREE.Object3D,
  targetMaxDim: number,
  forwardYawDeg = 0,
): {
  group: THREE.Group;
  halfExtents: { x: number; y: number; z: number };
  sockets: DetectedSockets;
  socketSummary: string[];
} {
  const wrap = new THREE.Group();
  let meshCount = 0;

  raw.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      meshCount += 1;
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (!mesh.material) {
        mesh.material = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          roughness: 0.65,
          metalness: 0.1,
        });
      }
      if (mesh.geometry && !mesh.geometry.attributes.normal) {
        mesh.geometry.computeVertexNormals();
      }
    }
  });

  if (meshCount === 0) {
    throw new Error('File 3D tidak memiliki mesh/geometri yang dapat ditampilkan.');
  }

  // Apply facing correction before grounding & centering
  if (forwardYawDeg) {
    raw.rotation.y += (forwardYawDeg * Math.PI) / 180;
  }

  raw.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const rawMax = Math.max(size.x, size.y, size.z);
  const validBounds =
    Number.isFinite(rawMax) &&
    rawMax > 0.0001 &&
    Number.isFinite(center.x) &&
    Number.isFinite(center.y) &&
    Number.isFinite(center.z);
  if (validBounds) {
    const scale = targetMaxDim / rawMax;
    raw.scale.multiplyScalar(scale);
    raw.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  }

  wrap.add(raw);
  wrap.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(wrap);
  const finalSize = new THREE.Vector3();
  finalBox.getSize(finalSize);

  const sockets = detectModelSockets(wrap);
  const socketSummary = summarizeSockets(sockets);

  return {
    group: wrap,
    halfExtents: {
      x: Math.max(0.4, Number.isFinite(finalSize.x) ? finalSize.x * 0.5 : 2),
      y: Math.max(0.4, Number.isFinite(finalSize.y) ? finalSize.y * 0.5 : 2),
      z: Math.max(0.4, Number.isFinite(finalSize.z) ? finalSize.z * 0.5 : 2),
    },
    sockets,
    socketSummary,
  };
}

function getMimeForExt(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'bin') return 'application/octet-stream';
  if (ext === 'gltf') return 'model/gltf+json';
  if (ext === 'glb') return 'model/gltf-binary';
  return 'application/octet-stream';
}

function createZipLoadingManager(blobUrls: Map<string, string>): THREE.LoadingManager {
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => {
    if (!url || url.startsWith('data:') || url.startsWith('blob:')) return url;
    const clean = decodeURIComponent(url).replace(/\\/g, '/').replace(/^\.\//, '');
    const lower = clean.toLowerCase();
    for (const [entryPath, blobUrl] of blobUrls.entries()) {
      const eLower = entryPath.toLowerCase();
      if (eLower === lower || eLower.endsWith('/' + lower)) return blobUrl;
    }
    const base = lower.split('/').pop() ?? lower;
    for (const [entryPath, blobUrl] of blobUrls.entries()) {
      const eBase = entryPath.toLowerCase().split('/').pop() ?? '';
      if (eBase === base) return blobUrl;
    }
    return url;
  });
  return manager;
}

function wrapLoaderError(err: unknown, ext: string): Error {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (/draco|KHR_draco/i.test(msg)) {
    return new Error('Model GLB/glTF memakai kompresi Draco yang belum didukung. Ekspor ulang tanpa Draco atau gunakan OBJ/FBX.');
  }
  if (/meshopt|EXT_meshopt/i.test(msg)) {
    return new Error('Model memakai kompresi Meshopt yang belum didukung. Ekspor ulang tanpa kompresi.');
  }
  if (/404|Failed to fetch|Unexpected token/i.test(msg) && ext === 'gltf') {
    return new Error('File .gltf membutuhkan file .bin dan tekstur pendukung. Kemas semua file dalam 1 arsip .ZIP atau ekspor sebagai .GLB.');
  }
  return new Error(`Gagal membaca file 3D (.${ext.toUpperCase()}): ${msg || 'Format tidak valid atau rusak.'}`);
}

async function parseSingleModelBuffer(
  ext: string,
  buffer: ArrayBuffer,
  baseName: string,
  targetMaxDim: number,
  forwardYawDeg = 0,
  manager?: THREE.LoadingManager,
  mtlText?: string,
): Promise<{
  group: THREE.Group;
  animations: THREE.AnimationClip[];
  sockets: DetectedSockets;
  socketSummary: string[];
  halfExtents: { x: number; y: number; z: number };
}> {
  try {
    if (ext === 'glb' || ext === 'gltf') {
      const loader = new GLTFLoader(manager);
      const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((resolve, reject) => {
        loader.parse(buffer, '', resolve, reject);
      });
      const norm = normalizeAndGroundGroup(gltf.scene, targetMaxDim, forwardYawDeg);
      return { ...norm, animations: gltf.animations ?? [] };
    }
    if (ext === 'obj') {
      const text = new TextDecoder().decode(buffer);
      const objLoader = new OBJLoader(manager);
      if (mtlText) {
        const mtlLoader = new MTLLoader(manager);
        const materials = mtlLoader.parse(mtlText, '');
        materials.preload();
        objLoader.setMaterials(materials);
      }
      const obj = objLoader.parse(text);
      const norm = normalizeAndGroundGroup(obj, targetMaxDim, forwardYawDeg);
      return { ...norm, animations: [] };
    }
    if (ext === 'fbx') {
      const obj = new FBXLoader(manager).parse(buffer, '');
      const anims = ((obj as unknown as { animations?: THREE.AnimationClip[] }).animations ?? []);
      const norm = normalizeAndGroundGroup(obj, targetMaxDim, forwardYawDeg);
      return { ...norm, animations: anims };
    }
    throw new Error(`Format "${ext || baseName}" belum didukung. Gunakan GLB, glTF, OBJ, FBX, atau ZIP.`);
  } catch (err) {
    throw wrapLoaderError(err, ext || baseName);
  }
}

export async function loadCustomModelFromBuffer(
  fileName: string,
  buffer: ArrayBuffer,
  options: {
    key?: string;
    targetMaxDim?: number;
    forwardYawDeg?: number;
  } = {},
): Promise<LoadedCustomModel> {
  const targetMaxDim = options.targetMaxDim ?? 6.0;
  const forwardYawDeg = options.forwardYawDeg ?? 0;
  const nameLower = fileName.toLowerCase();
  const ext = nameLower.split('.').pop() ?? '';
  if (!['glb', 'gltf', 'obj', 'fbx', 'zip'].includes(ext)) {
    throw new Error(`Format ".${ext || 'tidak dikenal'}" tidak didukung. Pilih file GLB, glTF, OBJ, FBX, atau ZIP.`);
  }
  if (buffer.byteLength === 0) {
    throw new Error('File 3D kosong (0 byte).');
  }

  const key = options.key ?? `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  let result: Awaited<ReturnType<typeof parseSingleModelBuffer>>;
  let usedFormat = ext.toUpperCase();

  if (ext === 'zip') {
    const zip = await JSZip.loadAsync(buffer);
    const allFiles = Object.keys(zip.files).filter((p) => !zip.files[p].dir && !p.includes('__MACOSX'));
    const candidates = allFiles.filter((p) => /\.(glb|gltf|obj|fbx)$/i.test(p));
    if (candidates.length === 0) {
      throw new Error('Arsip ZIP tidak berisi file GLB, glTF, OBJ, atau FBX.');
    }

    const blobUrls = new Map<string, string>();
    for (const p of allFiles) {
      if (/\.(png|jpg|jpeg|webp|bin|bmp|tga)$/i.test(p)) {
        const buf = await zip.files[p].async('arraybuffer');
        const blob = new Blob([buf], { type: getMimeForExt(p) });
        blobUrls.set(p.replace(/\\/g, '/'), URL.createObjectURL(blob));
      }
    }

    candidates.sort((a, b) => {
      const rank = (s: string) =>
        s.toLowerCase().endsWith('.glb')
          ? 0
          : s.toLowerCase().endsWith('.gltf')
            ? 1
            : s.toLowerCase().endsWith('.fbx')
              ? 2
              : 3;
      return rank(a) - rank(b);
    });

    const chosen = candidates[0];
    const innerExt = chosen.split('.').pop()?.toLowerCase() ?? 'glb';
    usedFormat = `ZIP/${innerExt.toUpperCase()}`;

    let mtlText: string | undefined;
    if (innerExt === 'obj') {
      const mtlPath = allFiles.find((p) => p.toLowerCase().endsWith('.mtl'));
      if (mtlPath) {
        mtlText = await zip.files[mtlPath].async('string');
      }
    }

    const manager = createZipLoadingManager(blobUrls);
    const innerBuf = await zip.files[chosen].async('arraybuffer');
    result = await parseSingleModelBuffer(innerExt, innerBuf, chosen, targetMaxDim, forwardYawDeg, manager, mtlText);
  } else {
    result = await parseSingleModelBuffer(ext, buffer, fileName, targetMaxDim, forwardYawDeg);
  }

  modelCache.set(key, {
    group: result.group.clone(true),
    animations: result.animations,
    sockets: result.sockets,
    socketSummary: result.socketSummary,
    halfExtents: { ...result.halfExtents },
  });

  return {
    key,
    name: fileName.replace(/\.(glb|gltf|obj|fbx|zip)$/i, ''),
    format: usedFormat,
    group: result.group,
    animations: result.animations,
    sockets: result.sockets,
    socketSummary: result.socketSummary,
    halfExtents: result.halfExtents,
  };
}

export async function loadCustomModelFile(
  file: File,
  targetMaxDim = 6.0,
  forwardYawDeg = 0,
): Promise<LoadedCustomModel> {
  const buffer = await file.arrayBuffer();
  return loadCustomModelFromBuffer(file.name, buffer, { targetMaxDim, forwardYawDeg });
}
