export type AppMode = 'editor' | 'play';

export type QualityLevel = 'low' | 'medium' | 'high';

export type DockTab =
  | 'backup'
  | 'peta'
  | 'koleksi'
  | 'kendaraan'
  | 'pesawat'
  | 'tractor'
  | 'karakter'
  | 'animal'
  | 'dekorasi'
  | 'objek'
  | 'lanskap'
  | 'sketch';

export type ObjectCategory =
  | 'kendaraan'
  | 'pesawat'
  | 'tractor'
  | 'karakter'
  | 'animal'
  | 'dekorasi';

export type InteractionMode =
  | 'static'
  | 'surface'
  | 'dynamic'
  | 'destructible'
  | 'decor'
  | 'vehicle'
  | 'trailer'
  | 'aircraft'
  | 'character'
  | 'animal';

export type MapPresetId =
  | 'padang'
  | 'pesisir'
  | 'ladang'
  | 'sirkuit'
  | 'darat'
  | 'laut'
  | 'udara'
  | 'gunung'
  | 'salju'
  | (string & {});

export type CameraMode = 'orbit' | 'follow' | 'cinematic' | 'top' | 'cockpit';

export type LightMode = 'off' | 'parking' | 'low' | 'high';

export type TurnSignal = 'none' | 'left' | 'right' | 'hazard';

export type TimeOfDay = 'siang' | 'sore' | 'senja' | 'malam';

export type WeatherMode = 'cerah' | 'mendung';

export type PaintTexture = 'grass' | 'soil' | 'sand' | 'asphalt' | 'gravel' | 'reset';

export type BrushTool =
  | 'none'
  | 'raise'
  | 'lower'
  | 'flatten'
  | 'smooth'
  | 'paint';

export type EngineSoundClass = 'sedan' | 'truck' | 'tractor' | 'aircraft' | 'heli';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Waypoint {
  x: number;
  y: number;
  z: number;
}

export interface SceneObject {
  id: string;
  name: string;
  assetId: string;
  category: ObjectCategory;
  interaction: InteractionMode;
  position: Vec3;
  rotationY: number; // radians
  scale: number; // 1 = 100%
  color: string;
  decalText?: string;
  visible: boolean;
  isMainVehicle?: boolean;
  isSecondaryVehicle?: boolean;
  customModelKey?: string; // points to IndexedDB/in-memory uploaded file
  forwardYawDeg?: number; // model facing correction applied at load
  eduColorName?: string; // optional override for kids edu overlay
  eduLabelEn?: string; // optional English label for kids edu overlay
  waypoints: Waypoint[];
  // Runtime / physics metadata hints
  halfExtents: Vec3;
  mass: number;
  maxSpeed: number; // m/s
  soundClass?: EngineSoundClass;
  // Optional universal weapon override (any vehicle, aircraft, or character can pick any weapon)
  weaponOverride?: string;
  // Optional attachment (trailer to tractor/truck)
  hitchedToId?: string | null;
  // Optional Mode Tempur v2 tags (backward-compatible)
  battleTeam?: 'hero' | 'enemy';
  isBoss?: boolean;
  isExplosiveBarrel?: boolean;
  isBattleProp?: boolean;
}

export interface AssetCatalogItem {
  id: string;
  name: string;
  category: ObjectCategory;
  interaction: InteractionMode;
  defaultColor: string;
  defaultScale: number;
  halfExtents: Vec3;
  mass: number;
  maxSpeed: number;
  soundClass?: EngineSoundClass;
  tags: string[];
  description: string;
}

export interface MapPreset {
  id: MapPresetId;
  name: string;
  description: string;
  terrainSize: number;
  gridRes: number;
  baseColor: string;
  groundTint: string;
  accentColor: string;
  skyTop: string;
  skyHorizon: string;
  fogDensity: number;
  waterLevel: number | null;
}

export interface TerrainState {
  presetId: MapPresetId;
  size: number; // world meters (square: -size/2 .. +size/2)
  res: number; // vertices per side
  heights: number[]; // res * res
  paint: number[]; // res * res (0=base, 1=grass, 2=soil, 3=sand, 4=asphalt, 5=gravel)
  groundTint: string;
  // Optional pluggable 3D custom map overlay/surface
  customMapKey?: string;
  customMapName?: string;
  customMapWaterLevel?: number | null;
  customMapSkyHex?: string;
  customMapSpawn?: Vec3;
}

export interface BrushSettings {
  tool: BrushTool;
  radius: number; // meters
  strength: number; // 0.1 - 1.0
  texture: PaintTexture;
}

export interface VisualSettings {
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  exposure: number; // 0.6 - 1.8
  contrast: number; // 0.8 - 1.4
  saturation: number; // 0.6 - 1.5
  sunAzimuth: number; // degrees 0-360
  sunElevation: number; // degrees 10-85
  sunIntensity: number; // 0.2 - 3.0
  shadowStrength: number; // 0.0 - 1.0
  shadowSoftness: number; // 1 - 6
  fogDistance: number; // 40 - 300
  tiltShift: boolean;
}

export interface AudioSettings {
  muted: boolean;
  masterVolume: number; // 0 - 1
  engineVolume: number; // 0 - 1
  sfxVolume: number; // 0 - 1
  ambientVolume: number; // 0 - 1
  musicVolume: number; // 0 - 1
  engineClass: EngineSoundClass;
  autoDucking: boolean;
  showNowPlaying: boolean;
  shuffleMusic: boolean;
  loopMusic: boolean;
  crossfadeSec: number;
}

export interface RunSettings {
  active: boolean;
  paused: boolean;
  drawingTrack: boolean;
  speed: number; // m/s
  loop: boolean;
  subtle: boolean;
  autoTraffic?: boolean;
  crashSlowMo?: boolean;
}

export type AudioPresetId = 'fokus_ejaan' | 'musik_ceria' | 'balap_realistis';

export type SpellingCinematicShot = 'follow' | 'side_sweep' | 'low_hero' | 'high_arc';

export interface WordPlaylist {
  id: string;
  name: string;
  rawInput: string;
  builtIn?: boolean;
}

export interface QuizState {
  active: boolean;
  score: number;
  streak: number;
  targetObjectId: string | null;
  targetKind: 'letter' | 'number' | 'shape' | 'animal' | null;
  promptEn: string;
  promptId: string;
  targetLabel: string;
  targetColor: string;
  lastResult: 'correct' | null;
}

export interface SpellingSettings {
  active: boolean;
  rawInput: string;
  secondsPerLetter: number;
  celebrateSec: number;
  voiceLang: 'en' | 'id';
  wordIndex: number;
  rerollSeed?: number;
}

export interface PanelVisibility {
  header: boolean;
  dock: boolean;
  inspector: boolean;
  hud: boolean;
  controls: boolean;
  runPanel: boolean;
}

export interface RecordedFrame {
  t: number; // seconds
  x: number;
  y: number;
  z: number;
  rotY: number;
  pitch: number;
  roll: number;
  speed: number;
}

export interface RecordedLayer {
  id: string;
  name: string;
  assetId: string;
  color: string;
  duration: number;
  frames: RecordedFrame[];
}

export interface SavedMapSlot {
  id: string;
  name: string;
  updatedAt: string;
  presetId: MapPresetId;
  objectCount: number;
  thumbnail?: string; // data URL jpeg
  data: MapBackupPayload;
}

export interface MapBackupPayload {
  version: number;
  name: string;
  savedAt: string;
  terrain: TerrainState;
  visual: VisualSettings;
  objects: SceneObject[];
  runSpeed: number;
}

export interface HudTelemetry {
  speedKmh: number;
  altitudeM: number;
  gear: string;
  headingDeg: number;
  activeObjectName: string;
  activeCategory: ObjectCategory | 'none';
  isAircraft: boolean;
  isCharacter: boolean;
  isVehicle: boolean;
  canEnterVehicle: string | null;
  canHitchTrailer: boolean;
  isHitched: boolean;
  hoverActive: boolean;
  lightMode: LightMode;
  turnSignal: TurnSignal;
  brokenCount: number;
  destructibleTotal: number;
  gateCount: number;
  damagePct: number;
  dirtPct?: number;
  playerPos: Vec3;
  playerRotY: number;
  fps: number;
  activeAssetId?: string;
  activeWeaponId?: string;
  activeWeaponName?: string;
  activeWeaponKey?: string;
  activeWeaponReadyPct?: number;
  activeWeaponColor?: string;
}

export type RecordResolution = '1080p' | '2k' | '4k';
export type RecordFormat = 'mp4' | 'webm';

export interface VideoClip {
  id: string;
  name: string;
  url: string;
  aspect: '16:9' | '9:16';
  resolution?: RecordResolution;
  format?: RecordFormat;
  mimeType?: string;
  width?: number;
  height?: number;
  durationSec: number;
  sizeBytes: number;
  createdAt: string;
  thumbnailDataUrl?: string;
  youtubeMeta?: {
    title: string;
    description: string;
    tags: string[];
    hashtags: string[];
    thumbnailHeadline: string;
    thumbnailBadge: string;
  };
}

export interface CustomAssetRecord {
  key: string;
  name: string;
  format: string;
  category: ObjectCategory | 'map';
}

export type EduLanguage = 'off' | 'id' | 'en' | 'bilingual';

export type KidsPresetId =
  | 'parade_warna'
  | 'tanjakan_bola'
  | 'kebun_traktor'
  | 'pantai_pesawat'
  | (string & {});

export type AutoCamShot = 'side' | 'chase_low' | 'drone_orbit' | 'wide_scenic' | 'road_pov';

export interface LiveStudioSettings {
  active: boolean; // OBS Clean Feed Mode
  aspect: '16:9' | '9:16';
  autoCamera: boolean;
  camIntervalSec: number; // 6 - 20
  autoDayNight: boolean;
  dayCycleMin: number; // 5 / 15 / 30
  autoResetDestructibles: boolean;
  resetIntervalSec: number; // 8 - 30
  autoSceneRotation: boolean;
  sceneIntervalMin: number; // 5 / 15 / 30
  eduLanguage: EduLanguage;
  brandWatermark: string;
  brandLogoDataUrl?: string;
  showTitleBanner: string;
  visualTheme: 'default' | 'sunny' | 'pastel' | 'golden';
  antiStuck: boolean;
}

export interface PluggableManifest {
  manifestType: 'object' | 'map';
  version: number;
  name: string;
  eduLabelEn?: string;
  eduColorName?: string;
  category?: ObjectCategory;
  interaction?: InteractionMode;
  forwardYawDeg?: number;
  targetSize?: number; // meters
  maxSpeed?: number;
  soundClass?: EngineSoundClass;
  color?: string;
  // Map-only optional fields
  waterLevel?: number | null;
  skyHorizon?: string;
  spawn?: Vec3;
  defaultWaypoints?: Waypoint[];
}

export interface LibraryItemMeta {
  key: string;
  kind: 'object' | 'map';
  name: string;
  format: string; // e.g. 'GLB', 'ZIP/GLTF', 'OBJ'
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: ObjectCategory;
  interaction: InteractionMode;
  forwardYawDeg: number;
  targetSize: number;
  maxSpeed: number;
  soundClass: EngineSoundClass;
  color: string;
  eduColorName?: string;
  eduLabelEn?: string;
  waterLevel?: number | null;
  skyHorizon?: string;
  spawn?: Vec3;
  halfExtents: Vec3;
  animationCount: number;
  socketSummary: string[];
  thumbnail?: string; // data URL PNG/JPEG
  createdAt: string;
}

export interface GateEventInfo {
  count: number;
  actorName: string;
  actorColor: string;
}

export interface MusicTrackItem {
  id: string;
  name: string;
  url: string;
}
