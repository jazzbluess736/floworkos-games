import type * as THREE from 'three';
import type { AssetCatalogItem, SceneObject } from '../sim/types.ts';

export interface ModelRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  paintMaterials: THREE.MeshStandardMaterial[];
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  propellers: THREE.Object3D[];
  limbs: THREE.Object3D[];
  headlightMeshes: THREE.Mesh[];
  taillightMeshes: THREE.Mesh[];
  leftSignalMeshes: THREE.Mesh[];
  rightSignalMeshes: THREE.Mesh[];
  lampBulbMeshes: THREE.Mesh[];
  sirenRedMeshes?: THREE.Mesh[];
  sirenBlueMeshes?: THREE.Mesh[];
  reverseLightMeshes?: THREE.Mesh[];
  decalMesh: THREE.Mesh | null;
  decalTextCurrent: string;
  mixer?: THREE.AnimationMixer;
  isCustomModel?: boolean;
  hasCustomRig?: boolean;
}

export interface ObjectBuildContext {
  obj: SceneObject;
  rig: ModelRig;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  paintMat: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  chassisMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
}

/**
 * Self-contained Plug & Play Object contract.
 * Copy any file in `src/objects/` and change its `id`, `catalog` fields, and `build3D` mesh!
 * It will automatically be discovered and registered in the catalog, editor dock, and 3D viewport.
 */
export interface ObjectPlugin extends AssetCatalogItem {
  order?: number;
  build3D: (ctx: ObjectBuildContext) => void;
}
