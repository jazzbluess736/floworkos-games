import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  AppMode,
  AudioSettings,
  BrushSettings,
  CameraMode,
  HudTelemetry,
  LightMode,
  LiveStudioSettings,
  QualityLevel,
  RecordFormat,
  RecordResolution,
  RecordedFrame,
  RecordedLayer,
  RunSettings,
  SceneObject,
  SpellingSettings,
  TerrainState,
  TurnSignal,
  VideoClip,
  VisualSettings,
} from '../sim/types.ts';
import {
  computeSpellingLayout,
  computeSpellingTimeline,
  isPointInSpellingCorridor,
  parseWordList,
  sampleSpellingPath,
  shortestAngleDelta,
  type SpellingLayout,
  type SpellingRouteArchetype,
} from '../sim/spelling.ts';
import type { SpellingHudState } from '../components/SpellingPanel.tsx';
import { getPreset } from '../sim/catalog.ts';
import {
  computeBounceSpeed,
  computeCoverCrop,
  computeDayNightPhase,
  computeTreeToppleState,
  computeVehicleDent,
  getRecordDimensions,
  getShapeLabel,
  isObjectStuckOrOutOfBounds,
  isSolidObstacle,
  isTreeAsset,
  normalizeAlphabetLetter,
  normalizeShapeKind,
  pickAutoCameraShot,
} from '../sim/pluggable.ts';
import {
  formatColoredVehicleName,
  getAnimalEduInfo,
  getEcoConfig,
  getNumberWordEn,
  normalizeNumberValue,
  pickRandomTunnelColor,
  pickSpellingCameraShot,
} from '../sim/edu.ts';
import {
  GLOBAL_LANGUAGES,
  buildBirthdayBanner,
  checkColorSortMatch,
  computeRescueStoryFrame,
  createCountingDropState,
  getBirthdaySafeName,
  getGlobalNumberWord,
  getThemeEffectConfig,
  stepCountingDrop,
  type BirthdaySettings,
  type BrandingSettings,
  type GlobalLangCode,
  type SceneThemeEffect,
} from '../sim/studioPro.ts';
import {
  computeDominoFallAngle,
  computeTrampolineBounce,
  computeWobbleBridgeState,
  findNextChainDomino,
  stepSwingGateSpring,
} from '../sim/playground.ts';
import {
  applyDirtToColorHex,
  stepCarWashCycle,
  stepVehicleDirt,
  type CarWashState,
} from '../sim/carwash.ts';
import {
  applyDamageTick,
  computeTrafficSeparation,
  getBiomeVisualConfig,
  getVehicleRole,
  isAutonomousTrafficEligible,
  isFireRespawnReady,
  pickTrafficTarget,
  shouldTriggerCameraShake,
  shouldTriggerEduTts,
  stepAutonomousTrafficPose,
  type TrafficAgentState,
  type TrafficNeighbor,
  type VehicleFireState,
} from '../sim/traffic.ts';
import {
  computeAutoVehicleLights,
  computeSirenState,
  computeTireSurfaceEffect,
  findNearestBurningTarget,
  findNearestDamagedTarget,
  getEmergencyRole,
  stepFireExtinguish,
  stepLightningState,
  stepSlowMoState,
  triggerSlowMo,
  type EmergencyCandidate,
  type LightningState,
  type SlowMoState,
} from '../sim/realism.ts';
import {
  createRainStreakTexture,
  createRealisticVfxSystem,
  createScorchTexture,
  createShockwaveTexture,
  createSkidTexture,
  createSmokeTexture,
} from './realisticFx.ts';
import {
  SNIPER_WEAPON,
  canFireWeapon,
  computeWeaponSpawn,
  findWeaponTargetInCone,
  getWeaponById,
  getWeaponCooldownRatio,
  getWeaponForAsset,
  getWeaponForObject,
  stepProjectileMotion,
  WEAPON_HOTKEY,
  type WeaponSpec,
} from '../sim/weapons.ts';
import {
  BATTLE_BARREL_BLAST_RADIUS,
  BATTLE_BOSS_MAX_HP_SCALE,
  BATTLE_GANK_MAX_HP_SCALE,
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_MONSTER_MAX_HP_SCALE,
  BATTLE_RIVAL_RESPAWN_SEC,
  HERO_SKIN_PRESETS,
  applyBattleDamage,
  computeAimPitch,
  computeAirDropSpawn,
  computeAirstrikeTargets,
  computeBattleArenaLimit,
  computeBattleMovement,
  computeChaseWaypoints,
  computeShortsFocusCamera,
  computeSniperAimPoint,
  findChainExplosionTargets,
  isBattleCombatant,
  isGankMotorAsset,
  isMonsterAsset,
  isRobloxCharacter,
  pickBattleTarget,
  pickRandomPatrolPoint,
  pickRivalWeaponId,
  sanitizeHeroUsername,
  computeBattleTotalKills,
  stepAutoDirectorState,
  stepRagdollBody,
  type BattleAgentState,
  type BattleCameraPreset,
  type BattleDirectorAngle,
  type BattleDirectorState,
  type BattleHudState,
  type BattleMoveMode,
  type BattleSettings,
  type BattleTargetCandidate,
} from '../sim/battle.ts';
import { createWeaponVisualSystem } from './weaponFx.ts';
import { drawStudioOverlaysOnCanvas, type BattleCanvasHudData } from './recordOverlays.ts';
import {
  computeCompassHeading,
  formatCallsign,
  formatWeaponCooldownPct,
  getEnglishWeaponHudInfo,
  projectMinimapBlip,
  pruneKillFeed,
  pushKillFeedEntry,
  updateBattleStreak,
  type BattleEventBadge,
  type BattleKillFeedEntry,
  type BattleMinimapBlip,
  type BattleStreakState,
} from '../sim/battleHud.ts';
import {
  applyTerrainBrush,
  computeCirclePush,
  normalizeAngleDeg,
  sampleRecordedLayer,
  sampleSurfaceHeight,
  sampleTerrainHeight,
  sampleTerrainNormal,
  sampleWaypointPath,
  stepAircraftKinematics,
  stepTrailerHitch,
  stepVehicleKinematics,
  type VehicleDynState,
} from '../sim/physics.ts';
import {
  applyDecalToRig,
  buildSceneObjectRig,
  updateRigColor,
  type ModelRig,
} from './models.ts';
import { getCachedCustomModel } from './modelLoader.ts';
import {
  createContactShadowTexture,
  createTerrainDetailTexture,
} from './proceduralTextures.ts';
import {
  getRecordMimeCandidates,
  pickRecordMimeType,
  resolveActiveEngineAudio,
  type EngineAudioCandidate,
  type StudioAudioEngine,
} from './audio.ts';

export interface SimulatorViewportHandle {
  focusObject: (id: string) => void;
  resetCamera: () => void;
  captureThumbnail: () => string | undefined;
  captureHighResPng: (w?: number, h?: number) => string | undefined;
  renderPreviewThumbnail: (customModelKey: string) => string | undefined;
  snapAllObjectsToGround: () => void;
  resetDestructibles: () => void;
  resetRunVehicles: () => void;
  repairActiveVehicle: () => void;
  fireActiveWeapon: () => void;
  enterOrExitVehicle: () => void;
  switchActiveVehicle: (targetId: string) => void;
  toggleTrailerHitch: () => void;
  startVideoRecording: (
    aspect: '16:9' | '9:16',
    resolution?: RecordResolution,
    customName?: string,
    preferredFormat?: RecordFormat,
  ) => boolean;
  stopVideoRecording: () => void;
  startLayerRecording: () => void;
  stopLayerRecording: () => RecordedLayer | null;
  getObjectsLiveSnapshot: () => SceneObject[];
}

export interface SimulatorViewportProps {
  mode: AppMode;
  quality: QualityLevel;
  terrain: TerrainState;
  objects: SceneObject[];
  selectedId: string | null;
  visual: VisualSettings;
  audioSettings: AudioSettings;
  brush: BrushSettings;
  runSettings: RunSettings;
  cameraMode: CameraMode;
  lightMode: LightMode;
  turnSignal: TurnSignal;
  hoverActive: boolean;
  hornPressed: boolean;
  touchInput: { throttle: number; steer: number; brake: boolean; ascend: number };
  recordedLayers: RecordedLayer[];
  audioEngine: StudioAudioEngine;
  liveSettings?: LiveStudioSettings;
  libraryVersion?: number;
  onSelectObject: (id: string | null) => void;
  onObjectTransform: (id: string, pos: { x: number; y: number; z: number }, rotY: number) => void;
  onAddWaypoint: (targetId: string, point: { x: number; y: number; z: number }) => void;
  onTerrainChange: (next: TerrainState) => void;
  onTelemetry: (t: HudTelemetry) => void;
  onVideoSaved: (clip: VideoClip) => void;
  onToast: (msg: string) => void;
  onFocusedObjectChange?: (obj: SceneObject | null) => void;
  onAutoStopRun?: () => void;
  onRequestTogglePlay?: () => void;
  onLightCycle?: () => void;
  onHoverToggle?: () => void;
  onLetterHit?: (letter: string, color: string) => void;
  onShapeHit?: (shapeLabel: string, color: string) => void;
  onNumberHit?: (num: number, color: string) => void;
  onAnimalHit?: (assetId: string) => void;
  onColorWash?: (objectId: string, newColorHex: string, phrase: string) => void;
  quizTargetId?: string | null;
  onQuizHit?: (objectId: string) => void;
  ecoMode?: boolean;
  spelling?: SpellingSettings;
  onSpellingHud?: (state: SpellingHudState | null) => void;
  onSpellingWordIndex?: (nextIndex: number) => void;
  globalLang?: GlobalLangCode;
  phonicsMode?: boolean;
  cartoonEyes?: boolean;
  countingDropActive?: boolean;
  rescueModeActive?: boolean;
  themeEffect?: SceneThemeEffect;
  birthdaySettings?: BirthdaySettings;
  brandingSettings?: BrandingSettings;
  onGarageSort?: (colorKey: string, matched: boolean, phrase: string) => void;
  onCountingTick?: (count: number, word: string) => void;
  onPlaygroundEvent?: (kind: string, label: string, color: string) => void;
  onRescueActChange?: (actIndex: 0 | 1 | 2, subtitle: string) => void;
  onBirthdayFinale?: (word: string) => void;
  onDriverCta?: (line: string) => void;
  recordAspect?: '16:9' | '9:16';
  spellingHud?: SpellingHudState | null;
  birthdayFinale?: { name: string; message: string; seq: number } | null;
  driverCtaMsg?: string | null;
  rescueSubtitle?: string | null;
  eduPopup?: { tag: string; big: string; label: string; color: string } | null;
  quizBanner?: { prompt: string; targetLabel: string; targetColor: string; score: number } | null;
  battleSettings?: BattleSettings;
  onBattleHud?: (state: BattleHudState | null) => void;
  onHeroHitMarker?: (kind: 'hit' | 'kill') => void;
  onWaveCleared?: (waveNumber: number) => void;
  onAirDropPickup?: () => void;
}

const PAINT_COLORS = [
  new THREE.Color('#6c9c52'), // 0: base (replaced by preset tint)
  new THREE.Color('#5a8f46'), // 1: grass
  new THREE.Color('#8e6e48'), // 2: soil
  new THREE.Color('#d2b782'), // 3: sand
  new THREE.Color('#3b424c'), // 4: asphalt
  new THREE.Color('#8a8c88'), // 5: gravel
];

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const str = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str);
    }
  } catch {
    // ignore
  }
  return false;
}

interface ParticleItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export const SimulatorViewport = forwardRef<SimulatorViewportHandle, SimulatorViewportProps>(
  function SimulatorViewport(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;

    // Runtime mutable refs accessed by imperative handles and animation loop
    const sceneApiRef = useRef<{
      focusObject: (id: string) => void;
      resetCamera: () => void;
      captureThumbnail: () => string | undefined;
      captureHighResPng: (w?: number, h?: number) => string | undefined;
      renderPreviewThumbnail: (customModelKey: string) => string | undefined;
      snapAllObjectsToGround: () => void;
      resetDestructibles: () => void;
      resetRunVehicles: () => void;
      repairActiveVehicle: () => void;
      fireActiveWeapon: () => void;
      enterOrExitVehicle: () => void;
      switchActiveVehicle: (targetId: string) => void;
      toggleTrailerHitch: () => void;
      startVideoRecording: (
        aspect: '16:9' | '9:16',
        resolution?: RecordResolution,
        customName?: string,
        preferredFormat?: RecordFormat,
      ) => boolean;
      stopVideoRecording: () => void;
      startLayerRecording: () => void;
      stopLayerRecording: () => RecordedLayer | null;
      getObjectsLiveSnapshot: () => SceneObject[];
    } | null>(null);

    useImperativeHandle(ref, () => ({
      focusObject: (id) => sceneApiRef.current?.focusObject(id),
      resetCamera: () => sceneApiRef.current?.resetCamera(),
      captureThumbnail: () => sceneApiRef.current?.captureThumbnail(),
      captureHighResPng: (w, h) => sceneApiRef.current?.captureHighResPng(w, h),
      renderPreviewThumbnail: (k) => sceneApiRef.current?.renderPreviewThumbnail(k),
      snapAllObjectsToGround: () => sceneApiRef.current?.snapAllObjectsToGround(),
      resetDestructibles: () => sceneApiRef.current?.resetDestructibles(),
      resetRunVehicles: () => sceneApiRef.current?.resetRunVehicles(),
      repairActiveVehicle: () => sceneApiRef.current?.repairActiveVehicle(),
      fireActiveWeapon: () => sceneApiRef.current?.fireActiveWeapon(),
      enterOrExitVehicle: () => sceneApiRef.current?.enterOrExitVehicle(),
      switchActiveVehicle: (targetId) => sceneApiRef.current?.switchActiveVehicle(targetId),
      toggleTrailerHitch: () => sceneApiRef.current?.toggleTrailerHitch(),
      startVideoRecording: (aspect, res, customName, preferredFormat) =>
        sceneApiRef.current?.startVideoRecording(aspect, res, customName, preferredFormat) ?? false,
      stopVideoRecording: () => sceneApiRef.current?.stopVideoRecording(),
      startLayerRecording: () => sceneApiRef.current?.startLayerRecording(),
      stopLayerRecording: () => sceneApiRef.current?.stopLayerRecording() ?? null,
      getObjectsLiveSnapshot: () => sceneApiRef.current?.getObjectsLiveSnapshot() ?? propsRef.current.objects,
    }));

    // Track object/terrain sync keys inside refs
    const terrainSyncRef = useRef<{ dirty: boolean }>({ dirty: true });
    const objectsSyncRef = useRef<{ dirty: boolean }>({ dirty: true });
    const visualSyncRef = useRef<{ dirty: boolean }>({ dirty: true });
    const qualitySyncRef = useRef<{ dirty: boolean }>({ dirty: true });

    useEffect(() => {
      terrainSyncRef.current.dirty = true;
    }, [props.terrain, props.libraryVersion]);

    useEffect(() => {
      objectsSyncRef.current.dirty = true;
    }, [props.objects, props.selectedId, props.libraryVersion]);

    useEffect(() => {
      visualSyncRef.current.dirty = true;
    }, [props.visual]);

    useEffect(() => {
      qualitySyncRef.current.dirty = true;
    }, [props.quality, props.ecoMode]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      const isSoftwareGl = detectSoftwareWebGL(renderer);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, propsRef.current.quality === 'high' ? 2 : 1.5),
      );
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = propsRef.current.visual.exposure;
      renderer.shadowMap.enabled = !isSoftwareGl && propsRef.current.quality !== 'low';
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.touchAction = 'none';

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#9ec9ea');
      scene.fog = new THREE.FogExp2('#c5e0f4', 0.0052);

      // PMREM Studio environment reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
      scene.environmentIntensity = 0.72;
      roomEnv.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(52, width / height, 0.25, 2200);
      camera.position.set(18, 13, 28);

      const controls = new OrbitControls(camera, canvas);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.maxPolarAngle = Math.PI * 0.485;
      controls.minDistance = 4;
      controls.maxDistance = 320;
      controls.target.set(0, 1.5, -2);
      controls.update();

      // Lighting
      const hemi = new THREE.HemisphereLight('#c8e4ff', '#6d624c', 0.85);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight('#fff2d6', 2.1);
      sun.position.set(40, 56, 36);
      sun.castShadow = !isSoftwareGl;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 180;
      const d = 48;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.04;
      scene.add(sun);
      scene.add(sun.target);

      const fillLight = new THREE.DirectionalLight('#b4d4f8', 0.45);
      fillLight.position.set(-30, 22, -25);
      scene.add(fillLight);

      // Terrain mesh (dynamically resized in syncTerrain)
      const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const terrainTex = createTerrainDetailTexture(maxAniso);
      const initT = propsRef.current.terrain;
      let currentTerrainSize = initT.size;
      let currentTerrainRes = initT.res;
      terrainTex.map.repeat.set(Math.max(22, initT.size / 7.5), Math.max(22, initT.size / 7.5));
      terrainTex.bumpMap.repeat.set(Math.max(22, initT.size / 7.5), Math.max(22, initT.size / 7.5));
      const terrainGeo = new THREE.PlaneGeometry(initT.size, initT.size, initT.res - 1, initT.res - 1);
      terrainGeo.rotateX(-Math.PI / 2);
      const terrainMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: terrainTex.map,
        bumpMap: terrainTex.bumpMap,
        bumpScale: 0.14,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.02,
      });
      const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
      terrainMesh.receiveShadow = true;
      terrainMesh.name = 'terrain';
      scene.add(terrainMesh);

      // Pluggable 3D custom map mesh container (used for raycast ground collision)
      let customMapGroup: THREE.Group | null = null;
      let loadedCustomMapKey: string | null = null;
      const groundRaycaster = new THREE.Raycaster();
      const _rayOrigin = new THREE.Vector3();
      const _rayDown = new THREE.Vector3(0, -1, 0);

      const sampleWorldGround = (t: TerrainState, objs: SceneObject[], x: number, z: number): number => {
        if (customMapGroup) {
          _rayOrigin.set(x, 260, z);
          groundRaycaster.set(_rayOrigin, _rayDown);
          const hits = groundRaycaster.intersectObject(customMapGroup, true);
          if (hits.length > 0 && Number.isFinite(hits[0].point.y)) {
            return hits[0].point.y;
          }
        }
        return sampleSurfaceHeight(t, objs, x, z);
      };

      // Extended horizon apron so ground never looks like a floating slab
      const horizonApron = new THREE.Mesh(
        new THREE.RingGeometry(initT.size * 0.48, initT.size * 3.0, 48),
        new THREE.MeshStandardMaterial({ color: '#618253', roughness: 0.96, metalness: 0 }),
      );
      horizonApron.rotation.x = -Math.PI / 2;
      horizonApron.position.y = -0.22;
      scene.add(horizonApron);

      // Coastal water plane (toggled by preset)
      const waterMat = new THREE.MeshStandardMaterial({
        color: '#257da8',
        roughness: 0.18,
        metalness: 0.18,
        transparent: true,
        opacity: 0.82,
      });
      const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(initT.size * 3.2, initT.size * 3.2), waterMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.y = -0.35;
      waterMesh.visible = false;
      scene.add(waterMesh);

      // Perimeter instanced trees for rich outdoor world boundary
      const borderTreeTrunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 3.0, 6);
      const borderTreeCrownGeo = new THREE.ConeGeometry(2.5, 5.4, 7);
      const borderTreeCount = 96;
      const borderTrunks = new THREE.InstancedMesh(
        borderTreeTrunkGeo,
        new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.95 }),
        borderTreeCount,
      );
      const borderCrowns = new THREE.InstancedMesh(
        borderTreeCrownGeo,
        new THREE.MeshStandardMaterial({ color: '#2e6333', roughness: 0.9 }),
        borderTreeCount,
      );
      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();
      const layoutPerimeterTrees = (t: TerrainState) => {
        for (let i = 0; i < borderTreeCount; i++) {
          const ang = (i / borderTreeCount) * Math.PI * 2 + ((i % 3) - 1) * 0.035;
          const dist = t.size * 0.43 + ((i * 19) % Math.max(10, Math.round(t.size * 0.045)));
          const tx = Math.cos(ang) * dist;
          const tz = Math.sin(ang) * dist;
          const gy = sampleTerrainHeight(t, tx, tz);
          const sc = 0.95 + ((i * 7) % 10) * 0.06;
          dummy.position.set(tx, gy + 1.5 * sc, tz);
          dummy.scale.set(sc, sc, sc);
          dummy.rotation.y = ang * 1.7;
          dummy.updateMatrix();
          borderTrunks.setMatrixAt(i, dummy.matrix);

          dummy.position.set(tx, gy + 4.4 * sc, tz);
          dummy.updateMatrix();
          borderCrowns.setMatrixAt(i, dummy.matrix);
          tint.setHSL(0.29 + ((i % 5) - 2) * 0.015, 0.38, 0.28 + ((i % 4) * 0.03));
          borderCrowns.setColorAt(i, tint);
        }
        borderTrunks.instanceMatrix.needsUpdate = true;
        borderCrowns.instanceMatrix.needsUpdate = true;
        if (borderCrowns.instanceColor) borderCrowns.instanceColor.needsUpdate = true;
      };
      layoutPerimeterTrees(initT);
      scene.add(borderTrunks, borderCrowns);

      // Soft contact shadow decal texture
      const contactShadowTex = createContactShadowTexture();

      // Selection ring
      const selectionRing = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.38, 32),
        new THREE.MeshBasicMaterial({
          color: '#f59e0b',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        }),
      );
      selectionRing.rotation.x = -Math.PI / 2;
      selectionRing.visible = false;
      scene.add(selectionRing);

      // Primary (Objek Utama) & Secondary (Objek Ke-2) halo rings
      const primaryRoleRing = new THREE.Mesh(
        new THREE.RingGeometry(1.08, 1.24, 32),
        new THREE.MeshBasicMaterial({
          color: '#10b981',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      );
      primaryRoleRing.rotation.x = -Math.PI / 2;
      primaryRoleRing.visible = false;
      scene.add(primaryRoleRing);

      const secondaryRoleRing = new THREE.Mesh(
        new THREE.RingGeometry(1.08, 1.24, 32),
        new THREE.MeshBasicMaterial({
          color: '#0ea5e9',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      );
      secondaryRoleRing.rotation.x = -Math.PI / 2;
      secondaryRoleRing.visible = false;
      scene.add(secondaryRoleRing);

      // Sky cloud deck for the Udara biome
      const cloudDeckGroup = new THREE.Group();
      const cloudMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.95,
        metalness: 0,
        transparent: true,
        opacity: 0.9,
      });
      const cloudPuffGeo = new THREE.SphereGeometry(1, 10, 8);
      for (let i = 0; i < 24; i++) {
        const cluster = new THREE.Group();
        const ang = (i / 24) * Math.PI * 2;
        const rad = 52 + (i % 4) * 26;
        cluster.position.set(Math.cos(ang) * rad, -2.5 + (i % 5) * 4.5, Math.sin(ang) * rad);
        cluster.userData.baseX = cluster.position.x;
        cluster.userData.baseZ = cluster.position.z;
        cluster.userData.speed = 0.8 + (i % 3) * 0.5;
        for (let p = 0; p < 3; p++) {
          const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
          puff.scale.set(6.5 + p * 1.4, 2.5 + (p === 1 ? 1.2 : 0), 4.8 + p * 0.9);
          puff.position.set((p - 1) * 5.2, p === 1 ? 1.1 : 0, (p % 2) * 1.5);
          cluster.add(puff);
        }
        cloudDeckGroup.add(cluster);
      }
      cloudDeckGroup.visible = false;
      scene.add(cloudDeckGroup);

      // Realistic volumetric VFX system (additive fire/sparks, billowing smoke/steam/mist, continuous pressurized water jet)
      const realisticVfx = createRealisticVfxSystem(scene);
      const weaponFx = createWeaponVisualSystem(scene);
      const weaponCooldownMap = new Map<string, number>();
      let manualWaterJetUntil = 0;
      let manualWaterJetOrigin = new THREE.Vector3();
      let manualWaterJetTarget = new THREE.Vector3();
      const scorchTex = createScorchTexture();
      const skidTex = createSkidTexture();
      const shockwaveTex = createShockwaveTexture();
      const rainStreakTex = createRainStreakTexture();
      const softSnowTex = createSmokeTexture();

      // Explosion shockwave ring & capped fire lights (<= 2 unshadowed lights for GPU budget)
      const shockwaveMat = new THREE.MeshBasicMaterial({
        map: shockwaveTex,
        color: '#ffb870',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const shockwaveMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), shockwaveMat);
      shockwaveMesh.rotation.x = -Math.PI / 2;
      shockwaveMesh.visible = false;
      scene.add(shockwaveMesh);

      const fireLights = [
        new THREE.PointLight('#ff7b1a', 0, 22, 1.5),
        new THREE.PointLight('#ff5a14', 0, 22, 1.5),
      ];
      fireLights.forEach((l) => scene.add(l));

      // Pooled feathered charcoal explosion scorch decals beneath burning/exploded vehicles
      const scorchGeo = new THREE.PlaneGeometry(5.8, 5.8);
      const scorchPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[] = [];
      for (let i = 0; i < 10; i++) {
        const sm = new THREE.MeshBasicMaterial({
          map: scorchTex,
          color: '#ffffff',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(scorchGeo, sm);
        mesh.rotation.x = -Math.PI / 2;
        mesh.visible = false;
        scene.add(mesh);
        scorchPool.push({ mesh, mat: sm, life: 0 });
      }

      // Pooled feathered double-ribbed tire skidmark strips laid during hard braking or sharp turns
      const skidGeo = new THREE.PlaneGeometry(0.44, 1.68);
      const skidPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[] = [];
      for (let i = 0; i < 44; i++) {
        const skm = new THREE.MeshBasicMaterial({
          map: skidTex,
          color: '#ffffff',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(skidGeo, skm);
        mesh.rotation.x = -Math.PI / 2;
        mesh.visible = false;
        scene.add(mesh);
        skidPool.push({ mesh, mat: skm, life: 0 });
      }

      // Pooled flying metallic/bumper crash debris chunks
      const debrisGeo = new THREE.BoxGeometry(0.32, 0.22, 0.42);
      const debrisPool: {
        mesh: THREE.Mesh;
        mat: THREE.MeshStandardMaterial;
        vel: THREE.Vector3;
        spin: THREE.Vector3;
        life: number;
      }[] = [];
      for (let i = 0; i < 24; i++) {
        const dm = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7, metalness: 0.4 });
        const mesh = new THREE.Mesh(debrisGeo, dm);
        mesh.visible = false;
        scene.add(mesh);
        debrisPool.push({
          mesh,
          mat: dm,
          vel: new THREE.Vector3(),
          spin: new THREE.Vector3(),
          life: 0,
        });
      }

      // Brush preview ring for SKETCH tool
      const brushRing = new THREE.Mesh(
        new THREE.RingGeometry(0.92, 1.0, 36),
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      brushRing.rotation.x = -Math.PI / 2;
      brushRing.visible = false;
      scene.add(brushRing);

      // Waypoint path lines group
      const tracksGroup = new THREE.Group();
      scene.add(tracksGroup);

      // Ghost replay group
      const ghostsGroup = new THREE.Group();
      scene.add(ghostsGroup);

      // Particle burst pool (for destructible crates/cones & rainbow confetti, capped by Eco GPU mode)
      const particleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
      const particles: ParticleItem[] = [];
      const MAX_PARTICLE_POOL = 90;
      for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
        const pm = new THREE.Mesh(
          particleGeo,
          new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.55 }),
        );
        pm.visible = false;
        scene.add(pm);
        particles.push({ mesh: pm, vel: new THREE.Vector3(), life: 0, maxLife: 1 });
      }
      let particleCursor = 0;
      const spawnBurst = (pos: THREE.Vector3, colorHex: string, count = 12) => {
        const eco = getEcoConfig(Boolean(propsRef.current.ecoMode), propsRef.current.quality);
        const scaledCount = Math.max(2, Math.round(count * eco.confettiScale));
        const cap = Math.min(particles.length, eco.maxParticles);
        for (let i = 0; i < scaledCount; i++) {
          const p = particles[particleCursor % cap];
          particleCursor++;
          p.mesh.position.set(pos.x, pos.y + 0.5, pos.z);
          (p.mesh.material as THREE.MeshStandardMaterial).color.set(colorHex);
          p.vel.set(
            (Math.random() - 0.5) * 9.5,
            3.5 + Math.random() * 6.5,
            (Math.random() - 0.5) * 9.5,
          );
          p.life = 0;
          p.maxLife = 0.7 + Math.random() * 0.55;
          p.mesh.scale.setScalar(0.8 + Math.random() * 0.9);
          p.mesh.visible = true;
        }
      };

      // #14 Party Effects: Sky Rainbow Arch + Floating Soap Bubbles pool
      const rainbowGroup = new THREE.Group();
      const rainbowMats: THREE.MeshBasicMaterial[] = [];
      const skyRainbowColors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#6366f1', '#a855f7'];
      skyRainbowColors.forEach((hex, idx) => {
        const rm = new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        rainbowMats.push(rm);
        const arc = new THREE.Mesh(new THREE.TorusGeometry(68 - idx * 2.2, 1.05, 8, 48, Math.PI), rm);
        rainbowGroup.add(arc);
      });
      rainbowGroup.visible = false;
      scene.add(rainbowGroup);
      let partyRainbowTimer = 0;

      const bubbleGeo = new THREE.SphereGeometry(0.45, 10, 8);
      const bubbles: {
        mesh: THREE.Mesh;
        life: number;
        maxLife: number;
        vy: number;
        driftX: number;
        driftZ: number;
        phase: number;
      }[] = [];
      for (let i = 0; i < 28; i++) {
        const bm = new THREE.Mesh(
          bubbleGeo,
          new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? '#bae6fd' : i % 3 === 1 ? '#fbcfe8' : '#fef08a',
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          }),
        );
        bm.visible = false;
        scene.add(bm);
        bubbles.push({ mesh: bm, life: 0, maxLife: 3, vy: 2.5, driftX: 0, driftZ: 0, phase: i * 0.7 });
      }
      let bubbleCursor = 0;

      const triggerPartyEffects = (centerPos: THREE.Vector3, includeRainbow = true) => {
        const eco = getEcoConfig(Boolean(propsRef.current.ecoMode), propsRef.current.quality);
        if (includeRainbow) {
          partyRainbowTimer = 8.5;
          rainbowGroup.position.set(centerPos.x, 4, centerPos.z - 55);
          rainbowGroup.rotation.y = 0;
          rainbowGroup.visible = true;
        }
        const bCount = Math.min(bubbles.length, eco.bubbleCount);
        for (let i = 0; i < bCount; i++) {
          const b = bubbles[bubbleCursor % Math.max(1, eco.bubbleCount)];
          bubbleCursor++;
          b.mesh.position.set(
            centerPos.x + (Math.random() - 0.5) * 14,
            centerPos.y + 0.8 + Math.random() * 2.5,
            centerPos.z + (Math.random() - 0.5) * 14,
          );
          b.vy = 2.2 + Math.random() * 2.8;
          b.driftX = (Math.random() - 0.5) * 1.4;
          b.driftZ = (Math.random() - 0.5) * 1.4;
          b.life = 0;
          b.maxLife = 2.8 + Math.random() * 1.8;
          b.mesh.scale.setScalar(0.55 + Math.random() * 0.95);
          b.mesh.visible = true;
        }
        const partyCols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899', '#a855f7'];
        partyCols.forEach((col, i) => {
          spawnBurst(
            new THREE.Vector3(centerPos.x + (i - 2.5) * 1.1, centerPos.y + 2.8, centerPos.z),
            col,
            7,
          );
        });
      };

      // #13 "Find It!" Quiz 3D Spotlight Beacon hovering above target object
      const quizBeaconGroup = new THREE.Group();
      const quizBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 3.0, 26, 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#facc15',
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      quizBeam.position.y = 13;
      const quizRing = new THREE.Mesh(
        new THREE.RingGeometry(2.4, 3.0, 32),
        new THREE.MeshBasicMaterial({
          color: '#fde047',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        }),
      );
      quizRing.rotation.x = -Math.PI / 2;
      quizRing.position.y = 0.25;
      const quizDiamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.15, 0),
        new THREE.MeshBasicMaterial({ color: '#fde047' }),
      );
      quizDiamond.position.y = 7.2;
      quizBeaconGroup.add(quizBeam, quizRing, quizDiamond);
      quizBeaconGroup.visible = false;
      scene.add(quizBeaconGroup);

      const tunnelCooldownMap = new Map<string, number>();
      const garageCooldownMap = new Map<string, number>();
      const trampolineCooldownMap = new Map<string, number>();
      const wobbleBridgeMap = new Map<string, { hitAt: number; intensity: number }>();
      const swingGateMap = new Map<string, { angle: number; vel: number; cooldownUntil: number }>();
      const trampolineBounceMap = new Map<string, number>();
      const actorAirHopMap = new Map<string, { vy: number; yOff: number }>();
      const dominoFallMap = new Map<
        string,
        { hitAt: number; dir: 1 | -1; chainStep: number; nextTriggered: boolean }
      >();
      const squashMap = new Map<string, number>();
      const eyeRigMap = new Map<
        string,
        { group: THREE.Group; leftPupil: THREE.Mesh; rightPupil: THREE.Mesh; blinkTimer: number; nextBlink: number }
      >();

      // Helper: create expressive blinking cartoon eyes (#22) attached to vehicle windshield
      const attachCartoonEyes = (entry: { rig: ModelRig; meta: SceneObject }) => {
        if (eyeRigMap.has(entry.meta.id)) return eyeRigMap.get(entry.meta.id)!;
        const g = new THREE.Group();
        const hz = Math.max(1.2, entry.meta.halfExtents.z * 0.72);
        const hy = Math.max(1.18, entry.meta.halfExtents.y * 0.98);
        g.position.set(0, hy, hz);
        const scleraGeo = new THREE.SphereGeometry(0.36, 12, 10);
        const scleraMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
        const pupilGeo = new THREE.SphereGeometry(0.18, 10, 8);
        const pupilMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
        const shineGeo = new THREE.SphereGeometry(0.06, 8, 6);
        const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

        const leftEye = new THREE.Mesh(scleraGeo, scleraMat);
        leftEye.position.set(-0.48, 0, 0);
        leftEye.scale.set(1, 1.18, 0.55);
        const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
        leftPupil.position.set(0, 0, 0.25);
        const lShine = new THREE.Mesh(shineGeo, shineMat);
        lShine.position.set(0.07, 0.08, 0.14);
        leftPupil.add(lShine);
        leftEye.add(leftPupil);

        const rightEye = new THREE.Mesh(scleraGeo, scleraMat);
        rightEye.position.set(0.48, 0, 0);
        rightEye.scale.set(1, 1.18, 0.55);
        const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
        rightPupil.position.set(0, 0, 0.25);
        const rShine = new THREE.Mesh(shineGeo, shineMat);
        rShine.position.set(0.07, 0.08, 0.14);
        rightPupil.add(rShine);
        rightEye.add(rightPupil);

        g.add(leftEye, rightEye);
        g.visible = Boolean(propsRef.current.cartoonEyes);
        entry.rig.bodyGroup.add(g);
        const rec = { group: g, leftPupil, rightPupil, blinkTimer: 0, nextBlink: 1.8 + Math.random() * 2.5 };
        eyeRigMap.set(entry.meta.id, rec);
        return rec;
      };

      // #24 Counting Physics Drop (1 → 20 transparent acrylic tower + numbered spheres)
      const countingTowerGroup = new THREE.Group();
      const towerBaseMeta: SceneObject = {
        id: '__counting_tower__',
        name: 'Menara Hitung',
        assetId: 'counting_tower',
        category: 'dekorasi',
        interaction: 'decor',
        position: { x: 10, y: 0, z: 6 },
        rotationY: 0,
        scale: 1,
        halfExtents: { x: 2.2, y: 6.2, z: 2.2 },
        color: '#38bdf8',
        mass: 1600,
        maxSpeed: 0,
        visible: true,
        isMainVehicle: false,
        waypoints: [],
      };
      const towerRig = buildSceneObjectRig(towerBaseMeta);
      countingTowerGroup.add(towerRig.root);
      countingTowerGroup.position.set(10, 0, 6);
      countingTowerGroup.visible = false;
      scene.add(countingTowerGroup);

      const countingBallPalette = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#ec4899', '#a855f7'];
      const makeNumberTexture = (n: number, bg: string) => {
        const cv = document.createElement('canvas');
        cv.width = 128;
        cv.height = 128;
        const ctx2 = cv.getContext('2d');
        if (ctx2) {
          ctx2.fillStyle = bg;
          ctx2.fillRect(0, 0, 128, 128);
          ctx2.fillStyle = '#ffffff';
          ctx2.beginPath();
          ctx2.arc(64, 64, 42, 0, Math.PI * 2);
          ctx2.fill();
          ctx2.fillStyle = '#0f172a';
          ctx2.font = 'bold 54px sans-serif';
          ctx2.textAlign = 'center';
          ctx2.textBaseline = 'middle';
          ctx2.fillText(String(n), 64, 68);
        }
        return new THREE.CanvasTexture(cv);
      };
      const countBallGeo = new THREE.SphereGeometry(0.68, 16, 14);
      const countingBalls: { mesh: THREE.Mesh; y: number; vy: number; tx: number; tz: number; targetY: number; active: boolean }[] = [];
      for (let i = 1; i <= 20; i++) {
        const bMat = new THREE.MeshStandardMaterial({
          map: makeNumberTexture(i, countingBallPalette[(i - 1) % countingBallPalette.length]),
          roughness: 0.25,
          metalness: 0.05,
        });
        const bm = new THREE.Mesh(countBallGeo, bMat);
        bm.visible = false;
        bm.castShadow = !isSoftwareGl;
        countingTowerGroup.add(bm);
        const angle = (i * 2.399) % (Math.PI * 2);
        const ring = i <= 7 ? 0.95 : i <= 14 ? 1.05 : 0.72;
        countingBalls.push({
          mesh: bm,
          y: 13.5,
          vy: 0,
          tx: Math.cos(angle) * ring,
          tz: Math.sin(angle) * ring,
          targetY: 1.25 + Math.floor((i - 1) / 4) * 1.12,
          active: false,
        });
      }
      let countingState = createCountingDropState(false);

      // #26 Mini-Story 3 Babak Otomatis (Rescue Mode)
      const rescueGroup = new THREE.Group();
      const strandedRig = buildSceneObjectRig({
        ...towerBaseMeta,
        id: '__rescue_suv__',
        assetId: 'suv_offroad',
        name: 'SUV',
        category: 'kendaraan',
        interaction: 'vehicle',
        color: '#facc15',
      });
      const rescuerRig = buildSceneObjectRig({
        ...towerBaseMeta,
        id: '__rescue_truck__',
        assetId: 'dump_truck',
        name: 'Rescue Truck',
        category: 'kendaraan',
        interaction: 'vehicle',
        color: '#ef4444',
      });
      const rescueBeacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
      );
      rescueBeacon.position.set(0, 3.65, 1.2);
      rescuerRig.root.add(rescueBeacon);
      const winchGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(1, 1, 0),
      ]);
      const winchLine = new THREE.Line(
        winchGeo,
        new THREE.LineBasicMaterial({ color: '#fde047', linewidth: 3 }),
      );
      winchLine.visible = false;
      rescueGroup.add(strandedRig.root, rescuerRig.root, winchLine);
      rescueGroup.visible = false;
      scene.add(rescueGroup);
      let rescueElapsed = 0;
      let lastRescueAct: -1 | 0 | 1 | 2 = -1;

      // #33 Birthday Mode (Giant 3-tier cake + bobbing balloons)
      const birthdayGroup = new THREE.Group();
      const cakeRig = buildSceneObjectRig({
        ...towerBaseMeta,
        id: '__birthday_cake__',
        assetId: 'birthday_cake',
        name: 'Birthday Cake',
        color: '#f472b6',
      });
      cakeRig.root.scale.setScalar(1.35);
      birthdayGroup.add(cakeRig.root);

      // Dynamic 3D name plaque canvas texture on the cake body & glowing topper
      const cakeLabelCanvas = document.createElement('canvas');
      cakeLabelCanvas.width = 512;
      cakeLabelCanvas.height = 192;
      const cakeLabelTex = new THREE.CanvasTexture(cakeLabelCanvas);
      cakeLabelTex.colorSpace = THREE.SRGBColorSpace;
      const cakeRibbonCanvas = document.createElement('canvas');
      cakeRibbonCanvas.width = 1024;
      cakeRibbonCanvas.height = 192;
      const cakeRibbonTex = new THREE.CanvasTexture(cakeRibbonCanvas);
      cakeRibbonTex.colorSpace = THREE.SRGBColorSpace;
      cakeRibbonTex.wrapS = THREE.RepeatWrapping;

      const redrawBirthdayCakeText = (nameRaw: string, msgRaw: string, accentHex: string) => {
        const safeName = getBirthdaySafeName(nameRaw);
        const safeMsg = (msgRaw || 'HAPPY BIRTHDAY').trim().toUpperCase().slice(0, 22);

        // Topper plaque (double-sided crisp sign above candles)
        const ctxT = cakeLabelCanvas.getContext('2d');
        if (ctxT) {
          ctxT.clearRect(0, 0, 512, 192);
          ctxT.fillStyle = '#fffdf5';
          ctxT.beginPath();
          ctxT.roundRect(10, 10, 492, 172, 28);
          ctxT.fill();
          ctxT.lineWidth = 12;
          ctxT.strokeStyle = accentHex || '#f472b6';
          ctxT.stroke();
          ctxT.fillStyle = '#db2777';
          ctxT.font = '800 34px sans-serif';
          ctxT.textAlign = 'center';
          ctxT.textBaseline = 'middle';
          ctxT.fillText(safeMsg, 256, 62);
          ctxT.fillStyle = '#0f172a';
          const nameSize = safeName.length > 8 ? 62 : safeName.length > 5 ? 76 : 90;
          ctxT.font = `900 ${nameSize}px sans-serif`;
          ctxT.fillText(safeName, 256, 126);
          cakeLabelTex.needsUpdate = true;
        }

        // Wrap-around ribbon frosting band on Tier 1
        const ctxR = cakeRibbonCanvas.getContext('2d');
        if (ctxR) {
          ctxR.fillStyle = '#fffaf0';
          ctxR.fillRect(0, 0, 1024, 192);
          ctxR.fillStyle = accentHex || '#f472b6';
          ctxR.fillRect(0, 0, 1024, 22);
          ctxR.fillRect(0, 170, 1024, 22);
          ctxR.textAlign = 'center';
          ctxR.textBaseline = 'middle';
          for (const cx of [256, 768]) {
            ctxR.fillStyle = '#be185d';
            ctxR.font = '800 34px sans-serif';
            ctxR.fillText(safeMsg, cx, 64);
            ctxR.fillStyle = '#0f172a';
            const nSz = safeName.length > 8 ? 58 : 74;
            ctxR.font = `900 ${nSz}px sans-serif`;
            ctxR.fillText(safeName, cx, 126);
          }
          cakeRibbonTex.needsUpdate = true;
        }
      };

      // Wrap-around banner cylinder hugging Tier 1 of cakeRig
      const cakeRibbonMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(2.96, 3.04, 1.02, 40, 1, true),
        new THREE.MeshStandardMaterial({
          map: cakeRibbonTex,
          roughness: 0.35,
          metalness: 0.04,
          emissive: new THREE.Color('#ffffff'),
          emissiveMap: cakeRibbonTex,
          emissiveIntensity: 0.14,
        }),
      );
      cakeRibbonMesh.position.y = 1.06;
      cakeRig.root.add(cakeRibbonMesh);

      // Glowing double-sided cake topper plaque above the candles
      const topperGroup = new THREE.Group();
      const stickGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8);
      const stickMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.6 });
      const stickL = new THREE.Mesh(stickGeo, stickMat);
      stickL.position.set(-1.35, 5.15, 0);
      const stickR = new THREE.Mesh(stickGeo, stickMat);
      stickR.position.set(1.35, 5.15, 0);
      const plaqueFrame = new THREE.Mesh(
        new THREE.BoxGeometry(3.85, 1.5, 0.16),
        new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.55 }),
      );
      plaqueFrame.position.y = 6.2;
      const plaqueMat = new THREE.MeshBasicMaterial({ map: cakeLabelTex, transparent: true });
      const plaqueFront = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.38), plaqueMat);
      plaqueFront.position.set(0, 6.2, 0.09);
      const plaqueBack = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.38), plaqueMat);
      plaqueBack.rotation.y = Math.PI;
      plaqueBack.position.set(0, 6.2, -0.09);
      topperGroup.add(stickL, stickR, plaqueFrame, plaqueFront, plaqueBack);
      cakeRig.root.add(topperGroup);

      let lastCakeTextKey = '';
      let lastCakeColor = '';
      redrawBirthdayCakeText('ARKA', 'HAPPY BIRTHDAY', '#f472b6');

      const bColors = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#a855f7', '#fb7185'];
      const partyBalloons: { mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }[] = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const bx = Math.cos(ang) * 5.6;
        const bz = Math.sin(ang) * 5.6;
        const bal = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 14, 12),
          new THREE.MeshStandardMaterial({
            color: bColors[i],
            roughness: 0.22,
            metalness: 0.08,
            emissive: new THREE.Color(bColors[i]),
            emissiveIntensity: 0.16,
          }),
        );
        bal.scale.set(1, 1.22, 1);
        bal.position.set(bx, 5.5, bz);
        const str = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 4.2, 6),
          new THREE.MeshBasicMaterial({ color: '#e2e8f0' }),
        );
        str.position.y = -2.7;
        bal.add(str);
        birthdayGroup.add(bal);
        partyBalloons.push({ mesh: bal, baseX: bx, baseZ: bz, phase: i * 1.05 });
      }
      birthdayGroup.position.set(-10, 0, 6);
      birthdayGroup.visible = false;
      scene.add(birthdayGroup);

      // #30 Weather & Theme Particle Pool (Snow / Rainbow Rain / Neon Night Party)
      const WEATHER_COUNT = 220;
      const weatherPositions = new Float32Array(WEATHER_COUNT * 3);
      const weatherColors = new Float32Array(WEATHER_COUNT * 3);
      const weatherSpeeds = new Float32Array(WEATHER_COUNT);
      for (let i = 0; i < WEATHER_COUNT; i++) {
        weatherPositions[i * 3] = (Math.random() - 0.5) * 95;
        weatherPositions[i * 3 + 1] = Math.random() * 38;
        weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 95;
        weatherSpeeds[i] = 4 + Math.random() * 7;
        weatherColors[i * 3] = 1;
        weatherColors[i * 3 + 1] = 1;
        weatherColors[i * 3 + 2] = 1;
      }
      const weatherGeo = new THREE.BufferGeometry();
      weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPositions, 3));
      weatherGeo.setAttribute('color', new THREE.BufferAttribute(weatherColors, 3));
      const weatherMat = new THREE.PointsMaterial({
        size: 0.58,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
      weatherPoints.visible = false;
      scene.add(weatherPoints);
      const neonStageLight = new THREE.PointLight('#ec4899', 0, 90);
      neonStageLight.position.set(0, 18, 0);
      scene.add(neonStageLight);
      let appliedWeatherMode: SceneThemeEffect = 'none';

      // Waving 3D Rider Mascot ("orang-orangan") riding on the active vehicle during Birthday & Spelling Mode
      const riderGroup = new THREE.Group();
      const riderTorso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.42, 0.58, 6, 12),
        new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.4 }),
      );
      riderTorso.position.y = 0.65;
      const riderHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 14, 12),
        new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.45 }),
      );
      riderHead.position.y = 1.48;
      // Cute smile eyes on front of head
      const rEyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
      const rEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), rEyeMat);
      rEyeL.position.set(-0.13, 1.52, 0.34);
      const rEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), rEyeMat);
      rEyeR.position.set(0.13, 1.52, 0.34);
      // Party hat (cone + glowing pom-pom) shown in Birthday Mode
      const partyHatGroup = new THREE.Group();
      const hatCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.72, 12),
        new THREE.MeshStandardMaterial({
          color: '#ec4899',
          roughness: 0.35,
          emissive: new THREE.Color('#ec4899'),
          emissiveIntensity: 0.25,
        }),
      );
      hatCone.position.y = 2.02;
      const hatPom = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshBasicMaterial({ color: '#fde047' }),
      );
      hatPom.position.y = 2.42;
      partyHatGroup.add(hatCone, hatPom);
      partyHatGroup.visible = false;

      // Waving Arms (pivots at shoulders so arms raise & wave enthusiastically!)
      const armGeo = new THREE.CapsuleGeometry(0.14, 0.56, 4, 8);
      const armMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });
      const leftArmPivot = new THREE.Group();
      leftArmPivot.position.set(-0.54, 1.0, 0);
      const leftArmMesh = new THREE.Mesh(armGeo, armMat);
      leftArmMesh.position.y = 0.28;
      const leftHand = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.45 }),
      );
      leftHand.position.y = 0.62;
      leftArmPivot.add(leftArmMesh, leftHand);
      leftArmPivot.rotation.z = 0.55;

      const rightArmPivot = new THREE.Group();
      rightArmPivot.position.set(0.54, 1.0, 0);
      const rightArmMesh = new THREE.Mesh(armGeo, armMat);
      rightArmMesh.position.y = 0.28;
      const rightHand = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.45 }),
      );
      rightHand.position.y = 0.62;
      rightArmPivot.add(rightArmMesh, rightHand);
      rightArmPivot.rotation.z = -0.55;

      riderGroup.add(riderTorso, riderHead, rEyeL, rEyeR, partyHatGroup, leftArmPivot, rightArmPivot);
      riderGroup.scale.setScalar(1.25);
      riderGroup.visible = false;
      scene.add(riderGroup);
      let riderCelebrateTimer = 0;

      // Real 3D Sky Fireworks Particle Pool (multi-wave exploding spheres!)
      const FW_COUNT = 150;
      const fwGeo = new THREE.SphereGeometry(0.32, 6, 6);
      const fwColors = ['#fde047', '#ec4899', '#38bdf8', '#22c55e', '#a855f7', '#fb923c'];
      const fireworks: {
        mesh: THREE.Mesh;
        vel: THREE.Vector3;
        life: number;
        maxLife: number;
        active: boolean;
      }[] = [];
      for (let i = 0; i < FW_COUNT; i++) {
        const fm = new THREE.Mesh(
          fwGeo,
          new THREE.MeshBasicMaterial({ color: fwColors[i % fwColors.length] }),
        );
        fm.visible = false;
        scene.add(fm);
        fireworks.push({ mesh: fm, vel: new THREE.Vector3(), life: 0, maxLife: 1.5, active: false });
      }
      let fwCursor = 0;
      const launchFireworkBurst = (origin: THREE.Vector3, colorHex: string) => {
        const burstCount = 30;
        for (let i = 0; i < burstCount; i++) {
          const p = fireworks[fwCursor % FW_COUNT];
          fwCursor++;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = 8 + Math.random() * 14;
          p.vel.set(
            Math.sin(phi) * Math.cos(theta) * spd,
            Math.cos(phi) * spd + 3.5,
            Math.sin(phi) * Math.sin(theta) * spd,
          );
          p.mesh.position.copy(origin);
          (p.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
          p.mesh.scale.setScalar(1.3);
          p.mesh.visible = true;
          p.life = 0;
          p.maxLife = 1.4 + Math.random() * 0.8;
          p.active = true;
        }
        propsRef.current.audioEngine.playFireworkBurst();
      };
      const queuedFireworks: { delay: number; origin: THREE.Vector3; color: string }[] = [];
      const triggerGrandFireworks = (center: THREE.Vector3) => {
        const isShort = propsRef.current.recordAspect === '9:16' || recordAspect === '9:16';
        const offsets = isShort
          ? [
              { dx: -4.2, dy: 10.5, dz: -4, col: '#fde047', delay: 0 },
              { dx: 4.2, dy: 12.2, dz: -5, col: '#ec4899', delay: 0.38 },
              { dx: 0, dy: 14.2, dz: -6, col: '#38bdf8', delay: 0.78 },
              { dx: -5.0, dy: 12.8, dz: -5, col: '#22c55e', delay: 1.18 },
              { dx: 4.8, dy: 11.4, dz: -3, col: '#a855f7', delay: 1.6 },
            ]
          : [
              { dx: -8.5, dy: 13.5, dz: -6, col: '#fde047', delay: 0 },
              { dx: 8.5, dy: 16.0, dz: -7, col: '#ec4899', delay: 0.4 },
              { dx: 0, dy: 18.0, dz: -10, col: '#38bdf8', delay: 0.8 },
              { dx: -10.5, dy: 15.0, dz: -8, col: '#22c55e', delay: 1.2 },
              { dx: 10.0, dy: 14.5, dz: -4, col: '#a855f7', delay: 1.65 },
            ];
        for (const o of offsets) {
          queuedFireworks.push({
            delay: o.delay,
            origin: new THREE.Vector3(center.x + o.dx, center.y + o.dy, center.z + o.dz),
            color: o.col,
          });
        }
      };

      // Object rig map + runtime physics map
      const rigMap = new Map<string, { rig: ModelRig; shadowDisc: THREE.Mesh; meta: SceneObject; customKeyBuilt?: string }>();
      const dynMap = new Map<string, VehicleDynState>();
      const brokenSet = new Set<string>();
      const brokenAtMap = new Map<string, number>();
      const stuckTimerMap = new Map<string, number>();
      const gateCooldownMap = new Map<string, number>();
      let gateCount = 0;
      let lastAutoFocusId: string | null = null;
      const ballVelMap = new Map<string, { vx: number; vy: number; vz: number; yOff: number }>();
      const damageMap = new Map<string, number>(); // 0..1 visible vehicle dent
      const fireStateMap = new Map<string, VehicleFireState>();
      const vehicleDirtMap = new Map<string, number>(); // 0..1 mud accumulation from mud_puddle
      const lastPaintedDirtMap = new Map<string, number>();
      const carWashStateMap = new Map<string, CarWashState>();
      const activeWashBayIds = new Set<string>();
      let lastMudSplashAt = 0;
      let lastWashFxAt = 0;
      let lastWashAmbientAt = 0;
      let lastWashSoundAt = 0;
      const trafficAgentMap = new Map<string, TrafficAgentState>();
      const vehiclePairCrashCooldown = new Map<string, number>();
      const robloxPunchUntilMap = new Map<string, number>();
      const robloxPunchCooldownMap = new Map<string, number>();
      const robloxRecoilUntilMap = new Map<string, number>();
      let boatWakeTickAt = 0;
      let fireFlameTickAt = 0;
      let fireCrackleAt = 0;
      let shockwaveTimer = 0;
      let scorchIdx = 0;
      let skidIdx = 0;
      let skidTickAt = 0;
      let debrisIdx = 0;
      let tireBurstTickAt = 0;
      let sirenTickAt = 0;
      let waterSprayTickAt = 0;
      let lastCrashSpot: { x: number; z: number; at: number } | null = null;
      let slowMoState: SlowMoState = {
        remainingSec: 0,
        durationSec: 1.25,
        timeScale: 1,
        targetPos: null,
      };
      let lightningState: LightningState = {
        flashIntensity: 0,
        nextBoltAt: 3.5,
        justStruck: false,
      };
      let activeBiomeWaterBaseY = -0.35;
      let activeBiomeWaveAmp = 0.08;
      const smashFlyMap = new Map<
        string,
        {
          vx: number;
          vy: number;
          vz: number;
          yOff: number;
          spinX: number;
          spinZ: number;
          bounces: number;
          settleAt: number;
          homeX: number;
          homeY: number;
          homeZ: number;
          homeRotY: number;
          homeScale: number;
          isHeavy: boolean;
        }
      >();
      const brokenHomeMap = new Map<string, { x: number; y: number; z: number; rotY: number; scale: number }>();
      const treeToppleMap = new Map<
        string,
        {
          hitAt: number;
          axisX: number;
          axisZ: number;
          homeScale: number;
          regrowBurstDone: boolean;
        }
      >();
      const knockbackMap = new Map<
        string,
        { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; recoverAt: number; cooldownUntil: number }
      >();
      let cameraShake = 0;
      let lastSmokeAt = 0;
      let lastSolidBounceAt = 0;
      const runDistMap = new Map<string, number>();
      const ghostRigs = new Map<string, ModelRig>();
      const ballVoiceCooldownMap = new Map<string, number>();
      const waypointSpriteTexCache = new Map<string, THREE.CanvasTexture>();
      let prevRunActive = propsRef.current.runSettings.active;

      // Dedicated clutter-free Word Spelling Track state ("ARKA,CAVA,SHANON,BUDI")
      const spellingGroup = new THREE.Group();
      scene.add(spellingGroup);
      let spellingBuildKey = '';
      let spellingLayout: SpellingLayout | null = null;
      let spellingElapsed = 0;
      let spellingLastHitCount = 0;
      let spellingCelebrated = false;
      let spellingLastHudEmit = 0;
      let spellingWordsCount = 1;
      let spellingWordIdx = 0;
      let spellingLastArchetype: SpellingRouteArchetype | undefined;
      let spellingLastTrailDust = 0;
      let spellingSmoothYaw = 0;
      let spellingYawInit = false;
      const spellingCamLook = new THREE.Vector3();
      let spellingCamInit = false;
      const spellingHiddenIds = new Set<string>();
      const spellingRocketFiredSet = new Set<number>();
      const spellingBlastedSet = new Set<number>();
      const robloxRunTargetCooldownMap = new Map<string, number>();
      // Mode Tempur (Roblox vs Rival Roblox, Monster Raksasa, Gank Motor & Cars) runtime state
      const battleAgentMap = new Map<string, BattleAgentState>();
      const battleStats = {
        heroKos: 0,
        monsterKos: 0,
        gankKos: 0,
        carKos: 0,
        deaths: 0,
        lastEvent: null as string | null,
      };
      let battleHudEmitAt = 0;
      let battleWasActive = false;
      const battleCamLook = new THREE.Vector3();
      let battleCamInit = false;
      let battleLastCamPreset = '';
      let battleLastZoneKey = '';
      let battleZoneCamAngle = 0.35;
      let battleHeroHiddenForSniperId: string | null = null;
      let battleLockedTargetId: string | null = null;
      let battlePrevSniperTargetId: string | null = null;
      let battleDirectorStartAt = 0;
      let battleDirectorState: BattleDirectorState | null = null;
      let battleLastKoAt = -999;
      let battleLastHitMarkerAt = -999;
      let battleWaveStartAt = 0;
      let battleWaveClearedPending = false;
      let battleLastWaveNumber = 1;
      let battleActiveDirectorAngle: BattleDirectorAngle = 'wide';
      let battleEffectiveCamPreset: BattleCameraPreset = 'wide';
      const detonatedBarrelIds = new Set<string>();
      // v3: KO Ragdoll launch bodies, Air Drop parachute, Airstrike/Meteor rings, Hero Skin aura, Opening Hook & Boss Chase
      const battleRagdollMap = new Map<
        string,
        { vel: { x: number; y: number; z: number }; rot: { x: number; y: number; z: number }; angVel: { x: number; y: number; z: number }; until: number }
      >();
      let battleHookDone = false;
      let battleHookTriggerAt = 0.55;
      let battleStartElapsed = 0;
      let battleNextAirDropAt = 4.2;
      let battleNextAirstrikeAt = 3.2;
      let battleChaseIdx = 0;
      let battleChasePts: Array<{ x: number; z: number }> = [];
      let battleKillFeed: BattleKillFeedEntry[] = [];
      let battleKillSeq = 0;
      let battleStreak: BattleStreakState = { count: 0, label: null, lastKoAt: -999 };
      let battleGhostHpPct = 100;
      let battleHeroWeaponId = 'bazoka_blok';
      let battleHeroCooldownSec = 1.0;
      let battleHeroLastShotAt = -99;
      let latestBattleOverlayHud: BattleCanvasHudData | null = null;

      // Hero glowing Aura ring (tinted per HeroSkinPreset)
      const heroAuraGeo = new THREE.RingGeometry(1.15, 1.85, 32);
      heroAuraGeo.rotateX(-Math.PI / 2);
      const heroAuraMat = new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const heroAuraRing = new THREE.Mesh(heroAuraGeo, heroAuraMat);
      heroAuraRing.visible = false;
      scene.add(heroAuraRing);

      // Parachute Air Drop Supply Crate visual group
      const airDropGroup = new THREE.Group();
      const adCrateMat = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.4,
      });
      const adCrate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 2.1), adCrateMat);
      adCrate.position.y = 0.85;
      adCrate.castShadow = true;
      airDropGroup.add(adCrate);
      const adCross = new THREE.Mesh(
        new THREE.BoxGeometry(2.18, 0.35, 2.18),
        new THREE.MeshBasicMaterial({ color: '#facc15' }),
      );
      adCross.position.y = 0.85;
      airDropGroup.add(adCross);
      const adCanopy = new THREE.Group();
      const canopyMat = new THREE.MeshStandardMaterial({
        color: '#f97316',
        emissive: '#ea580c',
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.5,
      });
      const canopyDome = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        canopyMat,
      );
      canopyDome.position.y = 4.2;
      adCanopy.add(canopyDome);
      const ropeMat = new THREE.LineBasicMaterial({ color: '#e2e8f0' });
      [
        [-0.95, 0.95],
        [0.95, 0.95],
        [-0.95, -0.95],
        [0.95, -0.95],
      ].forEach(([rx, rz]) => {
        const rg = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(rx, 1.65, rz),
          new THREE.Vector3(rx * 2.3, 4.4, rz * 2.3),
        ]);
        adCanopy.add(new THREE.Line(rg, ropeMat));
      });
      airDropGroup.add(adCanopy);
      const adBeaconMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const adBeaconRing = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.85, 28), adBeaconMat);
      adBeaconRing.rotation.x = -Math.PI / 2;
      adBeaconRing.position.y = 0.14;
      airDropGroup.add(adBeaconRing);
      airDropGroup.visible = false;
      scene.add(airDropGroup);
      let activeAirDrop: { x: number; y: number; z: number; groundY: number; landed: boolean; color: string; spawnedAt: number } | null = null;

      // Pool of 4 Meteor / Airstrike warning rings + falling fireballs
      const airstrikes: Array<{
        active: boolean;
        x: number;
        z: number;
        groundY: number;
        radius: number;
        startAt: number;
        impactAt: number;
        ring: THREE.Mesh;
        ringMat: THREE.MeshBasicMaterial;
        meteor: THREE.Mesh;
      }> = [];
      const strikeRingGeo = new THREE.RingGeometry(0.62, 1.0, 32);
      strikeRingGeo.rotateX(-Math.PI / 2);
      const meteorGeo = new THREE.IcosahedronGeometry(1.35, 1);
      for (let i = 0; i < 4; i++) {
        const rMat = new THREE.MeshBasicMaterial({
          color: '#ef4444',
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const ring = new THREE.Mesh(strikeRingGeo, rMat);
        ring.visible = false;
        scene.add(ring);
        const meteor = new THREE.Mesh(
          meteorGeo,
          new THREE.MeshStandardMaterial({
            color: '#fb923c',
            emissive: '#ef4444',
            emissiveIntensity: 2.2,
            roughness: 0.3,
          }),
        );
        meteor.visible = false;
        scene.add(meteor);
        airstrikes.push({
          active: false,
          x: 0,
          z: 0,
          groundY: 0,
          radius: 6.5,
          startAt: 0,
          impactAt: 0,
          ring,
          ringMat: rMat,
          meteor,
        });
      }

      const sniperSightGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(0, 1, 0),
      ]);
      const sniperSightMat = new THREE.LineBasicMaterial({
        color: '#f43f5e',
        transparent: true,
        opacity: 0.72,
        depthTest: true,
      });
      const sniperSightLine = new THREE.Line(sniperSightGeo, sniperSightMat);
      sniperSightLine.visible = false;
      sniperSightLine.frustumCulled = false;
      scene.add(sniperSightLine);
      const restoreSniperHiddenHero = () => {
        if (battleHeroHiddenForSniperId) {
          const prev = rigMap.get(battleHeroHiddenForSniperId);
          if (prev) {
            prev.rig.root.visible = prev.meta.visible && !brokenSet.has(battleHeroHiddenForSniperId);
            prev.shadowDisc.visible = prev.rig.root.visible && prev.meta.assetId !== 'road_strip';
          }
          battleHeroHiddenForSniperId = null;
        }
      };
      const spellingGuideArrows: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];
      const spellingLetterRigs: {
        rig: ModelRig;
        x: number;
        y: number;
        z: number;
        color: string;
        letter: string;
        fly: { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; active: boolean; hideAt: number } | null;
      }[] = [];
      let spellingTargetRing: THREE.Mesh | null = null;

      const clearSpellingScene = () => {
        spellingHiddenIds.forEach((id) => {
          const e = rigMap.get(id);
          if (e && !brokenSet.has(id)) {
            e.rig.root.visible = e.meta.visible;
            e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
          }
        });
        spellingHiddenIds.clear();
        spellingRocketFiredSet.clear();
        spellingBlastedSet.clear();
        while (spellingGroup.children.length > 0) {
          spellingGroup.remove(spellingGroup.children[0]);
        }
        spellingGuideArrows.length = 0;
        spellingLetterRigs.length = 0;
        spellingTargetRing = null;
        spellingLayout = null;
        spellingElapsed = 0;
        spellingLastHitCount = 0;
        spellingCelebrated = false;
        spellingYawInit = false;
        spellingCamInit = false;
        spellingBuildKey = '';
      };

      const rebuildSpellingLane = (cfg: SpellingSettings, terrainState: TerrainState, objs: SceneObject[]) => {
        clearSpellingScene();
        const words = parseWordList(cfg.rawInput);
        if (words.length === 0) return;
        spellingWordsCount = words.length;
        spellingWordIdx = ((cfg.wordIndex % words.length) + words.length) % words.length;
        const activeWord = words[spellingWordIdx];
        const randomSeed =
          Math.floor(Math.random() * 1e9) +
          spellingWordIdx * 997 +
          (cfg.rerollSeed ?? 0) * 7919 +
          Date.now() % 10000;
        const layout = computeSpellingLayout(activeWord, {
          mapSize: terrainState.size,
          secondsPerLetter: cfg.secondsPerLetter,
          celebrateSec: cfg.celebrateSec,
          routeSeed: randomSeed,
          excludeArchetype: spellingLastArchetype,
        });
        spellingLayout = layout;
        spellingLastArchetype = layout.archetype;

        // 1. Clear ONLY obstacles sitting directly on the driving trail; keep rolling hills, houses, trees, balls & shapes around the wild route!
        rigMap.forEach((entry, id) => {
          if (id === activeControlId) return;
          if (entry.meta.assetId === 'hot_air_balloon') return;
          if (isPointInSpellingCorridor(entry.meta.position.x, entry.meta.position.z, layout, 10.5)) {
            entry.rig.root.visible = false;
            entry.shadowDisc.visible = false;
            spellingHiddenIds.add(id);
          }
        });

        // 2. Free-roam terrain-hugging GLOWING ENERGY TRAIL (ZERO boring asphalt, ZERO hill clipping, 100% continuous!)
        const sampleCount = Math.min(180, Math.max(80, Math.round(layout.totalDriveDist / 2.2)));
        const curvePts: THREE.Vector3[] = [];
        for (let i = 0; i <= sampleCount; i++) {
          const d = (i / sampleCount) * layout.totalDriveDist;
          const sp = sampleSpellingPath(layout, d);
          const gy = sampleWorldGround(terrainState, objs, sp.x, sp.z);
          curvePts.push(new THREE.Vector3(sp.x, gy + 0.48, sp.z));
        }
        const smoothCurve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.4);
        const tubeGeo = new THREE.TubeGeometry(smoothCurve, sampleCount, 0.34, 6, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0ea5e9',
          emissiveIntensity: 0.75,
          roughness: 0.25,
          transparent: true,
          opacity: 0.78,
        });
        spellingGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

        // Floating glowing chevron arrows & rainbow guide orbs along the open terrain!
        const arrowGeo = new THREE.ConeGeometry(0.68, 1.45, 4);
        arrowGeo.rotateX(-Math.PI / 2);
        const arrowMat = new THREE.MeshStandardMaterial({
          color: '#fde047',
          emissive: '#f59e0b',
          emissiveIntensity: 0.85,
          roughness: 0.2,
        });
        const orbGeo = new THREE.SphereGeometry(0.32, 10, 8);
        for (let d = 6; d < layout.totalDriveDist - 3; d += 11) {
          const sp = sampleSpellingPath(layout, d);
          const gy = sampleWorldGround(terrainState, objs, sp.x, sp.z);
          const nearLetter = layout.letters.some((ln) => Math.abs(ln.distAlongPath - d) < 5.5);
          if (nearLetter) continue;
          const arrow = new THREE.Mesh(arrowGeo, arrowMat);
          arrow.position.set(sp.x, gy + 1.05, sp.z);
          arrow.rotation.y = sp.rotationY;
          spellingGroup.add(arrow);
          spellingGuideArrows.push({ mesh: arrow, baseY: gy + 1.05, phase: d * 0.25 });

          // Pair soft floating side sparkles framing the wild cross-country path
          const rX = Math.cos(sp.rotationY);
          const rZ = -Math.sin(sp.rotationY);
          const sideColor = layout.letters[Math.floor(d / 35) % layout.letters.length]?.color ?? '#facc15';
          const orbMat = new THREE.MeshBasicMaterial({ color: sideColor, transparent: true, opacity: 0.85 });
          for (const side of [-4.6, 4.6]) {
            const ox = sp.x + rX * side;
            const oz = sp.z + rZ * side;
            const ogy = sampleWorldGround(terrainState, objs, ox, oz);
            const orb = new THREE.Mesh(orbGeo, orbMat);
            orb.position.set(ox, ogy + 0.72, oz);
            spellingGroup.add(orb);
            spellingGuideArrows.push({ mesh: orb, baseY: ogy + 0.72, phase: d * 0.22 + side });
          }
        }

        // Playful golden hoop gates mid-leg between letters for thrilling arcade sightlines!
        const gateGeo = new THREE.TorusGeometry(4.4, 0.28, 10, 28);
        for (let i = 0; i < layout.letters.length - 1; i++) {
          const midDist = (layout.letters[i].distAlongPath + layout.letters[i + 1].distAlongPath) * 0.5;
          const sp = sampleSpellingPath(layout, midDist);
          const gy = sampleWorldGround(terrainState, objs, sp.x, sp.z);
          const gateMat = new THREE.MeshStandardMaterial({
            color: layout.letters[i + 1].color,
            emissive: layout.letters[i + 1].color,
            emissiveIntensity: 0.45,
            roughness: 0.25,
            metalness: 0.35,
          });
          const gate = new THREE.Mesh(gateGeo, gateMat);
          gate.position.set(sp.x, gy + 3.6, sp.z);
          gate.rotation.y = sp.rotationY;
          spellingGroup.add(gate);
        }

        // 3. Giant vivid glossy 3D letter blocks planted directly on the real 3D terrain!
        layout.letters.forEach((node) => {
          const gy = sampleWorldGround(terrainState, objs, node.x, node.z);
          const fakeObj: SceneObject = {
            id: `spell_${layout.word}_${node.index}`,
            name: `Letter ${node.letter}`,
            assetId: 'letter_block',
            category: 'dekorasi',
            interaction: 'destructible',
            position: { x: node.x, y: gy, z: node.z },
            rotationY: node.headingRotY,
            scale: 1.9,
            color: node.color,
            decalText: node.letter,
            visible: true,
            waypoints: [],
            halfExtents: { x: 1.05, y: 1.05, z: 1.05 },
            mass: 50,
            maxSpeed: 0,
          };
          const rig = buildSceneObjectRig(fakeObj);
          rig.root.position.set(node.x, gy + 0.08, node.z);
          rig.root.rotation.y = node.headingRotY;
          rig.root.scale.setScalar(1.9);
          spellingGroup.add(rig.root);
          spellingLetterRigs.push({
            rig,
            x: node.x,
            y: gy + 0.08,
            z: node.z,
            color: node.color,
            letter: node.letter,
            fly: null,
          });
        });

        // 4. Glowing target ring highlighting the NEXT letter to hit
        spellingTargetRing = new THREE.Mesh(
          new THREE.RingGeometry(2.6, 3.55, 32),
          new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.94 }),
        );
        spellingTargetRing.rotation.x = -Math.PI / 2;
        if (layout.letters[0]) {
          const y0 = spellingLetterRigs[0]?.y ?? 0;
          spellingTargetRing.position.set(layout.letters[0].x, y0 + 0.22, layout.letters[0].z);
        }
        spellingGroup.add(spellingTargetRing);

        // 5. Snap camera immediately behind the truck at the start of the wild trail
        const sp0 = sampleSpellingPath(layout, 0);
        const gy0 = sampleWorldGround(terrainState, objs, sp0.x, sp0.z);
        const fX = -Math.sin(sp0.rotationY);
        const fZ = -Math.cos(sp0.rotationY);
        spellingSmoothYaw = sp0.rotationY;
        spellingYawInit = true;
        camera.position.set(sp0.x - fX * 14.0, gy0 + 5.8, sp0.z - fZ * 14.0);
        spellingCamLook.set(sp0.x + fX * 14, gy0 + 2.1, sp0.z + fZ * 14);
        spellingCamInit = true;
        camera.lookAt(spellingCamLook);
        spellingBuildKey = `${cfg.rawInput}|${cfg.secondsPerLetter}|${cfg.celebrateSec}|${cfg.wordIndex}|${cfg.rerollSeed ?? 0}|${terrainState.size}`;
      };

      const getWaypointNumberTex = (num: number, isStart: boolean): THREE.CanvasTexture => {
        const key = `${num}:${isStart ? 's' : 'm'}`;
        const hit = waypointSpriteTexCache.get(key);
        if (hit) return hit;
        const c = document.createElement('canvas');
        c.width = 96;
        c.height = 96;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = isStart ? '#10b981' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(48, 48, 40, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 7;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 46px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(num), 48, 51);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        waypointSpriteTexCache.set(key, tex);
        return tex;
      };

      // Active controlled object ID in Play mode
      let activeControlId: string | null = null;
      let cockpitHiddenId: string | null = null;
      const restoreCockpitHidden = () => {
        if (!cockpitHiddenId) return;
        const prev = rigMap.get(cockpitHiddenId);
        if (prev && !brokenSet.has(cockpitHiddenId) && !spellingHiddenIds.has(cockpitHiddenId)) {
          prev.rig.root.visible = prev.meta.visible;
        }
        cockpitHiddenId = null;
      };
      let driverCharacterId: string | null = null;
      let prevMode: AppMode = propsRef.current.mode;

      // Multi-layer recording
      let isRecordingLayer = false;
      let layerStartElapsed = 0;
      let layerFrames: RecordedFrame[] = [];
      let layerReplayElapsed = 0;

      // Canvas video recording (offscreen cover-crop compositor prevents 9:16 squish!)
      let mediaRecorder: MediaRecorder | null = null;
      let recordedChunks: Blob[] = [];
      let recordStartMs = 0;
      let recordAspect: '16:9' | '9:16' = '16:9';
      let recordResolution: RecordResolution = '1080p';
      let recordFormat: RecordFormat = 'mp4';
      let recordMimeType = 'video/webm';
      let recordWidth = 1920;
      let recordHeight = 1080;
      let recordCanvas: HTMLCanvasElement | null = null;
      let recordCtx: CanvasRenderingContext2D | null = null;
      let recordPrevSize: { w: number; h: number; pr: number } | null = null;
      let recordCustomName: string | undefined = undefined;
      let brandingLogoImg: HTMLImageElement | null = null;
      let brandingLogoSrc = '';

      // Helper: stamp #31 Auto Branding watermark onto recording canvas
      const drawBrandingOverlay = (ctx2: CanvasRenderingContext2D, w: number, h: number) => {
        const br = propsRef.current.brandingSettings;
        if (!br || !br.enabled) return;
        const targetSrc = br.logoDataUrl ?? '';
        if (targetSrc !== brandingLogoSrc) {
          brandingLogoSrc = targetSrc;
          if (targetSrc) {
            const img = new Image();
            img.src = targetSrc;
            brandingLogoImg = img;
          } else {
            brandingLogoImg = null;
          }
        }
        const isPortrait = h > w;
        const scale = Math.max(0.55, Math.min(2.0, (isPortrait ? w : h) / 1080));
        const pad = (isPortrait ? 32 : 26) * scale;
        const badgeH = (isPortrait ? 46 : 56) * scale;
        const text = (br.channelName || 'FLOW KIDS TV').toUpperCase();
        ctx2.save();
        ctx2.font = `800 ${Math.round((isPortrait ? 20 : 24) * scale)}px sans-serif`;
        const tw = ctx2.measureText(text).width;
        const logoW = brandingLogoImg && brandingLogoImg.complete ? (isPortrait ? 36 : 44) * scale : 0;
        const pillW = tw + logoW + 42 * scale;
        ctx2.fillStyle = 'rgba(13, 19, 28, 0.82)';
        ctx2.beginPath();
        ctx2.roundRect(pad, pad, pillW, badgeH, 12 * scale);
        ctx2.fill();
        ctx2.fillStyle = br.accentColor || '#f59e0b';
        ctx2.fillRect(pad, pad + 8 * scale, 6 * scale, badgeH - 16 * scale);
        if (brandingLogoImg && brandingLogoImg.complete && logoW > 0) {
          ctx2.drawImage(brandingLogoImg, pad + 14 * scale, pad + 6 * scale, badgeH - 12 * scale, badgeH - 12 * scale);
        }
        ctx2.fillStyle = '#f8fafc';
        ctx2.textBaseline = 'middle';
        ctx2.fillText(text, pad + 22 * scale + logoW, pad + badgeH / 2 + 1);
        if (br.showCta && br.ctaText) {
          const cta = br.ctaText.toUpperCase();
          ctx2.font = `800 ${Math.round((isPortrait ? 18 : 22) * scale)}px sans-serif`;
          const cw = ctx2.measureText(cta).width + 32 * scale;
          const ctaX = w - pad - cw;
          // In 9:16 portrait mode, pin CTA chip cleanly at top-right so it never clashes with bottom Driver Speech Bubble
          const ctaY = isPortrait ? pad : h - pad - badgeH;
          ctx2.fillStyle = br.accentColor || '#f59e0b';
          ctx2.beginPath();
          ctx2.roundRect(ctaX, ctaY, cw, badgeH, 12 * scale);
          ctx2.fill();
          ctx2.fillStyle = '#0f172a';
          ctx2.textAlign = 'center';
          ctx2.fillText(cta, ctaX + cw / 2, ctaY + badgeH / 2 + 1);
        }
        ctx2.restore();
      };

      // Composite ALL live studio overlays (WordBuilderHUD, Birthday Banner, Finale Card, Driver CTA Bubble, Quiz, Edu, Rescue)
      const drawAllRecordOverlays = (ctx2: CanvasRenderingContext2D, w: number, h: number) => {
        drawBrandingOverlay(ctx2, w, h);
        const curP = propsRef.current;
        const lang: GlobalLangCode = curP.globalLang ?? (curP.spelling?.voiceLang === 'id' ? 'id' : 'en');
        const bSet = curP.birthdaySettings;
        const bannerText = bSet?.active ? buildBirthdayBanner(bSet, lang) : '';
        const finale = curP.birthdayFinale
          ? {
              name: curP.birthdayFinale.name,
              message: curP.birthdayFinale.message,
              wishLine: GLOBAL_LANGUAGES[lang].birthdayTemplate(curP.birthdayFinale.name),
            }
          : null;
        drawStudioOverlaysOnCanvas(ctx2, w, h, {
          isPortrait: h > w,
          spellingActive: Boolean(curP.spelling?.active),
          spellingHud: curP.spellingHud ?? null,
          birthdayActive: Boolean(bSet?.active),
          birthdayBannerText: bannerText,
          birthdayFinale: finale,
          driverCtaMsg: curP.driverCtaMsg ?? null,
          rescueSubtitle: curP.rescueModeActive ? curP.rescueSubtitle ?? null : null,
          eduPopup: curP.eduPopup ?? null,
          quizBanner: curP.quizBanner ?? null,
          battleHud:
            curP.battleSettings?.active && curP.battleSettings.showBattleHud !== false
              ? latestBattleOverlayHud
              : null,
        });
      };

      // Keyboard state
      const keys = new Set<string>();
      const onKeyDown = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        keys.add(e.code);
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'PageUp', 'PageDown'].includes(e.code)) {
          if (propsRef.current.mode === 'play') e.preventDefault();
        }
        if (propsRef.current.mode === 'play') {
          if (e.code === 'KeyF') sceneApiRef.current?.enterOrExitVehicle();
          if (e.code === 'KeyC') {
            const active = activeControlId ? rigMap.get(activeControlId)?.meta : undefined;
            if (active && active.interaction !== 'aircraft') {
              sceneApiRef.current?.toggleTrailerHitch();
            }
          }
          if (e.code === 'KeyK') propsRef.current.onLightCycle?.();
          if (e.code === 'KeyR') sceneApiRef.current?.repairActiveVehicle();
          if (e.code === 'KeyE') sceneApiRef.current?.fireActiveWeapon();
          if (e.code === 'KeyV') propsRef.current.onHoverToggle?.();
          if (e.code === 'KeyB') propsRef.current.audioEngine.setHorn(true);
        }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keys.delete(e.code);
        if (e.code === 'KeyB') propsRef.current.audioEngine.setHorn(false);
      };
      const clearInputs = () => {
        keys.clear();
        propsRef.current.audioEngine.setHorn(false);
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', clearInputs);
      document.addEventListener('visibilitychange', clearInputs);

      // Sync terrain geometry + vertex colors
      const syncTerrain = (t: TerrainState) => {
        const preset = getPreset(t.presetId);
        const needed = t.res * t.res;
        let geoToUse = terrainMesh.geometry as THREE.PlaneGeometry;
        const sizeChanged = currentTerrainSize !== t.size;
        const resChanged = currentTerrainRes !== t.res;
        if (sizeChanged || resChanged) {
          const next = new THREE.PlaneGeometry(t.size, t.size, t.res - 1, t.res - 1);
          next.rotateX(-Math.PI / 2);
          terrainMesh.geometry.dispose();
          terrainMesh.geometry = next;
          geoToUse = next;
          currentTerrainSize = t.size;
          currentTerrainRes = t.res;

          const rep = Math.max(22, t.size / 7.5);
          terrainTex.map.repeat.set(rep, rep);
          terrainTex.bumpMap.repeat.set(rep, rep);

          horizonApron.geometry.dispose();
          horizonApron.geometry = new THREE.RingGeometry(t.size * 0.48, t.size * 3.0, 48);
          waterMesh.geometry.dispose();
          waterMesh.geometry = new THREE.PlaneGeometry(t.size * 3.2, t.size * 3.2);
          camera.far = Math.max(1200, t.size * 3.5);
          camera.updateProjectionMatrix();
          controls.maxDistance = Math.max(260, t.size * 0.85);
        }
        const posAttr = geoToUse.attributes.position as THREE.BufferAttribute;
        const colors = new Float32Array(needed * 3);
        const baseCol = new THREE.Color(t.groundTint || preset.groundTint);
        const tmp = new THREE.Color();

        for (let i = 0; i < needed; i++) {
          const h = t.heights[i] ?? 0;
          posAttr.setY(i, h);
          const pCode = t.paint[i] ?? 0;
          if (pCode === 0) {
            tmp.copy(baseCol);
          } else {
            tmp.copy(PAINT_COLORS[pCode] ?? baseCol);
          }
          // Subtle height shading
          const shade = Math.max(0.84, Math.min(1.12, 0.96 + h * 0.015));
          colors[i * 3] = tmp.r * shade;
          colors[i * 3 + 1] = tmp.g * shade;
          colors[i * 3 + 2] = tmp.b * shade;
        }
        posAttr.needsUpdate = true;
        geoToUse.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geoToUse.computeVertexNormals();
        if (sizeChanged || resChanged) {
          layoutPerimeterTrees(t);
        }

        // Sync custom pluggable 3D map overlay mesh (real collision raycast)
        const desiredMapKey = t.customMapKey ?? null;
        if (desiredMapKey !== loadedCustomMapKey || (desiredMapKey && !customMapGroup)) {
          if (customMapGroup) {
            scene.remove(customMapGroup);
            customMapGroup = null;
          }
          loadedCustomMapKey = desiredMapKey;
          if (desiredMapKey) {
            const mapMesh = getCachedCustomModel(desiredMapKey);
            if (mapMesh) {
              mapMesh.traverse((c) => {
                if ((c as THREE.Mesh).isMesh) {
                  c.receiveShadow = true;
                }
              });
              scene.add(mapMesh);
              customMapGroup = mapMesh;
              terrainMesh.visible = false;
              borderTrunks.visible = false;
              borderCrowns.visible = false;
            } else {
              terrainMesh.visible = true;
              borderTrunks.visible = true;
              borderCrowns.visible = true;
            }
          } else {
            terrainMesh.visible = true;
            borderTrunks.visible = true;
            borderCrowns.visible = true;
          }
        }

        // Update water, sky clouds, border biome foliage & apron colors
        const biomeCfg = getBiomeVisualConfig(preset.id);
        activeBiomeWaveAmp = biomeCfg.waterWaveAmp;
        waterMat.color.set(biomeCfg.waterColor);
        waterMat.opacity = biomeCfg.waterOpacity;
        cloudDeckGroup.visible = biomeCfg.hasFloatingClouds;

        const effWater =
          t.customMapWaterLevel !== undefined
            ? t.customMapWaterLevel
            : preset.waterLevel;
        if (effWater !== null) {
          waterMesh.visible = true;
          activeBiomeWaterBaseY = effWater;
          waterMesh.position.y = effWater;
        } else {
          waterMesh.visible = false;
        }
        (horizonApron.material as THREE.MeshStandardMaterial).color.set(biomeCfg.apronColor);
        if (!desiredMapKey) {
          const showTrees = !biomeCfg.hideBorderTrees;
          borderTrunks.visible = showTrees;
          borderCrowns.visible = showTrees;
          (borderTrunks.material as THREE.MeshStandardMaterial).color.set(biomeCfg.borderTrunkColor);
          (borderCrowns.material as THREE.MeshStandardMaterial).color.set(biomeCfg.borderCrownColor);
        }
      };

      // Sync visual lighting / atmosphere
      const syncVisual = (v: VisualSettings, presetId: TerrainState['presetId']) => {
        const preset = getPreset(presetId);
        renderer.toneMappingExposure = v.exposure;
        canvas.style.filter = `contrast(${v.contrast}) saturate(${v.saturation})`;

        const az = THREE.MathUtils.degToRad(v.sunAzimuth);
        const el = THREE.MathUtils.degToRad(v.sunElevation);
        const r = 75;
        sun.position.set(
          Math.cos(el) * Math.sin(az) * r,
          Math.sin(el) * r,
          Math.cos(el) * Math.cos(az) * r,
        );

        let skyHex = preset.skyHorizon;
        let sunHex = '#fff4da';
        let hemiSky = '#c8e4ff';
        let hemiGround = '#6b624d';
        let hemiInt = 0.85;

        if (v.timeOfDay === 'sore') {
          skyHex = '#efc89b';
          sunHex = '#ffd29d';
          hemiSky = '#ffddb8';
          hemiInt = 0.72;
        } else if (v.timeOfDay === 'senja') {
          skyHex = '#a96e7d';
          sunHex = '#ff9a62';
          hemiSky = '#c2838c';
          hemiGround = '#3e3540';
          hemiInt = 0.56;
        } else if (v.timeOfDay === 'malam') {
          skyHex = '#0f1729';
          sunHex = '#9ab8eb';
          hemiSky = '#283d6b';
          hemiGround = '#111622';
          hemiInt = 0.42;
        }

        if (v.weather === 'mendung' && v.timeOfDay !== 'malam') {
          skyHex = '#9aa6b5';
          sunHex = '#e2e8f0';
          hemiSky = '#aeb8c7';
          hemiInt = 0.9;
        }

        scene.background = new THREE.Color(skyHex);
        scene.fog = new THREE.Fog(skyHex, Math.max(25, v.fogDistance * 0.42), v.fogDistance);
        sun.color.set(sunHex);
        sun.intensity = v.weather === 'mendung' ? v.sunIntensity * 0.55 : v.sunIntensity;
        sun.shadow.radius = v.shadowSoftness;
        hemi.color.set(hemiSky);
        hemi.groundColor.set(hemiGround);
        hemi.intensity = hemiInt;

        // Toggle street lamps emissive based on time of day
        const nightFactor = v.timeOfDay === 'malam' ? 2.6 : v.timeOfDay === 'senja' ? 1.5 : 0.18;
        rigMap.forEach(({ rig }) => {
          for (const bulb of rig.lampBulbMeshes) {
            (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = nightFactor;
          }
        });
      };

      // Sync track waypoint visualizers
      const rebuildTracks = (objs: SceneObject[], selectedId: string | null) => {
        const disposedGeos = new Set<THREE.BufferGeometry>();
        const disposedMats = new Set<THREE.Material>();
        while (tracksGroup.children.length > 0) {
          const child = tracksGroup.children.pop()!;
          const obj3 = child as THREE.Mesh | THREE.Line;
          if (obj3.geometry && !disposedGeos.has(obj3.geometry)) {
            disposedGeos.add(obj3.geometry);
            obj3.geometry.dispose();
          }
          const mat = obj3.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => {
              if (!disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            });
          } else if (mat && !disposedMats.has(mat)) {
            disposedMats.add(mat);
            mat.dispose();
          }
          tracksGroup.remove(child);
        }
        const terrain = propsRef.current.terrain;
        for (const obj of objs) {
          if (obj.waypoints.length < 1) continue;
          const isSel = obj.id === selectedId;
          const pts = obj.waypoints.map(
            (w) => new THREE.Vector3(w.x, sampleTerrainHeight(terrain, w.x, w.z) + 0.35, w.z),
          );
          if (pts.length >= 2) {
            const lineGeo = new THREE.BufferGeometry().setFromPoints(
              propsRef.current.runSettings.loop && pts.length >= 2 ? [...pts, pts[0]] : pts,
            );
            const lineMat = new THREE.LineBasicMaterial({
              color: isSel ? '#f59e0b' : '#10b981',
              linewidth: 2,
            });
            tracksGroup.add(new THREE.Line(lineGeo, lineMat));
          }
          // Numbered node discs + crisp floating order badges (1, 2, 3...)
          const nodeGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 14);
          pts.forEach((p, idx) => {
            const isStart = idx === 0;
            const nodeMat = new THREE.MeshBasicMaterial({
              color: isStart ? '#10b981' : isSel ? '#fbbf24' : '#34d399',
            });
            const m = new THREE.Mesh(nodeGeo, nodeMat);
            m.position.copy(p);
            if (isStart) m.scale.set(1.35, 1.4, 1.35);
            tracksGroup.add(m);

            const spriteMat = new THREE.SpriteMaterial({
              map: getWaypointNumberTex(idx + 1, isStart),
              depthTest: false,
            });
            const sprite = new THREE.Sprite(spriteMat);
            sprite.position.set(p.x, p.y + 1.85, p.z);
            sprite.scale.set(1.45, 1.45, 1);
            sprite.renderOrder = 20;
            tracksGroup.add(sprite);
          });
        }
      };

      // Sync scene objects
      const syncObjects = (objs: SceneObject[], selectedId: string | null) => {
        const keep = new Set(objs.map((o) => o.id));
        for (const [id, entry] of rigMap.entries()) {
          if (!keep.has(id)) {
            scene.remove(entry.rig.root);
            scene.remove(entry.shadowDisc);
            rigMap.delete(id);
            dynMap.delete(id);
            runDistMap.delete(id);
          }
        }

        const terrain = propsRef.current.terrain;
        for (const obj of objs) {
          let entry = rigMap.get(obj.id);
          const customAvailable = obj.customModelKey ? Boolean(getCachedCustomModel(obj.customModelKey)) : false;
          const customKeyMarker = obj.assetId === 'letter_block'
            ? `letter:${normalizeAlphabetLetter(obj.decalText ?? obj.name)}:${obj.color}`
            : obj.assetId === 'number_block'
              ? `number:${normalizeNumberValue(obj.decalText ?? obj.name)}:${obj.color}`
              : obj.assetId === 'shape_block'
                ? `shape:${normalizeShapeKind(obj.decalText ?? obj.name)}:${obj.color}`
                : obj.customModelKey
                  ? `${obj.customModelKey}:${customAvailable ? '1' : '0'}`
                  : undefined;
          if (
            !entry ||
            entry.meta.assetId !== obj.assetId ||
            entry.customKeyBuilt !== customKeyMarker
          ) {
            if (entry) {
              scene.remove(entry.rig.root);
              scene.remove(entry.shadowDisc);
            }
            let rig: ModelRig;
            try {
              rig = buildSceneObjectRig(obj);
            } catch {
              rig = buildSceneObjectRig({ ...obj, assetId: 'crate', customModelKey: undefined });
              propsRef.current.onToast(`Gagal menampilkan aset "${obj.name}", memakai placeholder.`);
            }
            rig.root.userData.objectId = obj.id;
            rig.root.traverse((c) => { c.userData.objectId = obj.id; });
            scene.add(rig.root);

            const shadowSize = Math.max(obj.halfExtents.x, obj.halfExtents.z) * 2.5;
            const shadowDisc = new THREE.Mesh(
              new THREE.PlaneGeometry(shadowSize, shadowSize),
              new THREE.MeshBasicMaterial({
                map: contactShadowTex,
                transparent: true,
                depthWrite: false,
                opacity: obj.assetId === 'road_strip' || obj.assetId === 'hot_air_balloon' ? 0 : 0.65,
              }),
            );
            shadowDisc.rotation.x = -Math.PI / 2;
            scene.add(shadowDisc);

            entry = { rig, shadowDisc, meta: { ...obj }, customKeyBuilt: customKeyMarker };
            rigMap.set(obj.id, entry);
          }

          entry.meta = { ...obj, position: { ...obj.position }, waypoints: obj.waypoints.map((w) => ({ ...w })) };
          updateRigColor(entry.rig, obj.color);
          applyDecalToRig(entry.rig, obj.decalText ?? '');
          entry.rig.root.visible = obj.visible && !brokenSet.has(obj.id);
          entry.rig.root.scale.setScalar(obj.scale);
          entry.shadowDisc.scale.setScalar(obj.scale);
          entry.shadowDisc.visible = entry.rig.root.visible && obj.assetId !== 'road_strip';

          // Don't snap controlled vehicle back to props position during Play or Battle mode
          const preserveDyn =
            (propsRef.current.mode === 'play' || Boolean(propsRef.current.battleSettings?.active)) &&
            dynMap.has(obj.id);
          if (!preserveDyn) {
            const groundY =
              obj.assetId === 'hot_air_balloon' || obj.assetId === 'ring_gate'
                ? obj.position.y
                : Math.max(obj.position.y, sampleTerrainHeight(terrain, obj.position.x, obj.position.z));
            entry.rig.root.position.set(obj.position.x, groundY, obj.position.z);
            entry.rig.root.rotation.y = obj.rotationY;
            entry.shadowDisc.position.set(
              obj.position.x,
              sampleTerrainHeight(terrain, obj.position.x, obj.position.z) + 0.04,
              obj.position.z,
            );
            dynMap.set(obj.id, {
              position: { x: obj.position.x, y: groundY, z: obj.position.z },
              rotationY: obj.rotationY,
              speed: 0,
              steerAngle: 0,
              wheelSpin: 0,
              pitch: 0,
              roll: 0,
              verticalVel: 0,
            });
          }
        }

        // Choose active vehicle if unset, or follow newly assigned primary in editor
        const mainObj =
          objs.find((o) => o.isMainVehicle) ??
          objs.find((o) => o.interaction === 'vehicle' || o.interaction === 'aircraft');
        if (!activeControlId || !rigMap.has(activeControlId)) {
          activeControlId = mainObj?.id ?? null;
        } else if (propsRef.current.mode === 'editor' && mainObj && rigMap.has(mainObj.id)) {
          activeControlId = mainObj.id;
        }

        // Update selection ring
        if (selectedId && rigMap.has(selectedId) && propsRef.current.mode === 'editor') {
          const sel = rigMap.get(selectedId)!;
          const r = Math.max(sel.meta.halfExtents.x, sel.meta.halfExtents.z) * sel.meta.scale * 1.15;
          selectionRing.visible = true;
          selectionRing.scale.set(r, r, 1);
          selectionRing.position.set(
            sel.rig.root.position.x,
            sel.rig.root.position.y + 0.14,
            sel.rig.root.position.z,
          );
        } else {
          selectionRing.visible = false;
        }

        rebuildTracks(objs, selectedId);
      };

      // Raycasting & pointer interaction (select / drag / sculpt / paint / draw track)
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let isDraggingObj = false;
      let dragObjId: string | null = null;
      let isBrushing = false;
      let pointerDownPos = { x: 0, y: 0 };
      let flattenAnchorY: number | undefined;
      let lastBrushEmit = 0;

      const updatePointer = (ev: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerDown = (ev: PointerEvent) => {
        if (ev.button !== 0) return;
        propsRef.current.audioEngine.unlock();
        updatePointer(ev);
        pointerDownPos = { x: ev.clientX, y: ev.clientY };

        const cur = propsRef.current;
        if (
          cur.mode === 'play' &&
          cur.battleSettings?.active &&
          (cur.battleSettings.sniperMode || cur.battleSettings.cameraPreset === 'sniper')
        ) {
          sceneApiRef.current?.fireActiveWeapon();
          return;
        }
        if (cur.mode === 'editor') {
          raycaster.setFromCamera(pointer, camera);

          // 1. Drawing RUN waypoints (snaps EXACTLY onto clicked letters/shapes/balls/objects!)
          if (cur.runSettings.drawingTrack) {
            const selEntry = cur.selectedId ? rigMap.get(cur.selectedId) : undefined;
            const selIsMovable =
              selEntry &&
              (selEntry.meta.interaction === 'vehicle' ||
                selEntry.meta.interaction === 'aircraft' ||
                selEntry.meta.interaction === 'character' ||
                selEntry.meta.interaction === 'animal');
            const targetId = selIsMovable
              ? selEntry.meta.id
              : activeControlId ?? cur.objects.find((o) => o.interaction === 'vehicle')?.id;
            if (!targetId) {
              cur.onToast('Pilih kendaraan dulu untuk menggambar lintasan.');
              return;
            }
            const targetObj = cur.objects.find((o) => o.id === targetId);
            const nextNum = (targetObj?.waypoints.length ?? 0) + 1;

            // Check 3D objects first so clicking directly on Letter A / C / Triangle snaps to exact center!
            const snapRoots = Array.from(rigMap.values())
              .filter((v) => v.rig.root.visible && v.meta.id !== targetId && v.meta.assetId !== 'road_strip')
              .map((v) => v.rig.root);
            const objHit = raycaster.intersectObjects(snapRoots, true)[0];
            if (objHit) {
              const hitId = objHit.object.userData.objectId as string | undefined;
              const hitEntry = hitId ? rigMap.get(hitId) : undefined;
              if (hitEntry) {
                const hx = Number(hitEntry.rig.root.position.x.toFixed(2));
                const hz = Number(hitEntry.rig.root.position.z.toFixed(2));
                const hy = Number(sampleTerrainHeight(cur.terrain, hx, hz).toFixed(2));
                if (!cur.runSettings.active) runDistMap.delete(targetId);
                cur.onAddWaypoint(targetId, { x: hx, y: hy, z: hz });
                cur.onToast(`Titik #${nextNum} tepat di "${hitEntry.meta.name}"!`);
                return;
              }
            }

            const hit = raycaster.intersectObject(terrainMesh, false)[0];
            if (hit) {
              if (!cur.runSettings.active) runDistMap.delete(targetId);
              cur.onAddWaypoint(targetId, {
                x: Number(hit.point.x.toFixed(2)),
                y: Number(hit.point.y.toFixed(2)),
                z: Number(hit.point.z.toFixed(2)),
              });
            }
            return;
          }

          // 2. Terrain brush sculpting/painting
          if (cur.brush.tool !== 'none') {
            const hit = raycaster.intersectObject(terrainMesh, false)[0];
            if (hit) {
              isBrushing = true;
              controls.enabled = false;
              flattenAnchorY = sampleTerrainHeight(cur.terrain, hit.point.x, hit.point.z);
              const nextT = applyTerrainBrush(cur.terrain, hit.point.x, hit.point.z, cur.brush, 0.08, flattenAnchorY);
              cur.onTerrainChange(nextT);
              lastBrushEmit = performance.now();
            }
            return;
          }

          // 3. Select / drag existing object
          const roots = Array.from(rigMap.values())
            .filter((v) => v.rig.root.visible)
            .map((v) => v.rig.root);
          const hits = raycaster.intersectObjects(roots, true);
          if (hits.length > 0) {
            const objId = hits[0].object.userData.objectId as string | undefined;
            if (objId) {
              cur.onSelectObject(objId);
              if (objId === cur.selectedId) {
                isDraggingObj = true;
                dragObjId = objId;
                controls.enabled = false;
              }
              return;
            }
          }
        }
      };

      const onPointerMove = (ev: PointerEvent) => {
        updatePointer(ev);
        const cur = propsRef.current;

        if (cur.mode === 'editor' && cur.brush.tool !== 'none') {
          raycaster.setFromCamera(pointer, camera);
          const hit = raycaster.intersectObject(terrainMesh, false)[0];
          if (hit) {
            brushRing.visible = true;
            brushRing.position.set(hit.point.x, hit.point.y + 0.16, hit.point.z);
            brushRing.scale.set(cur.brush.radius, cur.brush.radius, 1);
            if (isBrushing && performance.now() - lastBrushEmit > 55) {
              const nextT = applyTerrainBrush(cur.terrain, hit.point.x, hit.point.z, cur.brush, 0.08, flattenAnchorY);
              cur.onTerrainChange(nextT);
              lastBrushEmit = performance.now();
            }
          } else {
            brushRing.visible = false;
          }
          return;
        }
        brushRing.visible = false;

        if (isDraggingObj && dragObjId) {
          raycaster.setFromCamera(pointer, camera);
          const hit = raycaster.intersectObject(terrainMesh, false)[0];
          if (hit) {
            const entry = rigMap.get(dragObjId);
            if (entry) {
              const y =
                entry.meta.assetId === 'hot_air_balloon' || entry.meta.assetId === 'ring_gate'
                  ? entry.meta.position.y
                  : hit.point.y;
              entry.rig.root.position.set(hit.point.x, y, hit.point.z);
              entry.shadowDisc.position.set(hit.point.x, hit.point.y + 0.04, hit.point.z);
              selectionRing.position.set(hit.point.x, y + 0.14, hit.point.z);
            }
          }
        }
      };

      const onPointerUp = (ev: PointerEvent) => {
        if (isBrushing) {
          isBrushing = false;
          controls.enabled = true;
          flattenAnchorY = undefined;
        }
        if (isDraggingObj && dragObjId) {
          isDraggingObj = false;
          controls.enabled = true;
          const entry = rigMap.get(dragObjId);
          if (entry) {
            propsRef.current.onObjectTransform(
              dragObjId,
              {
                x: Number(entry.rig.root.position.x.toFixed(2)),
                y: Number(entry.rig.root.position.y.toFixed(2)),
                z: Number(entry.rig.root.position.z.toFixed(2)),
              },
              entry.rig.root.rotation.y,
            );
          }
          dragObjId = null;
          return;
        }

        // Deselect on empty ground click (short click, not orbit drag)
        const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
        if (moved < 5 && propsRef.current.mode === 'editor' && !propsRef.current.runSettings.drawingTrack && propsRef.current.brush.tool === 'none') {
          updatePointer(ev);
          raycaster.setFromCamera(pointer, camera);
          const roots = Array.from(rigMap.values()).map((v) => v.rig.root);
          const hits = raycaster.intersectObjects(roots, true);
          if (hits.length === 0) {
            propsRef.current.onSelectObject(null);
          }
        }
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      // Expose imperative API
      sceneApiRef.current = {
        focusObject: (id: string) => {
          const entry = rigMap.get(id);
          if (!entry) return;
          const p = entry.rig.root.position;
          controls.target.set(p.x, p.y + 1.2, p.z);
          camera.position.set(p.x + 11, p.y + 7, p.z + 13);
          controls.update();
        },
        resetCamera: () => {
          controls.target.set(0, 1.5, -2);
          camera.position.set(18, 13, 28);
          controls.update();
        },
        captureThumbnail: () => {
          try {
            renderer.render(scene, camera);
            return canvas.toDataURL('image/jpeg', 0.6);
          } catch {
            return undefined;
          }
        },
        captureHighResPng: (w = 1920, h = 1080) => {
          try {
            const prevW = container.clientWidth || window.innerWidth;
            const prevH = container.clientHeight || window.innerHeight;
            const prevPr = renderer.getPixelRatio();
            renderer.setPixelRatio(1);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
            const dataUrl = canvas.toDataURL('image/png');
            renderer.setPixelRatio(prevPr);
            renderer.setSize(prevW, prevH, false);
            camera.aspect = prevW / prevH;
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
            return dataUrl;
          } catch {
            return undefined;
          }
        },
        renderPreviewThumbnail: (customModelKey: string) => {
          try {
            const preview = getCachedCustomModel(customModelKey);
            if (!preview) return undefined;
            const miniScene = new THREE.Scene();
            miniScene.background = new THREE.Color('#131b29');
            miniScene.add(new THREE.HemisphereLight('#ffffff', '#334155', 1.4));
            const dir = new THREE.DirectionalLight('#fff2cc', 2.0);
            dir.position.set(8, 12, 10);
            miniScene.add(dir);
            miniScene.add(preview);
            const box = new THREE.Box3().setFromObject(preview);
            const center = new THREE.Vector3();
            const size = new THREE.Vector3();
            box.getCenter(center);
            box.getSize(size);
            const maxDim = Math.max(size.x, size.y, size.z, 1);
            const miniCam = new THREE.PerspectiveCamera(42, 1, 0.1, maxDim * 20);
            miniCam.position.set(center.x + maxDim * 1.15, center.y + maxDim * 0.75, center.z + maxDim * 1.25);
            miniCam.lookAt(center);

            const prevW = container.clientWidth || window.innerWidth;
            const prevH = container.clientHeight || window.innerHeight;
            renderer.setSize(256, 256, false);
            renderer.render(miniScene, miniCam);
            const thumb = canvas.toDataURL('image/jpeg', 0.8);
            renderer.setSize(prevW, prevH, false);
            renderer.render(scene, camera);
            return thumb;
          } catch {
            return undefined;
          }
        },
        snapAllObjectsToGround: () => {
          const t = propsRef.current.terrain;
          const all = propsRef.current.objects;
          rigMap.forEach((entry, id) => {
            if (entry.meta.assetId === 'hot_air_balloon' || entry.meta.assetId === 'ring_gate') return;
            const gy = sampleWorldGround(t, all, entry.rig.root.position.x, entry.rig.root.position.z);
            entry.rig.root.position.y = gy;
            entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
            const ds = dynMap.get(id);
            if (ds) ds.position.y = gy;
          });
        },
        resetDestructibles: () => {
          brokenSet.clear();
          brokenAtMap.clear();
          smashFlyMap.forEach((info, oid) => {
            const e = rigMap.get(oid);
            if (e) {
              e.rig.root.position.set(info.homeX, info.homeY, info.homeZ);
              e.rig.root.rotation.set(0, info.homeRotY, 0);
              e.rig.root.scale.setScalar(info.homeScale);
              e.rig.bodyGroup.rotation.set(0, 0, 0);
              e.rig.root.visible = e.meta.visible;
              e.shadowDisc.position.set(info.homeX, info.homeY + 0.04, info.homeZ);
              e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
            }
          });
          smashFlyMap.clear();
          brokenHomeMap.forEach((home, oid) => {
            const e = rigMap.get(oid);
            if (e) {
              e.rig.root.position.set(home.x, home.y, home.z);
              e.rig.root.rotation.set(0, home.rotY, 0);
              e.rig.root.scale.setScalar(home.scale);
              e.rig.bodyGroup.rotation.set(0, 0, 0);
              e.shadowDisc.position.set(home.x, home.y + 0.04, home.z);
            }
          });
          brokenHomeMap.clear();
          treeToppleMap.forEach((info, oid) => {
            const e = rigMap.get(oid);
            if (e) {
              e.rig.root.rotation.set(0, e.meta.rotationY, 0);
              e.rig.root.scale.setScalar(info.homeScale);
              e.rig.bodyGroup.rotation.set(0, 0, 0);
            }
          });
          treeToppleMap.clear();
          dominoFallMap.forEach((_, oid) => {
            const e = rigMap.get(oid);
            if (e) e.rig.bodyGroup.rotation.set(0, 0, 0);
          });
          dominoFallMap.clear();
          wobbleBridgeMap.clear();
          swingGateMap.clear();
          trampolineBounceMap.clear();
          actorAirHopMap.clear();
          fireStateMap.clear();
          damageMap.clear();
          vehicleDirtMap.clear();
          lastPaintedDirtMap.clear();
          carWashStateMap.clear();
          activeWashBayIds.clear();
          vehiclePairCrashCooldown.clear();
          battleAgentMap.clear();
          shockwaveTimer = 0;
          shockwaveMesh.visible = false;
          realisticVfx.clear();
          weaponFx.clear();
          manualWaterJetUntil = 0;
          slowMoState = { remainingSec: 0, durationSec: 1.25, timeScale: 1, targetPos: null };
          lastCrashSpot = null;
          scorchPool.forEach((s) => { s.life = 0; s.mesh.visible = false; });
          skidPool.forEach((s) => { s.life = 0; s.mesh.visible = false; });
          debrisPool.forEach((d) => { d.life = 0; d.mesh.visible = false; });
          rigMap.forEach((e) => {
            e.rig.root.visible = e.meta.visible;
            e.rig.bodyGroup.scale.set(1, 1, 1);
            e.rig.bodyGroup.rotation.set(0, 0, 0);
            updateRigColor(e.rig, e.meta.color);
            e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
          });
          propsRef.current.onToast('Semua objek hancur, pohon tumbang, dan api kendaraan dipulihkan.');
        },
        resetRunVehicles: () => {
          runDistMap.clear();
          trafficAgentMap.clear();
          fireStateMap.clear();
          damageMap.clear();
          vehicleDirtMap.clear();
          lastPaintedDirtMap.clear();
          carWashStateMap.clear();
          activeWashBayIds.clear();
          rigMap.forEach((e, id) => {
            e.rig.bodyGroup.scale.set(1, 1, 1);
            e.rig.bodyGroup.rotation.set(0, 0, 0);
            updateRigColor(e.rig, e.meta.color);
            if (e.meta.waypoints.length > 0) {
              const first = e.meta.waypoints[0];
              const gy = sampleTerrainHeight(propsRef.current.terrain, first.x, first.z);
              const s = dynMap.get(id);
              if (s) {
                s.position = { x: first.x, y: gy, z: first.z };
                s.speed = 0;
              }
              e.rig.root.position.set(first.x, gy, first.z);
            }
          });
          propsRef.current.onToast('Kendaraan RUN disusun ulang ke titik awal.');
        },
        repairActiveVehicle: () => {
          const targetId = activeControlId ?? propsRef.current.selectedId;
          if (!targetId) return;
          const entry = rigMap.get(targetId);
          if (!entry) return;
          damageMap.delete(targetId);
          fireStateMap.delete(targetId);
          vehicleDirtMap.delete(targetId);
          lastPaintedDirtMap.delete(targetId);
          carWashStateMap.delete(targetId);
          entry.rig.bodyGroup.scale.set(1, 1, 1);
          entry.rig.bodyGroup.rotation.set(0, 0, 0);
          updateRigColor(entry.rig, entry.meta.color);
          realisticVfx.emitMist(entry.rig.root.position, '#bae6fd', 6, 1.15);
          propsRef.current.audioEngine.playPop();
          propsRef.current.onToast(`${entry.meta.name} diperbaiki 100%!`);
        },
        fireActiveWeapon: () => {
          const curP = propsRef.current;
          if (curP.mode !== 'play') return;
          const targetId = activeControlId ?? curP.selectedId;
          if (!targetId) return;
          const entry = rigMap.get(targetId);
          if (!entry) return;
          const battleSniperOn = Boolean(
            curP.battleSettings?.active &&
              (curP.battleSettings.sniperMode || curP.battleSettings.cameraPreset === 'sniper'),
          );
          const baseSpec = getWeaponForObject(entry.meta);
          const spec = battleSniperOn
            ? {
                ...SNIPER_WEAPON,
                assetId: entry.meta.assetId,
                vehicleName: entry.meta.name,
                muzzleOffsetY: baseSpec.muzzleOffsetY,
                muzzleOffsetForward: baseSpec.muzzleOffsetForward,
              }
            : baseSpec;
          const lastFired = weaponCooldownMap.get(targetId) ?? -99;
          if (!canFireWeapon(lastFired, clockElapsed, spec)) return;
          weaponCooldownMap.set(targetId, clockElapsed);

          const dyn = dynMap.get(targetId);
          const origin = {
            x: entry.rig.root.position.x,
            y: entry.rig.root.position.y,
            z: entry.rig.root.position.z,
          };
          const yaw = entry.rig.root.rotation.y;
          const pitch = dyn?.pitch ?? 0;

          if (battleSniperOn) {
            const camDir = new THREE.Vector3();
            camera.getWorldDirection(camDir);
            const camPos = camera.position.clone();
            let hitId: string | null = null;
            let hitEntry: { rig: ModelRig; meta: SceneObject } | undefined;

            if (battleLockedTargetId && battleLockedTargetId !== targetId) {
              const locked = rigMap.get(battleLockedTargetId);
              if (locked && locked.meta.visible) {
                const lBag = isBattleCombatant(locked.meta) ? battleAgentMap.get(battleLockedTargetId) : undefined;
                const lFs = !isBattleCombatant(locked.meta) ? fireStateMap.get(battleLockedTargetId) : undefined;
                const alive = isBattleCombatant(locked.meta)
                  ? !lBag || lBag.respawnAt === null
                  : lFs?.stage !== 'exploded';
                if (alive) {
                  hitId = battleLockedTargetId;
                  hitEntry = locked;
                }
              }
            }

            if (!hitEntry) {
              let bestScore = Infinity;
              rigMap.forEach((cand, cid) => {
                if (cid === targetId || !cand.meta.visible) return;
                const isComb = isBattleCombatant(cand.meta);
                const isVeh = cand.meta.interaction === 'vehicle' || cand.meta.interaction === 'aircraft';
                if (!isComb && !isVeh) return;
                const cBag = isComb ? battleAgentMap.get(cid) : undefined;
                const cFs = isVeh ? fireStateMap.get(cid) : undefined;
                const alive = isComb ? !cBag || cBag.respawnAt === null : cFs?.stage !== 'exploded';
                if (!alive) return;
                const aimY = isMonsterAsset(cand.meta) ? 2.5 : 1.35;
                const toT = new THREE.Vector3(
                  cand.rig.root.position.x - camPos.x,
                  cand.rig.root.position.y + aimY - camPos.y,
                  cand.rig.root.position.z - camPos.z,
                );
                const dist = toT.length();
                if (dist < 1 || dist > 260) return;
                const align = toT.divideScalar(dist).dot(camDir);
                if (align > 0.94 && (1 - align) * 200 + dist * 0.08 < bestScore) {
                  bestScore = (1 - align) * 200 + dist * 0.08;
                  hitId = cid;
                  hitEntry = cand;
                }
              });
            }

            const rightVec = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
            const inScopeCam = curP.battleSettings?.cameraPreset === 'sniper';
            const muzzleVec = new THREE.Vector3(
              origin.x + Math.cos(yaw) * 0.72 - Math.sin(yaw) * spec.muzzleOffsetForward,
              origin.y + spec.muzzleOffsetY,
              origin.z - Math.sin(yaw) * 0.72 - Math.cos(yaw) * spec.muzzleOffsetForward,
            );
            const endPt = hitEntry
              ? (() => {
                  const pt = computeSniperAimPoint(hitEntry.rig.root.position, isMonsterAsset(hitEntry.meta));
                  return new THREE.Vector3(pt.x, pt.y, pt.z);
                })()
              : camPos.clone().addScaledVector(camDir, 240);

            if (hitEntry) {
              const dx = endPt.x - origin.x;
              const dz = endPt.z - origin.z;
              entry.rig.root.rotation.y = Math.atan2(-dx, -dz);
            }
            const beamStart = inScopeCam
              ? camPos
                  .clone()
                  .addScaledVector(
                    endPt.clone().sub(camPos).normalize(),
                    Math.min(4.2, endPt.distanceTo(camPos) * 0.2),
                  )
                  .add(new THREE.Vector3(0, -0.06, 0))
              : muzzleVec;
            curP.audioEngine.playWeaponFire('sniper_rail', { priority: true, distanceScale: 1 });
            weaponFx.showLaser(beamStart, endPt, '#38bdf8', 0.24, inScopeCam);
            realisticVfx.emitSparks(endPt, 22, 1.5);
            realisticVfx.emitFlame(endPt, 1.15, 0.85);
            cameraShake = Math.max(cameraShake, 0.16);

            if (hitEntry && hitId) {
              const dmgMult = curP.battleSettings?.active ? BATTLE_HERO_DAMAGE_MULT : 1;
              if (isBattleCombatant(hitEntry.meta)) {
                const bag = battleAgentMap.get(hitId);
                if (bag && bag.respawnAt === null) {
                  const hpScale = isMonsterAsset(hitEntry.meta)
                    ? BATTLE_MONSTER_MAX_HP_SCALE
                    : isGankMotorAsset(hitEntry.meta)
                      ? BATTLE_GANK_MAX_HP_SCALE
                      : undefined;
                  const res = applyBattleDamage(
                    bag.hp,
                    false,
                    spec.damage * dmgMult,
                    clockElapsed,
                    BATTLE_RIVAL_RESPAWN_SEC,
                    false,
                    hpScale,
                  );
                  bag.hp = res.nextHp;
                  bag.respawnAt = res.respawnAt;
                  if (res.justKo) {
                    realisticVfx.emitExplosionPlume(endPt);
                    curP.audioEngine.playExplosion(0.62, { priority: true, distanceScale: 1 });
                    if (isMonsterAsset(hitEntry.meta)) battleStats.monsterKos += 1;
                    else if (isGankMotorAsset(hitEntry.meta)) battleStats.gankKos += 1;
                    else battleStats.heroKos += 1;
                  }
                }
              } else if (hitEntry.meta.interaction === 'vehicle' || hitEntry.meta.interaction === 'aircraft') {
                const prevStage = fireStateMap.get(hitId)?.stage;
                const { next, justExploded } = applyDamageTick(
                  fireStateMap.get(hitId),
                  Math.max(0.25, spec.damage * dmgMult),
                  clockElapsed,
                );
                fireStateMap.set(hitId, next);
                damageMap.set(hitId, next.damage);
                if (justExploded) {
                  realisticVfx.emitExplosionPlume(endPt);
                  updateRigColor(hitEntry.rig, '#2b2d30');
                  curP.audioEngine.playExplosion(0.85, { priority: true, distanceScale: 1 });
                }
                if (prevStage !== 'exploded' && next.stage === 'exploded') {
                  battleStats.carKos += 1;
                }
              }
              realisticVfx.emitSmoke(endPt, '#3f3f46', 4, 1.1, 0.55);
            }
            return;
          }

          curP.audioEngine.playWeaponFire(spec.weaponId, { priority: true, distanceScale: 1 });
          if (entry.meta.assetId === 'roblox_avatar') {
            robloxRecoilUntilMap.set(targetId, clockElapsed + 0.28);
            const fX = -Math.sin(yaw);
            const fZ = -Math.cos(yaw);
            const rX = Math.cos(yaw);
            const rZ = -Math.sin(yaw);
            const frontPos = new THREE.Vector3(
              origin.x + rX * 0.78 + fX * 2.1,
              origin.y + 2.12,
              origin.z + rZ * 0.78 + fZ * 2.1,
            );
            if (spec.weaponId === 'bazoka_blok' || spec.weaponId === 'heat_missile' || spec.weaponId === 'air_rocket') {
              const backPos = new THREE.Vector3(
                origin.x + rX * 0.78 - fX * 1.45,
                origin.y + 2.08,
                origin.z + rZ * 0.78 - fZ * 1.45,
              );
              realisticVfx.emitFlame(frontPos, 1.15, 0.7);
              realisticVfx.emitSmoke(frontPos, '#e2e8f0', 4, 1.1, 0.52);
              realisticVfx.emitFlame(backPos, 1.0, 0.55);
              realisticVfx.emitSmoke(backPos, '#94a3b8', 6, 1.35, 0.62);
              if (entry.meta.isMainVehicle) cameraShake = Math.max(cameraShake, 0.34);
            } else {
              realisticVfx.emitSparks(frontPos, 8, 0.85);
            }
          }

          // Collect enemy/other vehicle candidates in range
          const otherVehCandidates: { id: string; pos: { x: number; y: number; z: number } }[] = [];
          rigMap.forEach((o, oid) => {
            if (oid === targetId) return;
            if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft' || o.meta.interaction === 'character') {
              otherVehCandidates.push({ id: oid, pos: o.rig.root.position });
            }
          });

          const spawnC = computeWeaponSpawn(origin, yaw, pitch, spec, 0);
          const muzzleVec = new THREE.Vector3(spawnC.pos.x, spawnC.pos.y, spawnC.pos.z);

          if (spec.mode === 'water_stream') {
            manualWaterJetUntil = clockElapsed + 0.55;
            manualWaterJetOrigin.copy(muzzleVec);
            manualWaterJetTarget.set(
              muzzleVec.x + spawnC.dir.x * 18,
              Math.max(0.6, muzzleVec.y - 1.8 + spawnC.dir.y * 18),
              muzzleVec.z + spawnC.dir.z * 18,
            );
            realisticVfx.emitMist(manualWaterJetTarget, '#e0f2fe', 5, 1.35);
            rigMap.forEach((o, oid) => {
              if (oid === targetId) return;
              const d = o.rig.root.position.distanceTo(manualWaterJetTarget);
              if (d < 9.5) {
                if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
                  const prevDmg = damageMap.get(oid) ?? 0;
                  if (prevDmg > 0) {
                    const nextDmg = Math.max(0, prevDmg - 0.35);
                    damageMap.set(oid, nextDmg);
                    const fs = fireStateMap.get(oid);
                    if (fs) {
                      fs.damage = nextDmg;
                      if (nextDmg < 0.28) fs.stage = 'intact';
                      else if (nextDmg < 0.56) fs.stage = 'smoking';
                    }
                    if (nextDmg === 0) {
                      fireStateMap.delete(oid);
                      damageMap.delete(oid);
                      o.rig.bodyGroup.scale.set(1, 1, 1);
                      o.rig.bodyGroup.rotation.set(0, 0, 0);
                      updateRigColor(o.rig, o.meta.color);
                      realisticVfx.emitSmoke(o.rig.root.position, '#f1f5f9', 6, 1.35, 0.55);
                      curP.onPlaygroundEvent?.('water', `API ${o.meta.name} DIPADAMKAN!`, '#38bdf8');
                    }
                  }
                  const od = dynMap.get(oid);
                  if (od) od.speed *= 0.4;
                }
              }
            });
            return;
          }

          if (spec.mode === 'radial_wave') {
            const center = new THREE.Vector3(origin.x, origin.y, origin.z);
            weaponFx.spawnWave(center, spec.blastRadius, spec.ttlSec, spec.color);
            if (spec.effectKind === 'heal') {
              // Heal self + nearby vehicles!
              damageMap.delete(targetId);
              fireStateMap.delete(targetId);
              entry.rig.bodyGroup.scale.set(1, 1, 1);
              entry.rig.bodyGroup.rotation.set(0, 0, 0);
              updateRigColor(entry.rig, entry.meta.color);
              realisticVfx.emitMist(center, '#6ee7b7', 10, 1.45);
              rigMap.forEach((o, oid) => {
                if (o.meta.interaction !== 'vehicle' && o.meta.interaction !== 'aircraft') return;
                if (o.rig.root.position.distanceTo(center) <= spec.blastRadius) {
                  damageMap.delete(oid);
                  fireStateMap.delete(oid);
                  o.rig.bodyGroup.scale.set(1, 1, 1);
                  o.rig.bodyGroup.rotation.set(0, 0, 0);
                  updateRigColor(o.rig, o.meta.color);
                  realisticVfx.emitMist(o.rig.root.position, '#6ee7b7', 6, 1.2);
                }
              });
              curP.onPlaygroundEvent?.('heal', `${spec.weaponName} AKTIF!`, spec.color);
              return;
            }
            if (spec.effectKind === 'fire') {
              realisticVfx.emitFlame(center, 1.4, 2.5);
              realisticVfx.emitSmoke(center, '#57534e', 8, 1.7, 0.65);
            } else if (spec.effectKind === 'electric') {
              realisticVfx.emitSparks(center, 22, 1.25);
              realisticVfx.emitMist(center, '#60a5fa', 6, 1.35);
            } else {
              realisticVfx.emitMist(center, '#bae6fd', 8, 1.6);
            }
            if (entry.meta.isMainVehicle) cameraShake = Math.max(cameraShake, 0.36);
            rigMap.forEach((o, oid) => {
              if (oid === targetId) return;
              const d = o.rig.root.position.distanceTo(center);
              if (d <= spec.blastRadius) {
                const dx = o.rig.root.position.x - origin.x;
                const dz = o.rig.root.position.z - origin.z;
                const len = Math.hypot(dx, dz) || 1;
                if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
                  const od = dynMap.get(oid);
                  if (od) {
                    od.position.x += (dx / len) * Math.min(4.5, spec.knockback * 0.16);
                    od.position.z += (dz / len) * Math.min(4.5, spec.knockback * 0.16);
                    od.speed = spec.effectKind === 'electric' ? 0 : -spec.knockback * 0.5;
                    o.rig.root.position.set(od.position.x, od.position.y, od.position.z);
                  }
                  trafficAgentMap.delete(oid);
                  const curD = damageMap.get(oid) ?? 0;
                  const nextD = Math.min(1, curD + Math.max(0.05, spec.damage));
                  damageMap.set(oid, nextD);
                  if (spec.effectKind === 'fire' && nextD >= 0.55) {
                    const { next } = applyDamageTick(fireStateMap.get(oid), spec.damage, clockElapsed);
                    fireStateMap.set(oid, next);
                  }
                } else if (o.meta.interaction === 'destructible' || o.meta.assetId === 'crate' || o.meta.assetId === 'barrier') {
                  o.rig.root.position.x += (dx / len) * 2.2;
                  o.rig.root.position.z += (dz / len) * 2.2;
                } else if (o.meta.interaction === 'character' && o.meta.assetId === 'roblox_avatar') {
                  const bag = battleAgentMap.get(oid);
                  if (bag && bag.respawnAt === null && spec.damage > 0) {
                    const dmgRes = applyBattleDamage(
                      bag.hp,
                      false,
                      spec.damage,
                      clockElapsed,
                      o.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                      Boolean(o.meta.isMainVehicle),
                    );
                    bag.hp = dmgRes.nextHp;
                    bag.respawnAt = dmgRes.respawnAt;
                    if (dmgRes.justKo) {
                      realisticVfx.emitExplosionPlume(o.rig.root.position);
                      curP.audioEngine.playExplosion(0.55);
                      if (o.meta.isMainVehicle) battleStats.deaths += 1;
                      else if (entry.meta.isMainVehicle) {
                        battleStats.heroKos += 1;
                        battleStats.lastEvent = `KO ${o.meta.name}!`;
                      }
                    }
                  }
                }
              }
            });
            if (!curP.battleSettings?.active) {
              curP.onPlaygroundEvent?.('weapon', `${spec.weaponName.toUpperCase()}!`, spec.color);
            }
            return;
          }

          if (spec.mode === 'beam') {
            const hit = findWeaponTargetInCone(spawnC.pos, spawnC.dir, otherVehCandidates, 48, 0.85);
            const endPt = hit
              ? new THREE.Vector3(hit.pos.x, hit.pos.y + 1.1, hit.pos.z)
              : new THREE.Vector3(
                  spawnC.pos.x + spawnC.dir.x * 42,
                  Math.max(0.4, spawnC.pos.y + spawnC.dir.y * 42),
                  spawnC.pos.z + spawnC.dir.z * 42,
                );
            weaponFx.showLaser(muzzleVec, endPt, spec.color, 0.28);
            realisticVfx.emitSparks(endPt, 18, 1.3);
            realisticVfx.emitFlame(endPt, 0.9, 0.7);
            if (hit) {
              const target = rigMap.get(hit.id);
              if (target) {
                if (target.meta.interaction === 'character' && target.meta.assetId === 'roblox_avatar') {
                  const bag = battleAgentMap.get(hit.id);
                  if (bag && bag.respawnAt === null) {
                    const dmgRes = applyBattleDamage(
                      bag.hp,
                      false,
                      spec.damage,
                      clockElapsed,
                      target.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                      Boolean(target.meta.isMainVehicle),
                    );
                    bag.hp = dmgRes.nextHp;
                    bag.respawnAt = dmgRes.respawnAt;
                    if (dmgRes.justKo) {
                      realisticVfx.emitExplosionPlume(endPt);
                      if (target.meta.isMainVehicle) battleStats.deaths += 1;
                      else if (entry.meta.isMainVehicle) {
                        battleStats.heroKos += 1;
                        battleStats.lastEvent = `KO ${target.meta.name}!`;
                      }
                    }
                  }
                } else {
                  const od = dynMap.get(hit.id);
                  if (od) od.speed *= -0.3;
                  const nextD = Math.min(1, (damageMap.get(hit.id) ?? 0) + spec.damage);
                  damageMap.set(hit.id, nextD);
                  if (nextD >= 0.55) {
                    const { next } = applyDamageTick(fireStateMap.get(hit.id), spec.damage, clockElapsed);
                    fireStateMap.set(hit.id, next);
                  }
                }
                realisticVfx.emitSmoke(endPt, '#3f3f46', 4, 1.1, 0.6);
              }
            }
            return;
          }

          // Projectile / Dual Projectile / Homing Missile
          const homingTarget =
            spec.mode === 'homing'
              ? findWeaponTargetInCone(spawnC.pos, spawnC.dir, otherVehCandidates, 72, 0.35)
              : null;
          const offsets = spec.mode === 'dual_projectile' ? [-0.95, 0.95] : [0];
          for (const side of offsets) {
            const sp = computeWeaponSpawn(origin, yaw, pitch, spec, side);
            const mPos = new THREE.Vector3(sp.pos.x, sp.pos.y, sp.pos.z);
            const mVel = new THREE.Vector3(sp.vel.x, sp.vel.y, sp.vel.z);
            weaponFx.spawnProjectile(mPos, mVel, spec, targetId, homingTarget?.id ?? null);
            realisticVfx.emitSparks(mPos, spec.mode === 'dual_projectile' ? 4 : 7, 0.65);
            if (spec.effectKind === 'fire') {
              realisticVfx.emitFlame(mPos, 0.6, 0.35);
            }
          }
          if (entry.meta.isMainVehicle) cameraShake = Math.max(cameraShake, spec.damage > 0.35 ? 0.16 : 0.06);
        },
        switchActiveVehicle: (targetId: string) => {
          const entry = rigMap.get(targetId);
          if (!entry) return;
          activeControlId = targetId;
          propsRef.current.onFocusedObjectChange?.(entry.meta);
          propsRef.current.onToast(`Mengemudikan: ${entry.meta.name}`);
        },
        enterOrExitVehicle: () => {
          const active = activeControlId ? rigMap.get(activeControlId) : null;
          if (!active) return;

          if (active.meta.interaction === 'character') {
            // Look for nearest vehicle/aircraft within 7m
            let bestId: string | null = null;
            let bestDist = 7.5;
            rigMap.forEach((cand, id) => {
              if (cand.meta.interaction === 'vehicle' || cand.meta.interaction === 'aircraft') {
                const dist = cand.rig.root.position.distanceTo(active.rig.root.position);
                if (dist < bestDist) {
                  bestDist = dist;
                  bestId = id;
                }
              }
            });
            if (bestId) {
              driverCharacterId = active.meta.id;
              active.rig.root.visible = false;
              active.shadowDisc.visible = false;
              activeControlId = bestId;
              propsRef.current.onToast(`Masuk ke ${rigMap.get(bestId)?.meta.name ?? 'kendaraan'}`);
            } else {
              propsRef.current.onToast('Dekati kendaraan (< 7m) untuk masuk.');
            }
          } else {
            // Exit vehicle to nearest character (or spawn virtual offset)
            let charEntry = driverCharacterId ? rigMap.get(driverCharacterId) : undefined;
            if (!charEntry) {
              for (const v of rigMap.values()) {
                if (v.meta.interaction === 'character') { charEntry = v; break; }
              }
            }
            if (charEntry) {
              const p = active.rig.root.position;
              const sideX = Math.cos(active.rig.root.rotation.y) * 2.8;
              const sideZ = -Math.sin(active.rig.root.rotation.y) * 2.8;
              const ex = p.x + sideX;
              const ez = p.z + sideZ;
              const ey = sampleTerrainHeight(propsRef.current.terrain, ex, ez);
              charEntry.rig.root.position.set(ex, ey, ez);
              charEntry.rig.root.visible = true;
              charEntry.shadowDisc.visible = true;
              const ds = dynMap.get(charEntry.meta.id);
              if (ds) ds.position = { x: ex, y: ey, z: ez };
              activeControlId = charEntry.meta.id;
              driverCharacterId = null;
              propsRef.current.onToast(`Keluar sebagai ${charEntry.meta.name}`);
            } else {
              propsRef.current.onToast('Tambahkan karakter di tab KARAKTER untuk fitur keluar kendaraan.');
            }
          }
        },
        toggleTrailerHitch: () => {
          const active = activeControlId ? rigMap.get(activeControlId) : null;
          if (!active || active.meta.interaction !== 'vehicle') return;
          // Check if a trailer is currently hitched to this vehicle
          let hitchedEntry: { meta: SceneObject } | null = null;
          rigMap.forEach((v) => {
            if (v.meta.interaction === 'trailer' && v.meta.hitchedToId === active.meta.id) {
              hitchedEntry = v;
            }
          });
          if (hitchedEntry) {
            (hitchedEntry as { meta: SceneObject }).meta.hitchedToId = null;
            propsRef.current.onToast('Trailer dilepas.');
            return;
          }
          // Find nearest unhitched trailer within 8.5m
          let best: { meta: SceneObject } | null = null;
          let bestDist = 9.0;
          rigMap.forEach((v) => {
            if (v.meta.interaction === 'trailer' && !v.meta.hitchedToId) {
              const dist = v.rig.root.position.distanceTo(active.rig.root.position);
              if (dist < bestDist) {
                bestDist = dist;
                best = v;
              }
            }
          });
          if (best) {
            (best as { meta: SceneObject }).meta.hitchedToId = active.meta.id;
            propsRef.current.onToast(`Trailer tersambung ke ${active.meta.name}`);
          } else {
            propsRef.current.onToast('Tidak ada trailer di dekat kendaraan.');
          }
        },
        startVideoRecording: (aspect, resolution = '1080p', customName, preferredFormat = 'mp4') => {
          if (typeof MediaRecorder === 'undefined') {
            propsRef.current.onToast('Browser tidak mendukung rekam video kanvas.');
            return false;
          }
          try {
            const maxDim = Math.max(1920, (renderer.capabilities as unknown as { maxTextureSize?: number }).maxTextureSize ?? 4096);
            const dims = getRecordDimensions(aspect, resolution, Math.min(maxDim, 4096));
            recordAspect = aspect;
            recordResolution = resolution;
            recordWidth = dims.width;
            recordHeight = dims.height;
            recordCustomName = customName;
            recordedChunks = [];

            // Composite onto an offscreen canvas with EXACT cover-crop (ZERO stretch/squish on 9:16!)
            // Keep main WebGL canvas & camera matched to the real viewport so live preview is NEVER distorted!
            const offCanvas = document.createElement('canvas');
            offCanvas.width = dims.width;
            offCanvas.height = dims.height;
            const offCtx = offCanvas.getContext('2d');
            if (!offCtx || !offCanvas.captureStream) {
              propsRef.current.onToast('Browser tidak mendukung rekam video kanvas.');
              return false;
            }
            recordCanvas = offCanvas;
            recordCtx = offCtx;

            // Initial blit frame before MediaRecorder starts
            renderer.render(scene, camera);
            const crop = computeCoverCrop(canvas.width, canvas.height, offCanvas.width, offCanvas.height);
            offCtx.drawImage(canvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, offCanvas.width, offCanvas.height);
            drawAllRecordOverlays(offCtx, offCanvas.width, offCanvas.height);

            // Unlock Web Audio and mux live mixed audio tracks (engine, SFX, chimes, fireworks, birthday song, local music) with video!
            propsRef.current.audioEngine.unlock();
            const videoStream = offCanvas.captureStream(30);
            const audioTracks = propsRef.current.audioEngine.getRecordingAudioTracks();
            const stream = new MediaStream([
              ...videoStream.getVideoTracks(),
              ...audioTracks,
            ]);
            const candidates = getRecordMimeCandidates(preferredFormat).filter((m) =>
              MediaRecorder.isTypeSupported(m),
            );
            const fallbackMime = pickRecordMimeType((m) => MediaRecorder.isTypeSupported(m));
            const tryList = candidates.length > 0 ? candidates : [fallbackMime];
            let chosenRecorder: MediaRecorder | null = null;
            let chosenMime = 'video/webm';
            for (const candidate of tryList) {
              try {
                const recorderOpts: MediaRecorderOptions = {
                  mimeType: candidate,
                  videoBitsPerSecond: dims.bitrate,
                };
                if (audioTracks.length > 0) {
                  recorderOpts.audioBitsPerSecond = 128_000;
                }
                chosenRecorder = new MediaRecorder(stream, recorderOpts);
                chosenMime = candidate;
                break;
              } catch {
                // Try next codec candidate (e.g. if video-only avc1 rejects audio track)
              }
            }
            if (!chosenRecorder) {
              chosenRecorder = new MediaRecorder(stream, { videoBitsPerSecond: dims.bitrate });
              chosenMime = chosenRecorder.mimeType || 'video/webm';
            }
            mediaRecorder = chosenRecorder;
            recordMimeType = chosenMime;
            recordFormat = chosenMime.startsWith('video/mp4') ? 'mp4' : 'webm';
            mediaRecorder.ondataavailable = (ev) => {
              if (ev.data.size > 0) recordedChunks.push(ev.data);
            };
            mediaRecorder.onstop = () => {
              const actualType = recordMimeType.startsWith('video/mp4') ? 'video/mp4' : 'video/webm';
              const actualFmt: RecordFormat = actualType === 'video/mp4' ? 'mp4' : 'webm';
              const blob = new Blob(recordedChunks, { type: actualType });
              const url = URL.createObjectURL(blob);
              const durationSec = Math.max(1, Math.round((Date.now() - recordStartMs) / 1000));
              const savedName = recordCustomName;
              recordCustomName = undefined;
              recordCanvas = null;
              recordCtx = null;
              if (recordPrevSize) {
                renderer.setPixelRatio(recordPrevSize.pr);
                renderer.setSize(recordPrevSize.w, recordPrevSize.h, false);
                camera.aspect = recordPrevSize.w / recordPrevSize.h;
                camera.updateProjectionMatrix();
                recordPrevSize = null;
              }
              propsRef.current.onVideoSaved({
                id: `clip_${Date.now().toString(36)}`,
                name: savedName || `Rekaman ${resolution.toUpperCase()} ${new Date().toLocaleTimeString('id-ID')}`,
                url,
                aspect: recordAspect,
                resolution: recordResolution,
                format: actualFmt,
                mimeType: recordMimeType,
                width: recordWidth,
                height: recordHeight,
                durationSec,
                sizeBytes: blob.size,
                createdAt: new Date().toISOString(),
              });
            };
            recordStartMs = Date.now();
            // Re-arm opening hook blast slightly after recording begins so frame 0-1s captures the explosion!
            if (propsRef.current.battleSettings?.active && propsRef.current.battleSettings.openingHook !== false) {
              battleHookDone = false;
              battleHookTriggerAt = clockElapsed - battleStartElapsed + 0.25;
            }
            mediaRecorder.start(250);
            const resLabel = resolution.toUpperCase();
            const fmtLabel = recordFormat.toUpperCase();
            const fellBack = preferredFormat === 'mp4' && recordFormat !== 'mp4';
            propsRef.current.onToast(
              fellBack
                ? `Browser belum mendukung MP4 langsung — rekam ${resLabel} (${aspect}) sebagai WebM.`
                : dims.clamped || isSoftwareGl
                  ? `Rekam ${fmtLabel} ${resLabel} (${aspect}) dimulai.`
                  : `Rekam ${fmtLabel} ${resLabel} (${dims.width}×${dims.height}) dimulai!`,
            );
            return true;
          } catch {
            recordCanvas = null;
            recordCtx = null;
            if (recordPrevSize) {
              renderer.setPixelRatio(recordPrevSize.pr);
              renderer.setSize(recordPrevSize.w, recordPrevSize.h, false);
              camera.aspect = recordPrevSize.w / recordPrevSize.h;
              camera.updateProjectionMatrix();
              recordPrevSize = null;
            }
            propsRef.current.onToast('Gagal memulai perekaman video.');
            return false;
          }
        },
        stopVideoRecording: () => {
          if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
            mediaRecorder = null;
          }
        },
        startLayerRecording: () => {
          layerFrames = [];
          layerStartElapsed = clockElapsed;
          isRecordingLayer = true;
          propsRef.current.onToast('Merekam gerakan kendaraan (Layer)...');
        },
        stopLayerRecording: () => {
          isRecordingLayer = false;
          if (layerFrames.length < 2 || !activeControlId) return null;
          const active = rigMap.get(activeControlId);
          if (!active) return null;
          const dur = layerFrames[layerFrames.length - 1].t;
          return {
            id: `layer_${Date.now().toString(36)}`,
            name: `${active.meta.name} (${dur.toFixed(1)}d)`,
            assetId: active.meta.assetId,
            color: active.meta.color,
            duration: dur,
            frames: layerFrames,
          };
        },
        getObjectsLiveSnapshot: () => {
          return Array.from(rigMap.values()).map((e) => ({
            ...e.meta,
            position: {
              x: Number(e.rig.root.position.x.toFixed(2)),
              y: Number(e.rig.root.position.y.toFixed(2)),
              z: Number(e.rig.root.position.z.toFixed(2)),
            },
            rotationY: e.rig.root.rotation.y,
          }));
        },
      };

      // Initial sync
      syncTerrain(propsRef.current.terrain);
      syncVisual(propsRef.current.visual, propsRef.current.terrain.presetId);
      syncObjects(propsRef.current.objects, propsRef.current.selectedId);
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Software-WebGL friendly frame pacing
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const afterDraw = (next: () => void) => {
        if (!isSoftwareGl) {
          rafId = requestAnimationFrame(next);
          return;
        }
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          if (!sync || gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED) {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(next, 80);
          } else {
            timerId = window.setTimeout(poll, 8);
          }
        };
        poll();
      };

      // Pre-allocated math helpers
      const _camDesired = new THREE.Vector3();
      const _lookTarget = new THREE.Vector3();
      const _fwd = new THREE.Vector3();
      const _right = new THREE.Vector3();

      let disposed = false;
      let rafId = 0;
      let timerId = 0;
      let lastTime = performance.now();
      let clockElapsed = 0;
      let lastHudEmit = 0;
      let lastSampleRecord = 0;
      let frameCount = 0;
      let fpsTimer = 0;
      let currentFps = 60;

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const rawDt = (now - lastTime) / 1000;
        lastTime = now;
        const baseDt = Math.min(0.05, Math.max(0.001, rawDt));
        slowMoState = stepSlowMoState(slowMoState, baseDt);
        const dt = baseDt * slowMoState.timeScale;
        clockElapsed += dt;
        frameCount++;
        fpsTimer += rawDt;
        if (fpsTimer >= 0.6) {
          currentFps = Math.round(frameCount / fpsTimer);
          frameCount = 0;
          fpsTimer = 0;
        }

        const cur = propsRef.current;

        // Quality & Eco GPU sync
        if (qualitySyncRef.current.dirty) {
          qualitySyncRef.current.dirty = false;
          const eco = getEcoConfig(Boolean(cur.ecoMode), cur.quality);
          renderer.setPixelRatio(
            isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, eco.maxPixelRatio),
          );
          renderer.shadowMap.enabled = !isSoftwareGl && eco.shadowsEnabled;
          sun.castShadow = !isSoftwareGl && eco.shadowsEnabled;
          if (!isSoftwareGl && sun.shadow.mapSize.x !== eco.shadowMapSize) {
            sun.shadow.mapSize.set(eco.shadowMapSize, eco.shadowMapSize);
            sun.shadow.map?.dispose();
            sun.shadow.map = null;
          }
        }

        if (terrainSyncRef.current.dirty) {
          terrainSyncRef.current.dirty = false;
          syncTerrain(cur.terrain);
          syncVisual(cur.visual, cur.terrain.presetId);
          rebuildTracks(cur.objects, cur.selectedId);
        }
        if (visualSyncRef.current.dirty) {
          visualSyncRef.current.dirty = false;
          syncVisual(cur.visual, cur.terrain.presetId);
        }
        if (objectsSyncRef.current.dirty) {
          objectsSyncRef.current.dirty = false;
          syncObjects(cur.objects, cur.selectedId);
        }

        // Clean-feed guide visibility (hide editor waypoints/rings in Live & Play modes)
        const hideGuides = Boolean(cur.liveSettings?.active) || cur.mode === 'play';
        tracksGroup.visible = !hideGuides && !cur.spelling?.active;
        if (hideGuides) {
          selectionRing.visible = false;
          brushRing.visible = false;
        }

        // Mode transition hygiene
        if (prevMode !== cur.mode) {
          prevMode = cur.mode;
          clearInputs();
          if (cur.mode === 'play') {
            selectionRing.visible = false;
            brushRing.visible = false;
            const main = cur.objects.find((o) => o.isMainVehicle) ?? cur.objects.find((o) => o.interaction === 'vehicle' || o.interaction === 'aircraft');
            if (main) activeControlId = main.id;
            controls.enabled = cur.cameraMode === 'orbit';
          } else {
            controls.enabled = true;
            cur.audioEngine.updateEngine(false, 0, 20);
          }
        }

        const boundsHalf = cur.terrain.size / 2;
        const objs = cur.objects;

        // Ambient animations (balloons, propellers, animals, custom AnimationMixer & stickman wobble)
        rigMap.forEach((entry) => {
          const { meta, rig } = entry;
          if (rig.mixer) {
            rig.mixer.update(dt);
          } else if (rig.isCustomModel && (meta.interaction === 'character' || meta.interaction === 'animal')) {
            const ds = dynMap.get(meta.id);
            const moving = Math.abs(ds?.speed ?? 0) > 0.2 || cur.runSettings.active;
            if (moving) {
              rig.bodyGroup.position.y = Math.abs(Math.sin(clockElapsed * 8 + meta.position.x)) * 0.14;
              rig.bodyGroup.rotation.z = Math.sin(clockElapsed * 8 + meta.position.x) * 0.06;
            }
          }
          if (meta.assetId === 'hot_air_balloon') {
            rig.root.position.y = meta.position.y + Math.sin(clockElapsed * 0.65 + meta.position.x) * 1.1;
          }
          if (meta.assetId === 'helicopter' || meta.assetId === 'prop_plane' || meta.assetId === 'kapal_laut' || (rig.isCustomModel && rig.propellers.length > 0)) {
            const isFlown = cur.mode === 'play' && meta.id === activeControlId;
            const spinRate = isFlown ? 24 : 3.5;
            rig.propellers.forEach((p, idx) => {
              if (meta.assetId === 'helicopter') {
                if (idx === 0) p.rotation.y += spinRate * dt;
                else p.rotation.x += spinRate * 1.3 * dt;
              } else if (meta.assetId === 'kapal_laut') {
                if (idx === 0) p.rotation.y += 2.6 * dt; // bridge radar bar
                else p.rotation.z += (isFlown ? 20 : 6) * dt; // stern propellers
              } else {
                p.rotation.z += spinRate * dt;
              }
            });
          }
          if (meta.assetId === 'kapal_laut' && waterMesh.visible) {
            const gUnder = sampleWorldGround(cur.terrain, objs, rig.root.position.x, rig.root.position.z);
            if (gUnder < activeBiomeWaterBaseY && meta.id !== activeControlId) {
              rig.root.position.y = activeBiomeWaterBaseY - 0.12 + Math.sin(clockElapsed * 2.1 + meta.position.x) * 0.14;
              rig.bodyGroup.rotation.z = Math.sin(clockElapsed * 1.7 + meta.position.z) * 0.04;
            }
          }
          if (meta.interaction === 'animal' && rig.limbs.length > 0) {
            rig.limbs.forEach((limb, idx) => {
              limb.rotation.x = Math.sin(clockElapsed * 3.2 + idx * Math.PI * 0.5 + meta.position.x) * 0.16;
            });
          }
        });

        // Helper: trigger tree topple sideways away from hit normal (then regrow automatically)
        const triggerTreeTopple = (oid: string, nx: number, nz: number, impactSpd: number) => {
          if (treeToppleMap.has(oid)) return;
          const entry = rigMap.get(oid);
          if (!entry) return;
          const len = Math.hypot(nx, nz) || 1;
          const ux = nx / len;
          const uz = nz / len;
          // Transform world hit normal into tree root's local frame so tree ALWAYS falls away from car
          const c = Math.cos(-entry.meta.rotationY);
          const s = Math.sin(-entry.meta.rotationY);
          const lx = ux * c - uz * s;
          const lz = ux * s + uz * c;
          treeToppleMap.set(oid, {
            hitAt: clockElapsed,
            axisX: lz,
            axisZ: -lx,
            homeScale: entry.meta.scale,
            regrowBurstDone: false,
          });
          spawnBurst(
            new THREE.Vector3(entry.rig.root.position.x, entry.rig.root.position.y + 3.2 * entry.meta.scale, entry.rig.root.position.z),
            '#4ade80',
            16,
          );
          realisticVfx.emitSmoke(entry.rig.root.position, '#7c5f42', 4, 1.05, 0.48);
          cur.audioEngine.playCrash(Math.min(0.85, Math.max(0.35, impactSpd / 20)));
        };

        // Helper: launch ANY hit destructible or solid obstacle flying & tumbling outward before respawning
        const triggerSmashLaunch = (
          oid: string,
          nx: number,
          nz: number,
          impactSpd: number,
          isHeavy: boolean,
          triggerEdu = false,
        ) => {
          if (smashFlyMap.has(oid) || brokenSet.has(oid)) return;
          const entry = rigMap.get(oid);
          if (!entry) return;
          const len = Math.hypot(nx, nz) || 1;
          const ux = nx / len;
          const uz = nz / len;
          const launchSpd = isHeavy
            ? Math.max(7.5, Math.min(18, impactSpd * 0.9))
            : Math.max(10, Math.min(26, impactSpd * 1.45));
          const homeY = sampleWorldGround(cur.terrain, objs, entry.meta.position.x, entry.meta.position.z);
          smashFlyMap.set(oid, {
            vx: ux * launchSpd + (Math.random() - 0.5) * 3.5,
            vy: isHeavy ? 8.5 + Math.min(5, impactSpd * 0.25) : 10.5 + Math.min(6, impactSpd * 0.35),
            vz: uz * launchSpd + (Math.random() - 0.5) * 3.5,
            yOff: 0.1,
            spinX: (Math.random() > 0.5 ? 1 : -1) * (isHeavy ? 3.8 : 8.5),
            spinZ: (Math.random() - 0.5) * (isHeavy ? 3.2 : 7.5),
            bounces: 0,
            settleAt: clockElapsed + (isHeavy ? 2.4 : 2.1),
            homeX: entry.meta.position.x,
            homeY: Math.max(entry.meta.position.y, homeY),
            homeZ: entry.meta.position.z,
            homeRotY: entry.meta.rotationY,
            homeScale: entry.meta.scale,
            isHeavy,
          });
          spawnBurst(
            new THREE.Vector3(entry.rig.root.position.x, entry.rig.root.position.y + 1.2, entry.rig.root.position.z),
            entry.meta.color,
            isHeavy ? 20 : 14,
          );
          if (triggerEdu && entry.meta.assetId === 'letter_block') {
            const letter = normalizeAlphabetLetter(entry.meta.decalText ?? entry.meta.name);
            if (cur.phonicsMode) {
              cur.audioEngine.playPhonicsVoice(letter, cur.globalLang ?? cur.spelling?.voiceLang ?? 'en');
            } else {
              cur.audioEngine.playLetterVoice(letter, cur.spelling?.voiceLang ?? 'en');
            }
            cur.onLetterHit?.(letter, entry.meta.color);
          } else if (triggerEdu && entry.meta.assetId === 'number_block') {
            const num = normalizeNumberValue(entry.meta.decalText ?? entry.meta.name);
            const activeLang: GlobalLangCode = cur.globalLang ?? (cur.spelling?.voiceLang === 'id' ? 'id' : 'en');
            cur.audioEngine.playCountPopChime(num);
            cur.audioEngine.playGlobalSpeech(getGlobalNumberWord(num, activeLang), activeLang);
            cur.onNumberHit?.(num, entry.meta.color);
          } else if (triggerEdu && entry.meta.assetId === 'shape_block') {
            const shapeLabel = getShapeLabel(entry.meta.decalText ?? entry.meta.name);
            cur.audioEngine.playShapeVoice(shapeLabel);
            cur.onShapeHit?.(shapeLabel, entry.meta.color);
          } else if (triggerEdu && entry.meta.assetId === 'crate') {
            cur.audioEngine.playShapeVoice('cube');
            cur.onShapeHit?.('Cube', entry.meta.color);
          } else if (isHeavy) {
            realisticVfx.emitSparks(entry.rig.root.position, 14, 1.15);
            realisticVfx.emitSmoke(entry.rig.root.position, '#52525b', 4, 1.35, 0.55);
            cur.audioEngine.playCrash(Math.min(1, Math.max(0.5, impactSpd / 16)));
          } else if (triggerEdu) {
            cur.audioEngine.playPop();
          }
          // Check "Find It!" Quiz hit only when the main object hits the target
          if (triggerEdu && cur.quizTargetId && oid === cur.quizTargetId) {
            cur.audioEngine.playQuizSuccessFanfare();
            triggerPartyEffects(entry.rig.root.position, true);
            cur.onQuizHit?.(oid);
          }
        };

        // Helper: pass-through Color Tunnel / Car Wash repaint
        const handleColorTunnelPass = (
          actorEntry: { rig: ModelRig; meta: SceneObject },
          tunnelEntry: { rig: ModelRig; meta: SceneObject },
        ) => {
          const cdKey = `${actorEntry.meta.id}:${tunnelEntry.meta.id}`;
          const lastWash = tunnelCooldownMap.get(cdKey) ?? -99;
          if (clockElapsed - lastWash < 3.6) return;
          const dist = actorEntry.rig.root.position.distanceTo(tunnelEntry.rig.root.position);
          if (dist > 4.4 * tunnelEntry.meta.scale) return;
          tunnelCooldownMap.set(cdKey, clockElapsed);
          squashMap.set(actorEntry.meta.id, 0.52);
          const nextCol = pickRandomTunnelColor(actorEntry.meta.color);
          actorEntry.meta.color = nextCol.hex;
          updateRigColor(actorEntry.rig, nextCol.hex);
          const activeLang: GlobalLangCode = cur.globalLang ?? (cur.spelling?.voiceLang === 'id' ? 'id' : 'en');
          const phrase = formatColoredVehicleName(
            actorEntry.meta.assetId,
            actorEntry.meta.name,
            nextCol.hex,
            activeLang === 'id' ? 'id' : 'en',
          );
          if (actorEntry.meta.isMainVehicle) {
            cur.audioEngine.playTunnelWashChime();
            cur.audioEngine.playGlobalSpeech(phrase, activeLang);
            cur.onColorWash?.(actorEntry.meta.id, nextCol.hex, phrase);
          }
          triggerPartyEffects(tunnelEntry.rig.root.position, false);
        };

        // Helper: #23 Color Sorting Garage pass-through check
        const handleColorGaragePass = (
          actorEntry: { rig: ModelRig; meta: SceneObject },
          garageEntry: { rig: ModelRig; meta: SceneObject },
        ) => {
          const cdKey = `${actorEntry.meta.id}:${garageEntry.meta.id}`;
          const lastSort = garageCooldownMap.get(cdKey) ?? -99;
          if (clockElapsed - lastSort < 3.8) return;
          const dist = actorEntry.rig.root.position.distanceTo(garageEntry.rig.root.position);
          if (dist > 4.8 * garageEntry.meta.scale) return;
          garageCooldownMap.set(cdKey, clockElapsed);
          squashMap.set(actorEntry.meta.id, 0.6);
          const { matched, colorKey } = checkColorSortMatch(garageEntry.meta.color, actorEntry.meta.color);
          const activeLang: GlobalLangCode = cur.globalLang ?? 'en';
          const langDef = GLOBAL_LANGUAGES[activeLang];
          const colorLabel = langDef.colorNames[colorKey] ?? colorKey;
          const phrase = matched
            ? langDef.garageSortTemplate(colorLabel)
            : `${colorLabel}!`;
          if (actorEntry.meta.isMainVehicle) {
            if (matched) {
              cur.audioEngine.playGarageSuccessChime();
              triggerPartyEffects(garageEntry.rig.root.position, true);
            } else {
              cur.audioEngine.playPop();
            }
            cur.audioEngine.playGlobalSpeech(phrase, activeLang);
            cur.onGarageSort?.(colorKey, matched, phrase);
          }
        };

        // Helper: Physics Playground interactions (Wobble Bridge, Swing Gate, Trampoline, Foam Car Wash, Domino Chain)
        const triggerDominoHit = (
          domEntry: { rig: ModelRig; meta: SceneObject },
          dir: 1 | -1,
          chainStep: number,
        ) => {
          if (dominoFallMap.has(domEntry.meta.id)) return;
          dominoFallMap.set(domEntry.meta.id, {
            hitAt: clockElapsed,
            dir,
            chainStep,
            nextTriggered: false,
          });
          cur.audioEngine.playDominoClack(chainStep);
          spawnBurst(domEntry.rig.root.position, domEntry.meta.color, 6);
          if (chainStep === 0) {
            cur.onPlaygroundEvent?.('DOMINO', `DOMINO ${domEntry.meta.decalText || '!'}`, domEntry.meta.color);
          }
        };

        const handlePlaygroundInteraction = (
          actorEntry: { rig: ModelRig; meta: SceneObject },
          otherEntry: { rig: ModelRig; meta: SceneObject },
          actorSpeed: number,
        ): boolean => {
          const aid = actorEntry.meta.id;
          const oid = otherEntry.meta.id;
          const assetId = otherEntry.meta.assetId;
          const dist = actorEntry.rig.root.position.distanceTo(otherEntry.rig.root.position);

          if (assetId === 'wobble_bridge') {
            if (dist < 6.2 * otherEntry.meta.scale) {
              const prev = wobbleBridgeMap.get(oid);
              if (!prev || clockElapsed - prev.hitAt > 0.45) {
                wobbleBridgeMap.set(oid, {
                  hitAt: clockElapsed,
                  intensity: Math.max(0.65, Math.min(1.6, Math.abs(actorSpeed) / 11)),
                });
              }
            }
            return true;
          }
          if (assetId === 'swing_gate') {
            if (dist < 3.8 * otherEntry.meta.scale) {
              const prev = swingGateMap.get(oid);
              if (!prev || clockElapsed >= prev.cooldownUntil) {
                // Determine push direction relative to gate local forward (-Z)
                const fwdX = -Math.sin(actorEntry.rig.root.rotation.y);
                const fwdZ = -Math.cos(actorEntry.rig.root.rotation.y);
                const gateFwdX = -Math.sin(otherEntry.rig.root.rotation.y);
                const gateFwdZ = -Math.cos(otherEntry.rig.root.rotation.y);
                const sign = fwdX * gateFwdX + fwdZ * gateFwdZ >= 0 ? 1 : -1;
                swingGateMap.set(oid, {
                  angle: prev?.angle ?? 0,
                  vel: sign * Math.max(7.5, Math.min(14, Math.abs(actorSpeed) * 0.9)),
                  cooldownUntil: clockElapsed + 1.1,
                });
                cur.audioEngine.playSwingGateWhoosh();
                spawnBurst(otherEntry.rig.root.position, '#ec4899', 8);
                cur.onPlaygroundEvent?.('GATE', 'SWING GATE!', '#ec4899');
              }
            }
            return true;
          }
          if (assetId === 'trampoline') {
            const cdKey = `${aid}:${oid}`;
            const lastJump = trampolineCooldownMap.get(cdKey) ?? -99;
            if (dist < 3.0 * otherEntry.meta.scale && clockElapsed - lastJump > 1.25) {
              trampolineCooldownMap.set(cdKey, clockElapsed);
              trampolineBounceMap.set(oid, clockElapsed);
              actorAirHopMap.set(aid, { vy: 15.5, yOff: Math.max(0.15, actorAirHopMap.get(aid)?.yOff ?? 0) });
              squashMap.set(aid, 0.72);
              cur.audioEngine.playTrampolineBoing();
              spawnBurst(otherEntry.rig.root.position, '#facc15', 14);
              cur.onPlaygroundEvent?.('BOING', 'BOING! JUMP!', '#22c55e');
            }
            return true;
          }
          if (assetId === 'foam_car_wash') {
            // Handled continuously by the automatic 3-stage soap -> spray rinse -> clean & extinguish loop
            return true;
          }
          if (assetId === 'domino_block') {
            if (!dominoFallMap.has(oid) && dist < 2.5 * otherEntry.meta.scale) {
              const fwdX = -Math.sin(actorEntry.rig.root.rotation.y);
              const fwdZ = -Math.cos(actorEntry.rig.root.rotation.y);
              const domFwdX = -Math.sin(otherEntry.rig.root.rotation.y);
              const domFwdZ = -Math.cos(otherEntry.rig.root.rotation.y);
              const dir: 1 | -1 = fwdX * domFwdX + fwdZ * domFwdZ >= 0 ? 1 : -1;
              triggerDominoHit(otherEntry, dir, 0);
            }
            return true;
          }
          return false;
        };

        // Auto-Reset smashed objects after configured interval (active by default so live streams stay endless)
        const live = cur.liveSettings;
        const shouldAutoReset = live ? live.autoResetDestructibles : true;
        if (shouldAutoReset && brokenSet.size > 0) {
          const resetAfter = Math.max(6, live?.resetIntervalSec ?? 12);
          brokenAtMap.forEach((brokenAt, oid) => {
            if (clockElapsed - brokenAt >= resetAfter) {
              brokenSet.delete(oid);
              brokenAtMap.delete(oid);
              const e = rigMap.get(oid);
              const home = brokenHomeMap.get(oid);
              brokenHomeMap.delete(oid);
              if (e) {
                if (home) {
                  e.rig.root.position.set(home.x, home.y, home.z);
                  e.rig.root.rotation.set(0, home.rotY, 0);
                  e.rig.root.scale.setScalar(home.scale);
                  e.rig.bodyGroup.rotation.set(0, 0, 0);
                  e.shadowDisc.position.set(home.x, home.y + 0.04, home.z);
                }
                e.rig.root.visible = e.meta.visible;
                e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
                spawnBurst(e.rig.root.position, e.meta.color, 6);
                cur.audioEngine.playPop();
              }
            }
          });
        }

        // Shared authentic Roblox R6 walk/punch/recoil/celebrate animator (used in both Play & Mode Eja Kata!)
        const animateRobloxWalkPose = (
          rig: ModelRig,
          id: string,
          speedAbs: number,
          celebrating = false,
        ) => {
          const moving = speedAbs > 0.25;
          const freq = Math.max(6.5, Math.min(13.5, speedAbs * 0.95));
          const phase = clockElapsed * freq;
          const swing = moving ? Math.sin(phase) * 0.78 : 0;
          const [legL, legR, armL, armR] = rig.limbs;
          if (celebrating) {
            if (legL) legL.rotation.x = Math.sin(clockElapsed * 10) * 0.28;
            if (legR) legR.rotation.x = -Math.sin(clockElapsed * 10) * 0.28;
            if (armL) armL.rotation.x = 2.6 + Math.sin(clockElapsed * 12) * 0.35;
            if (armR) armR.rotation.x = 1.46;
            rig.bodyGroup.position.y = Math.abs(Math.sin(clockElapsed * 9)) * 0.42;
            rig.bodyGroup.rotation.set(0, 0, Math.sin(clockElapsed * 6) * 0.06);
            return;
          }
          if (legL) legL.rotation.x = swing;
          if (legR) legR.rotation.x = -swing;
          if (armL) armL.rotation.x = -swing;
          if (armR) {
            const punchUntil = robloxPunchUntilMap.get(id) ?? -99;
            const recoilUntil = robloxRecoilUntilMap.get(id) ?? -99;
            if (clockElapsed < punchUntil) {
              const pT = 1 - (punchUntil - clockElapsed) / 0.32;
              armR.rotation.x = 1.46 + Math.sin(Math.min(1, pT) * Math.PI) * 0.46;
            } else if (clockElapsed < recoilUntil) {
              armR.rotation.x = 1.84;
            } else {
              armR.rotation.x = 1.46 + (moving ? Math.sin(phase) * 0.06 : 0);
            }
          }
          rig.bodyGroup.position.y = moving ? Math.abs(Math.sin(phase)) * 0.16 : 0;
          rig.bodyGroup.rotation.set(moving ? 0.06 : 0, 0, moving ? Math.cos(phase) * 0.035 : 0);
        };

        // Dedicated clean Word Spelling Track ("ARKA,CAVA,SHANON,BUDI" — exact 5s/letter, ZERO clutter/wrong hits!)
        const spellCfg = cur.spelling;
        let spellingZoomFactor = 0;
        let spellingActiveNow = false;
        let spellingFocusEntry: { rig: ModelRig; meta: SceneObject } | null = null;
        let spellingEngineCandidate: EngineAudioCandidate | null = null;
        const autoRunEngineMovers: EngineAudioCandidate[] = [];
        let manualEngineCandidate: EngineAudioCandidate | null = null;
        if (spellCfg?.active) {
          const wantKey = `${spellCfg.rawInput}|${spellCfg.secondsPerLetter}|${spellCfg.celebrateSec}|${spellCfg.wordIndex}|${spellCfg.rerollSeed ?? 0}|${cur.terrain.size}`;
          if (wantKey !== spellingBuildKey) {
            rebuildSpellingLane(spellCfg, cur.terrain, objs);
          }
          if (spellingLayout) {
            spellingActiveNow = true;
            if (!cur.runSettings.paused) spellingElapsed += dt;
            const tl = computeSpellingTimeline(spellingLayout, spellingElapsed);
            spellingZoomFactor = tl.zoomFactor;

            // Animate floating guide arrows & orbs bobbing gently over the terrain
            for (const g of spellingGuideArrows) {
              g.mesh.position.y = g.baseY + Math.sin(clockElapsed * 3.4 + g.phase) * 0.24;
            }

            // Choose ★ Utama object (vehicle/character/ship) as spelling runner
            const runner =
              Array.from(rigMap.values()).find((v) => v.meta.isMainVehicle)
              ?? (activeControlId ? rigMap.get(activeControlId) : null)
              ?? Array.from(rigMap.values()).find((v) => v.meta.interaction === 'vehicle')
              ?? null;
            if (runner) {
              spellingFocusEntry = runner;
              runner.rig.root.visible = true;
              runner.shadowDisc.visible = true;
              const sp = sampleSpellingPath(spellingLayout, tl.driveDist);
              const gy = sampleWorldGround(cur.terrain, objs, sp.x, sp.z);
              // Silky-smooth shortest-angle yaw interpolation -> ZERO snapping or stuttering!
              if (!spellingYawInit) {
                spellingSmoothYaw = sp.rotationY;
                spellingYawInit = true;
              } else {
                const yawAlpha = 1 - Math.exp(-10 * dt);
                spellingSmoothYaw += shortestAngleDelta(spellingSmoothYaw, sp.rotationY) * yawAlpha;
              }
              const fX = -Math.sin(spellingSmoothYaw);
              const fZ = -Math.cos(spellingSmoothYaw);
              const rX = Math.cos(spellingSmoothYaw);
              const rZ = -Math.sin(spellingSmoothYaw);
              const liveSpellSpeed = tl.phase !== 'celebrating' && !cur.runSettings.paused ? spellingLayout.speedMs : 0;

              runner.rig.root.position.set(sp.x, gy, sp.z);
              runner.rig.root.rotation.y = spellingSmoothYaw;

              if (runner.meta.assetId === 'roblox_avatar') {
                // Realistic upright classic Roblox R6 walk synced to spelling track speed!
                animateRobloxWalkPose(
                  runner.rig,
                  runner.meta.id,
                  liveSpellSpeed,
                  tl.phase === 'celebrating',
                );
              } else if (runner.meta.interaction === 'character') {
                const amp = liveSpellSpeed > 0.25 ? 0.62 : 0.04;
                runner.rig.limbs.forEach((l, i) => {
                  l.rotation.x = Math.sin(clockElapsed * 10 + i * Math.PI) * amp;
                });
                runner.rig.bodyGroup.position.y = liveSpellSpeed > 0.25 ? Math.abs(Math.sin(clockElapsed * 10)) * 0.12 : 0;
                runner.rig.bodyGroup.rotation.set(0, 0, 0);
              } else {
                // Sample real terrain slope to gently pitch/roll vehicle over hills!
                const gAhead = sampleWorldGround(cur.terrain, objs, sp.x + fX * 1.8, sp.z + fZ * 1.8);
                const gBack = sampleWorldGround(cur.terrain, objs, sp.x - fX * 1.8, sp.z - fZ * 1.8);
                const gRight = sampleWorldGround(cur.terrain, objs, sp.x + rX * 1.2, sp.z + rZ * 1.2);
                const gLeft = sampleWorldGround(cur.terrain, objs, sp.x - rX * 1.2, sp.z - rZ * 1.2);
                const targetPitch = Math.atan2(gAhead - gBack, 3.6);
                const yawRate = shortestAngleDelta(spellingSmoothYaw, sp.rotationY);
                const targetRoll = Math.atan2(gLeft - gRight, 2.4) * 0.65 - Math.max(-0.18, Math.min(0.18, yawRate * 0.32));
                runner.rig.bodyGroup.rotation.x += (targetPitch - runner.rig.bodyGroup.rotation.x) * (1 - Math.exp(-8 * dt));
                runner.rig.bodyGroup.rotation.z += (targetRoll - runner.rig.bodyGroup.rotation.z) * (1 - Math.exp(-8 * dt));
              }

              runner.shadowDisc.position.set(sp.x, gy + 0.05, sp.z);
              const runnerDyn = dynMap.get(runner.meta.id);
              if (runnerDyn) {
                runnerDyn.position = { x: sp.x, y: gy, z: sp.z };
                runnerDyn.rotationY = spellingSmoothYaw;
                runnerDyn.speed = liveSpellSpeed;
              }
              spellingEngineCandidate = {
                soundClass: runner.meta.soundClass ?? 'truck',
                speedAbs: liveSpellSpeed,
                maxSpeed: Math.max(5, runner.meta.maxSpeed || 18),
                isCharacter: runner.meta.interaction === 'character',
              };
              if (tl.phase !== 'celebrating' && !cur.runSettings.paused) {
                runner.rig.wheels.forEach((w) => { w.rotation.x -= (spellingLayout!.speedMs * dt) / 0.48; });
                if (clockElapsed - spellingLastTrailDust > 0.14) {
                  spellingLastTrailDust = clockElapsed;
                  const nextCol = spellingLayout.letters[tl.nextLetterIndex]?.color ?? '#facc15';
                  spawnBurst(new THREE.Vector3(sp.x - fX * (runner.meta.interaction === 'character' ? 0.6 : 2.4), gy + (runner.meta.interaction === 'character' ? 0.14 : 0.35), sp.z - fZ * (runner.meta.interaction === 'character' ? 0.6 : 2.4)), nextCol, 2);
                }
              }
            }

            // Animate target highlight ring under the next upcoming letter
            if (spellingTargetRing) {
              const tgt = spellingLayout.letters[tl.nextLetterIndex];
              if (tgt) {
                spellingTargetRing.visible = true;
                const pulse = 1 + Math.sin(clockElapsed * 6) * 0.14;
                spellingTargetRing.scale.set(pulse, pulse, 1);
                spellingTargetRing.position.set(tgt.x, spellingLetterRigs[tl.nextLetterIndex]?.y + 0.22, tgt.z);
              } else {
                spellingTargetRing.visible = false;
              }
            }

            // Trigger letter smash flying launch + voice + confetti EXACTLY as each letter is hit!
            // When Karakter Roblox is the runner, launch a Bazoka Blok rocket from range so it NEVER rams the block!
            if (runner?.meta.assetId === 'roblox_avatar' && tl.phase !== 'celebrating' && !cur.runSettings.paused) {
              const nextIdx = tl.nextLetterIndex;
              const lrNext = spellingLetterRigs[nextIdx];
              if (lrNext && !lrNext.fly) {
                const origin = runner.rig.root.position;
                const yaw = runner.rig.root.rotation.y;
                const fX = -Math.sin(yaw);
                const fZ = -Math.cos(yaw);
                const rX = Math.cos(yaw);
                const rZ = -Math.sin(yaw);
                const muzzlePos = new THREE.Vector3(
                  origin.x + rX * 0.78 + fX * 2.15,
                  origin.y + 2.14,
                  origin.z + rZ * 0.78 + fZ * 2.15,
                );
                const targetPos = new THREE.Vector3(lrNext.x, lrNext.y + 1.85, lrNext.z);
                const distToTarget = muzzlePos.distanceTo(targetPos);

                // Fire rocket ~0.92s ahead (or when within ~16m) so rocket flies dramatically toward the letter block!
                if (!spellingRocketFiredSet.has(nextIdx) && (tl.secToNextLetter <= 0.92 || distToTarget <= 15.5) && distToTarget >= 2.2) {
                  spellingRocketFiredSet.add(nextIdx);
                  const bazSpec = getWeaponForObject(runner.meta);
                  const flightSec = Math.max(0.28, Math.min(0.62, tl.secToNextLetter - 0.34));
                  const dir = targetPos.clone().sub(muzzlePos).normalize();
                  const speed = Math.max(20, Math.min(62, distToTarget / flightSec));
                  const vel = dir.multiplyScalar(speed);
                  weaponFx.spawnProjectile(muzzlePos, vel, bazSpec, runner.meta.id, null);

                  // Roaring launch SFX + front muzzle blast + authentic RPG rear backblast + recoil!
                  cur.audioEngine.playWeaponFire(bazSpec.weaponId);
                  robloxRecoilUntilMap.set(runner.meta.id, clockElapsed + 0.32);
                  const backPos = new THREE.Vector3(
                    origin.x + rX * 0.78 - fX * 1.45,
                    origin.y + 2.08,
                    origin.z + rZ * 0.78 - fZ * 1.45,
                  );
                  realisticVfx.emitFlame(muzzlePos, 1.2, 0.75);
                  realisticVfx.emitSmoke(muzzlePos, '#e2e8f0', 4, 1.1, 0.52);
                  realisticVfx.emitFlame(backPos, 1.05, 0.6);
                  realisticVfx.emitSmoke(backPos, '#94a3b8', 6, 1.35, 0.64);
                  cameraShake = Math.max(cameraShake, 0.3);
                }

                // Detonate & blast the letter block away BEFORE Roblox reaches/rams it (~0.35s early)!
                if (spellingRocketFiredSet.has(nextIdx) && !spellingBlastedSet.has(nextIdx) && tl.secToNextLetter <= 0.36) {
                  spellingBlastedSet.add(nextIdx);
                  const blastPt = new THREE.Vector3(lrNext.x, lrNext.y + 1.85, lrNext.z);
                  const awayDir = blastPt.clone().sub(origin).setY(0).normalize();
                  lrNext.fly = {
                    vx: awayDir.x * 13.5 + (Math.random() - 0.5) * 3.2,
                    vy: 15.5,
                    vz: awayDir.z * 13.5 + (Math.random() - 0.5) * 3.2,
                    yOff: 0.12,
                    spinX: 8.5,
                    spinZ: 7.2,
                    active: true,
                    hideAt: clockElapsed + 2.4,
                  };
                  realisticVfx.emitExplosionPlume(blastPt);
                  weaponFx.spawnWave(blastPt, 9.6, 0.55, '#ef4444');
                  cur.audioEngine.playExplosion(0.68);
                  spawnBurst(blastPt, lrNext.color, 30);
                  cur.audioEngine.playLetterVoice(lrNext.letter, spellCfg.voiceLang);
                  cameraShake = Math.max(cameraShake, 0.38);
                }
              }
            }

            while (spellingLastHitCount < tl.hitCount) {
              const idx = spellingLastHitCount;
              spellingLastHitCount += 1;
              if (spellingBlastedSet.has(idx)) {
                continue; // Already destroyed cleanly by Roblox's Bazoka Blok rocket!
              }
              const lr = spellingLetterRigs[idx];
              if (lr && !lr.fly) {
                lr.fly = {
                  vx: 11 + (Math.random() - 0.5) * 3,
                  vy: 13.5,
                  vz: (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 4),
                  yOff: 0.1,
                  spinX: 7.5,
                  spinZ: 6.2,
                  active: true,
                  hideAt: clockElapsed + 2.4,
                };
                spawnBurst(new THREE.Vector3(lr.x, lr.y + 2.0, lr.z), lr.color, 26);
                cur.audioEngine.playLetterVoice(lr.letter, spellCfg.voiceLang);
              }
            }

            // Animate flying spelling letter blocks
            spellingLetterRigs.forEach((lr) => {
              if (!lr.fly || !lr.fly.active) return;
              lr.fly.vy -= 21 * dt;
              lr.fly.yOff += lr.fly.vy * dt;
              lr.rig.root.position.x += lr.fly.vx * dt;
              lr.rig.root.position.z += lr.fly.vz * dt;
              lr.rig.root.position.y = lr.y + Math.max(0, lr.fly.yOff);
              lr.rig.bodyGroup.rotation.x += lr.fly.spinX * dt;
              lr.rig.bodyGroup.rotation.z += lr.fly.spinZ * dt;
              if (clockElapsed >= lr.fly.hideAt) {
                lr.rig.root.visible = false;
                lr.fly.active = false;
              }
            });

            // Word completion celebration: fanfare + full word speech + rainbow sky + bubbles + confetti + fireworks + CTA!
            if (tl.phase === 'celebrating' && !spellingCelebrated) {
              spellingCelebrated = true;
              riderCelebrateTimer = 4.6;
              const activeLang: GlobalLangCode = cur.globalLang ?? (spellCfg.voiceLang === 'id' ? 'id' : 'en');
              const isBday = Boolean(cur.birthdaySettings?.active);
              if (spellingFocusEntry) {
                triggerPartyEffects(spellingFocusEntry.rig.root.position, true);
              }
              if (isBday) {
                const fwCenter = birthdayGroup.visible
                  ? birthdayGroup.position.clone()
                  : spellingFocusEntry?.rig.root.position.clone() ?? new THREE.Vector3();
                triggerGrandFireworks(fwCenter);
                cur.audioEngine.playBirthdaySongChime();
                cur.onBirthdayFinale?.(spellingLayout.word);
                const ctaLine = GLOBAL_LANGUAGES[activeLang].ctaNameRequest;
                window.setTimeout(() => {
                  propsRef.current.onDriverCta?.(ctaLine);
                  propsRef.current.audioEngine.playGlobalSpeech(ctaLine, activeLang);
                }, 1600);
              } else {
                cur.audioEngine.playWordVoice(spellingLayout.word, spellCfg.voiceLang);
                const ctaLine = GLOBAL_LANGUAGES[activeLang].ctaNameRequest;
                window.setTimeout(() => {
                  propsRef.current.onDriverCta?.(ctaLine);
                }, 900);
              }
            }

            // Emit throttled Word Builder HUD state (~10Hz)
            if (clockElapsed - spellingLastHudEmit > 0.09) {
              spellingLastHudEmit = clockElapsed;
              cur.onSpellingHud?.({
                word: spellingLayout.word,
                wordIndex: spellingWordIdx,
                totalWords: spellingWordsCount,
                hitCount: tl.hitCount,
                nextLetterIndex: tl.nextLetterIndex,
                secToNextLetter: tl.secToNextLetter,
                phase: tl.phase,
                colors: spellingLayout.letters.map((l) => l.color),
                archetypeLabel: spellingLayout.archetypeLabel,
              });
            }

            // Automatically loop to next comma-separated word (ARKA -> CAVA -> SHANON -> BUDI -> ARKA!)
            if (tl.finishedWord) {
              const nextIdx = (spellingWordIdx + 1) % Math.max(1, spellingWordsCount);
              cur.onSpellingWordIndex?.(nextIdx);
              rebuildSpellingLane({ ...spellCfg, wordIndex: nextIdx }, cur.terrain, objs);
            }
          }
        } else if (spellingBuildKey !== '') {
          clearSpellingScene();
          cur.onSpellingHud?.(null);
        }

        // Reset RUN path distance whenever RUN transitions from stopped -> active so it ALWAYS starts at Waypoint #1!
        if (cur.runSettings.active && !prevRunActive) {
          runDistMap.clear();
        }
        prevRunActive = cur.runSettings.active;

        // Autonomous RUN waypoint driving (paused cleanly while dedicated Word Spelling Track runs)
        const otherVehiclesMovePref = cur.runSettings.autoTraffic ?? true;
        if (!spellingActiveNow && cur.runSettings.active && !cur.runSettings.paused) {
          rigMap.forEach((entry, id) => {
            if (entry.meta.waypoints.length < 2) return;
            if (!otherVehiclesMovePref && !entry.meta.isMainVehicle) {
              const ds = dynMap.get(id);
              if (ds) ds.speed = 0;
              return;
            }
            const prevDist = runDistMap.get(id) ?? 0;
            const nextDist = prevDist + cur.runSettings.speed * dt;
            const sample = sampleWaypointPath(entry.meta.waypoints, nextDist, cur.runSettings.loop);
            runDistMap.set(id, sample.finished && !cur.runSettings.loop ? prevDist : nextDist);

            const gy =
              entry.meta.interaction === 'aircraft'
                ? sampleWorldGround(cur.terrain, objs, sample.x, sample.z) + Math.max(8, entry.meta.position.y)
                : sampleWorldGround(cur.terrain, objs, sample.x, sample.z);
            entry.rig.root.position.set(sample.x, gy, sample.z);
            entry.rig.root.rotation.y = sample.rotationY;
            entry.shadowDisc.position.set(sample.x, sampleWorldGround(cur.terrain, objs, sample.x, sample.z) + 0.04, sample.z);
            const activeSpd = sample.finished && !cur.runSettings.loop ? 0 : cur.runSettings.speed;
            entry.rig.wheels.forEach((w) => {
              w.rotation.x -= (activeSpd * dt) / 0.48;
            });
            if (entry.meta.assetId === 'roblox_avatar') {
              animateRobloxWalkPose(entry.rig, id, activeSpd, false);
              // Auto-fire Bazoka Blok rocket at any alphabet/number/shape block ahead on the RUN track so Roblox NEVER rams it!
              const lastBaz = weaponCooldownMap.get(id) ?? -99;
              if (activeSpd > 0.5 && clockElapsed - lastBaz >= 0.65) {
                const fX = -Math.sin(sample.rotationY);
                const fZ = -Math.cos(sample.rotationY);
                let bestTgt: { oid: string; pos: THREE.Vector3; dist: number } | null = null;
                rigMap.forEach((cand, cid) => {
                  if (cid === id || brokenSet.has(cid) || smashFlyMap.has(cid) || !cand.rig.root.visible) return;
                  if (cand.meta.interaction !== 'destructible') return;
                  const lastHit = robloxRunTargetCooldownMap.get(cid) ?? -99;
                  if (clockElapsed - lastHit < 2.2) return;
                  const dx = cand.rig.root.position.x - sample.x;
                  const dz = cand.rig.root.position.z - sample.z;
                  const dist = Math.hypot(dx, dz);
                  if (dist < 2.5 || dist > 22) return;
                  const dot = (dx * fX + dz * fZ) / dist;
                  if (dot < 0.62) return;
                  if (!bestTgt || dist < bestTgt.dist) {
                    bestTgt = { oid: cid, pos: cand.rig.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)), dist };
                  }
                });
                if (bestTgt) {
                  const chosen = bestTgt as { oid: string; pos: THREE.Vector3; dist: number };
                  weaponCooldownMap.set(id, clockElapsed);
                  robloxRunTargetCooldownMap.set(chosen.oid, clockElapsed);
                  robloxRecoilUntilMap.set(id, clockElapsed + 0.3);
                  const rX = Math.cos(sample.rotationY);
                  const rZ = -Math.sin(sample.rotationY);
                  const muzzlePos = new THREE.Vector3(sample.x + rX * 0.78 + fX * 2.15, gy + 2.12, sample.z + rZ * 0.78 + fZ * 2.15);
                  const backPos = new THREE.Vector3(sample.x + rX * 0.78 - fX * 1.45, gy + 2.08, sample.z + rZ * 0.78 - fZ * 1.45);
                  const dir = chosen.pos.clone().sub(muzzlePos).normalize();
                  const bazSpec = getWeaponForObject(entry.meta);
                  weaponFx.spawnProjectile(muzzlePos, dir.multiplyScalar(Math.max(40, bazSpec.speed)), bazSpec, id, null);
                  cur.audioEngine.playWeaponFire(bazSpec.weaponId);
                  realisticVfx.emitFlame(muzzlePos, 1.15, 0.7);
                  realisticVfx.emitSmoke(muzzlePos, '#e2e8f0', 4, 1.1, 0.5);
                  realisticVfx.emitFlame(backPos, 1.0, 0.55);
                  realisticVfx.emitSmoke(backPos, '#94a3b8', 5, 1.3, 0.6);
                }
              }
            } else if (entry.meta.interaction === 'character') {
              const amp = activeSpd > 0.25 ? 0.6 : 0.04;
              entry.rig.limbs.forEach((l, i) => {
                l.rotation.x = Math.sin(clockElapsed * 10 + i * Math.PI) * amp;
              });
            }
            const ds = dynMap.get(id);
            if (ds) {
              ds.position = { x: sample.x, y: gy, z: sample.z };
              ds.rotationY = sample.rotationY;
              ds.speed = activeSpd;
            }
            if (activeSpd > 0.1) {
              autoRunEngineMovers.push({
                soundClass: entry.meta.soundClass ?? 'sedan',
                speedAbs: activeSpd,
                maxSpeed: Math.max(5, entry.meta.maxSpeed || 20),
                isCharacter: entry.meta.interaction === 'character',
              });
            }
          });

          // Collisions for autonomous RUN vehicles (EVERYTHING hit flies/breaks, trees topple & regrow!)
          rigMap.forEach((actor, aid) => {
            if (actor.meta.waypoints.length < 2) return;
            const aRad = Math.max(actor.meta.halfExtents.x, actor.meta.halfExtents.z) * 0.72 * actor.meta.scale;
            rigMap.forEach((other, oid) => {
              if (oid === aid || brokenSet.has(oid) || smashFlyMap.has(oid) || !other.rig.root.visible) return;
              if (other.meta.assetId === 'ring_gate') {
                const cdKey = `${aid}:${oid}`;
                const lastPass = gateCooldownMap.get(cdKey) ?? -99;
                if (clockElapsed - lastPass > 4.0) {
                  const dist = actor.rig.root.position.distanceTo(other.rig.root.position);
                  if (dist < 4.5 * other.meta.scale) {
                    gateCooldownMap.set(cdKey, clockElapsed);
                    gateCount += 1;
                    triggerPartyEffects(other.rig.root.position, true);
                    cur.audioEngine.playGateDing();
                  }
                }
              } else if (other.meta.assetId === 'color_tunnel') {
                handleColorTunnelPass(actor, other);
              } else if (other.meta.assetId === 'color_garage') {
                handleColorGaragePass(actor, other);
              } else if (handlePlaygroundInteraction(actor, other, cur.runSettings.speed)) {
                return;
              } else if (isTreeAsset(other.meta.assetId)) {
                if (treeToppleMap.has(oid)) return;
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  1.05 * other.meta.scale,
                );
                if (hit.colliding) {
                  triggerTreeTopple(oid, hit.nx, hit.nz, cur.runSettings.speed);
                }
              } else if (other.meta.interaction === 'destructible') {
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
                );
                if (hit.colliding) {
                  if (actor.meta.assetId === 'roblox_avatar') {
                    const bPt = other.rig.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
                    realisticVfx.emitExplosionPlume(bPt);
                    weaponFx.spawnWave(bPt, 8.2, 0.5, '#ef4444');
                    cur.audioEngine.playExplosion(0.58);
                  }
                  triggerSmashLaunch(oid, hit.nx, hit.nz, Math.max(18, cur.runSettings.speed), false, Boolean(actor.meta.isMainVehicle));
                }
              } else if (other.meta.interaction === 'dynamic') {
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  other.meta.halfExtents.x * other.meta.scale,
                );
                if (hit.colliding) {
                  const impulse = Math.max(9.5, cur.runSettings.speed * 1.65);
                  const prev = ballVelMap.get(oid);
                  ballVelMap.set(oid, {
                    vx: hit.nx * impulse,
                    vy: Math.max(prev?.vy ?? 0, 7.2),
                    vz: hit.nz * impulse,
                    yOff: prev?.yOff ?? 0,
                  });
                  other.rig.root.position.x += hit.nx * hit.overlap;
                  other.rig.root.position.z += hit.nz * hit.overlap;
                  spawnBurst(other.rig.root.position, other.meta.color, 8);
                  if (actor.meta.isMainVehicle) {
                    const lastVoice = ballVoiceCooldownMap.get(oid) ?? -99;
                    if (clockElapsed - lastVoice > 1.1) {
                      ballVoiceCooldownMap.set(oid, clockElapsed);
                      cur.audioEngine.playShapeVoice('sphere');
                      cur.onShapeHit?.('Sphere', other.meta.color);
                    } else {
                      cur.audioEngine.playBoing();
                    }
                  }
                }
              } else if (other.meta.interaction === 'character' || other.meta.interaction === 'animal') {
                const kbPrev = knockbackMap.get(oid);
                if (kbPrev && clockElapsed < kbPrev.cooldownUntil) return;
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
                );
                if (hit.colliding) {
                  const kick = Math.max(10, cur.runSettings.speed * 1.5);
                  knockbackMap.set(oid, {
                    vx: hit.nx * kick,
                    vy: 10.2,
                    vz: hit.nz * kick,
                    yOff: 0,
                    spinX: (Math.random() > 0.5 ? 1 : -1) * 7.8,
                    spinZ: (Math.random() - 0.5) * 6.5,
                    recoverAt: clockElapsed + 2.4,
                    cooldownUntil: clockElapsed + 3.2,
                  });
                  spawnBurst(other.rig.root.position, '#fef08a', 10);
                  if (actor.meta.isMainVehicle) {
                    if (other.meta.interaction === 'animal') {
                      const aniInfo = getAnimalEduInfo(other.meta.assetId);
                      if (aniInfo) {
                        cur.audioEngine.playAnimalVoice(other.meta.assetId, cur.spelling?.voiceLang ?? 'en');
                        cur.onAnimalHit?.(other.meta.assetId);
                      } else {
                        cur.audioEngine.playCartoonScream('animal');
                      }
                      if (cur.quizTargetId && oid === cur.quizTargetId) {
                        cur.audioEngine.playQuizSuccessFanfare();
                        triggerPartyEffects(other.rig.root.position, true);
                        cur.onQuizHit?.(oid);
                      }
                    } else {
                      cur.audioEngine.playCartoonScream('human');
                    }
                  }
                }
              } else if (isSolidObstacle(other.meta)) {
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * 0.72 * other.meta.scale,
                );
                if (hit.colliding) {
                  const isHeavy = other.meta.assetId === 'house' || other.meta.assetId === 'barn' || other.meta.assetId === 'rock_cluster';
                  triggerSmashLaunch(oid, hit.nx, hit.nz, cur.runSettings.speed, isHeavy, Boolean(actor.meta.isMainVehicle));
                }
              }
            });
          });
        }

        // Main vehicle ID used to restrict camera shake strictly to main vehicle crashes
        const primaryVehicleId =
          cur.objects.find((o) => o.isMainVehicle)?.id ?? null;

        // Autonomous traffic & fire damage helper
        const applyVehicleFireDamage = (vid: string, deltaDmg: number) => {
          const entry = rigMap.get(vid);
          if (!entry || (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'aircraft')) return;
          const { next, justCaughtFire, justExploded } = applyDamageTick(
            fireStateMap.get(vid),
            deltaDmg,
            clockElapsed,
          );
          fireStateMap.set(vid, next);
          damageMap.set(vid, next.damage);

          if (justCaughtFire) {
            realisticVfx.emitFlame(entry.rig.root.position, 1.35, 1.1);
            realisticVfx.emitSmoke(entry.rig.root.position, '#272b33', 4, 1.2, 0.65);
            realisticVfx.emitSparks(entry.rig.root.position, 12, 1.0);
            const sc = scorchPool[scorchIdx++ % scorchPool.length];
            const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
            sc.mesh.position.set(entry.rig.root.position.x, gy + 0.06, entry.rig.root.position.z);
            sc.mesh.scale.setScalar(0.95);
            sc.mesh.visible = true;
            sc.mat.opacity = 0.72;
            sc.life = 16;
            lastCrashSpot = { x: entry.rig.root.position.x, z: entry.rig.root.position.z, at: clockElapsed };
            cur.audioEngine.playFireCrackle();
            if (!cur.battleSettings?.active) {
              cur.onPlaygroundEvent?.('fire', `${entry.meta.name} TERBAKAR!`, '#f97316');
            }
          }
          if (justExploded) {
            // Cinematic volumetric fireball + billowing dark soot + hot spark shower + debris + shockwave + slow-mo!
            realisticVfx.emitExplosionPlume(entry.rig.root.position);
            spawnCrashDebris(entry.rig.root.position, 10, entry.meta.color);
            const sc = scorchPool[scorchIdx++ % scorchPool.length];
            const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
            sc.mesh.position.set(entry.rig.root.position.x, gy + 0.06, entry.rig.root.position.z);
            sc.mesh.scale.setScalar(1.45);
            sc.mesh.visible = true;
            sc.mat.opacity = 0.72;
            sc.life = 18;
            lastCrashSpot = { x: entry.rig.root.position.x, z: entry.rig.root.position.z, at: clockElapsed };
            shockwaveMesh.position.set(
              entry.rig.root.position.x,
              entry.rig.root.position.y + 0.45,
              entry.rig.root.position.z,
            );
            shockwaveMesh.scale.setScalar(0.8);
            shockwaveMesh.visible = true;
            shockwaveTimer = 0.72;
            updateRigColor(entry.rig, '#2b2d30');
            actorAirHopMap.set(vid, { vy: 8.6, yOff: 0.2 });
            if (shouldTriggerCameraShake([vid], primaryVehicleId)) {
              cameraShake = Math.max(cameraShake, 0.85);
              if (cur.runSettings.crashSlowMo ?? true) {
                slowMoState = triggerSlowMo(entry.rig.root.position, 1.35);
              }
            }
            const expDist = camera.position.distanceTo(entry.rig.root.position);
            if (expDist < 85) {
              cur.audioEngine.playExplosion(0.8, {
                priority: expDist < 28,
                distanceScale: Math.max(0.12, 1 - expDist / 90),
              });
            }
            if (!cur.battleSettings?.active) {
              cur.onPlaygroundEvent?.('boom', `BOOM! ${entry.meta.name}!`, '#ef4444');
            }
            const ds = dynMap.get(vid);
            if (ds) ds.speed *= 0.15;
          }
        };

        const spawnCrashDebris = (pos: THREE.Vector3, count: number, colorHex: string) => {
          for (let i = 0; i < count; i++) {
            const d = debrisPool[debrisIdx++ % debrisPool.length];
            d.mesh.position.set(
              pos.x + (Math.random() - 0.5) * 1.4,
              pos.y + 0.9 + Math.random() * 0.8,
              pos.z + (Math.random() - 0.5) * 1.4,
            );
            d.vel.set(
              (Math.random() - 0.5) * 14,
              6 + Math.random() * 9,
              (Math.random() - 0.5) * 14,
            );
            d.spin.set(
              (Math.random() - 0.5) * 12,
              (Math.random() - 0.5) * 12,
              (Math.random() - 0.5) * 12,
            );
            d.mat.color.set(i % 2 === 0 ? colorHex : '#1f2937');
            d.life = 2.6 + Math.random() * 1.4;
            d.mesh.visible = true;
          }
        };

        // Animate ocean waves, drifting cloud deck, and Primary/Secondary role halo rings
        if (waterMesh.visible) {
          waterMesh.position.y = activeBiomeWaterBaseY + Math.sin(clockElapsed * 1.45) * activeBiomeWaveAmp;
        }
        if (cloudDeckGroup.visible) {
          for (const cluster of cloudDeckGroup.children) {
            const bx = Number(cluster.userData.baseX ?? 0);
            const spd = Number(cluster.userData.speed ?? 1);
            cluster.position.x = bx + Math.sin(clockElapsed * 0.08 * spd) * 14;
          }
        }
        if (cur.mode === 'editor') {
          const primaryObj = cur.objects.find((o) => o.isMainVehicle);
          const secondaryObj = cur.objects.find((o) => o.isSecondaryVehicle);
          if (primaryObj && rigMap.has(primaryObj.id)) {
            const pe = rigMap.get(primaryObj.id)!;
            const pr = Math.max(pe.meta.halfExtents.x, pe.meta.halfExtents.z) * pe.meta.scale * 1.28;
            primaryRoleRing.visible = pe.rig.root.visible;
            primaryRoleRing.scale.set(pr, pr, 1);
            primaryRoleRing.position.set(pe.rig.root.position.x, pe.rig.root.position.y + 0.18, pe.rig.root.position.z);
          } else {
            primaryRoleRing.visible = false;
          }
          if (secondaryObj && rigMap.has(secondaryObj.id)) {
            const se = rigMap.get(secondaryObj.id)!;
            const sr = Math.max(se.meta.halfExtents.x, se.meta.halfExtents.z) * se.meta.scale * 1.28;
            secondaryRoleRing.visible = se.rig.root.visible;
            secondaryRoleRing.scale.set(sr, sr, 1);
            secondaryRoleRing.position.set(se.rig.root.position.x, se.rig.root.position.y + 0.18, se.rig.root.position.z);
          } else {
            secondaryRoleRing.visible = false;
          }
        } else {
          primaryRoleRing.visible = false;
          secondaryRoleRing.visible = false;
        }

        // Autonomous All-Vehicle Traffic Loop (spreads vehicles cleanly across map sectors)
        const autoTrafficEnabled =
          (cur.runSettings.autoTraffic ?? true) &&
          !spellingActiveNow &&
          !cur.runSettings.paused &&
          (cur.mode === 'play' || cur.runSettings.active);

        if (!otherVehiclesMovePref) {
          if (trafficAgentMap.size > 0) trafficAgentMap.clear();
          rigMap.forEach((entry, id) => {
            if (!isAutonomousTrafficEligible(entry.meta)) return;
            if (cur.mode === 'play' && id === activeControlId) return;
            if (entry.meta.isMainVehicle) return;
            const ds = dynMap.get(id);
            if (ds && Math.abs(ds.speed) > 0.01) ds.speed = 0;
          });
        }

        if (autoTrafficEnabled) {
          const wideBattleActive = Boolean(cur.battleSettings?.active);
          const arenaLimit = Math.max(wideBattleActive ? 98 : 84, boundsHalf - 14);
          const eligibleEntries = Array.from(rigMap.entries()).filter(
            ([, e]) =>
              isAutonomousTrafficEligible(e.meta) &&
              !(wideBattleActive && isGankMotorAsset(e.meta)),
          );
          const totalEligible = eligibleEntries.length;
          const trafficNeighbors: TrafficNeighbor[] = eligibleEntries.map(([nid, ne]) => ({
            id: nid,
            x: ne.rig.root.position.x,
            z: ne.rig.root.position.z,
          }));
          const slotById = new Map<string, number>();
          eligibleEntries.forEach(([eid], idx) => slotById.set(eid, idx));

          rigMap.forEach((entry, id) => {
            if (!isAutonomousTrafficEligible(entry.meta)) return;
            if (wideBattleActive && isGankMotorAsset(entry.meta)) return;
            // Skip vehicle being actively driven by player in Play mode
            if (cur.mode === 'play' && id === activeControlId) return;
            // Skip vehicles already driving explicit RUN waypoints when RUN is active
            if (cur.runSettings.active && entry.meta.waypoints.length >= 2) return;
            // Skip exploded wrecks while waiting to auto-respawn
            const fs = fireStateMap.get(id);
            if (fs?.stage === 'exploded') return;

            const role = getVehicleRole(entry.meta);
            let agent = trafficAgentMap.get(id);
            if (!agent || clockElapsed >= agent.retargetAt) {
              // Spread away from both current vehicle positions and already-claimed traffic targets
              const occupied: TrafficNeighbor[] = [];
              for (const n of trafficNeighbors) {
                if (n.id === id) continue;
                occupied.push(n);
                const claimed = trafficAgentMap.get(n.id);
                if (claimed) {
                  occupied.push({ id: `${n.id}_tgt`, x: claimed.targetX, z: claimed.targetZ });
                }
              }
              agent = pickTrafficTarget(
                id,
                entry.rig.root.position,
                arenaLimit * 0.88,
                clockElapsed,
                role,
                occupied,
                agent?.angleSeed,
                slotById.get(id) ?? 0,
                totalEligible,
              );
              trafficAgentMap.set(id, agent);
            }

            const prevDyn = dynMap.get(id) ?? {
              position: {
                x: entry.rig.root.position.x,
                y: entry.rig.root.position.y,
                z: entry.rig.root.position.z,
              },
              rotationY: entry.rig.root.rotation.y,
              speed: agent.cruiseSpeed * 0.6,
              steerAngle: 0,
              wheelSpin: 0,
              pitch: 0,
              roll: 0,
              verticalVel: 0,
            };

            const isAir = entry.meta.interaction === 'aircraft';
            const emergencyRole = getEmergencyRole(entry.meta.assetId);
            const emergencyCandidates: EmergencyCandidate[] = eligibleEntries.map(([eid, ee]) => ({
              id: eid,
              position: ee.rig.root.position,
              damage: damageMap.get(eid) ?? 0,
              stage: fireStateMap.get(eid)?.stage ?? 'intact',
            }));

            let aimX = agent.targetX;
            let aimZ = agent.targetZ;
            let speedTarget = isAir ? Math.max(15, agent.cruiseSpeed * 1.25) : agent.cruiseSpeed;

            if (emergencyRole === 'fire_truck') {
              const fireTarget = findNearestBurningTarget(entry.rig.root.position, emergencyCandidates, id);
              if (fireTarget) {
                const distFire = Math.hypot(
                  fireTarget.position.x - entry.rig.root.position.x,
                  fireTarget.position.z - entry.rig.root.position.z,
                );
                aimX = fireTarget.position.x;
                aimZ = fireTarget.position.z;
                speedTarget = distFire < 12 ? 0 : 16.5;
              }
            } else if (emergencyRole === 'ambulance') {
              const injured = findNearestDamagedTarget(entry.rig.root.position, emergencyCandidates, id);
              if (injured) {
                const distInj = Math.hypot(
                  injured.position.x - entry.rig.root.position.x,
                  injured.position.z - entry.rig.root.position.z,
                );
                aimX = injured.position.x;
                aimZ = injured.position.z;
                speedTarget = distInj < 9.5 ? 0 : 17;
              }
            } else if (emergencyRole === 'police_car' && lastCrashSpot && clockElapsed - lastCrashSpot.at < 12) {
              const distCrash = Math.hypot(
                lastCrashSpot.x - entry.rig.root.position.x,
                lastCrashSpot.z - entry.rig.root.position.z,
              );
              aimX = lastCrashSpot.x;
              aimZ = lastCrashSpot.z;
              speedTarget = distCrash < 11 ? 0 : 20;
            }

            const sep = computeTrafficSeparation(
              id,
              entry.rig.root.position,
              trafficNeighbors,
              isAir ? 16 : 13.5,
            );
            const step = stepAutonomousTrafficPose(
              entry.rig.root.position,
              entry.rig.root.rotation.y,
              prevDyn.speed,
              aimX,
              aimZ,
              speedTarget,
              dt,
              arenaLimit,
              isAir ? 1.5 : 2.35,
              sep,
            );
            if (step.arrived && !emergencyRole) {
              agent.retargetAt = 0;
            }

            const groundY = sampleWorldGround(cur.terrain, objs, step.x, step.z);
            const isBoatOnWater =
              entry.meta.assetId === 'kapal_laut' &&
              waterMesh.visible &&
              groundY < activeBiomeWaterBaseY;
            const hop = actorAirHopMap.get(id);
            const yOff = hop ? hop.yOff : 0;
            const ny = isAir
              ? Math.max(groundY + 11, entry.meta.position.y + Math.sin(clockElapsed * 0.7 + id.length) * 1.6)
              : isBoatOnWater
                ? activeBiomeWaterBaseY - 0.12 + Math.sin(clockElapsed * 2.3 + id.length) * 0.14
                : groundY + yOff;

            entry.rig.root.position.set(step.x, ny, step.z);
            entry.rig.root.rotation.y = step.rotationY;
            entry.shadowDisc.position.set(step.x, groundY + 0.04, step.z);
            entry.rig.wheels.forEach((w) => {
              w.rotation.x -= (step.speed * dt) / 0.48;
            });
            prevDyn.position = { x: step.x, y: ny, z: step.z };
            prevDyn.rotationY = step.rotationY;
            prevDyn.speed = step.speed;
            dynMap.set(id, prevDyn);

            // Dynamic traffic also hits playground objects & balls
            rigMap.forEach((other, oid) => {
              if (oid === id || brokenSet.has(oid) || smashFlyMap.has(oid) || !other.rig.root.visible) return;
              if (other.meta.assetId === 'trampoline' || other.meta.assetId === 'domino_block' || other.meta.assetId === 'swing_gate' || other.meta.assetId === 'foam_car_wash' || other.meta.assetId === 'wobble_bridge') {
                handlePlaygroundInteraction(entry, other, step.speed);
              }
            });
          });

          // All-Pairs Vehicle-to-Vehicle Collisions -> bounce, sparks, crunch, fire, explosions!
          const movers = Array.from(rigMap.entries()).filter(
            ([, e]) => isAutonomousTrafficEligible(e.meta),
          );
          for (let i = 0; i < movers.length; i++) {
            const [aid, a] = movers[i];
            const aRad = Math.max(a.meta.halfExtents.x, a.meta.halfExtents.z) * 0.74 * a.meta.scale;
            for (let j = i + 1; j < movers.length; j++) {
              const [bid, b] = movers[j];
              if (Math.abs(a.rig.root.position.y - b.rig.root.position.y) > 4.5) continue;
              const bRad = Math.max(b.meta.halfExtents.x, b.meta.halfExtents.z) * 0.74 * b.meta.scale;
              const hit = computeCirclePush(a.rig.root.position, aRad, b.rig.root.position, bRad);
              if (!hit.colliding) continue;

              const pairKey = aid < bid ? `${aid}|${bid}` : `${bid}|${aid}`;
              const lastHit = vehiclePairCrashCooldown.get(pairKey) ?? -99;

              // Separate overlapping vehicles cleanly
              const push = hit.overlap * 0.52 + 0.12;
              a.rig.root.position.x -= hit.nx * push;
              a.rig.root.position.z -= hit.nz * push;
              b.rig.root.position.x += hit.nx * push;
              b.rig.root.position.z += hit.nz * push;

              const aDyn = dynMap.get(aid);
              const bDyn = dynMap.get(bid);
              if (aDyn) {
                aDyn.position.x = a.rig.root.position.x;
                aDyn.position.z = a.rig.root.position.z;
              }
              if (bDyn) {
                bDyn.position.x = b.rig.root.position.x;
                bDyn.position.z = b.rig.root.position.z;
              }

              if (clockElapsed - lastHit > 0.65) {
                vehiclePairCrashCooldown.set(pairKey, clockElapsed);
                const impact = Math.max(
                  6,
                  Math.abs(aDyn?.speed ?? 8) + Math.abs(bDyn?.speed ?? 8),
                );
                // Re-target both vehicles slightly after crash so they peel apart then cross again
                trafficAgentMap.delete(aid);
                trafficAgentMap.delete(bid);
                if (aDyn) aDyn.speed *= -0.4;
                if (bDyn) bDyn.speed *= -0.4;

                const midPos = new THREE.Vector3(
                  (a.rig.root.position.x + b.rig.root.position.x) * 0.5,
                  (a.rig.root.position.y + b.rig.root.position.y) * 0.5 + 1.0,
                  (a.rig.root.position.z + b.rig.root.position.z) * 0.5,
                );
                realisticVfx.emitSparks(midPos, 16, 1.2);
                realisticVfx.emitSmoke(midPos, '#475569', 2, 0.85, 0.45);
                if (impact > 12) spawnCrashDebris(midPos, 5, a.meta.color);
                lastCrashSpot = { x: midPos.x, z: midPos.z, at: clockElapsed };
                cur.audioEngine.playCrash(Math.min(1, impact / 22));
                if (shouldTriggerCameraShake([aid, bid], primaryVehicleId)) {
                  cameraShake = Math.max(cameraShake, Math.min(0.45, impact / 45));
                  if (impact > 15 && (cur.runSettings.crashSlowMo ?? true)) {
                    slowMoState = triggerSlowMo(midPos, 1.15);
                  }
                }

                const dmgAmount = Math.min(0.38, 0.16 + impact / 110);
                applyVehicleFireDamage(aid, dmgAmount);
                applyVehicleFireDamage(bid, dmgAmount);
              }
            }
          }
        }

        // Mode Tempur (Wide-map Roblox, Monster Raksasa, Gank Motor & Cars Autonomous Combat!)
        const battleCfg = cur.battleSettings;
        const battleActiveNow = Boolean(battleCfg?.active) && !spellingActiveNow && !cur.runSettings.paused;
        if (battleActiveNow && !battleWasActive) {
          battleStats.heroKos = 0;
          battleStats.monsterKos = 0;
          battleStats.gankKos = 0;
          battleStats.carKos = 0;
          battleStats.deaths = 0;
          battleStats.lastEvent = battleCfg?.activeZoneLabel ? `ZONA: ${battleCfg.activeZoneLabel.toUpperCase()}` : 'MODE TEMPUR DIMULAI!';
          battleAgentMap.clear();
          battleHudEmitAt = -999;
          battleCamInit = false;
          battleLastCamPreset = '';
          battleLastZoneKey = '';
          battleZoneCamAngle = (Math.random() - 0.5) * 2.2;
          battleDirectorStartAt = clockElapsed;
          battleDirectorState = null;
          battleLastKoAt = -999;
          battleWaveStartAt = clockElapsed;
          battleWaveClearedPending = false;
          battleLastWaveNumber = battleCfg?.waveNumber ?? 1;
          battleActiveDirectorAngle =
            battleCfg?.cameraPreset === 'top' ? 'wide' : (battleCfg?.cameraPreset ?? 'wide');
          battleEffectiveCamPreset = battleCfg?.cameraPreset ?? 'wide';
          detonatedBarrelIds.clear();
          battleRagdollMap.clear();
          battleHookDone = false;
          battleStartElapsed = clockElapsed;
          battleNextAirDropAt = clockElapsed + 3.8;
          battleNextAirstrikeAt = clockElapsed + 2.8;
          battleChaseIdx = 0;
          battleKillFeed = [];
          battleKillSeq = 0;
          battleStreak = { count: 0, label: null, lastKoAt: -999 };
          battleGhostHpPct = 100;
          battleHeroWeaponId = 'bazoka_blok';
          battleHeroCooldownSec = 1.0;
          battleHeroLastShotAt = -99;
          battleChasePts = computeChaseWaypoints(
            computeBattleArenaLimit(cur.terrain.size, battleCfg?.wideSpread ?? true),
            clockElapsed + Math.random() * 10,
          );
          activeAirDrop = null;
          airDropGroup.visible = false;
          airstrikes.forEach((s) => {
            s.active = false;
            s.ring.visible = false;
            s.meteor.visible = false;
          });
        }
        if (!battleActiveNow && battleWasActive) {
          battleCamInit = false;
          battleLastCamPreset = '';
          battleLastZoneKey = '';
          restoreSniperHiddenHero();
          if (Math.abs(camera.fov - 52) > 0.1) {
            camera.fov = 52;
            camera.updateProjectionMatrix();
          }
          battleAgentMap.forEach((_st, bid) => {
            const be = rigMap.get(bid);
            if (be) {
              be.rig.root.visible = be.meta.visible;
              be.shadowDisc.visible = be.meta.visible;
              be.rig.root.rotation.x = 0;
              be.rig.root.rotation.z = 0;
              be.rig.bodyGroup.rotation.z = 0;
              be.rig.bodyGroup.position.y = 0;
            }
          });
          battleAgentMap.clear();
          battleRagdollMap.clear();
          activeAirDrop = null;
          airDropGroup.visible = false;
          heroAuraRing.visible = false;
          airstrikes.forEach((s) => {
            s.active = false;
            s.ring.visible = false;
            s.meteor.visible = false;
          });
          battleLockedTargetId = null;
          battlePrevSniperTargetId = null;
          sniperSightLine.visible = false;
          cur.onBattleHud?.(null);
        }
        battleWasActive = battleActiveNow;

        let battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null = null;
        let battleHeroTargetEntry: { rig: ModelRig; meta: SceneObject } | null = null;
        let battleHeroId: string | null = null;
        if (battleActiveNow && battleCfg) {
          const arenaLimit = computeBattleArenaLimit(cur.terrain.size, battleCfg.wideSpread ?? true);
          const combatantEntries = Array.from(rigMap.entries()).filter(
            ([, e]) => isBattleCombatant(e.meta) && e.meta.visible,
          );
          const heroPair =
            combatantEntries.find(([, e]) => e.meta.isMainVehicle && isRobloxCharacter(e.meta)) ??
            combatantEntries.find(([, e]) => e.meta.isMainVehicle) ??
            (activeControlId ? combatantEntries.find(([id]) => id === activeControlId) : undefined) ??
            combatantEntries[0];
          const heroId = heroPair?.[0] ?? null;
          battleHeroId = heroId;
          if (heroPair) {
            battleHeroEntry = heroPair[1];
            activeControlId = heroPair[0];
          }
          const heroDefaultSpec = heroPair ? getWeaponForObject(heroPair[1].meta) : null;
          if ((battleCfg.waveNumber ?? 1) !== battleLastWaveNumber) {
            battleLastWaveNumber = battleCfg.waveNumber ?? 1;
            battleWaveStartAt = clockElapsed;
            battleWaveClearedPending = false;
          }
          // Randomized Auto-Director: Focus (5–12s random: sniper / follow / KO closeup) <-> Auto Discover (2–4s random: sweeping wide)
          const manualTopOverride = cur.cameraMode === 'top' || battleCfg.cameraPreset === 'top';
          if (battleCfg.autoDirector && !manualTopOverride) {
            const hasPrevTarget = Boolean(battleLockedTargetId || battleAgentMap.get(heroId ?? '')?.targetId);
            battleDirectorState = stepAutoDirectorState(
              battleDirectorState,
              clockElapsed - battleDirectorStartAt,
              clockElapsed - battleLastKoAt,
              hasPrevTarget,
              clockElapsed * 1.37 + Math.random() * 100,
            );
            battleActiveDirectorAngle = battleDirectorState.angle;
            battleEffectiveCamPreset = battleActiveDirectorAngle === 'closeup' ? 'follow' : battleActiveDirectorAngle;
            if (battleDirectorState.phase === 'discover') {
              battleZoneCamAngle += dt * 0.62 * battleDirectorState.orbitDir;
            }
          } else {
            battleDirectorState = null;
            const baseCam: BattleCameraPreset = cur.cameraMode === 'top' ? 'top' : (battleCfg.cameraPreset ?? 'wide');
            battleEffectiveCamPreset = baseCam;
            battleActiveDirectorAngle = baseCam === 'top' ? 'wide' : baseCam;
          }
          const heroSniperActive = Boolean(
            battleCfg.sniperMode ||
              battleEffectiveCamPreset === 'sniper' ||
              heroDefaultSpec?.weaponId === 'sniper_rail',
          );

          // If user started battle in a new zone OR clicked "Acak Zona", teleport every combatant to the new zone!
          const curZoneKey = `${battleCfg.activeZoneId ?? 'center'}:${battleCfg.zoneVersion ?? 0}`;
          if (curZoneKey !== battleLastZoneKey) {
            const isRelocate = battleLastZoneKey !== '';
            battleLastZoneKey = curZoneKey;
            battleZoneCamAngle = ((battleCfg.zoneVersion ?? 1) * 1.9 + (heroPair?.[1].meta.position.x ?? 0) * 0.04) % (Math.PI * 2);
            battleCamInit = false;
            battleWaveStartAt = clockElapsed;
            battleWaveClearedPending = false;
            detonatedBarrelIds.clear();
            if (isRelocate && battleCfg.activeZoneLabel) {
              battleStats.lastEvent = `ZONA: ${battleCfg.activeZoneLabel.toUpperCase()}`;
            }
            for (const [cid, centry] of combatantEntries) {
              const targetX = centry.meta.position.x;
              const targetZ = centry.meta.position.z;
              const gy = sampleWorldGround(cur.terrain, objs, targetX, targetZ);
              centry.rig.root.position.set(targetX, gy, targetZ);
              centry.shadowDisc.position.set(targetX, gy + 0.04, targetZ);
              const ds = dynMap.get(cid);
              if (ds) {
                ds.position = { x: targetX, y: gy, z: targetZ };
                ds.speed = 0;
              }
              const bag = battleAgentMap.get(cid);
              if (bag) {
                bag.targetId = null;
                bag.patrolX = targetX;
                bag.patrolZ = targetZ;
                bag.retargetAt = clockElapsed;
                bag.respawnAt = null;
              }
            }
          }

          const emitHitMarker = (kind: 'hit' | 'kill') => {
            if (kind === 'kill' || clockElapsed - battleLastHitMarkerAt >= 0.09) {
              battleLastHitMarkerAt = clockElapsed;
              cur.onHeroHitMarker?.(kind);
            }
          };

          const recordBattleKo = (
            targetMeta: SceneObject,
            targetId: string,
            shooterId: string,
            shooterName: string,
            koPos?: THREE.Vector3,
            wasSniperShot = false,
          ) => {
            const heroCallsign = formatCallsign(sanitizeHeroUsername(battleCfg.heroUsername) || 'PLAYER', 10);
            const isMeteor = shooterName === 'METEOR';
            if (targetId === heroId) {
              battleStats.deaths += 1;
              battleStats.lastEvent = `${shooterName} KO KAMU!`;
              battleKillSeq += 1;
              battleKillFeed = pushKillFeedEntry(
                battleKillFeed,
                {
                  id: `kf_${battleKillSeq}`,
                  killer: isMeteor ? 'METEOR' : formatCallsign(shooterName, 9),
                  victim: heroCallsign,
                  weaponTag: isMeteor ? 'STRIKE' : 'KO',
                  heroInvolved: 'victim',
                  createdAt: clockElapsed,
                },
                clockElapsed,
              );
              return;
            }
            const heroScored = shooterId === heroId;
            // Launch dramatic tumbling KO ragdoll instead of disappearing immediately!
            if (battleCfg.ragdollKo !== false) {
              const koEntry = rigMap.get(targetId);
              if (koEntry) {
                const src = shooterId ? rigMap.get(shooterId)?.rig.root.position : undefined;
                const dx = src ? koEntry.rig.root.position.x - src.x : (Math.random() - 0.5) * 2;
                const dz = src ? koEntry.rig.root.position.z - src.z : (Math.random() - 0.5) * 2;
                const len = Math.hypot(dx, dz) || 1;
                const kick = targetMeta.isBoss ? 14 : 21;
                battleRagdollMap.set(targetId, {
                  vel: {
                    x: (dx / len) * kick + (Math.random() - 0.5) * 6,
                    y: targetMeta.isBoss ? 13 : 16 + Math.random() * 5,
                    z: (dz / len) * kick + (Math.random() - 0.5) * 6,
                  },
                  rot: { x: 0, y: koEntry.rig.root.rotation.y, z: 0 },
                  angVel: {
                    x: (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 5),
                    y: (Math.random() - 0.5) * 9,
                    z: (Math.random() > 0.5 ? 1 : -1) * (7 + Math.random() * 5),
                  },
                  until: clockElapsed + (targetMeta.isBoss ? 1.55 : 1.15),
                });
              }
            }
            if (heroScored) {
              battleLastKoAt = clockElapsed;
              battleStreak = updateBattleStreak(battleStreak, clockElapsed, 6.2);
              emitHitMarker('kill');
              const dramaticKill =
                wasSniperShot ||
                Boolean(targetMeta.isBoss) ||
                isMonsterAsset(targetMeta) ||
                isGankMotorAsset(targetMeta);
              if (dramaticKill && battleCfg.killCamSlowMo !== false && koPos) {
                slowMoState = triggerSlowMo(koPos, targetMeta.isBoss ? 0.72 : 0.52);
                cameraShake = Math.max(cameraShake, targetMeta.isBoss ? 0.55 : 0.34);
              }
            }
            const heroWTag = isMeteor
              ? 'METEOR'
              : wasSniperShot
                ? 'RAIL'
                : heroScored
                  ? getEnglishWeaponHudInfo(battleHeroWeaponId).name.split(' ')[0]
                  : 'KO';
            battleKillSeq += 1;
            battleKillFeed = pushKillFeedEntry(
              battleKillFeed,
              {
                id: `kf_${battleKillSeq}`,
                killer: isMeteor ? 'METEOR' : heroScored ? heroCallsign : formatCallsign(shooterName, 9),
                victim: targetMeta.isBoss ? 'BOSS' : formatCallsign(targetMeta.name, 9),
                weaponTag: heroWTag,
                heroInvolved: heroScored ? 'killer' : 'none',
                isBoss: Boolean(targetMeta.isBoss),
                createdAt: clockElapsed,
              },
              clockElapsed,
            );
            if (isMonsterAsset(targetMeta)) {
              battleStats.monsterKos += 1;
              battleStats.lastEvent = `KO ${targetMeta.name}!`;
            } else if (isGankMotorAsset(targetMeta)) {
              battleStats.gankKos += 1;
              battleStats.lastEvent = `KO ${targetMeta.name}!`;
            } else if (heroScored || !isRobloxCharacter(targetMeta)) {
              battleStats.heroKos += 1;
              battleStats.lastEvent = `KO ${targetMeta.name}!`;
            } else {
              battleStats.heroKos += 1;
              battleStats.lastEvent = `${shooterName} KO ${targetMeta.name}!`;
            }
          };

          const getHpScale = (targetMeta: SceneObject, targetId: string): number | undefined => {
            if (targetMeta.isBoss) return BATTLE_BOSS_MAX_HP_SCALE;
            if (isMonsterAsset(targetMeta)) return BATTLE_MONSTER_MAX_HP_SCALE;
            if (isGankMotorAsset(targetMeta)) return BATTLE_GANK_MAX_HP_SCALE;
            if (targetId === heroId) return undefined;
            return 1;
          };

          const detonateExplosiveBarrel = (barrelId: string, shooterId: string, depth = 0) => {
            if (depth > 4 || detonatedBarrelIds.has(barrelId)) return;
            const bEntry = rigMap.get(barrelId);
            if (!bEntry || !bEntry.meta.isExplosiveBarrel) return;
            detonatedBarrelIds.add(barrelId);
            brokenSet.add(barrelId);
            bEntry.rig.root.visible = false;
            bEntry.shadowDisc.visible = false;

            const originPt = bEntry.rig.root.position.clone();
            realisticVfx.emitExplosionPlume(originPt);
            realisticVfx.emitFlame(originPt, 2.1, 1.3);
            realisticVfx.emitSparks(originPt, 26, 1.8);
            realisticVfx.emitSmoke(originPt, '#3f3f46', 10, 2.2, 0.9);
            weaponFx.spawnWave(originPt, BATTLE_BARREL_BLAST_RADIUS * 1.15, 0.65, '#f97316');
            const camD = camera.position.distanceTo(originPt);
            cameraShake = Math.max(cameraShake, Math.max(0.18, 0.72 * Math.max(0.2, 1 - camD / 85)));
            if (camD < 95) {
              cur.audioEngine.playExplosion(0.85, {
                priority: shooterId === heroId,
                distanceScale: Math.max(0.18, 1 - camD / 100),
              });
            }

            const nearList: Array<{ id: string; x: number; y: number; z: number }> = [];
            rigMap.forEach((o, oid) => {
              if (oid === barrelId || !o.rig.root.visible) return;
              nearList.push({ id: oid, x: o.rig.root.position.x, y: o.rig.root.position.y, z: o.rig.root.position.z });
            });
            const hits = findChainExplosionTargets(originPt, nearList, BATTLE_BARREL_BLAST_RADIUS, barrelId);
            for (const h of hits) {
              const target = rigMap.get(h.id);
              if (!target) continue;
              if (target.meta.isExplosiveBarrel && !detonatedBarrelIds.has(h.id)) {
                detonateExplosiveBarrel(h.id, shooterId, depth + 1);
              } else if (isBattleCombatant(target.meta)) {
                const bag = battleAgentMap.get(h.id);
                if (bag && bag.respawnAt === null) {
                  const dmgRes = applyBattleDamage(
                    bag.hp,
                    false,
                    shooterId === heroId ? 1.4 * BATTLE_HERO_DAMAGE_MULT : 1.1,
                    clockElapsed,
                    h.id === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                    h.id === heroId,
                    getHpScale(target.meta, h.id),
                  );
                  bag.hp = dmgRes.nextHp;
                  bag.respawnAt = dmgRes.respawnAt;
                  if (dmgRes.justKo) {
                    realisticVfx.emitExplosionPlume(target.rig.root.position);
                    recordBattleKo(target.meta, h.id, shooterId, 'TONG PELEDAK', target.rig.root.position, false);
                  } else if (shooterId === heroId && h.id !== heroId) {
                    emitHitMarker('hit');
                  }
                }
              } else if (target.meta.interaction === 'vehicle' || target.meta.interaction === 'aircraft') {
                applyVehicleFireDamage(h.id, shooterId === heroId ? 2.5 : 0.75);
              }
            }
          };

          const fireBattleWeapon = (
            shooterId: string,
            shooter: { rig: ModelRig; meta: SceneObject },
            spec: WeaponSpec,
            targetEntry: { rig: ModelRig; meta: SceneObject },
            targetId: string,
          ) => {
            const origin = {
              x: shooter.rig.root.position.x,
              y: shooter.rig.root.position.y,
              z: shooter.rig.root.position.z,
            };
            const yaw = shooter.rig.root.rotation.y;
            const aimYOffset = isMonsterAsset(targetEntry.meta) ? 2.5 : 1.35;
            const aimTarget = {
              x: targetEntry.rig.root.position.x,
              y: targetEntry.rig.root.position.y + aimYOffset,
              z: targetEntry.rig.root.position.z,
            };
            const pitch = computeAimPitch(
              { x: origin.x, y: origin.y + spec.muzzleOffsetY, z: origin.z },
              aimTarget,
              spec.gravity,
              Math.max(20, spec.speed),
            );
            const shooterIsRoblox = isRobloxCharacter(shooter.meta);
            if (shooterIsRoblox) robloxRecoilUntilMap.set(shooterId, clockElapsed + 0.28);
            const fX = -Math.sin(yaw);
            const fZ = -Math.cos(yaw);
            const rX = Math.cos(yaw);
            const rZ = -Math.sin(yaw);
            const sideHandOffset = shooterIsRoblox ? 0.72 : 0;
            const muzzlePos = new THREE.Vector3(
              origin.x + rX * sideHandOffset + fX * spec.muzzleOffsetForward,
              origin.y + spec.muzzleOffsetY,
              origin.z + rZ * sideHandOffset + fZ * spec.muzzleOffsetForward,
            );

            if (spec.weaponId === 'bazoka_blok' || spec.weaponId === 'heat_missile' || spec.weaponId === 'air_rocket') {
              const backPos = new THREE.Vector3(
                origin.x + rX * sideHandOffset - fX * 1.4,
                origin.y + spec.muzzleOffsetY - 0.1,
                origin.z + rZ * sideHandOffset - fZ * 1.4,
              );
              realisticVfx.emitFlame(muzzlePos, shooterId === heroId ? 1.35 : 0.9, 0.58);
              realisticVfx.emitSmoke(backPos, '#94a3b8', 3, 1.0, 0.45);
            } else if (spec.weaponId === 'lava_breath') {
              realisticVfx.emitFlame(muzzlePos, 1.45, 0.85);
            } else if (shooterId === heroId) {
              realisticVfx.emitFlame(muzzlePos, 0.72, 0.36);
              realisticVfx.emitSparks(muzzlePos, 8, 0.82);
            } else {
              realisticVfx.emitSparks(muzzlePos, 5, 0.65);
            }
            const sfxDist = camera.position.distanceTo(muzzlePos);
            const sfxOpts =
              shooterId === heroId
                ? { priority: true, distanceScale: 1 }
                : sfxDist < 62
                  ? { priority: false, distanceScale: Math.max(0.1, 1 - sfxDist / 66) }
                  : null;
            if (sfxOpts) cur.audioEngine.playWeaponFire(spec.weaponId, sfxOpts);

            const dmgMult = shooterId === heroId ? BATTLE_HERO_DAMAGE_MULT : 1;
            const isSniperShot = spec.weaponId === 'sniper_rail';
            if (shooterId === heroId) {
              cameraShake = Math.max(cameraShake, isSniperShot ? 0.24 : spec.damage > 0.4 ? 0.12 : 0.06);
            }

            if (spec.mode === 'beam') {
              const aimPt = computeSniperAimPoint(targetEntry.rig.root.position, isMonsterAsset(targetEntry.meta));
              const endPt = new THREE.Vector3(aimPt.x, aimPt.y, aimPt.z);
              if (shooterId === heroId && isSniperShot) {
                const dx = aimPt.x - origin.x;
                const dz = aimPt.z - origin.z;
                shooter.rig.root.rotation.y = Math.atan2(-dx, -dz);
              }
              const aimVec = endPt.clone().sub(camera.position);
              const aimLen = aimVec.length();
              const aimUnit = aimLen > 0.01 ? aimVec.multiplyScalar(1 / aimLen) : new THREE.Vector3(0, 0, -1);
              const isScopeShot = shooterId === heroId && isSniperShot && battleEffectiveCamPreset === 'sniper';
              const beamOrigin = isScopeShot
                ? camera.position
                    .clone()
                    .addScaledVector(aimUnit, Math.min(4.2, aimLen * 0.2))
                    .add(new THREE.Vector3(0, -0.06, 0))
                : muzzlePos;
              weaponFx.showLaser(beamOrigin, endPt, spec.color, isSniperShot ? 0.24 : 0.22, isScopeShot);
              realisticVfx.emitSparks(endPt, isSniperShot ? 18 : 12, isSniperShot ? 1.35 : 1.0);
              // Trigger nearby explosive barrel if beam clips close to one
              if (shooterId === heroId || Math.random() < 0.35) {
                rigMap.forEach((be, bid) => {
                  if (be.meta.isExplosiveBarrel && !detonatedBarrelIds.has(bid) && be.rig.root.position.distanceTo(endPt) < 7.5) {
                    detonateExplosiveBarrel(bid, shooterId, 0);
                  }
                });
              }
              if (isBattleCombatant(targetEntry.meta)) {
                const tBag = battleAgentMap.get(targetId);
                if (tBag && tBag.respawnAt === null) {
                  const res = applyBattleDamage(
                    tBag.hp,
                    false,
                    spec.damage * 0.65 * dmgMult,
                    clockElapsed,
                    targetId === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                    targetId === heroId,
                    getHpScale(targetEntry.meta, targetId),
                  );
                  tBag.hp = res.nextHp;
                  tBag.respawnAt = res.respawnAt;
                  if (res.justKo) {
                    realisticVfx.emitExplosionPlume(endPt);
                    if (shooterId === heroId) {
                      cur.audioEngine.playExplosion(0.55, { priority: true, distanceScale: 1 });
                    } else if (sfxDist < 72) {
                      cur.audioEngine.playExplosion(0.5, { priority: false, distanceScale: Math.max(0.1, 1 - sfxDist / 76) });
                    }
                    recordBattleKo(targetEntry.meta, targetId, shooterId, shooter.meta.name, endPt, isSniperShot);
                  } else if (shooterId === heroId && targetId !== heroId) {
                    emitHitMarker('hit');
                  }
                }
              } else {
                const prevStage = fireStateMap.get(targetId)?.stage;
                applyVehicleFireDamage(targetId, Math.max(0.12, spec.damage * 0.8 * dmgMult));
                if (shooterId === heroId) emitHitMarker('hit');
                const nextStage = fireStateMap.get(targetId)?.stage;
                if (prevStage !== 'exploded' && nextStage === 'exploded') {
                  battleStats.carKos += 1;
                  battleStats.lastEvent = `HANCURKAN ${targetEntry.meta.name}!`;
                  if (shooterId === heroId) emitHitMarker('kill');
                }
              }
              return;
            }

            if (spec.mode === 'radial_wave') {
              const center = new THREE.Vector3(origin.x, origin.y, origin.z);
              weaponFx.spawnWave(center, spec.blastRadius, spec.ttlSec, spec.color);
              realisticVfx.emitMist(center, spec.color, 6, 1.25);
              if (targetEntry.rig.root.position.distanceTo(center) <= spec.blastRadius + 2) {
                if (isBattleCombatant(targetEntry.meta)) {
                  const tBag = battleAgentMap.get(targetId);
                  if (tBag && tBag.respawnAt === null && spec.damage > 0) {
                    const res = applyBattleDamage(
                      tBag.hp,
                      false,
                      spec.damage * 0.7 * dmgMult,
                      clockElapsed,
                      targetId === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                      targetId === heroId,
                      getHpScale(targetEntry.meta, targetId),
                    );
                    tBag.hp = res.nextHp;
                    tBag.respawnAt = res.respawnAt;
                    if (res.justKo) {
                      realisticVfx.emitExplosionPlume(targetEntry.rig.root.position);
                      recordBattleKo(targetEntry.meta, targetId, shooterId, shooter.meta.name, targetEntry.rig.root.position, false);
                    } else if (shooterId === heroId && targetId !== heroId) {
                      emitHitMarker('hit');
                    }
                  }
                } else if (spec.damage > 0) {
                  applyVehicleFireDamage(targetId, spec.damage * 0.85 * dmgMult);
                  if (shooterId === heroId) emitHitMarker('hit');
                }
              }
              return;
            }

            if (spec.mode === 'water_stream') {
              manualWaterJetUntil = clockElapsed + 0.35;
              manualWaterJetOrigin.copy(muzzlePos);
              manualWaterJetTarget.set(aimTarget.x, aimTarget.y, aimTarget.z);
              realisticVfx.emitMist(manualWaterJetTarget, '#e0f2fe', 4, 1.2);
              return;
            }

            const offsets = spec.mode === 'dual_projectile' ? [-0.65, 0.65] : [0];
            for (const side of offsets) {
              const sp = computeWeaponSpawn(origin, yaw, pitch, spec, side);
              const mPos = new THREE.Vector3(sp.pos.x, sp.pos.y, sp.pos.z);
              const mVel = new THREE.Vector3(sp.vel.x, sp.vel.y, sp.vel.z);
              weaponFx.spawnProjectile(
                mPos,
                mVel,
                spec,
                shooterId,
                spec.mode === 'homing' ? targetId : null,
              );
            }
          };

          const allCandidates: BattleTargetCandidate[] = [];
          rigMap.forEach((e, cid) => {
            if (!e.meta.visible) return;
            const isCombatant = isBattleCombatant(e.meta);
            const isVeh = (e.meta.interaction === 'vehicle' || e.meta.interaction === 'aircraft') && !isGankMotorAsset(e.meta);
            if (!isCombatant && !isVeh) return;
            const bag = isCombatant ? battleAgentMap.get(cid) : undefined;
            const fs = isVeh ? fireStateMap.get(cid) : undefined;
            const alive = isCombatant ? !bag || bag.respawnAt === null : fs?.stage !== 'exploded';
            allCandidates.push({
              id: cid,
              assetId: e.meta.assetId,
              interaction: e.meta.interaction,
              name: e.meta.name,
              x: e.rig.root.position.x,
              y: e.rig.root.position.y,
              z: e.rig.root.position.z,
              alive,
              isMainHero: cid === heroId,
              battleTeam: e.meta.battleTeam,
              isBoss: e.meta.isBoss,
            });
          });

          let heroTargetName: string | null = null;
          let rivalAliveCount = 0;
          let monsterAliveCount = 0;
          let gankAliveCount = 0;

          for (const [id, entry] of combatantEntries) {
            const isHero = id === heroId;
            const isMonster = isMonsterAsset(entry.meta);
            const isGank = isGankMotorAsset(entry.meta);
            let agent = battleAgentMap.get(id);
            if (!agent) {
              const p0 = pickRandomPatrolPoint(clockElapsed * 3.1 + id.length * 13 + entry.rig.root.position.x * 0.1, arenaLimit);
              const modes: BattleMoveMode[] = ['chase', 'roam_fire', 'retreat_fire'];
              agent = {
                targetId: null,
                patrolX: p0.x,
                patrolZ: p0.z,
                strafeDir: id.length % 2 === 0 ? 1 : -1,
                retargetAt: clockElapsed + 0.2,
                lastShotAt: clockElapsed - 2 + Math.random() * 0.6,
                strafeSwitchAt: clockElapsed + 2.2 + Math.random() * 2,
                moveMode: modes[id.length % modes.length],
                roamSwitchAt: clockElapsed + 2.4 + Math.random() * 2.2,
                hp: 1.0,
                respawnAt: null,
              };
              battleAgentMap.set(id, agent);
            }

            if (agent.respawnAt !== null) {
              const rag = battleRagdollMap.get(id);
              if (rag && clockElapsed < rag.until) {
                const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
                const stepped = stepRagdollBody(
                  entry.rig.root.position,
                  rag.vel,
                  rag.rot,
                  rag.angVel,
                  gy + 0.5,
                  dt,
                );
                rag.vel = stepped.vel;
                rag.rot = stepped.rot;
                entry.rig.root.position.set(stepped.pos.x, stepped.pos.y, stepped.pos.z);
                entry.rig.root.rotation.set(stepped.rot.x, stepped.rot.y, stepped.rot.z);
                entry.rig.root.visible = true;
                entry.shadowDisc.position.set(stepped.pos.x, gy + 0.04, stepped.pos.z);
                if (Math.random() < 0.45) {
                  realisticVfx.emitSmoke(entry.rig.root.position, '#64748b', 1, 0.72, 0.42);
                  realisticVfx.emitSparks(entry.rig.root.position, 2, 0.65);
                }
                continue;
              }
              battleRagdollMap.delete(id);
              entry.rig.root.rotation.x = 0;
              entry.rig.root.rotation.z = 0;
              entry.rig.root.visible = false;
              entry.shadowDisc.visible = false;
              const isWaveEnemy = battleCfg.waveMode && !isHero && entry.meta.battleTeam !== 'hero';
              if (!isWaveEnemy && clockElapsed >= agent.respawnAt) {
                const sp = pickRandomPatrolPoint(clockElapsed * 7.7 + id.length, arenaLimit * 0.9);
                const gy = sampleWorldGround(cur.terrain, objs, sp.x, sp.z);
                entry.rig.root.position.set(sp.x, gy, sp.z);
                entry.rig.root.visible = true;
                entry.shadowDisc.visible = true;
                agent.hp = 1.0;
                agent.respawnAt = null;
                agent.retargetAt = clockElapsed;
                realisticVfx.emitMist(entry.rig.root.position, isHero ? '#34d399' : isMonster ? '#f97316' : '#f43f5e', 8, 1.3);
              } else {
                continue;
              }
            } else if (!isHero && entry.meta.battleTeam !== 'hero') {
              if (isMonster) monsterAliveCount += 1;
              else if (isGank) gankAliveCount += 1;
              else rivalAliveCount += 1;
            }

            if (clockElapsed >= agent.strafeSwitchAt) {
              agent.strafeDir = agent.strafeDir === 1 ? -1 : 1;
              agent.strafeSwitchAt = clockElapsed + 1.8 + Math.random() * 2.4;
            }

            // Periodically pick a FAR destination across the map and switch between chase / roam_fire / retreat_fire
            if (clockElapsed >= (agent.roamSwitchAt ?? 0)) {
              const r = Math.random();
              agent.moveMode = r < 0.34 ? 'chase' : r < 0.74 ? 'roam_fire' : 'retreat_fire';
              agent.roamSwitchAt = clockElapsed + 2.8 + Math.random() * 2.6;
              let pp = pickRandomPatrolPoint(clockElapsed * 5.7 + id.length * 17 + Math.random() * 50, arenaLimit);
              for (let tries = 0; tries < 4; tries++) {
                if (Math.hypot(pp.x - entry.rig.root.position.x, pp.z - entry.rig.root.position.z) >= arenaLimit * 0.55) break;
                pp = pickRandomPatrolPoint(clockElapsed * 7.1 + tries * 29 + Math.random() * 100, arenaLimit);
              }
              agent.patrolX = pp.x;
              agent.patrolZ = pp.z;
            }

            const selfCand = allCandidates.find((c) => c.id === id);
            if (!selfCand) continue;

            if (clockElapsed >= agent.retargetAt || !agent.targetId) {
              const isHeroSniper = isHero && heroSniperActive;
              const nextT = pickBattleTarget(
                selfCand,
                allCandidates,
                battleCfg,
                clockElapsed * 1.9 + id.length + Math.random() * 9,
                isHeroSniper ? agent.targetId : null,
                arenaLimit,
                isHeroSniper,
              );
              agent.targetId = nextT?.id ?? null;
              agent.retargetAt = clockElapsed + (isHeroSniper ? 1.2 : isHero ? 3.8 : 2.9) + Math.random() * 1.6;
            }

            let targetEntry = agent.targetId ? rigMap.get(agent.targetId) : undefined;
            if (targetEntry) {
              const tc = allCandidates.find((c) => c.id === agent!.targetId);
              if (!tc || !tc.alive) {
                agent.targetId = null;
                targetEntry = undefined;
              }
            }
            if (isHero && targetEntry) {
              heroTargetName = targetEntry.meta.name;
              battleHeroTargetEntry = targetEntry;
            }

            const isChaseMode = battleCfg.battleMode === 'chase';
            if (isHero && isChaseMode && battleChasePts.length > 0) {
              const cp = battleChasePts[battleChaseIdx % battleChasePts.length];
              if (Math.hypot(cp.x - entry.rig.root.position.x, cp.z - entry.rig.root.position.z) < 18) {
                battleChaseIdx = (battleChaseIdx + 1) % battleChasePts.length;
              }
              const nextCp = battleChasePts[battleChaseIdx % battleChasePts.length];
              agent.patrolX = nextCp.x;
              agent.patrolZ = nextCp.z;
            }
            const heroBracingSniper = isHero && heroSniperActive && Boolean(targetEntry) && battleEffectiveCamPreset === 'sniper';
            const cruiseSpd = isGank
              ? (isChaseMode ? 26 : 25)
              : isMonster
                ? (isChaseMode ? 19.5 : 15.5)
                : heroBracingSniper
                  ? 1.2
                  : isHero
                    ? (isChaseMode ? 23.5 : heroSniperActive ? 10 : 20.5)
                    : 17.5;
            const shootRange = isHero && heroSniperActive ? Math.max(190, arenaLimit * 1.65) : isMonster ? 54 : isGank ? 50 : 52;
            const effMoveMode: BattleMoveMode = heroBracingSniper
              ? 'chase'
              : isChaseMode
                ? (isHero ? 'roam_fire' : 'chase')
                : (agent.moveMode ?? 'roam_fire');
            const move = computeBattleMovement(
              entry.rig.root.position,
              entry.rig.root.rotation.y,
              targetEntry ? targetEntry.rig.root.position : null,
              { x: agent.patrolX, z: agent.patrolZ },
              agent.strafeDir,
              cruiseSpd,
              dt,
              arenaLimit,
              shootRange,
              effMoveMode,
            );

            // Soft anti-clump repulsion so fighters never bunch up in one spot
            let finalX = move.x;
            let finalZ = move.z;
            for (const [otherId, otherEntry] of combatantEntries) {
              if (otherId === id || !otherEntry.rig.root.visible) continue;
              const rx = finalX - otherEntry.rig.root.position.x;
              const rz = finalZ - otherEntry.rig.root.position.z;
              const rDist = Math.hypot(rx, rz);
              if (rDist > 0.01 && rDist < 15) {
                const push = ((15 - rDist) / 15) * 14 * dt;
                finalX += (rx / rDist) * push;
                finalZ += (rz / rDist) * push;
              }
            }
            finalX = Math.max(-arenaLimit, Math.min(arenaLimit, finalX));
            finalZ = Math.max(-arenaLimit, Math.min(arenaLimit, finalZ));

            const gy = sampleWorldGround(cur.terrain, objs, finalX, finalZ);
            entry.rig.root.position.set(finalX, gy, finalZ);
            entry.rig.root.rotation.y = move.rotationY;
            entry.shadowDisc.position.set(finalX, gy + 0.04, finalZ);

            if (isRobloxCharacter(entry.meta)) {
              animateRobloxWalkPose(entry.rig, id, move.speed, false);
            } else if (isMonster) {
              const stompPhase = clockElapsed * Math.max(3.2, move.speed * 0.52) + id.length;
              const swing = Math.sin(stompPhase) * Math.min(0.65, move.speed * 0.06);
              if (entry.rig.limbs.length >= 4) {
                entry.rig.limbs[0].rotation.x = swing;
                entry.rig.limbs[1].rotation.x = -swing;
                entry.rig.limbs[2].rotation.x = -swing * 0.9 + 0.25;
                entry.rig.limbs[3].rotation.x = swing * 0.9 + 0.25;
              }
              entry.rig.bodyGroup.position.y = Math.abs(Math.cos(stompPhase)) * 0.2;
            } else if (isGank) {
              entry.rig.wheels.forEach((w) => {
                w.rotation.x -= move.speed * dt * 2.1;
              });
              const targetLean = move.distToTarget < 28 ? agent.strafeDir * -0.18 : 0;
              entry.rig.bodyGroup.rotation.z += (targetLean - entry.rig.bodyGroup.rotation.z) * Math.min(1, dt * 6);
              if (move.speed > 6 && Math.random() < 0.16) {
                const fwdX = -Math.sin(move.rotationY);
                const fwdZ = -Math.cos(move.rotationY);
                realisticVfx.emitSmoke(
                  new THREE.Vector3(finalX - fwdX * 1.4, gy + 0.45, finalZ - fwdZ * 1.4),
                  '#94a3b8',
                  1,
                  0.45,
                  0.22,
                );
              }
            }

            const ds = dynMap.get(id);
            if (ds) {
              ds.position = { x: finalX, y: gy, z: finalZ };
              ds.rotationY = move.rotationY;
              ds.speed = move.speed;
            }

            const baseSpec =
              isHero && heroSniperActive
                ? (() => {
                    const host = getWeaponForAsset(entry.meta.assetId);
                    return {
                      ...SNIPER_WEAPON,
                      assetId: entry.meta.assetId,
                      vehicleName: entry.meta.name,
                      muzzleOffsetY: host.muzzleOffsetY,
                      muzzleOffsetForward: host.muzzleOffsetForward,
                    };
                  })()
                : isHero || isMonster || isGank || (entry.meta.weaponOverride && entry.meta.weaponOverride !== 'default')
                  ? getWeaponForObject(entry.meta)
                  : (() => {
                      const chosenId = pickRivalWeaponId(id);
                      const ws = getWeaponById(chosenId);
                      const host = getWeaponForAsset('roblox_avatar');
                      return ws
                        ? {
                            ...ws,
                            assetId: host.assetId,
                            vehicleName: host.vehicleName,
                            muzzleOffsetY: host.muzzleOffsetY,
                            muzzleOffsetForward: host.muzzleOffsetForward,
                          }
                        : host;
                    })();

            const roleCdMult = isHero ? 0.92 : isMonster ? 1.38 : isGank ? 1.42 : 1.58;
            const effCooldown = Math.max(
              0.22,
              (baseSpec.cooldownSec * roleCdMult) / Math.max(0.4, battleCfg.fireRateMult || 1),
            );
            if (isHero) {
              battleHeroWeaponId = baseSpec.weaponId;
              battleHeroCooldownSec = effCooldown;
              battleHeroLastShotAt = agent.lastShotAt;
            }
            if (
              move.shouldShoot &&
              targetEntry &&
              agent.targetId &&
              clockElapsed - agent.lastShotAt >= effCooldown
            ) {
              agent.lastShotAt = clockElapsed;
              if (isHero) battleHeroLastShotAt = clockElapsed;
              fireBattleWeapon(id, entry, baseSpec, targetEntry, agent.targetId);
            }
          }

          // #50 Opening Hook Explosion timed to fire right after auto-record starts so Shorts capture it!
          if (!battleHookDone && battleCfg.openingHook !== false && battleHeroEntry && clockElapsed - battleStartElapsed >= battleHookTriggerAt) {
            battleHookDone = true;
            const hp = battleHeroEntry.rig.root.position;
            const hy = battleHeroEntry.rig.root.rotation.y;
            const hx = hp.x - Math.sin(hy) * 16;
            const hz = hp.z - Math.cos(hy) * 16;
            const hgy = sampleWorldGround(cur.terrain, objs, hx, hz);
            const hookPos = new THREE.Vector3(hx, hgy + 0.6, hz);
            realisticVfx.emitExplosionPlume(hookPos);
            realisticVfx.emitFlame(hookPos, 2.2, 1.3);
            realisticVfx.emitSparks(hookPos, 28, 1.9);
            weaponFx.spawnWave(hookPos, 18, 0.72, '#f97316');
            cameraShake = Math.max(cameraShake, 0.48);
            cur.audioEngine.playExplosion(0.85, { priority: true, distanceScale: 1 });
          }

          // #49 Hero Glowing Skin Aura Ring & Running Particle Trail
          if (battleHeroEntry && battleHeroEntry.rig.root.visible) {
            const skinPreset =
              HERO_SKIN_PRESETS.find((s) => s.id === battleCfg.heroSkin) ?? HERO_SKIN_PRESETS[1];
            heroAuraMat.color.set(skinPreset.auraColor);
            const pulse = 1 + Math.sin(clockElapsed * 6.5) * 0.14;
            heroAuraRing.position.set(
              battleHeroEntry.rig.root.position.x,
              battleHeroEntry.rig.root.position.y + 0.24,
              battleHeroEntry.rig.root.position.z,
            );
            heroAuraRing.scale.setScalar(pulse);
            heroAuraRing.rotation.y += dt * 1.4;
            heroAuraRing.visible = battleEffectiveCamPreset !== 'sniper';
            if (Math.random() < 0.26 && battleEffectiveCamPreset !== 'sniper') {
              realisticVfx.emitMist(battleHeroEntry.rig.root.position, skinPreset.trailColor, 1, 0.55);
            }
          } else {
            heroAuraRing.visible = false;
          }

          // #45 Parachute Air Drop Supply Crate
          if (battleCfg.airDrops !== false && battleHeroEntry) {
            if (!activeAirDrop && clockElapsed >= battleNextAirDropAt) {
              const sp = computeAirDropSpawn(battleHeroEntry.rig.root.position, arenaLimit, clockElapsed * 3.1);
              const gy = sampleWorldGround(cur.terrain, objs, sp.x, sp.z);
              activeAirDrop = {
                x: sp.x,
                y: sp.startY,
                z: sp.z,
                groundY: gy,
                landed: false,
                color: sp.color,
                spawnedAt: clockElapsed,
              };
              adCrateMat.color.set(sp.color);
              adCrateMat.emissive.set(sp.color);
              adBeaconMat.color.set(sp.color);
              adCanopy.visible = true;
              airDropGroup.visible = true;
            }
            if (activeAirDrop) {
              if (!activeAirDrop.landed) {
                activeAirDrop.y = Math.max(activeAirDrop.groundY, activeAirDrop.y - dt * 7.8);
                if (Math.random() < 0.45) {
                  realisticVfx.emitSmoke(
                    new THREE.Vector3(activeAirDrop.x, activeAirDrop.y + 1.4, activeAirDrop.z),
                    activeAirDrop.color,
                    1,
                    0.95,
                    0.5,
                  );
                }
                if (activeAirDrop.y <= activeAirDrop.groundY + 0.05) {
                  activeAirDrop.landed = true;
                  adCanopy.visible = false;
                  weaponFx.spawnWave(new THREE.Vector3(activeAirDrop.x, activeAirDrop.groundY, activeAirDrop.z), 9, 0.5, activeAirDrop.color);
                }
              }
              airDropGroup.position.set(activeAirDrop.x, activeAirDrop.y, activeAirDrop.z);
              adCrate.rotation.y += dt * 0.9;
              adBeaconRing.scale.setScalar(1 + Math.sin(clockElapsed * 6) * 0.25);

              const distHero = Math.hypot(
                battleHeroEntry.rig.root.position.x - activeAirDrop.x,
                battleHeroEntry.rig.root.position.z - activeAirDrop.z,
              );
              if ((activeAirDrop.landed && distHero < 8.5) || clockElapsed - activeAirDrop.spawnedAt > 24) {
                if (activeAirDrop.landed && distHero < 8.5) {
                  const pt = new THREE.Vector3(activeAirDrop.x, activeAirDrop.groundY + 1, activeAirDrop.z);
                  weaponFx.spawnWave(pt, 16, 0.65, '#facc15');
                  realisticVfx.emitSparks(pt, 26, 1.7);
                  const hBag = heroId ? battleAgentMap.get(heroId) : undefined;
                  if (hBag) hBag.hp = 1.0;
                  cur.audioEngine.playExplosion(0.55, { priority: true, distanceScale: 1 });
                  cur.onAirDropPickup?.();
                  emitHitMarker('kill');
                }
                activeAirDrop = null;
                airDropGroup.visible = false;
                battleNextAirDropAt = clockElapsed + 11;
              }
            }
          } else {
            airDropGroup.visible = false;
            activeAirDrop = null;
          }

          // #46 Meteor / Airstrike Barrage with pulsing red ground warning rings
          if (battleCfg.airstrikeMode !== false && battleHeroEntry) {
            if (clockElapsed >= battleNextAirstrikeAt && airstrikes.every((s) => !s.active)) {
              const enemyPts: Array<{ x: number; y: number; z: number }> = [];
              for (const [cid, ce] of combatantEntries) {
                if (cid !== heroId && ce.rig.root.visible) {
                  enemyPts.push({ x: ce.rig.root.position.x, y: ce.rig.root.position.y, z: ce.rig.root.position.z });
                }
              }
              const targets = computeAirstrikeTargets(enemyPts, battleHeroEntry.rig.root.position, arenaLimit, 3, clockElapsed * 2.3);
              targets.forEach((t, i) => {
                const slot = airstrikes[i];
                if (!slot) return;
                const gy = sampleWorldGround(cur.terrain, objs, t.x, t.z);
                slot.active = true;
                slot.x = t.x;
                slot.z = t.z;
                slot.groundY = gy;
                slot.radius = t.radius;
                slot.startAt = clockElapsed + i * 0.25;
                slot.impactAt = slot.startAt + 1.55;
                slot.ring.position.set(t.x, gy + 0.16, t.z);
                slot.ring.scale.setScalar(t.radius);
                slot.ring.visible = true;
                slot.meteor.visible = false;
              });
              battleNextAirstrikeAt = clockElapsed + 9.5 + Math.random() * 4;
            }
            for (const s of airstrikes) {
              if (!s.active) continue;
              const progress = (clockElapsed - s.startAt) / Math.max(0.1, s.impactAt - s.startAt);
              if (progress < 0) continue;
              s.ring.scale.setScalar(s.radius * Math.max(0.28, 1 - progress * 0.72));
              s.ringMat.opacity = 0.45 + Math.sin(clockElapsed * 22) * 0.35;
              if (progress > 0.35 && progress < 1) {
                const mY = s.groundY + (1 - (progress - 0.35) / 0.65) * 62;
                s.meteor.position.set(s.x, mY, s.z);
                s.meteor.rotation.x += dt * 9;
                s.meteor.rotation.z += dt * 7;
                s.meteor.visible = true;
                if (Math.random() < 0.7) {
                  realisticVfx.emitFlame(s.meteor.position, 1.3, 0.9);
                  realisticVfx.emitSmoke(s.meteor.position, '#475569', 1, 1.1, 0.5);
                }
              }
              if (clockElapsed >= s.impactAt) {
                s.active = false;
                s.ring.visible = false;
                s.meteor.visible = false;
                const imp = new THREE.Vector3(s.x, s.groundY + 0.3, s.z);
                realisticVfx.emitExplosionPlume(imp);
                realisticVfx.emitFlame(imp, 2.4, 1.4);
                realisticVfx.emitSparks(imp, 28, 1.9);
                weaponFx.spawnWave(imp, s.radius * 2.1, 0.68, '#ef4444');
                cameraShake = Math.max(cameraShake, 0.45);
                const dCam = camera.position.distanceTo(imp);
                if (dCam < 95) cur.audioEngine.playExplosion(0.75, { priority: false, distanceScale: Math.max(0.15, 1 - dCam / 100) });
                rigMap.forEach((o, oid) => {
                  if (!o.rig.root.visible) return;
                  const dist = o.rig.root.position.distanceTo(imp);
                  if (dist > s.radius + 2.5) return;
                  if (o.meta.isExplosiveBarrel && !detonatedBarrelIds.has(oid)) {
                    detonateExplosiveBarrel(oid, heroId ?? '', 0);
                  } else if (isBattleCombatant(o.meta) && oid !== heroId) {
                    const bag = battleAgentMap.get(oid);
                    if (bag && bag.respawnAt === null) {
                      const dr = applyBattleDamage(bag.hp, false, 1.6, clockElapsed, BATTLE_RIVAL_RESPAWN_SEC, false, getHpScale(o.meta, oid));
                      bag.hp = dr.nextHp;
                      bag.respawnAt = dr.respawnAt;
                      if (dr.justKo) {
                        recordBattleKo(o.meta, oid, heroId ?? '', 'METEOR', o.rig.root.position, false);
                      }
                    }
                  }
                });
              }
            }
          } else {
            airstrikes.forEach((s) => {
              s.active = false;
              s.ring.visible = false;
              s.meteor.visible = false;
            });
          }

          if (
            battleCfg.waveMode &&
            !battleWaveClearedPending &&
            clockElapsed - battleWaveStartAt > 2.2 &&
            rivalAliveCount + monsterAliveCount + gankAliveCount === 0
          ) {
            battleWaveClearedPending = true;
            cur.onWaveCleared?.(battleCfg.waveNumber ?? 1);
          }

          const heroBagLive = heroId ? battleAgentMap.get(heroId) : undefined;
          const totalKillsLive = computeBattleTotalKills(battleStats);
          const heroHpPctLive = Math.round((heroBagLive?.hp ?? 1) * 100);
          if (heroHpPctLive >= battleGhostHpPct) {
            battleGhostHpPct = heroHpPctLive;
          } else {
            battleGhostHpPct = Math.max(heroHpPctLive, battleGhostHpPct - dt * 28);
          }
          const cleanUsername = sanitizeHeroUsername(battleCfg.heroUsername);
          const heroPosLive = battleHeroEntry?.rig.root.position;
          const heroYawLive = battleHeroEntry?.rig.root.rotation.y ?? 0;
          const compassLive = computeCompassHeading(heroYawLive);
          const radarRangeLive = Math.max(48, Math.min(95, arenaLimit * 1.15));
          const minimapBlipsLive: BattleMinimapBlip[] = [];
          if (heroPosLive) {
            minimapBlipsLive.push({
              id: 'hero',
              kind: 'hero',
              nx: 0,
              ny: 0,
              yawRad: heroYawLive,
            });
            for (const [cid, ce] of combatantEntries) {
              if (cid === heroId || !ce.rig.root.visible) continue;
              const p = projectMinimapBlip(ce.rig.root.position.x, ce.rig.root.position.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
              minimapBlipsLive.push({
                id: cid,
                kind: ce.meta.isBoss
                  ? 'boss'
                  : isMonsterAsset(ce.meta)
                    ? 'monster'
                    : isGankMotorAsset(ce.meta)
                      ? 'gank'
                      : 'rival',
                nx: p.nx,
                ny: p.ny,
                clamped: p.clamped,
              });
            }
            if (activeAirDrop) {
              const p = projectMinimapBlip(activeAirDrop.x, activeAirDrop.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
              minimapBlipsLive.push({ id: 'airdrop', kind: 'airdrop', nx: p.nx, ny: p.ny, clamped: p.clamped });
            }
            airstrikes.forEach((s, idx) => {
              if (!s.active) return;
              const p = projectMinimapBlip(s.x, s.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
              minimapBlipsLive.push({ id: `m_${idx}`, kind: 'meteor', nx: p.nx, ny: p.ny, clamped: p.clamped });
            });
          }

          battleKillFeed = pruneKillFeed(battleKillFeed, clockElapsed, 6.5);
          const streakActiveLabel =
            battleStreak.label && clockElapsed - battleStreak.lastKoAt <= 2.4
              ? battleStreak.label
              : null;

          const lockedDistMLive =
            battleHeroEntry && battleHeroTargetEntry
              ? Math.round(battleHeroEntry.rig.root.position.distanceTo(battleHeroTargetEntry.rig.root.position))
              : null;
          const weaponHudLive = getEnglishWeaponHudInfo(battleHeroWeaponId, {
            cooldownPct: formatWeaponCooldownPct(clockElapsed - battleHeroLastShotAt, battleHeroCooldownSec),
            cooldownSec: battleHeroCooldownSec,
            fireRateMult: battleCfg.fireRateMult || 1,
            lockedDistM: lockedDistMLive,
          });

          const activeEventBadgeLive: BattleEventBadge | null = (() => {
            if (activeAirDrop && heroPosLive) {
              const d = Math.round(Math.hypot(activeAirDrop.x - heroPosLive.x, activeAirDrop.z - heroPosLive.z));
              return {
                kind: 'AIRDROP',
                label: activeAirDrop.landed ? 'DROP READY' : 'AIRDROP',
                distM: d,
                color: '#38bdf8',
              };
            }
            const firstStrike = airstrikes.find((s) => s.active);
            if (firstStrike && heroPosLive) {
              const d = Math.round(Math.hypot(firstStrike.x - heroPosLive.x, firstStrike.z - heroPosLive.z));
              return {
                kind: 'METEOR',
                label: 'METEOR',
                distM: d,
                color: '#ef4444',
              };
            }
            return null;
          })();

          const zoneCodeLive = (battleCfg.activeZoneId ?? 'center')
            .replace('corner_', '')
            .replace('edge_', '')
            .replace('center', 'MID')
            .toUpperCase();
          const radarSweepDegLive = Math.round((clockElapsed * 145) % 360);

          latestBattleOverlayHud = {
            username: cleanUsername || 'PLAYER',
            hpPct: heroHpPctLive,
            ghostHpPct: Math.round(battleGhostHpPct),
            kills: totalKillsLive,
            wave: battleCfg.waveNumber ?? 1,
            mode: battleCfg.battleMode ?? 'ffa',
            enemiesLeft: rivalAliveCount + monsterAliveCount + gankAliveCount,
            compassDeg: compassLive.deg,
            compassLabel: compassLive.cardinal,
            zoneCode: zoneCodeLive,
            radarSweepDeg: radarSweepDegLive,
            weaponHud: weaponHudLive,
            minimapBlips: minimapBlipsLive,
            killFeed: battleKillFeed,
            streakLabel: streakActiveLabel,
            activeEventBadge: activeEventBadgeLive,
          };

          if (clockElapsed - battleHudEmitAt >= 0.14) {
            battleHudEmitAt = clockElapsed;
            cur.onBattleHud?.({
              active: true,
              heroName: battleHeroEntry?.meta.name ?? 'Roblox',
              heroHpPct: heroHpPctLive,
              heroGhostHpPct: Math.round(battleGhostHpPct),
              heroKos: battleStats.heroKos,
              monsterKos: battleStats.monsterKos,
              gankKos: battleStats.gankKos,
              carKos: battleStats.carKos,
              deaths: battleStats.deaths,
              rivalAliveCount,
              monsterAliveCount,
              gankAliveCount,
              activeTargetName: heroTargetName,
              lastEvent: battleStats.lastEvent,
              sniperActive: heroSniperActive,
              sniperDistanceM: lockedDistMLive,
              cameraPreset: battleEffectiveCamPreset,
              zoneLabel: battleCfg.activeZoneLabel,
              battleMode: battleCfg.battleMode ?? 'ffa',
              waveNumber: battleCfg.waveNumber ?? 1,
              autoDirector: Boolean(battleCfg.autoDirector),
              heroUsername: cleanUsername || 'PLAYER',
              totalKills: totalKillsLive,
              showBattleHud: battleCfg.showBattleHud !== false,
              compassDeg: compassLive.deg,
              compassLabel: compassLive.cardinal,
              zoneCode: zoneCodeLive,
              radarSweepDeg: radarSweepDegLive,
              weaponHud: weaponHudLive,
              minimapBlips: minimapBlipsLive,
              killFeed: battleKillFeed,
              streakCount: battleStreak.count,
              streakLabel: streakActiveLabel,
              activeEventBadge: activeEventBadgeLive,
            });
          }
        }

        // Anti-Stuck & Auto-Respawn for live safety
        if (live?.antiStuck) {
          rigMap.forEach((entry, id) => {
            if (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'character') return;
            const ds = dynMap.get(id);
            const speed = ds?.speed ?? 0;
            const isMovingRun = cur.runSettings.active && !cur.runSettings.paused && entry.meta.waypoints.length >= 2;
            const stuckPrev = stuckTimerMap.get(id) ?? 0;
            const stuckNext = isMovingRun && Math.abs(speed) < 0.15 ? stuckPrev + dt : 0;
            stuckTimerMap.set(id, stuckNext);
            if (isObjectStuckOrOutOfBounds(entry.rig.root.position, speed, stuckNext, boundsHalf)) {
              const target = entry.meta.waypoints[0] ?? { x: 0, y: 0, z: 0 };
              const gy = sampleWorldGround(cur.terrain, objs, target.x, target.z);
              entry.rig.root.position.set(target.x, gy, target.z);
              if (ds) {
                ds.position = { x: target.x, y: gy, z: target.z };
                ds.speed = 0;
              }
              runDistMap.set(id, 0);
              stuckTimerMap.set(id, 0);
            }
          });
        }

        // Auto Day-to-Night Loop
        if (live?.autoDayNight) {
          const dn = computeDayNightPhase(clockElapsed, live.dayCycleMin);
          const az = THREE.MathUtils.degToRad(dn.sunAzimuth);
          const el = THREE.MathUtils.degToRad(dn.sunElevation);
          const r = 75;
          sun.position.set(Math.cos(el) * Math.sin(az) * r, Math.sin(el) * r, Math.cos(el) * Math.cos(az) * r);
          sun.intensity = dn.sunIntensity;
          scene.background = new THREE.Color(dn.skyMixHex);
          scene.fog = new THREE.Fog(dn.skyMixHex, Math.max(40, cur.visual.fogDistance * 0.42), cur.visual.fogDistance);
          hemi.intensity = 0.48 + (1 - dn.nightFactor) * 0.42;
          const lampGlow = dn.nightFactor > 0.35 ? 2.5 : 0.2;
          rigMap.forEach(({ rig }) => {
            rig.lampBulbMeshes.forEach((b) => {
              (b.material as THREE.MeshStandardMaterial).emissiveIntensity = lampGlow;
            });
            if (dn.nightFactor > 0.45) {
              rig.headlightMeshes.forEach((h) => {
                (h.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.4;
              });
            }
          });
        }

        // Play mode player control
        const activeEntry = activeControlId ? rigMap.get(activeControlId) : undefined;
        let canEnterName: string | null = null;
        let canHitch = false;
        let isHitched = false;
        let activeBasePitch = 0;
        let activeBaseRoll = 0;

        if (!spellingActiveNow && !battleActiveNow && cur.mode === 'play' && activeEntry) {
          const isAircraft = activeEntry.meta.interaction === 'aircraft';
          const isCharacter = activeEntry.meta.interaction === 'character';
          const isVehicle = activeEntry.meta.interaction === 'vehicle';

          const ds = dynMap.get(activeEntry.meta.id) ?? {
            position: { ...activeEntry.rig.root.position },
            rotationY: activeEntry.rig.root.rotation.y,
            speed: 0,
            steerAngle: 0,
            wheelSpin: 0,
            pitch: 0,
            roll: 0,
            verticalVel: 0,
          };

          const kThrottle =
            (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
            (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
          const kSteer =
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) -
            (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
          const kBrake = keys.has('Space') && !isAircraft;
          const kAscend =
            (keys.has('Space') || keys.has('PageUp') ? 1 : 0) -
            (keys.has('ShiftLeft') ||
            keys.has('ShiftRight') ||
            keys.has('ControlLeft') ||
            keys.has('ControlRight') ||
            keys.has('KeyC') ||
            keys.has('KeyQ') ||
            keys.has('KeyZ') ||
            keys.has('PageDown')
              ? 1
              : 0);

          const input = {
            throttle: Math.max(-1, Math.min(1, kThrottle + cur.touchInput.throttle)),
            steer: Math.max(-1, Math.min(1, kSteer + cur.touchInput.steer)),
            brake: kBrake || cur.touchInput.brake,
            ascend: Math.max(-1, Math.min(1, kAscend + cur.touchInput.ascend)),
          };

          const isRunControllingActive =
            cur.runSettings.active && !cur.runSettings.paused && activeEntry.meta.waypoints.length >= 2 && Math.abs(input.throttle) < 0.05;

          if (!isRunControllingActive) {
            let nextState: VehicleDynState;
            const groundY = sampleWorldGround(cur.terrain, objs, ds.position.x, ds.position.z);

            if (isAircraft) {
              nextState = stepAircraftKinematics(
                ds,
                input,
                activeEntry.meta.maxSpeed,
                groundY,
                cur.hoverActive,
                dt,
                boundsHalf,
              );
            } else if (isCharacter) {
              const charSpeed = input.throttle * activeEntry.meta.maxSpeed;
              const nextRot = ds.rotationY + input.steer * 2.8 * dt;
              const nx = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, ds.position.x - Math.sin(nextRot) * charSpeed * dt));
              const nz = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, ds.position.z - Math.cos(nextRot) * charSpeed * dt));
              const ny = sampleWorldGround(cur.terrain, objs, nx, nz);
              nextState = {
                ...ds,
                position: { x: nx, y: ny, z: nz },
                rotationY: nextRot,
                speed: charSpeed,
              };
              if (activeEntry.meta.assetId === 'roblox_avatar') {
                animateRobloxWalkPose(
                  activeEntry.rig,
                  activeEntry.meta.id,
                  Math.abs(charSpeed),
                  false,
                );
              } else {
                activeEntry.rig.limbs.forEach((l, i) => {
                  const amp = Math.abs(charSpeed) > 0.2 ? 0.55 : 0.05;
                  l.rotation.x = Math.sin(clockElapsed * 8 + i * Math.PI) * amp;
                });
              }
            } else {
              nextState = stepVehicleKinematics(ds, input, activeEntry.meta.maxSpeed, dt, boundsHalf);
              const nyRaw = sampleWorldGround(cur.terrain, objs, nextState.position.x, nextState.position.z);
              const isBoatOnWater =
                activeEntry.meta.assetId === 'kapal_laut' &&
                waterMesh.visible &&
                nyRaw < activeBiomeWaterBaseY;
              nextState.position.y = isBoatOnWater
                ? activeBiomeWaterBaseY - 0.12 + Math.sin(clockElapsed * 2.4) * 0.15
                : nyRaw;
              if (activeEntry.meta.assetId === 'kapal_laut' && Math.abs(nextState.speed) > 0.8 && clockElapsed - boatWakeTickAt > 0.09) {
                boatWakeTickAt = clockElapsed;
                const sternX = nextState.position.x + Math.sin(nextState.rotationY) * 3.85;
                const sternZ = nextState.position.z + Math.cos(nextState.rotationY) * 3.85;
                realisticVfx.emitMist(new THREE.Vector3(sternX, nextState.position.y + 0.22, sternZ), '#e0f2fe', 3, 1.35);
              }
            }

            dynMap.set(activeEntry.meta.id, nextState);
            activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
            activeEntry.rig.root.rotation.y = nextState.rotationY;

            // Body suspension pitch/roll + terrain slope (or gentle wave bob for boat)
            if (isAircraft) {
              activeBasePitch = nextState.pitch;
              activeBaseRoll = nextState.roll;
              activeEntry.rig.bodyGroup.rotation.set(activeBasePitch, 0, activeBaseRoll);
            } else if (activeEntry.meta.assetId === 'kapal_laut') {
              activeBasePitch = nextState.pitch * 0.6 + Math.sin(clockElapsed * 2.1) * 0.032;
              activeBaseRoll = nextState.roll * 0.55 + Math.sin(clockElapsed * 1.65) * 0.045;
              activeEntry.rig.bodyGroup.rotation.set(activeBasePitch, 0, activeBaseRoll);
            } else if (isVehicle) {
              const norm = sampleTerrainNormal(cur.terrain, nextState.position.x, nextState.position.z);
              const slopeX = norm.z * 0.25;
              activeBasePitch = nextState.pitch + slopeX;
              activeBaseRoll = nextState.roll;
              activeEntry.rig.bodyGroup.rotation.set(activeBasePitch, 0, activeBaseRoll);
            }

            activeEntry.rig.wheels.forEach((w) => {
              w.rotation.x = -nextState.wheelSpin;
            });
            activeEntry.rig.frontSteerPivots.forEach((p) => {
              p.rotation.y = nextState.steerAngle;
            });
            activeEntry.shadowDisc.position.set(
              nextState.position.x,
              sampleTerrainHeight(cur.terrain, nextState.position.x, nextState.position.z) + 0.05,
              nextState.position.z,
            );

            // Lights, brake lights, reverse lamps, turn signals & auto hazard on damage
            const headIntensity =
              cur.lightMode === 'high' ? 2.8 : cur.lightMode === 'low' ? 1.8 : cur.lightMode === 'parking' ? 0.85 : 0.1;
            activeEntry.rig.headlightMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = headIntensity;
            });
            const autoL = computeAutoVehicleLights({
              speed: nextState.speed,
              throttle: input.throttle,
              brake: input.brake,
              damage: damageMap.get(activeEntry.meta.id) ?? 0,
              clockSec: clockElapsed,
              manualSignal: cur.turnSignal,
            });
            activeEntry.rig.taillightMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.brakeIntensity;
            });
            activeEntry.rig.reverseLightMeshes?.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.reverseIntensity;
            });
            activeEntry.rig.leftSignalMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardLeftOn ? 2.4 : 0;
            });
            activeEntry.rig.rightSignalMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardRightOn ? 2.4 : 0;
            });

            // Tire spray / dust / water splash / snow & skidmarks for player vehicle
            if (isVehicle) {
              const tfx = computeTireSurfaceEffect(
                cur.terrain.presetId,
                Math.abs(nextState.speed),
                input.brake || Math.abs(input.steer) > 0.55,
              );
              if (tfx.kind !== 'none' && clockElapsed - tireBurstTickAt > 0.085) {
                tireBurstTickAt = clockElapsed;
                const rearX = nextState.position.x + Math.sin(nextState.rotationY) * 1.9;
                const rearZ = nextState.position.z + Math.cos(nextState.rotationY) * 1.9;
                const sprayPos = new THREE.Vector3(rearX, nextState.position.y + 0.28, rearZ);
                if (tfx.kind === 'splash' || tfx.kind === 'snow') {
                  realisticVfx.emitMist(sprayPos, tfx.color, 3, tfx.kind === 'snow' ? 1.1 : 1.0);
                } else {
                  realisticVfx.emitSmoke(sprayPos, tfx.color, 2, 0.72, 0.36);
                }
              }
              if (tfx.leaveSkid && clockElapsed - skidTickAt > 0.09) {
                skidTickAt = clockElapsed;
                const gy = sampleWorldGround(cur.terrain, objs, nextState.position.x, nextState.position.z);
                for (const side of [-0.85, 0.85]) {
                  const sk = skidPool[skidIdx++ % skidPool.length];
                  const sx =
                    nextState.position.x + Math.sin(nextState.rotationY) * 1.45 + Math.cos(nextState.rotationY) * side;
                  const sz =
                    nextState.position.z + Math.cos(nextState.rotationY) * 1.45 - Math.sin(nextState.rotationY) * side;
                  sk.mesh.position.set(sx, gy + 0.05, sz);
                  sk.mesh.rotation.set(-Math.PI / 2, nextState.rotationY, 0);
                  sk.mat.opacity = 0.42;
                  sk.mesh.visible = true;
                  sk.life = 10;
                }
              }
            }

            // Audio sync candidate for manual driving (unified arbiter applies engine audio after all modes update)
            manualEngineCandidate = {
              soundClass: activeEntry.meta.soundClass ?? 'sedan',
              speedAbs: Math.abs(nextState.speed),
              maxSpeed: activeEntry.meta.maxSpeed,
              isCharacter,
            };
            cur.audioEngine.tickTurnSignal(cur.turnSignal !== 'none', clockElapsed);
            if (cur.hornPressed) cur.audioEngine.setHorn(true);

            // Record multi-layer frame (~15Hz)
            if (isRecordingLayer && clockElapsed - lastSampleRecord >= 0.066) {
              lastSampleRecord = clockElapsed;
              layerFrames.push({
                t: Number((clockElapsed - layerStartElapsed).toFixed(3)),
                x: nextState.position.x,
                y: nextState.position.y,
                z: nextState.position.z,
                rotY: nextState.rotationY,
                pitch: nextState.pitch,
                roll: nextState.roll,
                speed: nextState.speed,
              });
            }

            // Collisions with destructibles, balls, trees (topple & regrow!), buildings/props (smash & fly!), and other vehicles
            const isRoblox = activeEntry.meta.assetId === 'roblox_avatar';
            const pRadius = Math.max(activeEntry.meta.halfExtents.x, activeEntry.meta.halfExtents.z) * 0.72 * activeEntry.meta.scale;
            const punchReach = isRoblox ? pRadius + 1.55 : pRadius;
            const triggerRobloxPunch = (targetPos: THREE.Vector3, oid: string) => {
              const cdKey = `${activeEntry.meta.id}:${oid}`;
              const lastPunch = robloxPunchCooldownMap.get(cdKey) ?? -99;
              if (clockElapsed - lastPunch < 0.36) return false;
              robloxPunchCooldownMap.set(cdKey, clockElapsed);
              robloxPunchUntilMap.set(activeEntry.meta.id, clockElapsed + 0.32);
              spawnBurst(new THREE.Vector3(targetPos.x, targetPos.y + 1.35, targetPos.z), '#fef08a', 10);
              cur.audioEngine.playCrash(0.28);
              return true;
            };
            rigMap.forEach((other, oid) => {
              if (oid === activeEntry.meta.id || brokenSet.has(oid) || smashFlyMap.has(oid) || !other.rig.root.visible) return;
              if (other.meta.assetId === 'ring_gate') {
                const cdKey = `${activeEntry.meta.id}:${oid}`;
                const lastPass = gateCooldownMap.get(cdKey) ?? -99;
                if (clockElapsed - lastPass > 4.0) {
                  const dist = activeEntry.rig.root.position.distanceTo(other.rig.root.position);
                  if (dist < 4.5 * other.meta.scale) {
                    gateCooldownMap.set(cdKey, clockElapsed);
                    gateCount += 1;
                    triggerPartyEffects(other.rig.root.position, true);
                    cur.audioEngine.playGateDing();
                  }
                }
              } else if (other.meta.assetId === 'color_tunnel') {
                handleColorTunnelPass(activeEntry, other);
              } else if (other.meta.assetId === 'color_garage') {
                handleColorGaragePass(activeEntry, other);
              } else if (handlePlaygroundInteraction(activeEntry, other, nextState.speed)) {
                return;
              } else if (isTreeAsset(other.meta.assetId)) {
                if (treeToppleMap.has(oid)) return;
                const hit = computeCirclePush(
                  nextState.position,
                  punchReach,
                  other.rig.root.position,
                  1.05 * other.meta.scale,
                );
                if (hit.colliding && (isRoblox || Math.abs(nextState.speed) > 1.2)) {
                  const impactSpd = isRoblox ? 18 : Math.abs(nextState.speed);
                  if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                  triggerTreeTopple(oid, hit.nx, hit.nz, impactSpd);
                  if (shouldTriggerCameraShake([activeEntry.meta.id], primaryVehicleId)) {
                    cameraShake = Math.min(0.65, (impactSpd / 20) * (isRoblox ? 0.25 : 0.5));
                  }
                  if (!isRoblox) {
                    nextState.speed *= 0.72;
                    if (isVehicle) {
                      applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.16, (impactSpd / 38) * 0.16));
                    }
                  }
                }
              } else if (other.meta.interaction === 'destructible') {
                const hit = computeCirclePush(
                  nextState.position,
                  punchReach,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
                );
                if (hit.colliding && (isRoblox || Math.abs(nextState.speed) > 1.2)) {
                  if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                  triggerSmashLaunch(
                    oid,
                    hit.nx,
                    hit.nz,
                    isRoblox ? 18 : Math.abs(nextState.speed),
                    false,
                    shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId),
                  );
                }
              } else if (other.meta.interaction === 'dynamic') {
                const hit = computeCirclePush(
                  nextState.position,
                  punchReach,
                  other.rig.root.position,
                  other.meta.halfExtents.x * other.meta.scale,
                );
                if (hit.colliding) {
                  if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                  const impulse = Math.max(8.5, (isRoblox ? 14 : Math.abs(nextState.speed)) * 1.9);
                  const prev = ballVelMap.get(oid);
                  ballVelMap.set(oid, {
                    vx: hit.nx * impulse,
                    vy: Math.max(prev?.vy ?? 0, 6.8 + Math.min(6, Math.abs(nextState.speed) * 0.32)),
                    vz: hit.nz * impulse,
                    yOff: prev?.yOff ?? 0,
                  });
                  other.rig.root.position.x += hit.nx * hit.overlap;
                  other.rig.root.position.z += hit.nz * hit.overlap;
                  spawnBurst(other.rig.root.position, other.meta.color, 8);
                  if (shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId)) {
                    const lastVoice = ballVoiceCooldownMap.get(oid) ?? -99;
                    if (clockElapsed - lastVoice > 1.1) {
                      ballVoiceCooldownMap.set(oid, clockElapsed);
                      cur.audioEngine.playShapeVoice('sphere');
                      cur.onShapeHit?.('Sphere', other.meta.color);
                    } else {
                      cur.audioEngine.playBoing();
                    }
                  }
                }
              } else if (other.meta.interaction === 'character' || other.meta.interaction === 'animal') {
                const kbPrev = knockbackMap.get(oid);
                if (kbPrev && clockElapsed < kbPrev.cooldownUntil) return;
                const hit = computeCirclePush(
                  nextState.position,
                  punchReach,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
                );
                if (hit.colliding && (isRoblox || Math.abs(nextState.speed) > 1.0)) {
                  if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                  const kick = Math.max(10, (isRoblox ? 13 : Math.abs(nextState.speed)) * 1.55);
                  knockbackMap.set(oid, {
                    vx: hit.nx * kick,
                    vy: 10.6,
                    vz: hit.nz * kick,
                    yOff: 0,
                    spinX: (Math.random() > 0.5 ? 1 : -1) * 8.4,
                    spinZ: (Math.random() - 0.5) * 6.8,
                    recoverAt: clockElapsed + 2.4,
                    cooldownUntil: clockElapsed + 3.2,
                  });
                  spawnBurst(other.rig.root.position, '#fef08a', 12);
                  if (shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId)) {
                    if (other.meta.interaction === 'animal') {
                      const aniInfo = getAnimalEduInfo(other.meta.assetId);
                      if (aniInfo) {
                        cur.audioEngine.playAnimalVoice(other.meta.assetId, cur.spelling?.voiceLang ?? 'en');
                        cur.onAnimalHit?.(other.meta.assetId);
                      } else {
                        cur.audioEngine.playCartoonScream('animal');
                      }
                      if (cur.quizTargetId && oid === cur.quizTargetId) {
                        cur.audioEngine.playQuizSuccessFanfare();
                        triggerPartyEffects(other.rig.root.position, true);
                        cur.onQuizHit?.(oid);
                      }
                    } else {
                      cur.audioEngine.playCartoonScream('human');
                    }
                  }
                }
              } else if (
                !isAircraft &&
                (isSolidObstacle(other.meta) || (other.meta.interaction === 'vehicle' && other.meta.id !== activeEntry.meta.id))
              ) {
                const obsRad =
                  other.meta.assetId === 'street_lamp'
                    ? 0.65 * other.meta.scale
                    : Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * 0.78 * other.meta.scale;
                const hit = computeCirclePush(nextState.position, punchReach, other.rig.root.position, obsRad);
                if (hit.colliding) {
                  const impactSpd = isRoblox ? 16 : Math.abs(nextState.speed);
                  if (other.meta.interaction === 'vehicle') {
                    if (isRoblox) {
                      // Roblox punches vehicles away without bouncing or taking damage!
                      if (triggerRobloxPunch(other.rig.root.position, oid)) {
                        const otherDyn = dynMap.get(oid);
                        if (otherDyn) {
                          otherDyn.position.x += hit.nx * 1.4;
                          otherDyn.position.z += hit.nz * 1.4;
                          otherDyn.speed = Math.max(otherDyn.speed, 9);
                          other.rig.root.position.set(otherDyn.position.x, otherDyn.position.y, otherDyn.position.z);
                        } else {
                          other.rig.root.position.x += hit.nx * 1.4;
                          other.rig.root.position.z += hit.nz * 1.4;
                        }
                        realisticVfx.emitSparks(other.rig.root.position, 14, 1.1);
                        applyVehicleFireDamage(oid, 0.22);
                      }
                      return;
                    }
                    // Push both vehicles apart, bounce, spark & dent both!
                    nextState.position.x -= hit.nx * (hit.overlap + 0.08);
                    nextState.position.z -= hit.nz * (hit.overlap + 0.08);
                    const otherDyn = dynMap.get(oid);
                    if (otherDyn) {
                      otherDyn.position.x += hit.nx * (hit.overlap + 0.35);
                      otherDyn.position.z += hit.nz * (hit.overlap + 0.35);
                      otherDyn.speed = Math.max(otherDyn.speed, impactSpd * 0.55);
                      other.rig.root.position.set(otherDyn.position.x, otherDyn.position.y, otherDyn.position.z);
                    } else {
                      other.rig.root.position.x += hit.nx * (hit.overlap + 0.8);
                      other.rig.root.position.z += hit.nz * (hit.overlap + 0.8);
                    }
                    if (impactSpd > 1.8 && clockElapsed - lastSolidBounceAt > 0.14) {
                      lastSolidBounceAt = clockElapsed;
                      nextState.speed = computeBounceSpeed(nextState.speed, 0.42);
                      if (shouldTriggerCameraShake([activeEntry.meta.id, oid], primaryVehicleId)) {
                        cameraShake = Math.min(0.85, (impactSpd / 20) * 0.7);
                      }
                      realisticVfx.emitSparks(other.rig.root.position, 18, 1.3);
                      realisticVfx.emitSmoke(other.rig.root.position, '#475569', 2, 0.9, 0.48);
                      cur.audioEngine.playCrash(Math.min(1, impactSpd / 18));
                      if (isVehicle) {
                        applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.32, (impactSpd / 32) * 0.28));
                        applyVehicleFireDamage(oid, 0.26);
                      }
                    }
                    dynMap.set(activeEntry.meta.id, nextState);
                    activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                  } else if (isRoblox || impactSpd > 2.0) {
                    // Anything solid (house, barn, rock, barrier, street lamp) SHATTERS & FLIES away!
                    const isHeavy = other.meta.assetId === 'house' || other.meta.assetId === 'barn' || other.meta.assetId === 'rock_cluster';
                    if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                    triggerSmashLaunch(
                      oid,
                      hit.nx,
                      hit.nz,
                      impactSpd,
                      isHeavy,
                      shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId),
                    );
                    if (shouldTriggerCameraShake([activeEntry.meta.id], primaryVehicleId)) {
                      cameraShake = Math.min(0.95, (impactSpd / 18) * (isHeavy ? 0.85 : 0.45) * (isRoblox ? 0.35 : 1));
                    }
                    if (!isRoblox && isHeavy) {
                      nextState.speed *= 0.45;
                      if (isVehicle) {
                        applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.32, (impactSpd / 32) * 0.28));
                      }
                    }
                  } else {
                    nextState.position.x -= hit.nx * (hit.overlap + 0.06);
                    nextState.position.z -= hit.nz * (hit.overlap + 0.06);
                    nextState.speed *= 0.25;
                    dynMap.set(activeEntry.meta.id, nextState);
                    activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                  }
                }
              }
            });
          }

          // Update hitched trailers
          rigMap.forEach((tEntry, tid) => {
            if (tEntry.meta.interaction !== 'trailer' || !tEntry.meta.hitchedToId) return;
            const parent = rigMap.get(tEntry.meta.hitchedToId);
            if (!parent) return;
            if (parent.meta.id === activeEntry.meta.id) isHitched = true;
            const gy = sampleTerrainHeight(cur.terrain, tEntry.rig.root.position.x, tEntry.rig.root.position.z);
            const nextT = stepTrailerHitch(
              parent.rig.root.position,
              parent.rig.root.rotation.y,
              parent.meta.halfExtents.z * parent.meta.scale,
              tEntry.rig.root.position,
              tEntry.rig.root.rotation.y,
              tEntry.meta.halfExtents.z * tEntry.meta.scale,
              gy,
            );
            tEntry.rig.root.position.set(nextT.position.x, gy, nextT.position.z);
            tEntry.rig.root.rotation.y = nextT.rotationY;
            tEntry.shadowDisc.position.set(nextT.position.x, gy + 0.04, nextT.position.z);
            const dsP = dynMap.get(parent.meta.id);
            if (dsP) {
              tEntry.rig.wheels.forEach((w) => { w.rotation.x = -dsP.wheelSpin; });
            }
            const dsT = dynMap.get(tid);
            if (dsT) {
              dsT.position = { ...nextT.position };
              dsT.rotationY = nextT.rotationY;
            }
          });

          // Context prompts (enter vehicle / hitch trailer)
          if (isCharacter) {
            rigMap.forEach((c) => {
              if (!canEnterName && (c.meta.interaction === 'vehicle' || c.meta.interaction === 'aircraft')) {
                if (c.rig.root.position.distanceTo(activeEntry.rig.root.position) < 7.5) {
                  canEnterName = c.meta.name;
                }
              }
            });
          } else if (isVehicle) {
            rigMap.forEach((c) => {
              if (c.meta.interaction === 'trailer' && !c.meta.hitchedToId) {
                if (c.rig.root.position.distanceTo(activeEntry.rig.root.position) < 9.0) {
                  canHitch = true;
                }
              }
            });
          }
        }

        // Auto-Camera Director (Live Mode: 5 smooth cinematic angles + precision 9:16 YT Short framing!)
        if (spellingActiveNow && spellingFocusEntry) {
          controls.enabled = false;
          const isShortFrame =
            cur.recordAspect === '9:16' ||
            (mediaRecorder && mediaRecorder.state === 'recording' && recordAspect === '9:16');
          const fp = spellingFocusEntry.rig.root.position;
          const fry = spellingFocusEntry.rig.root.rotation.y;
          _fwd.set(-Math.sin(fry), 0, -Math.cos(fry));
          _right.set(Math.cos(fry), 0, -Math.sin(fry));
          const posSmooth = 1 - Math.exp(-3.8 * dt);
          const lookSmooth = 1 - Math.exp(-6.0 * dt);
          if (isShortFrame) {
            // Precision dead-center 9:16 vertical Shorts framing: zero horizontal drift, generous sky room for fireworks & top overlays!
            if (spellingZoomFactor > 0.01) {
              const zoomDist = THREE.MathUtils.lerp(17.5, 11.8, spellingZoomFactor);
              const zoomH = THREE.MathUtils.lerp(5.8, 3.8, spellingZoomFactor);
              const sway = Math.sin(clockElapsed * 0.55) * 2.2 * spellingZoomFactor;
              _camDesired.set(
                fp.x - _fwd.x * zoomDist + _right.x * sway,
                fp.y + zoomH,
                fp.z - _fwd.z * zoomDist + _right.z * sway,
              );
              _lookTarget.set(fp.x + _fwd.x * 2.5, fp.y + 3.0, fp.z + _fwd.z * 2.5);
            } else {
              _camDesired.set(
                fp.x - _fwd.x * 17.5,
                fp.y + 5.8,
                fp.z - _fwd.z * 17.5,
              );
              _lookTarget.set(fp.x + _fwd.x * 10.0, fp.y + 2.8, fp.z + _fwd.z * 10.0);
            }
          } else if (spellingZoomFactor > 0.01) {
            // Smooth cinematic zoom close-up around vehicle during full-word reading ("ARKA!")
            const zoomDist = THREE.MathUtils.lerp(14.0, 7.6, spellingZoomFactor);
            const zoomH = THREE.MathUtils.lerp(5.2, 2.8, spellingZoomFactor);
            const orbit = clockElapsed * 0.45;
            _camDesired.set(
              fp.x + _fwd.x * Math.cos(orbit) * zoomDist * 0.65 + _right.x * zoomDist,
              fp.y + zoomH,
              fp.z + _fwd.z * Math.cos(orbit) * zoomDist * 0.65 + _right.z * zoomDist,
            );
            _lookTarget.set(fp.x, fp.y + 2.0, fp.z);
          } else {
            // #15 Cinematic camera shot cycle per word (follow / side_sweep / low_hero / high_arc)
            const shot = pickSpellingCameraShot(spellingWordIdx);
            if (shot === 'side_sweep') {
              const drift = Math.sin(clockElapsed * 0.45) * 4.5;
              _camDesired.set(
                fp.x + _right.x * 13.5 + _fwd.x * drift,
                fp.y + 4.4,
                fp.z + _right.z * 13.5 + _fwd.z * drift,
              );
              _lookTarget.set(fp.x + _fwd.x * 5.0, fp.y + 1.8, fp.z + _fwd.z * 5.0);
            } else if (shot === 'low_hero') {
              _camDesired.set(
                fp.x - _fwd.x * 9.5 + _right.x * 2.2,
                fp.y + 2.4,
                fp.z - _fwd.z * 9.5 + _right.z * 2.2,
              );
              _lookTarget.set(fp.x + _fwd.x * 14, fp.y + 2.1, fp.z + _fwd.z * 14);
            } else if (shot === 'high_arc') {
              _camDesired.set(
                fp.x - _fwd.x * 17.5 + _right.x * 4.5,
                fp.y + 12.5,
                fp.z - _fwd.z * 17.5 + _right.z * 4.5,
              );
              _lookTarget.set(fp.x + _fwd.x * 8.0, fp.y + 1.5, fp.z + _fwd.z * 8.0);
            } else {
              // follow (centered on vehicle!)
              _camDesired.set(
                fp.x - _fwd.x * 14.5,
                fp.y + 5.2,
                fp.z - _fwd.z * 14.5,
              );
              _lookTarget.set(fp.x + _fwd.x * 12, fp.y + 2.2, fp.z + _fwd.z * 12);
            }
          }
          const gFloor = sampleWorldGround(cur.terrain, objs, _camDesired.x, _camDesired.z) + 1.8;
          if (_camDesired.y < gFloor) _camDesired.y = gFloor;
          camera.position.lerp(_camDesired, posSmooth);
          if (!spellingCamInit) {
            spellingCamLook.copy(_lookTarget);
            spellingCamInit = true;
          } else {
            spellingCamLook.lerp(_lookTarget, lookSmooth);
          }
          camera.lookAt(spellingCamLook);
        } else if (battleActiveNow && battleHeroEntry && cur.cameraMode !== 'orbit') {
          controls.enabled = false;
          const isShortFrame =
            cur.recordAspect === '9:16' ||
            (mediaRecorder && mediaRecorder.state === 'recording' && recordAspect === '9:16');
          const fp = battleHeroEntry.rig.root.position;
          const fry = battleHeroEntry.rig.root.rotation.y;
          _fwd.set(-Math.sin(fry), 0, -Math.cos(fry));
          _right.set(Math.cos(fry), 0, -Math.sin(fry));
          const camPreset = battleEffectiveCamPreset;
          const isCloseupDirector = battleActiveDirectorAngle === 'closeup';
          const mapSz = Math.max(180, cur.terrain.size);
          let targetFov = 52;
          const posSmooth = 1 - Math.exp((isShortFrame ? -8.5 : camPreset === 'sniper' ? -12.0 : -4.2) * dt);
          const lookSmooth = 1 - Math.exp((isShortFrame ? -12.0 : camPreset === 'sniper' ? -14.0 : -6.2) * dt);
          let sniperTargetSwitched = false;
          const heroSniperSightOn = Boolean(
            battleCfg?.sniperMode ||
              battleEffectiveCamPreset === 'sniper' ||
              getWeaponForObject(battleHeroEntry.meta).weaponId === 'sniper_rail',
          );

          if (camPreset === 'sniper') {
            // Hide hero mesh temporarily so head/bazooka NEVER blocks the sniper crosshair
            if (battleHeroHiddenForSniperId !== battleHeroEntry.meta.id) {
              restoreSniperHiddenHero();
              battleHeroHiddenForSniperId = battleHeroEntry.meta.id;
            }
            battleHeroEntry.rig.root.visible = false;
            const heroShadowDisc = rigMap.get(battleHeroEntry.meta.id)?.shadowDisc;
            if (heroShadowDisc) heroShadowDisc.visible = false;

            const curLockedId = battleHeroTargetEntry?.meta.id ?? null;
            if (curLockedId !== battlePrevSniperTargetId) {
              sniperTargetSwitched = true;
              battlePrevSniperTargetId = curLockedId;
            }
            battleLockedTargetId = curLockedId;

            let aimDirX = _fwd.x;
            let aimDirZ = _fwd.z;
            let lookPtX = fp.x + aimDirX * 65;
            let lookPtY = fp.y + 2.15;
            let lookPtZ = fp.z + aimDirZ * 65;
            if (battleHeroTargetEntry) {
              const aimPt = computeSniperAimPoint(
                battleHeroTargetEntry.rig.root.position,
                isMonsterAsset(battleHeroTargetEntry.meta),
              );
              const dx = aimPt.x - fp.x;
              const dz = aimPt.z - fp.z;
              const d = Math.hypot(dx, dz) || 1;
              aimDirX = dx / d;
              aimDirZ = dz / d;
              lookPtX = aimPt.x;
              lookPtY = aimPt.y;
              lookPtZ = aimPt.z;
              // Snap hero facing straight onto the exact sniper aim point
              battleHeroEntry.rig.root.rotation.y = Math.atan2(-dx, -dz);
            }
            _camDesired.set(
              fp.x - aimDirX * 0.45,
              fp.y + 2.95,
              fp.z - aimDirZ * 0.45,
            );
            _lookTarget.set(lookPtX, lookPtY, lookPtZ);
            targetFov = isShortFrame ? 26 : 30;
          } else {
            restoreSniperHiddenHero();
            battleLockedTargetId = null;
            battlePrevSniperTargetId = null;
            if (isCloseupDirector) {
              // Dramatic KO Kill-Cam mini zoom keeping hero dead-center in 9:16 & 16:9
              _camDesired.set(
                fp.x - _fwd.x * 10.5 + _right.x * 2.4,
                fp.y + 4.4,
                fp.z - _fwd.z * 10.5 + _right.z * 2.4,
              );
              _lookTarget.set(fp.x, fp.y + 2.0, fp.z);
              targetFov = isShortFrame ? 42 : 44;
            } else if (isShortFrame) {
              // Exact 9:16 vertical Shorts lock: hero NEVER drifts out of center frame even at map corners!
              const solved = computeShortsFocusCamera(
                { x: fp.x, y: fp.y, z: fp.z },
                fry,
                camPreset,
                mapSz,
                battleZoneCamAngle,
              );
              _camDesired.set(solved.camPos.x, solved.camPos.y, solved.camPos.z);
              _lookTarget.set(solved.lookAt.x, solved.lookAt.y, solved.lookAt.z);
              targetFov = solved.fov;
            } else if (camPreset === 'top') {
              const topH = Math.max(168, mapSz * 0.78);
              _camDesired.set(0, topH, Math.max(18, mapSz * 0.08));
              _lookTarget.set(0, 0, 0);
              targetFov = 56;
            } else if (camPreset === 'follow') {
              _camDesired.set(
                fp.x - _fwd.x * 16.5 + _right.x * 3.8,
                fp.y + 6.8,
                fp.z - _fwd.z * 16.5 + _right.z * 3.8,
              );
              _lookTarget.set(fp.x + _fwd.x * 5.0, fp.y + 2.2, fp.z + _fwd.z * 5.0);
              targetFov = 52;
            } else {
              // Default 16:9 'wide': dynamic mid-range drone view centered on the hero
              const wideH = Math.max(24, mapSz * 0.12);
              const wideDist = Math.max(36, mapSz * 0.17);
              _camDesired.set(
                fp.x + Math.sin(battleZoneCamAngle) * wideDist,
                Math.max(wideH, fp.y + wideH * 0.8),
                fp.z + Math.cos(battleZoneCamAngle) * wideDist,
              );
              _lookTarget.set(fp.x, fp.y + 1.8, fp.z);
              targetFov = 56;
            }
          }

          if (camPreset !== 'top') {
            const gFloor = sampleWorldGround(cur.terrain, objs, _camDesired.x, _camDesired.z) + 2.2;
            if (_camDesired.y < gFloor) _camDesired.y = gFloor;
          }
          const camPresetChanged = !battleCamInit || battleLastCamPreset !== camPreset;
          if (camPresetChanged) {
            camera.position.copy(_camDesired);
            battleCamLook.copy(_lookTarget);
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
            battleCamInit = true;
            battleLastCamPreset = camPreset;
          } else {
            if (Math.abs(camera.fov - targetFov) > 0.08) {
              camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6.5);
              camera.updateProjectionMatrix();
            }
            if (camPreset === 'sniper' && battleHeroTargetEntry) {
              camera.position.copy(_camDesired);
              if (sniperTargetSwitched) {
                battleCamLook.lerp(_lookTarget, Math.min(1, dt * 16));
              } else {
                // Zero lerp lag while locked on same target so it stays mathematically dead-center behind the red dot
                battleCamLook.copy(_lookTarget);
              }
            } else {
              camera.position.lerp(_camDesired, posSmooth);
              battleCamLook.lerp(_lookTarget, lookSmooth);
            }
          }
          if (scene.fog instanceof THREE.Fog && (camPreset === 'top' || camPreset === 'wide')) {
            scene.fog.near = Math.max(scene.fog.near, mapSz * 0.9);
            scene.fog.far = Math.max(scene.fog.far, mapSz * 2.2);
          }
          camera.lookAt(battleCamLook);

          // Razor-thin single targeting laser sight (replaces blinding halo beam spam!)
          if (heroSniperSightOn && battleHeroTargetEntry) {
            const aimPt = computeSniperAimPoint(
              battleHeroTargetEntry.rig.root.position,
              isMonsterAsset(battleHeroTargetEntry.meta),
            );
            const posAttr = sniperSightGeo.getAttribute('position') as THREE.BufferAttribute;
            if (camPreset === 'sniper') {
              const dir = new THREE.Vector3(aimPt.x - camera.position.x, aimPt.y - camera.position.y, aimPt.z - camera.position.z).normalize();
              posAttr.setXYZ(
                0,
                camera.position.x + dir.x * 2.2,
                camera.position.y + dir.y * 2.2 - 0.08,
                camera.position.z + dir.z * 2.2,
              );
            } else {
              const hYaw = battleHeroEntry.rig.root.rotation.y;
              posAttr.setXYZ(
                0,
                fp.x + Math.cos(hYaw) * 0.72 - Math.sin(hYaw) * 1.8,
                fp.y + 2.1,
                fp.z - Math.sin(hYaw) * 0.72 - Math.cos(hYaw) * 1.8,
              );
            }
            posAttr.setXYZ(1, aimPt.x, aimPt.y, aimPt.z);
            posAttr.needsUpdate = true;
            sniperSightLine.visible = true;
          } else {
            sniperSightLine.visible = false;
          }
        } else if (live?.active && live.autoCamera) {
          controls.enabled = false;
          const movers = Array.from(rigMap.values()).filter(
            (e) =>
              e.rig.root.visible &&
              (e.meta.waypoints.length >= 2 ||
                e.meta.interaction === 'vehicle' ||
                e.meta.interaction === 'aircraft' ||
                e.meta.interaction === 'character'),
          );
          if (movers.length > 0) {
            const shotInterval = Math.max(6, live.camIntervalSec);
            const shotIdx = Math.floor(clockElapsed / shotInterval);
            const focusEntry = movers[shotIdx % movers.length];
            if (focusEntry.meta.id !== lastAutoFocusId) {
              lastAutoFocusId = focusEntry.meta.id;
              cur.onFocusedObjectChange?.(focusEntry.meta);
            }
            const shot = pickAutoCameraShot(clockElapsed, shotInterval);
            const fp = focusEntry.rig.root.position;
            const fry = focusEntry.rig.root.rotation.y;
            _fwd.set(-Math.sin(fry), 0, -Math.cos(fry));
            _right.set(Math.cos(fry), 0, -Math.sin(fry));
            const smooth = 1 - Math.exp(-3.2 * dt);

            if (shot === 'side') {
              _camDesired.set(fp.x + _right.x * 13, fp.y + 4.5, fp.z + _right.z * 13);
              _lookTarget.set(fp.x, fp.y + 1.5, fp.z);
            } else if (shot === 'chase_low') {
              _camDesired.set(fp.x - _fwd.x * 11, fp.y + 2.8, fp.z - _fwd.z * 11);
              _lookTarget.set(fp.x + _fwd.x * 5, fp.y + 1.5, fp.z + _fwd.z * 5);
            } else if (shot === 'drone_orbit') {
              const ang = clockElapsed * 0.25;
              _camDesired.set(fp.x + Math.cos(ang) * 24, fp.y + 14, fp.z + Math.sin(ang) * 24);
              _lookTarget.set(fp.x, fp.y + 1.0, fp.z);
            } else if (shot === 'wide_scenic') {
              const ang = clockElapsed * 0.1;
              _camDesired.set(Math.cos(ang) * 66, 26, Math.sin(ang) * 58);
              _lookTarget.set(fp.x * 0.4, 1.5, fp.z * 0.4);
            } else {
              // road_pov ahead looking at oncoming vehicle
              _camDesired.set(fp.x + _fwd.x * 14 + _right.x * 3.5, fp.y + 2.4, fp.z + _fwd.z * 14 + _right.z * 3.5);
              _lookTarget.set(fp.x, fp.y + 1.4, fp.z);
            }
            const isShortLive =
              cur.recordAspect === '9:16' ||
              (mediaRecorder && mediaRecorder.state === 'recording' && recordAspect === '9:16');
            if (isShortLive) {
              _lookTarget.set(fp.x, fp.y + 1.6, fp.z);
              if (shot === 'wide_scenic') {
                const ang = clockElapsed * 0.16;
                _camDesired.set(fp.x + Math.cos(ang) * 28, Math.max(16, fp.y + 14), fp.z + Math.sin(ang) * 28);
              }
            }
            const gFloor = sampleWorldGround(cur.terrain, objs, _camDesired.x, _camDesired.z) + 1.4;
            if (_camDesired.y < gFloor) _camDesired.y = gFloor;
            camera.position.lerp(_camDesired, isShortLive ? 1 - Math.exp(-7.5 * dt) : smooth);
            camera.lookAt(_lookTarget);
          }
        } else if (cur.mode === 'play' && activeEntry) {
          sniperSightLine.visible = false;
          // Camera tracking in Play mode
          const isShortPlay =
            cur.recordAspect === '9:16' ||
            (mediaRecorder && mediaRecorder.state === 'recording' && recordAspect === '9:16');
          const p = activeEntry.rig.root.position;
          const ry = activeEntry.rig.root.rotation.y;
          _fwd.set(-Math.sin(ry), 0, -Math.cos(ry));
          _right.set(Math.cos(ry), 0, -Math.sin(ry));
          const damp = 1 - Math.exp((isShortPlay ? -10.5 : -6.5) * dt);

          if (cur.cameraMode === 'follow') {
            controls.enabled = false;
            const dist = activeEntry.meta.interaction === 'aircraft' ? 14 : activeEntry.meta.interaction === 'character' ? 7 : 10.5;
            const camH = activeEntry.meta.interaction === 'aircraft' ? 4.8 : activeEntry.meta.interaction === 'character' ? 3.2 : 4.2;
            _camDesired.set(p.x - _fwd.x * dist, Math.max(sampleWorldGround(cur.terrain, objs, p.x - _fwd.x * dist, p.z - _fwd.z * dist) + 1.5, p.y + camH), p.z - _fwd.z * dist);
            camera.position.lerp(_camDesired, damp);
            const lookAhead = isShortPlay ? 0 : 2.5;
            _lookTarget.set(p.x + _fwd.x * lookAhead, p.y + 1.6, p.z + _fwd.z * lookAhead);
            camera.lookAt(_lookTarget);
          } else if (cur.cameraMode === 'cinematic') {
            controls.enabled = false;
            const ang = clockElapsed * 0.28;
            _camDesired.set(p.x + Math.cos(ang) * 16, p.y + 6.5, p.z + Math.sin(ang) * 16);
            camera.position.lerp(_camDesired, damp * (isShortPlay ? 0.95 : 0.6));
            camera.lookAt(p.x, p.y + 1.5, p.z);
          } else if (cur.cameraMode === 'top') {
            controls.enabled = false;
            const mapSz = Math.max(180, cur.terrain.size);
            const topH = isShortPlay ? Math.max(85, mapSz * 0.4) : Math.max(125, mapSz * 0.62);
            const tx = isShortPlay ? p.x : p.x * 0.2;
            const tz = isShortPlay ? p.z : p.z * 0.2;
            _camDesired.set(tx, Math.max(topH, p.y + 42), tz + (isShortPlay ? 14 : mapSz * 0.08));
            camera.position.lerp(_camDesired, damp);
            camera.lookAt(tx, isShortPlay ? p.y : 0, tz);
          } else if (cur.cameraMode === 'cockpit') {
            controls.enabled = false;
            // Hide active player's solid body mesh so NO cab/roof/windshield wall can ever fill the screen!
            if (cockpitHiddenId !== activeEntry.meta.id) {
              restoreCockpitHidden();
              cockpitHiddenId = activeEntry.meta.id;
            }
            activeEntry.rig.root.visible = false;
            const sc = activeEntry.meta.scale || 1;
            const isChar = activeEntry.meta.interaction === 'character';
            const fwdOff = isChar ? 0.3 : activeEntry.meta.halfExtents.z * sc * 0.85;
            const rawEyeY = isChar ? 1.65 * sc : Math.max(1.85, activeEntry.meta.halfExtents.y * sc * 1.48);
            const camX = p.x + _fwd.x * fwdOff;
            const camZ = p.z + _fwd.z * fwdOff;
            const gUnder = sampleWorldGround(cur.terrain, objs, camX, camZ);
            const camY = Math.max(gUnder + 1.35, p.y + rawEyeY);
            const gAhead = sampleWorldGround(cur.terrain, objs, camX + _fwd.x * 16, camZ + _fwd.z * 16);
            camera.position.set(camX, camY, camZ);
            _lookTarget.set(camX + _fwd.x * 24, Math.max(gAhead + 1.1, camY - 0.35), camZ + _fwd.z * 24);
            camera.lookAt(_lookTarget);
          } else {
            restoreCockpitHidden();
            controls.enabled = true;
            controls.target.lerp(_lookTarget.set(p.x, p.y + 1.4, p.z), damp * (isShortPlay ? 0.95 : 0.5));
            controls.update();
          }
          if (cur.cameraMode !== 'cockpit') {
            restoreCockpitHidden();
          }
        } else {
          sniperSightLine.visible = false;
          restoreCockpitHidden();
          // Editor mode camera orbit
          controls.enabled = !isDraggingObj && !isBrushing;
          if (controls.enabled) controls.update();
        }

        // Update dynamic physics balls (centered pivot = NEVER sinks underground + bouncy long roll!)
        ballVelMap.forEach((vel, bid) => {
          const entry = rigMap.get(bid);
          if (!entry) return;
          entry.rig.root.position.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.x + vel.vx * dt));
          entry.rig.root.position.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.z + vel.vz * dt));
          vel.vy -= 21 * dt;
          vel.yOff += vel.vy * dt;
          if (vel.yOff < 0) {
            vel.yOff = 0;
            if (Math.abs(vel.vy) > 1.8) {
              vel.vy = -vel.vy * 0.64;
            } else {
              vel.vy = 0;
            }
          }
          const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
          entry.rig.root.position.y = gy + vel.yOff;
          // Roll ball around its own center (bodyGroup.position.y = 1.0 in models.ts)
          entry.rig.bodyGroup.rotation.x += (vel.vz * dt) / Math.max(0.4, entry.meta.scale);
          entry.rig.bodyGroup.rotation.z -= (vel.vx * dt) / Math.max(0.4, entry.meta.scale);
          entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
          vel.vx *= Math.max(0, 1 - dt * 0.72);
          vel.vz *= Math.max(0, 1 - dt * 0.72);
          if (Math.hypot(vel.vx, vel.vz) < 0.08 && vel.yOff === 0 && Math.abs(vel.vy) < 0.1) {
            ballVelMap.delete(bid);
          }
        });

        // Update flying/tumbling smashed objects (crates, cones, barriers, lamps, rocks, houses, barns)
        smashFlyMap.forEach((info, sid) => {
          const entry = rigMap.get(sid);
          if (!entry) {
            smashFlyMap.delete(sid);
            return;
          }
          entry.rig.root.position.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.x + info.vx * dt));
          entry.rig.root.position.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.z + info.vz * dt));
          info.vy -= 24 * dt;
          info.yOff += info.vy * dt;
          if (info.yOff < 0) {
            info.yOff = 0;
            if (Math.abs(info.vy) > 2.2) {
              info.vy = -info.vy * (info.isHeavy ? 0.36 : 0.48);
              info.vx *= 0.68;
              info.vz *= 0.68;
              info.spinX *= 0.6;
              info.spinZ *= 0.6;
              if (info.bounces < 2) {
                info.bounces += 1;
                spawnBurst(entry.rig.root.position, entry.meta.color, 6);
              }
            } else {
              info.vy = 0;
            }
          }
          const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
          entry.rig.root.position.y = gy + info.yOff;
          entry.rig.bodyGroup.rotation.x += info.spinX * dt;
          entry.rig.bodyGroup.rotation.z += info.spinZ * dt;
          entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
          if (clockElapsed >= info.settleAt) {
            spawnBurst(entry.rig.root.position, entry.meta.color, 12);
            entry.rig.root.visible = false;
            entry.shadowDisc.visible = false;
            brokenHomeMap.set(sid, {
              x: info.homeX,
              y: info.homeY,
              z: info.homeZ,
              rotY: info.homeRotY,
              scale: info.homeScale,
            });
            brokenSet.add(sid);
            brokenAtMap.set(sid, clockElapsed);
            smashFlyMap.delete(sid);
          }
        });

        // Update toppling trees -> lie fallen -> shrink -> sprout & regrow upright!
        treeToppleMap.forEach((info, tid) => {
          const entry = rigMap.get(tid);
          if (!entry) {
            treeToppleMap.delete(tid);
            return;
          }
          const st = computeTreeToppleState(clockElapsed - info.hitAt, 0.75, 7.0, 1.4);
          if (st.phase === 'standing') {
            entry.rig.root.rotation.set(0, entry.meta.rotationY, 0);
            entry.rig.root.scale.setScalar(info.homeScale);
            entry.rig.bodyGroup.rotation.set(0, 0, 0);
            treeToppleMap.delete(tid);
            return;
          }
          if (st.phase === 'regrowing' && !info.regrowBurstDone) {
            info.regrowBurstDone = true;
            spawnBurst(entry.rig.root.position, '#4ade80', 10);
            cur.audioEngine.playPop();
          }
          entry.rig.root.scale.setScalar(info.homeScale * st.scale);
          entry.rig.bodyGroup.rotation.set(info.axisX * st.tiltRad, 0, info.axisZ * st.tiltRad);
        });

        // Update Physics Playground objects (Wobble Bridge, Swing Gate, Trampoline, Foam Car Wash, Domino Chain)
        actorAirHopMap.forEach((hop, aid) => {
          const entry = rigMap.get(aid);
          if (!entry) {
            actorAirHopMap.delete(aid);
            return;
          }
          hop.vy -= 30 * dt;
          hop.yOff += hop.vy * dt;
          if (hop.yOff <= 0) {
            hop.yOff = 0;
            if (Math.abs(hop.vy) > 6.5) {
              hop.vy = -hop.vy * 0.34;
              squashMap.set(aid, 0.38);
            } else {
              actorAirHopMap.delete(aid);
              return;
            }
          }
          entry.rig.root.position.y += hop.yOff;
        });

        wobbleBridgeMap.forEach((info, wid) => {
          const entry = rigMap.get(wid);
          const deck = entry?.rig.bodyGroup.getObjectByName('wobble_deck');
          if (!entry || !deck) {
            wobbleBridgeMap.delete(wid);
            return;
          }
          const st = computeWobbleBridgeState(clockElapsed - info.hitAt, info.intensity);
          deck.rotation.set(st.pitchRad, 0, st.rollRad);
          deck.position.y = st.dipY;
          if (!st.active) wobbleBridgeMap.delete(wid);
        });

        swingGateMap.forEach((info, gid) => {
          const entry = rigMap.get(gid);
          const leftDoor = entry?.rig.bodyGroup.getObjectByName('swing_door_left');
          const rightDoor = entry?.rig.bodyGroup.getObjectByName('swing_door_right');
          if (!entry || !leftDoor || !rightDoor) {
            swingGateMap.delete(gid);
            return;
          }
          const next = stepSwingGateSpring(info.angle, info.vel, dt);
          info.angle = next.angle;
          info.vel = next.angularVel;
          leftDoor.rotation.y = next.angle;
          rightDoor.rotation.y = -next.angle;
          if (next.settled && clockElapsed >= info.cooldownUntil) {
            swingGateMap.delete(gid);
          }
        });

        trampolineBounceMap.forEach((hitAt, tid) => {
          const entry = rigMap.get(tid);
          const pad = entry?.rig.bodyGroup.getObjectByName('trampoline_pad');
          if (!entry || !pad) {
            trampolineBounceMap.delete(tid);
            return;
          }
          const b = computeTrampolineBounce(clockElapsed - hitAt);
          pad.scale.set(b.scaleX, b.scaleY, b.scaleZ);
          if (!b.active) trampolineBounceMap.delete(tid);
        });

        // Continuous live animation on Foam Car Wash: spinning brushes + cascading soap curtain + high-pressure spray fans + soapy floor foam
        const shouldEmitAmbientWashMist = clockElapsed - lastWashAmbientAt > 0.36;
        let emittedAmbientWash = false;
        rigMap.forEach((entry, wid) => {
          if (entry.meta.assetId !== 'foam_car_wash') return;
          const isWashing = activeWashBayIds.has(wid);
          const spinSide = isWashing ? 11.5 : 2.6;
          const spinTop = isWashing ? 9.5 : 2.2;
          const bl = entry.rig.bodyGroup.getObjectByName('wash_brush_l');
          const br = entry.rig.bodyGroup.getObjectByName('wash_brush_r');
          const bt = entry.rig.bodyGroup.getObjectByName('wash_brush_top');
          if (bl) bl.rotation.y += spinSide * dt;
          if (br) br.rotation.y -= spinSide * dt;
          if (bt) bt.rotation.x += spinTop * dt;

          // Scroll cascading white-cyan soap foam curtain downward
          const foamCurtain = entry.rig.bodyGroup.getObjectByName('wash_foam_curtain') as THREE.Mesh | undefined;
          if (foamCurtain) {
            const fm = foamCurtain.material as THREE.MeshBasicMaterial;
            if (fm.map) {
              fm.map.offset.y += (isWashing ? 1.85 : 0.72) * dt;
              fm.opacity = isWashing ? 0.94 : 0.74;
            }
          }

          // Scroll high-pressure water spray fans outward from all brass nozzles
          const sprayGroup = entry.rig.bodyGroup.getObjectByName('wash_spray_group');
          if (sprayGroup) {
            sprayGroup.scale.setScalar(isWashing ? 1.08 + Math.sin(clockElapsed * 18) * 0.03 : 0.96 + Math.sin(clockElapsed * 8) * 0.02);
            const firstMesh = sprayGroup.children[0]?.children[0] as THREE.Mesh | undefined;
            if (firstMesh) {
              const sm = firstMesh.material as THREE.MeshBasicMaterial;
              if (sm.map) {
                sm.map.offset.y += (isWashing ? 5.2 : 2.6) * dt;
              }
              sm.opacity = isWashing ? 0.92 : 0.64;
            }
          }

          // Swirl white soap foam across wet drain grate floor
          const floorFoam = entry.rig.bodyGroup.getObjectByName('wash_floor_foam') as THREE.Mesh | undefined;
          if (floorFoam) {
            const ffm = floorFoam.material as THREE.MeshBasicMaterial;
            if (ffm.map) {
              ffm.map.offset.x += 0.14 * dt;
              ffm.map.offset.y += (isWashing ? 0.42 : 0.16) * dt;
              ffm.opacity = isWashing ? 0.9 : 0.68;
            }
          }

          // Ambient soft mist & drifting soap puffs visible inside the bay when camera is near
          if (shouldEmitAmbientWashMist && camera.position.distanceTo(entry.rig.root.position) < 95) {
            emittedAmbientWash = true;
            const bp = entry.rig.root.position;
            const sc = entry.meta.scale;
            realisticVfx.emitMist(
              new THREE.Vector3(bp.x + (Math.random() - 0.5) * 4.2 * sc, bp.y + 1.4 * sc, bp.z - 1.4 * sc),
              '#e0f2fe',
              2,
              0.95 * sc,
            );
            realisticVfx.emitSmoke(
              new THREE.Vector3(bp.x + (Math.random() - 0.5) * 3.8 * sc, bp.y + 2.4 * sc, bp.z + 1.8 * sc),
              '#f8fafc',
              1,
              0.85 * sc,
              0.42,
            );
          }
        });
        if (emittedAmbientWash) lastWashAmbientAt = clockElapsed;

        // Domino chain-reaction tipping + auto-reset upright after 8.5s for endless play
        dominoFallMap.forEach((info, did) => {
          const entry = rigMap.get(did);
          if (!entry) {
            dominoFallMap.delete(did);
            return;
          }
          const elapsed = clockElapsed - info.hitAt;
          if (elapsed > 8.5) {
            entry.rig.bodyGroup.rotation.set(0, 0, 0);
            dominoFallMap.delete(did);
            spawnBurst(entry.rig.root.position, entry.meta.color, 4);
            return;
          }
          const st = computeDominoFallAngle(elapsed, info.dir);
          // Tip forward around local X (-dir tips -Z end down to floor)
          entry.rig.bodyGroup.rotation.x = -st.tiltRad;
          if (st.shouldTriggerNext && !info.nextTriggered) {
            info.nextTriggered = true;
            const candidates: { id: string; x: number; z: number; fallen: boolean }[] = [];
            rigMap.forEach((cand, cid) => {
              if (cand.meta.assetId === 'domino_block') {
                candidates.push({
                  id: cid,
                  x: cand.rig.root.position.x,
                  z: cand.rig.root.position.z,
                  fallen: dominoFallMap.has(cid),
                });
              }
            });
            const nextId = findNextChainDomino(
              {
                id: did,
                x: entry.rig.root.position.x,
                z: entry.rig.root.position.z,
                rotY: entry.meta.rotationY,
              },
              candidates,
              info.dir,
            );
            if (nextId) {
              const nextEntry = rigMap.get(nextId);
              if (nextEntry) {
                triggerDominoHit(nextEntry, info.dir, info.chainStep + 1);
              }
            }
          }
        });

        // Update bumped people & animals cartoon flip + safe pop-back-up recovery
        knockbackMap.forEach((kb, kid) => {
          const entry = rigMap.get(kid);
          if (!entry) return;
          if (clockElapsed >= kb.recoverAt) {
            entry.rig.bodyGroup.rotation.set(0, 0, 0);
            const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
            entry.rig.root.position.y = gy;
            if (clockElapsed >= kb.cooldownUntil) {
              knockbackMap.delete(kid);
            }
            return;
          }
          entry.rig.root.position.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.x + kb.vx * dt));
          entry.rig.root.position.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.z + kb.vz * dt));
          kb.vy -= 24 * dt;
          kb.yOff += kb.vy * dt;
          if (kb.yOff < 0) {
            kb.yOff = 0;
            kb.vy = Math.abs(kb.vy) > 2 ? -kb.vy * 0.42 : 0;
            kb.vx *= 0.65;
            kb.vz *= 0.65;
            kb.spinX *= 0.55;
            kb.spinZ *= 0.55;
          }
          const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
          entry.rig.root.position.y = gy + kb.yOff;
          entry.rig.bodyGroup.rotation.x += kb.spinX * dt;
          entry.rig.bodyGroup.rotation.z += kb.spinZ * dt;
          entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
        });

        // Apply visible vehicle dent deformation, burning flames, smoke plumes, shockwave & auto-respawn
        let activeFireLightCount = 0;
        const shouldEmitFlames = clockElapsed - fireFlameTickAt > 0.055;
        if (shouldEmitFlames) fireFlameTickAt = clockElapsed;

        fireStateMap.forEach((fs, vid) => {
          const entry = rigMap.get(vid);
          if (!entry) return;
          if (isFireRespawnReady(fs, clockElapsed)) {
            fireStateMap.delete(vid);
            damageMap.delete(vid);
            entry.rig.bodyGroup.scale.set(1, 1, 1);
            entry.rig.bodyGroup.rotation.set(0, 0, 0);
            updateRigColor(entry.rig, entry.meta.color);
            realisticVfx.emitMist(entry.rig.root.position, '#bae6fd', 6, 1.15);
            return;
          }
          if ((fs.stage === 'burning' || fs.stage === 'exploded') && activeFireLightCount < fireLights.length) {
            const fl = fireLights[activeFireLightCount++];
            fl.position.set(
              entry.rig.root.position.x,
              entry.rig.root.position.y + 2.0,
              entry.rig.root.position.z,
            );
            fl.intensity = 3.2 + Math.sin(clockElapsed * 20 + vid.length) * 1.1;
          }
          if (shouldEmitFlames) {
            const p = entry.rig.root.position;
            if (fs.stage === 'burning' || fs.stage === 'exploded') {
              realisticVfx.emitFlame(
                new THREE.Vector3(p.x, p.y + 0.95, p.z),
                fs.stage === 'exploded' ? 1.35 : 1.0,
                fs.stage === 'exploded' ? 1.35 : 0.95,
              );
              if (Math.random() < 0.65) {
                realisticVfx.emitSmoke(
                  new THREE.Vector3(p.x, p.y + 1.85, p.z),
                  fs.stage === 'exploded' ? '#1c2026' : '#2f343c',
                  1,
                  fs.stage === 'exploded' ? 1.45 : 1.15,
                  fs.stage === 'exploded' ? 0.72 : 0.58,
                );
              }
              if (Math.random() < 0.35) {
                realisticVfx.emitSparks(new THREE.Vector3(p.x, p.y + 1.2, p.z), 2, 0.75);
              }
              if (clockElapsed - fireCrackleAt > 0.6) {
                fireCrackleAt = clockElapsed;
                cur.audioEngine.playFireCrackle();
              }
            }
          }
        });
        for (let i = activeFireLightCount; i < fireLights.length; i++) {
          fireLights[i].intensity = 0;
        }
        if (shockwaveTimer > 0) {
          shockwaveTimer = Math.max(0, shockwaveTimer - dt);
          const progress = 1 - shockwaveTimer / 0.72;
          shockwaveMesh.scale.setScalar(1 + progress * 9.5);
          shockwaveMat.opacity = Math.max(0, (1 - progress) * 0.62);
          if (shockwaveTimer <= 0) shockwaveMesh.visible = false;
        }

        // Update pooled scorch decals, skidmarks, flying crash debris & volumetric VFX particles
        for (const sc of scorchPool) {
          if (sc.life <= 0) continue;
          sc.life = Math.max(0, sc.life - dt);
          sc.mat.opacity = Math.min(0.72, sc.life * 0.08);
          if (sc.life <= 0) sc.mesh.visible = false;
        }
        for (const sk of skidPool) {
          if (sk.life <= 0) continue;
          sk.life = Math.max(0, sk.life - dt);
          sk.mat.opacity = Math.min(0.55, sk.life * 0.07);
          if (sk.life <= 0) sk.mesh.visible = false;
        }
        for (const d of debrisPool) {
          if (d.life <= 0) continue;
          d.life = Math.max(0, d.life - dt);
          d.vel.y -= 24 * dt;
          d.mesh.position.addScaledVector(d.vel, dt);
          d.mesh.rotation.x += d.spin.x * dt;
          d.mesh.rotation.y += d.spin.y * dt;
          d.mesh.rotation.z += d.spin.z * dt;
          const gy = sampleWorldGround(cur.terrain, objs, d.mesh.position.x, d.mesh.position.z);
          if (d.mesh.position.y < gy + 0.14) {
            d.mesh.position.y = gy + 0.14;
            d.vel.y = Math.abs(d.vel.y) * 0.35;
            d.vel.x *= 0.72;
            d.vel.z *= 0.72;
            d.spin.multiplyScalar(0.65);
          }
          if (d.life <= 0) d.mesh.visible = false;
        }
        realisticVfx.update(dt);
        weaponFx.updateLaserAndWaves(dt);

        // Step active weapon projectiles (ballistic arc, homing lock, smoke trails, vehicle & obstacle impacts!)
        for (const p of weaponFx.projectiles) {
          if (!p.active) continue;
          p.age += dt;
          if (p.age >= p.maxAge) {
            p.active = false;
            p.mesh.visible = false;
            continue;
          }
          const homingTargetPos = p.homingId ? rigMap.get(p.homingId)?.rig.root.position ?? null : null;
          const next = stepProjectileMotion(
            p.mesh.position,
            p.vel,
            p.spec.gravity,
            dt,
            homingTargetPos ? { x: homingTargetPos.x, y: homingTargetPos.y, z: homingTargetPos.z } : null,
            6.2,
          );
          p.mesh.position.set(next.pos.x, next.pos.y, next.pos.z);
          p.vel.set(next.vel.x, next.vel.y, next.vel.z);
          p.mesh.lookAt(next.pos.x + next.vel.x, next.pos.y + next.vel.y, next.pos.z + next.vel.z);

          // Rocket/missile/bazooka/cannon/mortar smoke & exhaust trail
          if (
            (p.spec.weaponId === 'heat_missile' ||
              p.spec.weaponId === 'air_rocket' ||
              p.spec.weaponId === 'bazoka_blok' ||
              p.spec.weaponId === 'naval_cannon' ||
              p.spec.weaponId === 'crate_mortar' ||
              p.spec.weaponId === 'hay_launcher') &&
            Math.random() < (p.spec.weaponId === 'bazoka_blok' ? 0.85 : 0.55)
          ) {
            realisticVfx.emitSmoke(
              p.mesh.position,
              p.spec.weaponId === 'hay_launcher' ? '#78716c' : p.spec.weaponId === 'bazoka_blok' ? '#cbd5e1' : '#475569',
              p.spec.weaponId === 'bazoka_blok' ? 2 : 1,
              p.spec.weaponId === 'bazoka_blok' ? 0.88 : 0.55,
              0.46,
            );
            if (
              p.spec.weaponId === 'heat_missile' ||
              p.spec.weaponId === 'air_rocket' ||
              p.spec.weaponId === 'bazoka_blok' ||
              p.spec.weaponId === 'hay_launcher'
            ) {
              realisticVfx.emitFlame(p.mesh.position, p.spec.weaponId === 'bazoka_blok' ? 0.65 : 0.35, 0.25);
            }
          } else if (
            (p.spec.weaponId === 'dual_mg' || p.spec.weaponId === 'twin_plasma' || p.spec.weaponId === 'harpoon_rail') &&
            Math.random() < 0.28
          ) {
            realisticVfx.emitSmoke(p.mesh.position, '#cbd5e1', 1, 0.32, 0.22);
          }

          // Check ground hit or object hit
          const gy = sampleWorldGround(cur.terrain, objs, next.pos.x, next.pos.z);
          let hitObjId: string | null = null;
          rigMap.forEach((o, oid) => {
            if (hitObjId || oid === p.ownerId || brokenSet.has(oid) || smashFlyMap.has(oid)) return;
            const hitable =
              o.meta.interaction === 'vehicle' ||
              o.meta.interaction === 'aircraft' ||
              o.meta.interaction === 'character' ||
              o.meta.interaction === 'destructible' ||
              isTreeAsset(o.meta.assetId) ||
              o.meta.assetId === 'house' ||
              o.meta.assetId === 'barn' ||
              o.meta.assetId === 'rock_cluster';
            if (!hitable) return;
            const dx = o.rig.root.position.x - next.pos.x;
            const dy = o.rig.root.position.y + 1.2 - next.pos.y;
            const dz = o.rig.root.position.z - next.pos.z;
            const rad =
              o.meta.interaction === 'destructible'
                ? 2.2
                : o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft'
                  ? 3.2
                  : 4.2;
            if (Math.hypot(dx, dy, dz) < rad) {
              hitObjId = oid;
            }
          });

          if (hitObjId || next.pos.y <= gy + 0.35) {
            const impactPos = p.mesh.position.clone();
            p.active = false;
            p.mesh.visible = false;

            if (p.spec.effectKind === 'fire' || p.spec.blastRadius >= 5.5) {
              realisticVfx.emitExplosionPlume(impactPos);
              weaponFx.spawnWave(impactPos, p.spec.blastRadius * 1.4, 0.55, p.spec.color);
              const blastDist = camera.position.distanceTo(impactPos);
              const isHeroProj =
                p.ownerId === primaryVehicleId || (battleHeroId !== null && p.ownerId === battleHeroId);
              if (isHeroProj) {
                cur.audioEngine.playExplosion(0.65, { priority: true, distanceScale: 1 });
              } else if (blastDist < 72) {
                cur.audioEngine.playExplosion(0.55, { priority: false, distanceScale: Math.max(0.1, 1 - blastDist / 76) });
              }
              if (hitObjId) {
                const sc = scorchPool[scorchIdx++ % scorchPool.length];
                sc.mesh.position.set(impactPos.x, gy + 0.06, impactPos.z);
                sc.mesh.scale.setScalar(1.0);
                sc.mesh.visible = true;
                sc.mat.opacity = 0.7;
                sc.life = 14;
              }
            } else {
              realisticVfx.emitSparks(impactPos, 14, 1.15);
              realisticVfx.emitSmoke(impactPos, '#64748b', 3, 0.9, 0.45);
              const crashDist = camera.position.distanceTo(impactPos);
              if (crashDist < 55) cur.audioEngine.playCrash(0.4 * Math.max(0.15, 1 - crashDist / 60));
            }

            // Apply blast radius damage & knockback
            rigMap.forEach((o, oid) => {
              if (oid === p.ownerId) return;
              const d = o.rig.root.position.distanceTo(impactPos);
              if (d <= p.spec.blastRadius) {
                const isHeroBlast =
                  p.ownerId === primaryVehicleId || (battleHeroId !== null && p.ownerId === battleHeroId);
                const blastDmgMult = isHeroBlast ? BATTLE_HERO_DAMAGE_MULT : 1;
                if (isBattleCombatant(o.meta) && battleActiveNow) {
                  const bag = battleAgentMap.get(oid);
                  if (bag && bag.respawnAt === null && p.spec.damage > 0) {
                    const falloff = Math.max(0.45, 1 - d / Math.max(1, p.spec.blastRadius));
                    const hpScale = o.meta.isBoss
                      ? BATTLE_BOSS_MAX_HP_SCALE
                      : isMonsterAsset(o.meta)
                        ? BATTLE_MONSTER_MAX_HP_SCALE
                        : isGankMotorAsset(o.meta)
                          ? BATTLE_GANK_MAX_HP_SCALE
                          : undefined;
                    const dmgRes = applyBattleDamage(
                      bag.hp,
                      false,
                      p.spec.damage * falloff * 0.65 * blastDmgMult,
                      clockElapsed,
                      o.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                      Boolean(o.meta.isMainVehicle),
                      hpScale,
                    );
                    bag.hp = dmgRes.nextHp;
                    bag.respawnAt = dmgRes.respawnAt;
                    if (dmgRes.justKo) {
                      realisticVfx.emitExplosionPlume(o.rig.root.position);
                      const koDist = camera.position.distanceTo(o.rig.root.position);
                      if (isHeroBlast) {
                        battleLastKoAt = clockElapsed;
                        cur.onHeroHitMarker?.('kill');
                        if (
                          (o.meta.isBoss || isMonsterAsset(o.meta) || isGankMotorAsset(o.meta)) &&
                          battleCfg?.killCamSlowMo !== false
                        ) {
                          slowMoState = triggerSlowMo(o.rig.root.position, o.meta.isBoss ? 0.72 : 0.5);
                          cameraShake = Math.max(cameraShake, o.meta.isBoss ? 0.52 : 0.32);
                        }
                        cur.audioEngine.playExplosion(0.6, { priority: true, distanceScale: 1 });
                      } else if (koDist < 72) {
                        cur.audioEngine.playExplosion(0.5, { priority: false, distanceScale: Math.max(0.1, 1 - koDist / 76) });
                      }
                      if (o.meta.isMainVehicle) {
                        battleStats.deaths += 1;
                        battleStats.lastEvent = `KAMU KO!`;
                      } else if (isMonsterAsset(o.meta)) {
                        battleStats.monsterKos += 1;
                        battleStats.lastEvent = `KO ${o.meta.name}!`;
                      } else if (isGankMotorAsset(o.meta)) {
                        battleStats.gankKos += 1;
                        battleStats.lastEvent = `KO ${o.meta.name}!`;
                      } else if (isHeroBlast) {
                        battleStats.heroKos += 1;
                        battleStats.lastEvent = `KO ${o.meta.name}!`;
                      }
                    } else if (isHeroBlast && !o.meta.isMainVehicle && clockElapsed - battleLastHitMarkerAt >= 0.09) {
                      battleLastHitMarkerAt = clockElapsed;
                      cur.onHeroHitMarker?.('hit');
                    }
                  }
                } else if (o.meta.isExplosiveBarrel && !detonatedBarrelIds.has(oid)) {
                  // Chain-detonate explosive red barrel when caught in projectile blast!
                  const barrelOrigin = o.rig.root.position.clone();
                  detonatedBarrelIds.add(oid);
                  brokenSet.add(oid);
                  o.rig.root.visible = false;
                  o.shadowDisc.visible = false;
                  realisticVfx.emitExplosionPlume(barrelOrigin);
                  realisticVfx.emitFlame(barrelOrigin, 2.0, 1.25);
                  realisticVfx.emitSparks(barrelOrigin, 24, 1.75);
                  weaponFx.spawnWave(barrelOrigin, BATTLE_BARREL_BLAST_RADIUS * 1.15, 0.65, '#f97316');
                  cameraShake = Math.max(cameraShake, 0.55);
                  cur.audioEngine.playExplosion(0.85, { priority: isHeroBlast, distanceScale: 1 });
                  const nearTargets: Array<{ id: string; x: number; y: number; z: number }> = [];
                  rigMap.forEach((no, nid) => {
                    if (nid === oid || !no.rig.root.visible) return;
                    nearTargets.push({ id: nid, x: no.rig.root.position.x, y: no.rig.root.position.y, z: no.rig.root.position.z });
                  });
                  for (const h of findChainExplosionTargets(barrelOrigin, nearTargets, BATTLE_BARREL_BLAST_RADIUS, oid)) {
                    const nt = rigMap.get(h.id);
                    if (!nt) continue;
                    if (nt.meta.isExplosiveBarrel && !detonatedBarrelIds.has(h.id)) {
                      detonatedBarrelIds.add(h.id);
                      brokenSet.add(h.id);
                      nt.rig.root.visible = false;
                      nt.shadowDisc.visible = false;
                      realisticVfx.emitExplosionPlume(nt.rig.root.position);
                      weaponFx.spawnWave(nt.rig.root.position, BATTLE_BARREL_BLAST_RADIUS, 0.55, '#fb923c');
                    } else if (isBattleCombatant(nt.meta)) {
                      const nbag = battleAgentMap.get(h.id);
                      if (nbag && nbag.respawnAt === null) {
                        const nRes = applyBattleDamage(
                          nbag.hp,
                          false,
                          isHeroBlast ? 1.2 * BATTLE_HERO_DAMAGE_MULT : 0.9,
                          clockElapsed,
                          nt.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                          Boolean(nt.meta.isMainVehicle),
                          nt.meta.isBoss ? BATTLE_BOSS_MAX_HP_SCALE : isMonsterAsset(nt.meta) ? BATTLE_MONSTER_MAX_HP_SCALE : isGankMotorAsset(nt.meta) ? BATTLE_GANK_MAX_HP_SCALE : 1,
                        );
                        nbag.hp = nRes.nextHp;
                        nbag.respawnAt = nRes.respawnAt;
                        if (nRes.justKo) {
                          realisticVfx.emitExplosionPlume(nt.rig.root.position);
                          if (isHeroBlast && !nt.meta.isMainVehicle) {
                            battleLastKoAt = clockElapsed;
                            cur.onHeroHitMarker?.('kill');
                          }
                          if (isMonsterAsset(nt.meta)) battleStats.monsterKos += 1;
                          else if (isGankMotorAsset(nt.meta)) battleStats.gankKos += 1;
                          else if (!nt.meta.isMainVehicle) battleStats.heroKos += 1;
                        }
                      }
                    } else if (nt.meta.interaction === 'vehicle' || nt.meta.interaction === 'aircraft') {
                      applyVehicleFireDamage(h.id, 1.8);
                    }
                  }
                } else if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
                  const prevStage = fireStateMap.get(oid)?.stage;
                  applyVehicleFireDamage(oid, Math.max(0.08, p.spec.damage * blastDmgMult));
                  const nextStage = fireStateMap.get(oid)?.stage;
                  if (battleActiveNow && prevStage !== 'exploded' && nextStage === 'exploded') {
                    battleStats.carKos += 1;
                    battleStats.lastEvent = `HANCURKAN ${o.meta.name}!`;
                  }
                  const od = dynMap.get(oid);
                  if (od) {
                    const dx = o.rig.root.position.x - impactPos.x;
                    const dz = o.rig.root.position.z - impactPos.z;
                    const len = Math.hypot(dx, dz) || 1;
                    od.position.x += (dx / len) * Math.min(3.5, p.spec.knockback * 0.14);
                    od.position.z += (dz / len) * Math.min(3.5, p.spec.knockback * 0.14);
                    od.speed *= -0.35;
                    o.rig.root.position.set(od.position.x, od.position.y, od.position.z);
                  }
                  if (o.meta.isMainVehicle) cameraShake = Math.max(cameraShake, 0.35);
                } else if (isTreeAsset(o.meta.assetId)) {
                  const dx = o.rig.root.position.x - impactPos.x;
                  const dz = o.rig.root.position.z - impactPos.z;
                  triggerTreeTopple(oid, dx, dz, Math.max(14, p.spec.knockback));
                } else if (o.meta.interaction === 'destructible' || o.meta.assetId === 'house' || o.meta.assetId === 'barn' || o.meta.assetId === 'rock_cluster') {
                  const dx = o.rig.root.position.x - impactPos.x;
                  const dz = o.rig.root.position.z - impactPos.z;
                  triggerSmashLaunch(
                    oid,
                    dx,
                    dz,
                    Math.max(10, p.spec.knockback),
                    o.meta.assetId === 'house' || o.meta.assetId === 'barn',
                    shouldTriggerEduTts(p.ownerId, primaryVehicleId),
                  );
                }
              }
            });
          }
        }

        // Animate emergency sirens, fire truck water cannon jet, ambulance healing & auto lights on ALL vehicles
        let anyWaterJetActive = false;
        const allVehCandidates: EmergencyCandidate[] = [];
        rigMap.forEach((e, eid) => {
          if (e.meta.interaction === 'vehicle') {
            allVehCandidates.push({
              id: eid,
              position: e.rig.root.position,
              damage: damageMap.get(eid) ?? 0,
              stage: fireStateMap.get(eid)?.stage ?? 'intact',
            });
          }
        });
        const anyCrisis = allVehCandidates.some((c) => c.damage >= 0.28) || (lastCrashSpot !== null && clockElapsed - lastCrashSpot.at < 12);

        rigMap.forEach((entry, vid) => {
          if (entry.meta.interaction !== 'vehicle') return;
          const erole = getEmergencyRole(entry.meta.assetId);
          if (erole) {
            const sir = computeSirenState(clockElapsed, anyCrisis || cur.mode === 'play');
            entry.rig.sirenRedMeshes?.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = sir.redIntensity;
            });
            entry.rig.sirenBlueMeshes?.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = sir.blueIntensity;
            });
            if (anyCrisis && cur.mode === 'play' && clockElapsed - sirenTickAt > 1.35) {
              sirenTickAt = clockElapsed;
              cur.audioEngine.playSirenPulse(erole);
            }
          }

          // Auto hazard blinkers & brake/reverse lamps for non-player vehicles
          if (!(cur.mode === 'play' && vid === activeControlId)) {
            const ds = dynMap.get(vid);
            const autoL = computeAutoVehicleLights({
              speed: ds?.speed ?? 0,
              throttle: 0,
              brake: (ds?.speed ?? 0) < 0.2 && (damageMap.get(vid) ?? 0) >= 0.28,
              damage: damageMap.get(vid) ?? 0,
              clockSec: clockElapsed,
            });
            entry.rig.taillightMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.brakeIntensity;
            });
            entry.rig.reverseLightMeshes?.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.reverseIntensity;
            });
            entry.rig.leftSignalMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardLeftOn ? 2.4 : 0;
            });
            entry.rig.rightSignalMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardRightOn ? 2.4 : 0;
            });
          }

          // Fire Truck pressurized water cannon spray extinguishes nearby burning vehicles!
          if (erole === 'fire_truck' && !anyWaterJetActive) {
            const target = findNearestBurningTarget(entry.rig.root.position, allVehCandidates, vid);
            if (target) {
              const dist = Math.hypot(
                target.position.x - entry.rig.root.position.x,
                target.position.z - entry.rig.root.position.z,
              );
              if (dist < 24) {
                anyWaterJetActive = true;
                const yaw = entry.rig.root.rotation.y;
                const sc = entry.meta.scale;
                const nozX = entry.rig.root.position.x - Math.sin(yaw) * (0.4 * sc);
                const nozY = entry.rig.root.position.y + 3.05 * sc;
                const nozZ = entry.rig.root.position.z - Math.cos(yaw) * (0.4 * sc);
                const tx = target.position.x;
                const ty = target.position.y + 1.15;
                const tz = target.position.z;
                realisticVfx.updateWaterJet(
                  new THREE.Vector3(nozX, nozY, nozZ),
                  new THREE.Vector3(tx, ty, tz),
                  clockElapsed,
                );
                if (clockElapsed - waterSprayTickAt > 0.12) {
                  waterSprayTickAt = clockElapsed;
                  realisticVfx.emitMist(new THREE.Vector3(tx, ty + 0.45, tz), '#e0f2fe', 4, 1.3);
                  realisticVfx.emitSmoke(new THREE.Vector3(tx, ty + 0.95, tz), '#e2e8f0', 2, 1.15, 0.48);
                  if (Math.random() < 0.45) cur.audioEngine.playWaterSpray();
                }
                const prevDmg = damageMap.get(target.id) ?? 0;
                const { nextDamage, extinguished } = stepFireExtinguish(prevDmg, dt, 0.36);
                damageMap.set(target.id, nextDamage);
                const tfs = fireStateMap.get(target.id);
                if (tfs) {
                  tfs.damage = nextDamage;
                  if (nextDamage < 0.28) tfs.stage = 'intact';
                  else if (nextDamage < 0.56) tfs.stage = 'smoking';
                }
                if (extinguished) {
                  fireStateMap.delete(target.id);
                  damageMap.delete(target.id);
                  const te = rigMap.get(target.id);
                  if (te) {
                    te.rig.bodyGroup.scale.set(1, 1, 1);
                    te.rig.bodyGroup.rotation.set(0, 0, 0);
                    updateRigColor(te.rig, te.meta.color);
                    realisticVfx.emitSmoke(te.rig.root.position, '#f1f5f9', 8, 1.5, 0.62);
                    cur.onPlaygroundEvent?.('water', `API DIPADAMKAN!`, '#38bdf8');
                  }
                }
              }
            }
          }

          // Ambulance rescues & heals nearby damaged vehicles!
          if (erole === 'ambulance') {
            const injured = findNearestDamagedTarget(entry.rig.root.position, allVehCandidates, vid);
            if (injured) {
              const dist = Math.hypot(
                injured.position.x - entry.rig.root.position.x,
                injured.position.z - entry.rig.root.position.z,
              );
              if (dist < 10.5 && injured.stage !== 'burning' && injured.stage !== 'exploded') {
                const { nextDamage, extinguished } = stepFireExtinguish(damageMap.get(injured.id) ?? 0, dt, 0.55);
                damageMap.set(injured.id, nextDamage);
                if (extinguished) {
                  fireStateMap.delete(injured.id);
                  damageMap.delete(injured.id);
                  const te = rigMap.get(injured.id);
                  if (te) {
                    te.rig.bodyGroup.scale.set(1, 1, 1);
                    te.rig.bodyGroup.rotation.set(0, 0, 0);
                    updateRigColor(te.rig, te.meta.color);
                    realisticVfx.emitMist(te.rig.root.position, '#6ee7b7', 8, 1.2);
                    cur.onPlaygroundEvent?.('heal', `${te.meta.name} PULIH!`, '#34d399');
                  }
                }
              }
            }
          }
        });
        if (clockElapsed < manualWaterJetUntil) {
          anyWaterJetActive = true;
          realisticVfx.updateWaterJet(manualWaterJetOrigin, manualWaterJetTarget, clockElapsed);
        }

        // Realistic Mud Puddle dirt accumulation + Automatic 3-stage Car Wash (soap -> rinse -> clean & extinguish)
        activeWashBayIds.clear();
        const mudPuddles: { id: string; entry: { rig: ModelRig; meta: SceneObject } }[] = [];
        const washBays: { id: string; entry: { rig: ModelRig; meta: SceneObject } }[] = [];
        rigMap.forEach((e, oid) => {
          if (!e.rig.root.visible || brokenSet.has(oid)) return;
          if (e.meta.assetId === 'mud_puddle') mudPuddles.push({ id: oid, entry: e });
          else if (e.meta.assetId === 'foam_car_wash') washBays.push({ id: oid, entry: e });
        });

        if (mudPuddles.length > 0 || washBays.length > 0 || carWashStateMap.size > 0) {
          let emittedMudThisFrame = false;
          const shouldEmitWashFx = clockElapsed - lastWashFxAt > 0.085;
          let emittedWashFx = false;

          rigMap.forEach((entry, vid) => {
            if (entry.meta.interaction !== 'vehicle' || !entry.rig.root.visible || brokenSet.has(vid)) return;
            const vPos = entry.rig.root.position;
            const vYaw = entry.rig.root.rotation.y;
            const vScale = entry.meta.scale;
            const speedAbs = Math.abs(dynMap.get(vid)?.speed ?? 0);

            // 1) Mud Puddle check (oriented local rectangle matching puddle graphic)
            let onMud = false;
            for (const mp of mudPuddles) {
              const ms = mp.entry.meta.scale;
              const dx = vPos.x - mp.entry.rig.root.position.x;
              const dz = vPos.z - mp.entry.rig.root.position.z;
              const yaw = mp.entry.rig.root.rotation.y;
              const c = Math.cos(-yaw);
              const sn = Math.sin(-yaw);
              const lx = dx * c - dz * sn;
              const lz = dx * sn + dz * c;
              if (Math.abs(lx) < 5.1 * ms && Math.abs(lz) < 7.8 * ms && Math.abs(vPos.y - mp.entry.rig.root.position.y) < 3.2) {
                onMud = true;
                break;
              }
            }

            let curDirt = vehicleDirtMap.get(vid) ?? 0;
            if (onMud) {
              const nextDirt = stepVehicleDirt(curDirt, true, speedAbs, dt);
              curDirt = nextDirt;
              vehicleDirtMap.set(vid, nextDirt);
              const prevPainted = lastPaintedDirtMap.get(vid) ?? 0;
              if (Math.abs(nextDirt - prevPainted) > 0.03 || (nextDirt >= 0.98 && prevPainted < 0.98)) {
                lastPaintedDirtMap.set(vid, nextDirt);
                updateRigColor(entry.rig, applyDirtToColorHex(entry.meta.color, nextDirt));
              }
              if (speedAbs > 1.0 && !emittedMudThisFrame && clockElapsed - lastMudSplashAt > 0.085) {
                emittedMudThisFrame = true;
                lastMudSplashAt = clockElapsed;
                const rearOff = entry.meta.halfExtents.z * 0.65 * vScale;
                const sideOff = entry.meta.halfExtents.x * 0.72 * vScale;
                const backX = vPos.x + Math.sin(vYaw) * rearOff;
                const backZ = vPos.z + Math.cos(vYaw) * rearOff;
                const perpX = Math.cos(vYaw) * sideOff;
                const perpZ = -Math.sin(vYaw) * sideOff;
                realisticVfx.emitMist(new THREE.Vector3(backX - perpX, vPos.y + 0.35, backZ - perpZ), '#5c4028', 2, 0.85);
                realisticVfx.emitMist(new THREE.Vector3(backX + perpX, vPos.y + 0.35, backZ + perpZ), '#3b2816', 2, 0.75);
                if (speedAbs > 4.0 && clockElapsed - lastWashSoundAt > 0.42) {
                  lastWashSoundAt = clockElapsed;
                  cur.audioEngine.playWaterSpray();
                }
              }
            }

            // 2) Automatic Car Wash 3-stage cycle: soap -> pressurized water rinse -> clean + extinguish fire/smoke
            let hitWash: { id: string; entry: { rig: ModelRig; meta: SceneObject } } | null = null;
            for (const wb of washBays) {
              const ws = wb.entry.meta.scale;
              const d = Math.hypot(vPos.x - wb.entry.rig.root.position.x, vPos.z - wb.entry.rig.root.position.z);
              if (d < 5.3 * ws && Math.abs(vPos.y - wb.entry.rig.root.position.y) < 4.5) {
                hitWash = wb;
                break;
              }
            }

            const prevWash = carWashStateMap.get(vid);
            const activeWashId = hitWash?.id ?? prevWash?.washId ?? null;
            const prevDamage = damageMap.get(vid) ?? 0;
            const fireInfo = fireStateMap.get(vid);
            const isBurningOrSmoking = Boolean(fireInfo && fireInfo.stage !== 'intact') || prevDamage >= 0.28;

            if (!hitWash && (!prevWash || prevWash.phase === 'idle')) {
              return;
            }

            const res = stepCarWashCycle({
              prev: prevWash,
              insideWash: Boolean(hitWash),
              washId: activeWashId,
              currentDirt: curDirt,
              currentDamage: prevDamage,
              isBurningOrSmoking,
              clockSec: clockElapsed,
              dt,
            });
            carWashStateMap.set(vid, res.next);
            vehicleDirtMap.set(vid, res.nextDirt);

            if (activeWashId && res.next.phase !== 'idle') {
              activeWashBayIds.add(activeWashId);
            }

            // Extinguish flames / cool smoke immediately when entering soap mist or water rinse
            if (res.extinguishFire) {
              if (fireInfo) {
                if (res.nextDamage < 0.28) {
                  fireStateMap.delete(vid);
                } else {
                  fireInfo.damage = res.nextDamage;
                  fireInfo.stage = 'smoking';
                }
              }
              if (res.nextDamage <= 0.01) {
                damageMap.delete(vid);
              } else {
                damageMap.set(vid, res.nextDamage);
              }
            }

            // Repaint vehicle smoothly toward original glossy color as mud drains away
            const prevPainted = lastPaintedDirtMap.get(vid) ?? 0;
            if (res.justFinishedClean || Math.abs(res.nextDirt - prevPainted) > 0.025) {
              lastPaintedDirtMap.set(vid, res.nextDirt);
              updateRigColor(entry.rig, applyDirtToColorHex(entry.meta.color, res.nextDirt));
            }

            const bayEntry = hitWash?.entry ?? (activeWashId ? rigMap.get(activeWashId) : undefined);
            if (res.justStartedSoap) {
              squashMap.set(vid, 0.35);
              cur.audioEngine.playFoamWashBubbles();
            }

            if (shouldEmitWashFx && (res.emitFoam || res.emitWaterSpray)) {
              emittedWashFx = true;
              const carTop = new THREE.Vector3(vPos.x, vPos.y + 1.8 * vScale, vPos.z);

              if (res.emitFoam) {
                // Dense billowing white-cyan lather foam clouds coating roof & sides
                realisticVfx.emitSmoke(carTop, '#f8fafc', 3, 1.15, 0.72);
                realisticVfx.emitMist(new THREE.Vector3(vPos.x, vPos.y + 1.1 * vScale, vPos.z), '#e0f2fe', 3, 1.15);
              }

              if (res.emitWaterSpray && bayEntry) {
                const bw = bayEntry.rig.root.position;
                const byaw = bayEntry.rig.root.rotation.y;
                const bs = bayEntry.meta.scale;
                const rx = Math.cos(byaw) * 3.65 * bs;
                const rz = -Math.sin(byaw) * 3.65 * bs;
                const leftNoz = new THREE.Vector3(bw.x - rx, bw.y + 2.4 * bs, bw.z - rz);
                const rightNoz = new THREE.Vector3(bw.x + rx, bw.y + 2.4 * bs, bw.z + rz);

                // Inward pressurized spray mist from BOTH side nozzle arches + overhead bar
                realisticVfx.emitMist(
                  leftNoz.clone().lerp(carTop, 0.52),
                  '#e0f2fe',
                  3,
                  1.25,
                );
                realisticVfx.emitMist(
                  rightNoz.clone().lerp(carTop, 0.52),
                  '#e0f2fe',
                  3,
                  1.25,
                );
                realisticVfx.emitMist(carTop, '#bae6fd', 2, 1.2);

                // Thick rising white steam when rinsing a smoking or burning car!
                if (res.next.hadFireOrSmoke || isBurningOrSmoking) {
                  realisticVfx.emitSmoke(carTop, '#e2e8f0', 3, 1.35, 0.58);
                }

                // Drive the crisp continuous pressurized water jet mesh from the left arch onto the car
                if (!anyWaterJetActive) {
                  anyWaterJetActive = true;
                  realisticVfx.updateWaterJet(leftNoz, carTop, clockElapsed);
                }

                if (clockElapsed - lastWashSoundAt > 0.22) {
                  lastWashSoundAt = clockElapsed;
                  cur.audioEngine.playWaterSpray();
                }
              }
            }

            if (res.justFinishedClean) {
              fireStateMap.delete(vid);
              damageMap.delete(vid);
              vehicleDirtMap.delete(vid);
              lastPaintedDirtMap.set(vid, 0);
              entry.rig.bodyGroup.scale.set(1, 1, 1);
              entry.rig.bodyGroup.rotation.set(0, 0, 0);
              updateRigColor(entry.rig, entry.meta.color);
              realisticVfx.emitMist(new THREE.Vector3(vPos.x, vPos.y + 1.6, vPos.z), '#bae6fd', 8, 1.3);
              if (res.justExtinguished) {
                realisticVfx.emitSmoke(new THREE.Vector3(vPos.x, vPos.y + 1.8, vPos.z), '#f8fafc', 8, 1.45, 0.6);
                cur.onPlaygroundEvent?.('BERSIH', 'API PADAM & BERSIH!', '#38bdf8');
              } else {
                cur.onPlaygroundEvent?.('BERSIH', 'MOBIL BERSIH!', '#38bdf8');
              }
            }
          });

          if (emittedWashFx) lastWashFxAt = clockElapsed;
        }

        if (!anyWaterJetActive) realisticVfx.hideWaterJet();

        damageMap.forEach((dmg, vid) => {
          const entry = rigMap.get(vid);
          if (!entry || entry.meta.interaction !== 'vehicle') return;
          const dent = computeVehicleDent(dmg);
          entry.rig.bodyGroup.scale.set(dent.scaleX, dent.scaleY, dent.scaleZ);
          const isPlayerVeh = cur.mode === 'play' && entry.meta.id === activeControlId;
          const basePitch = isPlayerVeh ? activeBasePitch : 0;
          const baseRoll = isPlayerVeh ? activeBaseRoll : 0;
          entry.rig.bodyGroup.rotation.set(
            basePitch + dent.pitchOffset,
            0,
            baseRoll + dent.rollOffset,
          );
          if (dmg >= 0.28 && clockElapsed - lastSmokeAt > 0.18) {
            lastSmokeAt = clockElapsed;
            realisticVfx.emitSmoke(
              new THREE.Vector3(
                entry.rig.root.position.x,
                entry.rig.root.position.y + 1.4,
                entry.rig.root.position.z,
              ),
              dmg >= 0.56 ? '#2d323a' : '#858f9e',
              2,
              dmg >= 0.56 ? 1.1 : 0.88,
              dmg >= 0.56 ? 0.58 : 0.44,
            );
          }
        });

        // Subtle impact camera shake
        if (cameraShake > 0.01) {
          camera.position.x += (Math.random() - 0.5) * cameraShake;
          camera.position.y += (Math.random() - 0.5) * cameraShake * 0.65;
          cameraShake *= Math.max(0, 1 - dt * 9.0);
        } else {
          cameraShake = 0;
        }

        // Update Multi-Layer Ghost Replays
        if (cur.recordedLayers.length > 0 && cur.mode === 'play') {
          layerReplayElapsed += dt;
          const keepGhosts = new Set(cur.recordedLayers.map((l) => l.id));
          ghostRigs.forEach((g, gid) => {
            if (!keepGhosts.has(gid)) {
              ghostsGroup.remove(g.root);
              ghostRigs.delete(gid);
            }
          });
          for (const layer of cur.recordedLayers) {
            let g = ghostRigs.get(layer.id);
            if (!g) {
              const dummyMeta: SceneObject = {
                id: layer.id,
                name: layer.name,
                assetId: layer.assetId,
                category: 'kendaraan',
                interaction: 'vehicle',
                position: { x: 0, y: 0, z: 0 },
                rotationY: 0,
                scale: 1,
                color: layer.color,
                visible: true,
                waypoints: [],
                halfExtents: { x: 1, y: 1, z: 2 },
                mass: 1000,
                maxSpeed: 20,
              };
              g = buildSceneObjectRig(dummyMeta);
              g.root.traverse((c) => {
                if ((c as THREE.Mesh).isMesh) {
                  const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial;
                  if (m && 'transparent' in m) {
                    const cloned = m.clone();
                    cloned.transparent = true;
                    cloned.opacity = 0.58;
                    (c as THREE.Mesh).material = cloned;
                  }
                }
              });
              ghostsGroup.add(g.root);
              ghostRigs.set(layer.id, g);
            }
            const sample = sampleRecordedLayer(layer.frames, layerReplayElapsed, true);
            if (sample) {
              g.root.position.set(sample.x, sample.y, sample.z);
              g.root.rotation.y = sample.rotY;
              g.bodyGroup.rotation.set(sample.pitch, 0, sample.roll);
              g.wheels.forEach((w) => { w.rotation.x -= (sample.speed * dt) / 0.48; });
            }
          }
        } else if (ghostRigs.size > 0) {
          ghostRigs.forEach((g) => ghostsGroup.remove(g.root));
          ghostRigs.clear();
          layerReplayElapsed = 0;
        }

        // Update particles
        for (const p of particles) {
          if (!p.mesh.visible) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.mesh.visible = false;
            continue;
          }
          p.vel.y -= 18 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += 5 * dt;
          p.mesh.rotation.y += 4 * dt;
          const s = 1 - p.life / p.maxLife;
          p.mesh.scale.setScalar(Math.max(0.05, s));
        }

        // Update #14 floating soap bubbles
        for (const b of bubbles) {
          if (!b.mesh.visible) continue;
          b.life += dt;
          if (b.life >= b.maxLife) {
            b.mesh.visible = false;
            continue;
          }
          b.mesh.position.y += b.vy * dt;
          b.mesh.position.x += (b.driftX + Math.sin(clockElapsed * 2.2 + b.phase) * 0.6) * dt;
          b.mesh.position.z += (b.driftZ + Math.cos(clockElapsed * 1.9 + b.phase) * 0.6) * dt;
          const fade = b.life > b.maxLife - 0.5 ? (b.maxLife - b.life) / 0.5 : 1;
          (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.55 * fade);
        }

        // Update #14 Sky Rainbow Arch fade in/out
        if (partyRainbowTimer > 0) {
          partyRainbowTimer = Math.max(0, partyRainbowTimer - dt);
          const alpha =
            partyRainbowTimer > 7.5
              ? (8.5 - partyRainbowTimer) * 0.68
              : partyRainbowTimer < 2.0
                ? (partyRainbowTimer / 2.0) * 0.68
                : 0.68;
          for (const rm of rainbowMats) {
            rm.opacity = alpha;
          }
          if (partyRainbowTimer <= 0) {
            rainbowGroup.visible = false;
          }
        }

        // Update #13 "Find It!" Quiz 3D Spotlight Beacon
        if (cur.quizTargetId) {
          const targetEntry = rigMap.get(cur.quizTargetId);
          if (targetEntry && targetEntry.rig.root.visible) {
            quizBeaconGroup.visible = true;
            const tp = targetEntry.rig.root.position;
            quizBeaconGroup.position.set(tp.x, tp.y, tp.z);
            const pulse = 1 + Math.sin(clockElapsed * 5.2) * 0.14;
            quizRing.scale.set(pulse, pulse, 1);
            quizDiamond.rotation.y += 2.2 * dt;
            quizDiamond.position.y = 6.6 + Math.sin(clockElapsed * 3.8) * 0.6;
          } else {
            quizBeaconGroup.visible = false;
          }
        } else {
          quizBeaconGroup.visible = false;
        }

        // #22 Expressive Cartoon Eyes (blinking + subtle gaze) & spring Squash & Stretch
        rigMap.forEach((entry, vid) => {
          if (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'aircraft') return;
          if (cur.cartoonEyes) {
            const er = attachCartoonEyes(entry);
            er.group.visible = true;
            er.blinkTimer += dt;
            let eyeScaleY = 1.18;
            if (er.blinkTimer >= er.nextBlink) {
              const p = er.blinkTimer - er.nextBlink;
              if (p < 0.14) {
                eyeScaleY = 0.12;
              } else {
                er.blinkTimer = 0;
                er.nextBlink = 2.0 + Math.random() * 2.6;
              }
            }
            er.group.children.forEach((ch) => {
              ch.scale.y = eyeScaleY;
            });
            const gazeX = Math.sin(clockElapsed * 1.4 + vid.length) * 0.08;
            er.leftPupil.position.x = gazeX;
            er.rightPupil.position.x = gazeX;
          } else {
            const er = eyeRigMap.get(vid);
            if (er) er.group.visible = false;
          }

          // Squash & Stretch impulse decay (compatible with dent scale!)
          const sq = squashMap.get(vid) ?? 0;
          if (sq > 0) {
            const nextSq = Math.max(0, sq - dt);
            if (nextSq <= 0) {
              squashMap.delete(vid);
            } else {
              squashMap.set(vid, nextSq);
            }
            const bounce = nextSq > 0 ? Math.sin((1 - nextSq / 0.6) * Math.PI * 3) * (nextSq / 0.6) * 0.14 : 0;
            const dmg = damageMap.get(vid) ?? 0;
            const dent = computeVehicleDent(dmg);
            entry.rig.bodyGroup.scale.set(
              dent.scaleX * (1 + bounce),
              dent.scaleY * (1 - bounce * 0.9),
              dent.scaleZ * (1 + bounce * 0.5),
            );
          } else if (cur.hornPressed && vid === activeControlId && Math.random() < 0.25) {
            squashMap.set(vid, 0.42);
          }
        });

        // #24 Counting Physics Drop (1 → 20 transparent acrylic tower)
        const wantCount = Boolean(cur.countingDropActive);
        if (wantCount !== countingState.active) {
          countingState = createCountingDropState(wantCount);
          countingBalls.forEach((b) => {
            b.active = false;
            b.mesh.visible = false;
          });
        }
        countingTowerGroup.visible = wantCount;
        if (wantCount) {
          const gyT = sampleWorldGround(cur.terrain, objs, 10, 6);
          countingTowerGroup.position.set(10, gyT, 6);
          const stepRes = stepCountingDrop(countingState, dt);
          countingState = stepRes.next;
          if (stepRes.spawnedNumber) {
            const b = countingBalls[stepRes.spawnedNumber - 1];
            if (b) {
              b.active = true;
              b.y = 13.8;
              b.vy = -1.5;
              b.mesh.position.set(b.tx, b.y, b.tz);
              b.mesh.visible = true;
            }
            const activeLang: GlobalLangCode = cur.globalLang ?? 'en';
            const word = getGlobalNumberWord(stepRes.spawnedNumber, activeLang);
            cur.audioEngine.playCountPopChime(stepRes.spawnedNumber);
            cur.audioEngine.playGlobalSpeech(word, activeLang);
            cur.onCountingTick?.(stepRes.spawnedNumber, word);
          }
          if (stepRes.burstNow) {
            triggerPartyEffects(new THREE.Vector3(10, gyT + 4, 6), true);
            cur.audioEngine.playQuizSuccessFanfare();
          }
          if (stepRes.resetNow) {
            countingBalls.forEach((b) => {
              b.active = false;
              b.mesh.visible = false;
            });
          }
          for (const b of countingBalls) {
            if (!b.active) continue;
            if (b.y > b.targetY || Math.abs(b.vy) > 0.2) {
              b.vy -= 22 * dt;
              b.y += b.vy * dt;
              if (b.y < b.targetY) {
                b.y = b.targetY;
                b.vy = -b.vy * 0.42;
                if (Math.abs(b.vy) < 0.8) b.vy = 0;
              }
              b.mesh.position.set(b.tx, b.y, b.tz);
            }
            b.mesh.rotation.y += 0.9 * dt;
          }
        }

        // #26 Mini-Story 3 Babak Otomatis (Rescue Mode)
        const wantRescue = Boolean(cur.rescueModeActive);
        rescueGroup.visible = wantRescue;
        if (wantRescue) {
          rescueElapsed += dt;
          const rf = computeRescueStoryFrame(rescueElapsed, { x: 0, z: -2 });
          const sGy = sampleWorldGround(cur.terrain, objs, rf.strandedPos.x, rf.strandedPos.z);
          const rGy = sampleWorldGround(cur.terrain, objs, rf.rescuerPos.x, rf.rescuerPos.z);
          strandedRig.root.position.set(rf.strandedPos.x, sGy, rf.strandedPos.z);
          strandedRig.root.rotation.y = Math.PI / 2;
          rescuerRig.root.position.set(rf.rescuerPos.x, rGy, rf.rescuerPos.z);
          rescuerRig.root.rotation.y = rf.rescuerYaw;
          rescuerRig.wheels.forEach((w) => {
            w.rotation.x += (rf.actIndex > 0 ? 4.2 : 0) * dt;
          });
          (rescueBeacon.material as THREE.MeshBasicMaterial).color.set(
            Math.floor(clockElapsed * 6) % 2 === 0 ? '#ef4444' : '#38bdf8',
          );
          if (rf.cableActive) {
            winchLine.visible = true;
            const posAttr = winchLine.geometry.getAttribute('position') as THREE.BufferAttribute;
            posAttr.setXYZ(0, rf.strandedPos.x, sGy + 1.1, rf.strandedPos.z);
            posAttr.setXYZ(1, rf.rescuerPos.x, rGy + 1.1, rf.rescuerPos.z);
            posAttr.needsUpdate = true;
          } else {
            winchLine.visible = false;
          }
          if (rf.actIndex !== lastRescueAct) {
            lastRescueAct = rf.actIndex;
            const activeLang: GlobalLangCode = cur.globalLang ?? 'en';
            const line = GLOBAL_LANGUAGES[activeLang].rescueActs[rf.actIndex];
            cur.audioEngine.playGlobalSpeech(line, activeLang);
            cur.onRescueActChange?.(rf.actIndex, line);
            if (rf.actIndex === 2) {
              triggerPartyEffects(new THREE.Vector3(rf.strandedPos.x, sGy + 2, rf.strandedPos.z), true);
            }
          }
        } else if (lastRescueAct !== -1) {
          lastRescueAct = -1;
          rescueElapsed = 0;
        }

        // Unified Engine Sound Arbiter: ensures engine RPM sound plays across
        // Mode Baca/Eja (Spelling), Jalur Otomatis (RUN), Rescue Story, AND Manual driving!
        const engDecision = resolveActiveEngineAudio({
          mode: cur.mode,
          paused: Boolean(cur.runSettings.paused),
          spellingActive: spellingActiveNow,
          spellingRunner: spellingEngineCandidate,
          rescueActive: wantRescue,
          rescueActIndex: lastRescueAct >= 0 ? lastRescueAct : 0,
          runActive: Boolean(cur.runSettings.active),
          autoRunMovers: autoRunEngineMovers,
          manualVehicle: manualEngineCandidate,
        });
        cur.audioEngine.setEngineClass(engDecision.soundClass);
        cur.audioEngine.updateEngine(engDecision.active, engDecision.speedAbs, engDecision.maxSpeed);

        // #33 Birthday Mode (Giant 3-tier cake + live 3D name plaque + bobbing balloons)
        const showBday = Boolean(cur.birthdaySettings?.active);
        birthdayGroup.visible = showBday;
        if (showBday && cur.birthdaySettings) {
          const bName = cur.birthdaySettings.childName || 'ARKA';
          const bMsg = cur.birthdaySettings.cakeMessage || 'HAPPY BIRTHDAY';
          const bCol = cur.birthdaySettings.vehicleColor || '#f472b6';
          const textKey = `${bName}|${bMsg}|${bCol}`;
          if (textKey !== lastCakeTextKey) {
            lastCakeTextKey = textKey;
            redrawBirthdayCakeText(bName, bMsg, bCol);
          }
          if (bCol !== lastCakeColor) {
            lastCakeColor = bCol;
            updateRigColor(cakeRig, bCol);
            // Tier 1 mesh inside cakeRig uses direct material color — tint it to match chosen cake theme color
            cakeRig.bodyGroup.children.forEach((child) => {
              if (child instanceof THREE.Mesh && child.position.y > 0.9 && child.position.y < 1.2) {
                const m = child.material;
                if (m instanceof THREE.MeshStandardMaterial) {
                  m.color.set(bCol);
                }
              }
            });
          }
          let bx = -10;
          let bz = 6;
          const isShortCake = cur.recordAspect === '9:16';
          if (cur.spelling?.active && spellingLayout && spellingLayout.letters.length > 0) {
            const firstL = spellingLayout.letters[0];
            const nextL = spellingLayout.letters[1] ?? firstL;
            const dx = nextL.x - firstL.x;
            const dz = nextL.z - firstL.z;
            const len = Math.hypot(dx, dz) || 1;
            const rightX = -dz / len;
            const rightZ = dx / len;
            const lateral = isShortCake ? 5.6 : 9.8;
            bx = firstL.x + rightX * lateral;
            bz = firstL.z + rightZ * lateral;
          }
          const bGy = sampleWorldGround(cur.terrain, objs, bx, bz);
          birthdayGroup.position.set(bx, bGy, bz);
          cakeRig.root.rotation.y += 0.25 * dt;
          // Keep topper plaque facing directly toward camera horizontally so custom birthday text is ALWAYS crisp & front-on!
          const toCamX = camera.position.x - birthdayGroup.position.x;
          const toCamZ = camera.position.z - birthdayGroup.position.z;
          topperGroup.rotation.y = Math.atan2(toCamX, toCamZ) - cakeRig.root.rotation.y;
          for (const bal of partyBalloons) {
            bal.mesh.position.y = 5.6 + Math.sin(clockElapsed * 1.9 + bal.phase) * 0.65;
          }
        }

        // Update waving 3D rider mascot ("orang-orangan") ONLY on vehicles/aircraft — never stuck on character heads!
        const showRider = Boolean(cur.birthdaySettings?.active || cur.spelling?.active);
        const riderHost = spellingFocusEntry ?? activeEntry;
        const riderHostIsChar = riderHost?.meta.interaction === 'character';
        riderGroup.visible = showRider && Boolean(riderHost) && !riderHostIsChar;
        if (riderGroup.visible && riderHost) {
          riderCelebrateTimer = Math.max(0, riderCelebrateTimer - dt);
          const excited = riderCelebrateTimer > 0;
          const hostPos = riderHost.rig.root.position;
          const hostRotY = riderHost.rig.root.rotation.y;
          const bounceY = Math.abs(Math.sin(clockElapsed * (excited ? 10 : 4.2))) * (excited ? 0.45 : 0.14);
          const backOff = -riderHost.meta.halfExtents.z * 0.22 * riderHost.meta.scale;
          const ox = Math.sin(hostRotY) * backOff;
          const oz = Math.cos(hostRotY) * backOff;
          const baseSeatY = hostPos.y + Math.max(1.35, riderHost.meta.halfExtents.y * 0.92) * riderHost.meta.scale;
          riderGroup.position.set(hostPos.x + ox, baseSeatY + bounceY, hostPos.z + oz);
          riderGroup.rotation.y = hostRotY;
          partyHatGroup.visible = Boolean(cur.birthdaySettings?.active);
          const waveSpeed = excited ? 13.5 : 5.5;
          leftArmPivot.rotation.z = 0.55 + Math.sin(clockElapsed * waveSpeed) * (excited ? 0.72 : 0.42);
          rightArmPivot.rotation.z = -0.55 - Math.cos(clockElapsed * waveSpeed) * (excited ? 0.72 : 0.42);
          riderHead.rotation.z = Math.sin(clockElapsed * (excited ? 8 : 3)) * 0.12;
        }

        // Process queued multi-wave 3D sky fireworks
        for (let i = queuedFireworks.length - 1; i >= 0; i--) {
          queuedFireworks[i].delay -= dt;
          if (queuedFireworks[i].delay <= 0) {
            const q = queuedFireworks.splice(i, 1)[0];
            launchFireworkBurst(q.origin, q.color);
          }
        }
        for (const p of fireworks) {
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            p.mesh.visible = false;
            continue;
          }
          p.vel.y -= 9.8 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          const s = Math.max(0.08, (1 - p.life / p.maxLife) * 1.35);
          p.mesh.scale.setScalar(s);
        }

        // #30 Instant Weather & Theme Trigger + Automatic Snow for Salju biome
        const autoSnowBiome = getBiomeVisualConfig(cur.terrain.presetId).autoSnow;
        const wEffect: SceneThemeEffect =
          cur.themeEffect && cur.themeEffect !== 'none'
            ? cur.themeEffect
            : autoSnowBiome
              ? 'snow'
              : 'none';
        const wCfg = getThemeEffectConfig(wEffect);
        if (wEffect !== appliedWeatherMode) {
          appliedWeatherMode = wEffect;
          if (wCfg.skyTint) {
            scene.background = new THREE.Color(wCfg.skyTint);
            scene.fog = new THREE.Fog(wCfg.fogTint ?? wCfg.skyTint, 30, Math.max(120, cur.visual.fogDistance * 0.85));
          } else {
            syncVisual(cur.visual, cur.terrain.presetId);
          }
          const colAttr = weatherGeo.getAttribute('color') as THREE.BufferAttribute;
          const rbCols = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
          const tmpC = new THREE.Color();
          for (let i = 0; i < WEATHER_COUNT; i++) {
            if (wEffect === 'snow') {
              tmpC.set('#ffffff');
            } else if (wEffect === 'storm') {
              tmpC.set('#bae6fd');
            } else if (wEffect === 'rainbow_rain' || wEffect === 'neon_party') {
              tmpC.set(rbCols[i % rbCols.length]);
            } else {
              tmpC.set('#ffffff');
            }
            colAttr.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
          }
          colAttr.needsUpdate = true;
          weatherMat.map =
            wEffect === 'storm' || wEffect === 'rainbow_rain'
              ? rainStreakTex
              : wEffect === 'snow'
                ? softSnowTex
                : null;
          weatherMat.alphaTest = 0;
          weatherMat.size = wEffect === 'snow' ? 0.62 : wEffect === 'storm' ? 1.85 : wEffect === 'rainbow_rain' ? 1.35 : 0.85;
          weatherMat.opacity = wEffect === 'storm' ? 0.72 : 0.88;
          weatherMat.needsUpdate = true;
          weatherPoints.visible = wEffect !== 'none';
          neonStageLight.intensity = wEffect === 'neon_party' ? 3.5 : 0;
          if (wEffect === 'neon_party') {
            sun.intensity = Math.min(sun.intensity, 0.55);
            hemi.intensity = 0.35;
          } else if (wEffect === 'storm') {
            sun.intensity = 0.55;
            hemi.intensity = 0.48;
          }
        }
        if (wEffect !== 'none') {
          const pAttr = weatherGeo.getAttribute('position') as THREE.BufferAttribute;
          const fallMul = wEffect === 'storm' ? 3.8 : wEffect === 'rainbow_rain' ? 2.8 : wEffect === 'snow' ? 0.65 : -0.35;
          for (let i = 0; i < WEATHER_COUNT; i++) {
            let py = pAttr.getY(i) - weatherSpeeds[i] * fallMul * dt;
            let px = pAttr.getX(i) + (wEffect === 'snow' ? Math.sin(clockElapsed + i) * 0.7 * dt : wEffect === 'storm' ? -2.2 * dt : 0);
            if (py < 0) {
              py = 36;
              px = (Math.random() - 0.5) * 95;
            } else if (py > 38) {
              py = 1;
            }
            pAttr.setXY(i, px, py);
          }
          pAttr.needsUpdate = true;
          if (wEffect === 'neon_party') {
            const hue = (clockElapsed * 0.25) % 1;
            neonStageLight.color.setHSL(hue, 0.9, 0.6);
            neonStageLight.position.set(Math.sin(clockElapsed * 0.8) * 18, 16, Math.cos(clockElapsed * 0.8) * 18);
          }
        }
        // Dynamic storm lightning flash + thunder rumble
        lightningState = stepLightningState(lightningState, clockElapsed, dt, wEffect === 'storm');
        if (wEffect === 'storm') {
          if (lightningState.justStruck) {
            cur.audioEngine.playThunder();
          }
          const baseBg = new THREE.Color('#334155');
          const flashCol = new THREE.Color('#e2e8f0');
          scene.background = baseBg.lerp(flashCol, lightningState.flashIntensity * 0.75);
          hemi.intensity = 0.48 + lightningState.flashIntensity * 1.9;
        }

        // Keep shadow frustum anchored near active object / camera target
        const focus = cur.mode === 'play' && activeEntry ? activeEntry.rig.root.position : controls.target;
        sun.target.position.set(focus.x, 0, focus.z);

        renderer.render(scene, camera);

        // Blit to offscreen record canvas using exact cover-crop so 9:16 NEVER squishes!
        if (mediaRecorder && mediaRecorder.state === 'recording' && recordCtx && recordCanvas) {
          const crop = computeCoverCrop(canvas.width, canvas.height, recordCanvas.width, recordCanvas.height);
          recordCtx.drawImage(canvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, recordCanvas.width, recordCanvas.height);
          drawAllRecordOverlays(recordCtx, recordCanvas.width, recordCanvas.height);
        }

        // Throttled HUD telemetry (~10Hz)
        if (now - lastHudEmit > 100) {
          lastHudEmit = now;
          const actDyn = activeEntry ? dynMap.get(activeEntry.meta.id) : undefined;
          const speedMs = actDyn?.speed ?? 0;
          const groundH = activeEntry
            ? sampleWorldGround(cur.terrain, objs, activeEntry.rig.root.position.x, activeEntry.rig.root.position.z)
            : 0;
          const alt = activeEntry ? Math.max(0, activeEntry.rig.root.position.y - groundH) : 0;
          const destructibleTotal = objs.filter((o) => o.interaction === 'destructible').length;

          cur.onTelemetry({
            speedKmh: Math.round(Math.abs(speedMs) * 3.6),
            altitudeM: Math.round(alt),
            gear: speedMs < -0.5 ? 'R' : Math.abs(speedMs) < 0.3 ? 'N' : `${Math.min(6, Math.max(1, Math.ceil(Math.abs(speedMs) / 6)))}`,
            headingDeg: normalizeAngleDeg(-(activeEntry?.rig.root.rotation.y ?? 0)),
            activeObjectName: activeEntry?.meta.name ?? '-',
            activeCategory: activeEntry?.meta.category ?? 'none',
            isAircraft: activeEntry?.meta.interaction === 'aircraft',
            isCharacter: activeEntry?.meta.interaction === 'character',
            isVehicle: activeEntry?.meta.interaction === 'vehicle',
            canEnterVehicle: canEnterName,
            canHitchTrailer: canHitch,
            isHitched,
            hoverActive: cur.hoverActive,
            lightMode: cur.lightMode,
            turnSignal: cur.turnSignal,
            brokenCount: brokenSet.size,
            destructibleTotal,
            gateCount,
            damagePct: Math.round(((activeEntry ? damageMap.get(activeEntry.meta.id) : 0) ?? 0) * 100),
            dirtPct: Math.round(((activeEntry ? vehicleDirtMap.get(activeEntry.meta.id) : 0) ?? 0) * 100),
            playerPos: activeEntry
              ? {
                  x: activeEntry.rig.root.position.x,
                  y: activeEntry.rig.root.position.y,
                  z: activeEntry.rig.root.position.z,
                }
              : { x: 0, y: 0, z: 0 },
            playerRotY: activeEntry?.rig.root.rotation.y ?? 0,
            fps: currentFps,
            activeAssetId: activeEntry?.meta.assetId,
            activeWeaponId: activeEntry ? getWeaponForObject(activeEntry.meta).weaponId : undefined,
            activeWeaponName: activeEntry ? getWeaponForObject(activeEntry.meta).weaponName : undefined,
            activeWeaponKey: WEAPON_HOTKEY,
            activeWeaponReadyPct: activeEntry
              ? Math.round(
                  getWeaponCooldownRatio(
                    weaponCooldownMap.get(activeEntry.meta.id) ?? -99,
                    clockElapsed,
                    getWeaponForObject(activeEntry.meta),
                  ) * 100,
                )
              : 100,
            activeWeaponColor: activeEntry ? getWeaponForObject(activeEntry.meta).color : undefined,
          });
        }

        afterDraw(tick);
      };

      afterDraw(tick);

      // ResizeObserver for crisp container fit
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = Math.max(1, entry.contentRect.width);
          const h = Math.max(1, entry.contentRect.height);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      });
      ro.observe(container);

      const onContextLost = (e: Event) => { e.preventDefault(); };
      canvas.addEventListener('webglcontextlost', onContextLost);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
        ro.disconnect();
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', clearInputs);
        document.removeEventListener('visibilitychange', clearInputs);
        controls.dispose();
        terrainGeo.dispose();
        terrainMat.dispose();
        terrainTex.map.dispose();
        terrainTex.bumpMap.dispose();
        contactShadowTex.dispose();
        realisticVfx.dispose();
        weaponFx.dispose();
        sniperSightGeo.dispose();
        sniperSightMat.dispose();
        scorchTex.dispose();
        skidTex.dispose();
        shockwaveTex.dispose();
        rainStreakTex.dispose();
        softSnowTex.dispose();
        renderer.dispose();
      };
    }, []);

    return (
      <div
        ref={mountRef}
        className="w-full h-full absolute inset-0 overflow-hidden bg-[#0b1017]"
        aria-label="Kanvas 3D FLOW-ANIMATION"
      />
    );
  },
);
