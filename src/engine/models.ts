import * as THREE from 'three';
import type { SceneObject } from '../sim/types.ts';
import type { ModelRig } from '../objects/types.ts';
import { mat, shadow } from '../objects/shared.ts';
import { getObjectPlugin } from '../objects/registry.ts';
import { createDecalTexture } from './proceduralTextures.ts';
import { getCachedCustomModelEntry } from './modelLoader.ts';

export type { ModelRig } from '../objects/types.ts';

export function applyDecalToRig(rig: ModelRig, text: string): void {
  const clean = (text ?? '').trim();
  if (!rig.decalMesh || rig.decalTextCurrent === clean) return;
  rig.decalTextCurrent = clean;
  const m = rig.decalMesh.material as THREE.MeshBasicMaterial;
  if (m.map) {
    m.map.dispose();
    m.map = null;
  }
  if (!clean) {
    m.visible = false;
    return;
  }
  m.map = createDecalTexture(clean);
  m.visible = true;
  m.needsUpdate = true;
}

export function updateRigColor(rig: ModelRig, hex: string): void {
  const col = new THREE.Color(hex);
  for (const m of rig.paintMaterials) {
    m.color.copy(col);
  }
}

/**
 * Builds a 3D ModelRig from either an uploaded custom model (GLB/OBJ/FBX/ZIP)
 * or the auto-discovered `src/objects/<assetId>.ts` plugin!
 */
export function buildSceneObjectRig(obj: SceneObject): ModelRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const rig: ModelRig = {
    root,
    bodyGroup,
    paintMaterials: [],
    wheels: [],
    frontSteerPivots: [],
    propellers: [],
    limbs: [],
    headlightMeshes: [],
    taillightMeshes: [],
    leftSignalMeshes: [],
    rightSignalMeshes: [],
    lampBulbMeshes: [],
    sirenRedMeshes: [],
    sirenBlueMeshes: [],
    reverseLightMeshes: [],
    decalMesh: null,
    decalTextCurrent: '',
  };

  // Custom uploaded model override (with sockets + AnimationMixer)
  if (obj.customModelKey) {
    const customEntry = getCachedCustomModelEntry(obj.customModelKey);
    if (customEntry) {
      rig.isCustomModel = true;
      const custom = customEntry.group;
      bodyGroup.add(custom);

      const wheelSet = new Set(customEntry.sockets.wheelNames);
      const propSet = new Set(customEntry.sockets.propellerNames);
      const headSet = new Set(customEntry.sockets.headlightNames);
      const tailSet = new Set(customEntry.sockets.taillightNames);
      const lampSet = new Set(customEntry.sockets.lampNames);

      custom.traverse((child) => {
        if (!child.name) return;
        if (wheelSet.has(child.name)) rig.wheels.push(child);
        if (propSet.has(child.name)) rig.propellers.push(child);
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          if (headSet.has(child.name)) rig.headlightMeshes.push(m);
          if (tailSet.has(child.name)) rig.taillightMeshes.push(m);
          if (lampSet.has(child.name)) rig.lampBulbMeshes.push(m);
        }
      });

      if (customEntry.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(custom);
        const preferred =
          customEntry.animations.find((c) => /walk|run|move|drive|fly/i.test(c.name)) ??
          customEntry.animations.find((c) => /idle/i.test(c.name)) ??
          customEntry.animations[0];
        mixer.clipAction(preferred).play();
        rig.mixer = mixer;
        rig.hasCustomRig = true;
      }

      return rig;
    }

    const placeholder = shadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(
          Math.max(1, obj.halfExtents.x * 2),
          Math.max(1, obj.halfExtents.y * 2),
          Math.max(1, obj.halfExtents.z * 2),
        ),
        mat(obj.color, 0.7, 0.1),
      ),
    );
    placeholder.position.y = Math.max(0.5, obj.halfExtents.y);
    bodyGroup.add(placeholder);
    return rig;
  }

  const paintMat = mat(obj.color, 0.34, 0.22);
  rig.paintMaterials.push(paintMat);
  const darkSteel = mat('#2a313c', 0.55, 0.6);
  const chassisMat = mat('#1e242e', 0.72, 0.35);
  const glassMat = mat('#93c5fd', 0.1, 0.12, { transparent: true, opacity: 0.72 });
  const trimMat = mat('#e2e8f0', 0.3, 0.65);

  const plugin = getObjectPlugin(obj.assetId);
  if (plugin) {
    plugin.build3D({
      obj,
      rig,
      root,
      bodyGroup,
      paintMat,
      darkSteel,
      chassisMat,
      glassMat,
      trimMat,
    });
  } else {
    const fallback = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), paintMat));
    fallback.position.y = 0.75;
    bodyGroup.add(fallback);
  }

  if (obj.decalText) {
    applyDecalToRig(rig, obj.decalText);
  }

  return rig;
}
