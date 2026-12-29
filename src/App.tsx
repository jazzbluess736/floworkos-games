import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildPresetObjects,
  createObjectId,
  createSceneObjectFromCatalog,
  DEFAULT_VISUAL_SETTINGS,
  getPreset,
  TIME_OF_DAY_PRESETS,
} from './sim/catalog.ts';
import {
  createTerrainForPreset,
  resizeTerrain,
  sampleTerrainHeight,
} from './sim/physics.ts';
import {
  buildKidsLivePreset,
  KIDS_LIVE_PRESETS,
} from './sim/kidsPresets.ts';
import {
  computeHotSwapPatch,
  getKidsThemePatch,
} from './sim/pluggable.ts';
import {
  buildAutoTourWaypoints,
  ECO_MODE_STORAGE_KEY,
  filterKidsSafeWords,
  formatColoredVehicleName,
  getAnimalEduInfo,
  getNumberWordEn,
  getNumberWordId,
  loadWordPlaylists,
  pickQuizTarget,
  saveWordPlaylists,
} from './sim/edu.ts';
import {
  buildBackupPayload,
  deleteSavedMap,
  duplicateSavedMap,
  estimateStorageUsageBytes,
  listSavedMaps,
  loadAutosave,
  parseBackupPayload,
  saveAutosave,
  upsertSavedMap,
} from './sim/storage.ts';
import type {
  AppMode,
  AssetCatalogItem,
  AudioSettings,
  BrushSettings,
  CameraMode,
  DockTab,
  HudTelemetry,
  KidsPresetId,
  LibraryItemMeta,
  LightMode,
  LiveStudioSettings,
  MapPresetId,
  MusicTrackItem,
  ObjectCategory,
  PanelVisibility,
  PluggableManifest,
  QualityLevel,
  QuizState,
  RecordResolution,
  RecordedLayer,
  RunSettings,
  SavedMapSlot,
  SceneObject,
  SpellingSettings,
  TerrainState,
  TimeOfDay,
  TurnSignal,
  VideoClip,
  VisualSettings,
  WordPlaylist,
} from './sim/types.ts';
import { StudioAudioEngine } from './engine/audio.ts';
import {
  loadCustomModelFromBuffer,
  removeCachedCustomModel,
} from './engine/modelLoader.ts';
import {
  deleteLibraryItem,
  estimateLibraryBytes,
  exportLibraryPackZip,
  getLibraryItemBlob,
  inspectUploadedManifest,
  listLibraryItems,
  saveLibraryItem,
  updateLibraryItemMeta,
} from './engine/assetLibrary.ts';
import {
  SimulatorViewport,
  type SimulatorViewportHandle,
} from './engine/SimulatorViewport.tsx';
import { applyVehicleRole } from './sim/traffic.ts';
import { HeaderBar } from './components/HeaderBar.tsx';
import { TopRightControls } from './components/TopRightControls.tsx';
import { RunPanel } from './components/RunPanel.tsx';
import { EditorDock } from './components/EditorDock.tsx';
import { InspectorPanel } from './components/InspectorPanel.tsx';
import { DriveHUD } from './components/DriveHUD.tsx';
import {
  AudioMusicPanel,
  InfoHelpModal,
  SaveMapModal,
  VideoClipsModal,
  VisualStudioPanel,
} from './components/Modals.tsx';
import {
  ImportWizardModal,
  type ImportWizardResult,
} from './components/ImportWizardModal.tsx';
import {
  LiveOverlays,
  LiveStudioModal,
} from './components/LiveStudioModal.tsx';
import {
  OPERATOR_CHANNEL_NAME,
  RemoteOperatorView,
  type OperatorCommand,
  type OperatorStateSnapshot,
} from './components/RemoteOperatorView.tsx';
import { ThumbnailStudioModal } from './components/ThumbnailStudioModal.tsx';
import {
  buildPlaygroundShowcase,
  isPlaygroundAsset,
} from './sim/playground.ts';
import {
  drawYouTubeThumbnail,
  generateYouTubeMetadata,
  type YouTubeMetadata,
} from './sim/youtubeStudio.ts';
import {
  QuizHUD,
  WordBuilderHUD,
  type SpellingHudState,
} from './components/SpellingPanel.tsx';
import {
  BattleMiniControls,
  HitMarkerOverlay,
  SniperScopeOverlay,
} from './components/BattlePanel.tsx';
import { BattleGameHud } from './components/BattleGameHud.tsx';
import {
  ALLY_ROBLOX_COLORS,
  BATTLE_BOSS_SCALE,
  DEFAULT_BATTLE_SETTINGS,
  GANK_MOTOR_COLORS,
  HERO_SHORT_WEAPONS,
  HERO_SKIN_PRESETS,
  MONSTER_COLORS,
  RIVAL_ROBLOX_COLORS,
  buildBattleBatchShortQueue,
  buildOneClickShortConfig,
  clampRecordDurationSec,
  computeArenaCoverLayout,
  computeBattleArenaLimit,
  computeBattleSpawnPositions,
  computeBattleZoneAnchor,
  computeWaveConfig,
  formatCountdownSec,
  isRobloxCharacter,
  pickHeroSkin,
  resolveBattleZone,
  type BattleBatchShortItem,
  type BattleHudState,
  type BattleSettings,
  type BattleZoneId,
  type ConcreteBattleZoneId,
  type HeroSkinId,
} from './sim/battle.ts';
import { ProStudioModal } from './components/ProStudioModal.tsx';
import {
  GARAGE_COLOR_PALETTE,
  GLOBAL_LANGUAGES,
  buildBatchShortsQueue,
  buildBirthdayBanner,
  getPhonicsInfo,
  loadBrandingSettings,
  parseLiveChatCommands,
  saveBrandingSettings,
  serializeDirectorScript,
  validateDirectorScript,
  type BatchShortItem,
  type BirthdaySettings,
  type BrandingSettings,
  type ChatQueueItem,
  type DirectorKeyframe,
  type DirectorScript,
  type GlobalLangCode,
  type SceneThemeEffect,
  type ThemePackDef,
  type ThemePackId,
} from './sim/studioPro.ts';
import { exportThemePackZip, parseThemePackZip } from './sim/themePackZip.ts';
import {
  downloadRuntimePluginFile,
  fetchRuntimePluginIndex,
  type RuntimePluginEntry,
  type RuntimePluginIndex,
} from './sim/runtimePlugins.ts';

const DEFAULT_TELEMETRY: HudTelemetry = {
  speedKmh: 0,
  altitudeM: 0,
  gear: 'N',
  headingDeg: 0,
  activeObjectName: '-',
  activeCategory: 'none',
  isAircraft: false,
  isCharacter: false,
  isVehicle: true,
  canEnterVehicle: null,
  canHitchTrailer: false,
  isHitched: false,
  hoverActive: false,
  lightMode: 'off',
  turnSignal: 'none',
  brokenCount: 0,
  destructibleTotal: 0,
  gateCount: 0,
  damagePct: 0,
  playerPos: { x: 0, y: 0, z: 0 },
  playerRotY: 0,
  fps: 60,
};

const DEFAULT_VISIBILITY: PanelVisibility = {
  header: true,
  dock: true,
  inspector: true,
  hud: true,
  controls: true,
  runPanel: true,
};

const DEFAULT_LIVE_SETTINGS: LiveStudioSettings = {
  active: false,
  aspect: '16:9',
  autoCamera: true,
  camIntervalSec: 12,
  autoDayNight: false,
  dayCycleMin: 15,
  autoResetDestructibles: true,
  resetIntervalSec: 14,
  autoSceneRotation: false,
  sceneIntervalMin: 15,
  eduLanguage: 'bilingual',
  brandWatermark: '',
  showTitleBanner: '',
  visualTheme: 'sunny',
  antiStuck: true,
};

const LIVE_SETTINGS_STORAGE_KEY = 'terradrive_live_settings_v1';

function findClearSpawnPos(
  objects: SceneObject[],
  halfExtents: { x: number; z: number },
): { x: number; z: number } {
  const baseRadius = Math.max(halfExtents.x, halfExtents.z) + 2.2;
  for (let step = 0; step < 48; step++) {
    const ang = step * 0.85;
    const dist = 6 + step * 1.65;
    const cx = Math.round(Math.cos(ang) * dist * 2) / 2;
    const cz = Math.round(Math.sin(ang) * dist * 2) / 2;
    const blocked = objects.some((o) => {
      const minClear = Math.max(o.halfExtents.x, o.halfExtents.z) * o.scale + baseRadius;
      return Math.hypot(o.position.x - cx, o.position.z - cz) < minClear * 0.72;
    });
    if (!blocked) {
      return { x: cx, z: cz };
    }
  }
  return { x: -16, z: 12 };
}

export default function App() {
  const viewportRef = useRef<SimulatorViewportHandle | null>(null);
  const audioEngine = useMemo(() => new StudioAudioEngine(), []);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const eduPopupTimerRef = useRef<number | null>(null);
  const [eduPopup, setEduPopup] = useState<{
    tag: string;
    big: string;
    label: string;
    color: string;
    seq: number;
  } | null>(null);

  const battleActiveRef = useRef(false);

  const showEduPopup = useCallback(
    (tag: string, big: string, label: string, color: string) => {
      if (battleActiveRef.current) return;
      setEduPopup((prev) => ({ tag, big, label, color, seq: (prev?.seq ?? 0) + 1 }));
      if (eduPopupTimerRef.current !== null) {
        window.clearTimeout(eduPopupTimerRef.current);
      }
      eduPopupTimerRef.current = window.setTimeout(() => {
        setEduPopup(null);
        eduPopupTimerRef.current = null;
      }, 1750);
    },
    [],
  );

  const phonicsModeRef = useRef(false);
  const globalLangRef = useRef<GlobalLangCode>('en');
  const recordKeyframeRef = useRef<((event: DirectorKeyframe['event'], value: string) => void) | null>(null);
  const showToastRef = useRef<(msg: string, durationMs?: number) => void>(() => {});

  const handleLetterHit = useCallback(
    (letter: string, color: string) => {
      if (phonicsModeRef.current) {
        const info = getPhonicsInfo(letter);
        showEduPopup(`PHONICS ${info.phonetic}`, info.emoji, `${info.letter} - ${info.word}`.toUpperCase(), info.color);
      } else {
        showEduPopup('LETTER', letter, letter, color);
      }
      recordKeyframeRef.current?.('letter', letter);
    },
    [showEduPopup],
  );

  const handleShapeHit = useCallback(
    (shapeLabel: string, color: string) => {
      const symbolMap: Record<string, string> = {
        triangle: '▲',
        pyramid: '△',
        cube: '■',
        sphere: '●',
        cylinder: '▮',
        cone: '▲',
        diamond: '◆',
        star: '★',
        donut: '◎',
        heart: '♥',
      };
      const icon = symbolMap[shapeLabel.toLowerCase()] ?? '●';
      showEduPopup('SHAPE', icon, shapeLabel.toUpperCase(), color);
    },
    [showEduPopup],
  );

  const handleNumberHit = useCallback(
    (num: number, color: string) => {
      showEduPopup('NUMBER', String(num), `${getNumberWordEn(num)} / ${getNumberWordId(num)}`.toUpperCase(), color);
    },
    [showEduPopup],
  );

  const handleAnimalHit = useCallback(
    (assetId: string) => {
      const info = getAnimalEduInfo(assetId);
      if (!info) return;
      showEduPopup('ANIMAL', info.labelEn.slice(0, 3).toUpperCase(), info.voiceLineEn.toUpperCase(), info.badgeColor);
    },
    [showEduPopup],
  );

  const handleColorWash = useCallback(
    (objectId: string, newColorHex: string, phrase: string) => {
      setObjects((prev) => prev.map((o) => (o.id === objectId ? { ...o, color: newColorHex } : o)));
      showEduPopup('COLOR', '★', phrase.toUpperCase(), newColorHex);
    },
    [showEduPopup],
  );

  useEffect(() => {
    return () => {
      if (eduPopupTimerRef.current !== null) {
        window.clearTimeout(eduPopupTimerRef.current);
      }
      audioEngine.dispose();
    };
  }, [audioEngine]);

  // Initial load from autosave or default Padang Rumput preset
  const initialData = useMemo(() => {
    const saved = loadAutosave();
    if (saved) {
      const pid = saved.terrain.presetId;
      const isWaterOrAir = pid === 'laut' || pid === 'udara';
      const objs = [...saved.objects];
      if (!isWaterOrAir) {
        if (!objs.some((o) => o.assetId === 'mud_puddle')) {
          const mp = createSceneObjectFromCatalog('mud_puddle', { x: 0, y: 0, z: -7 });
          if (mp) objs.push({ ...mp, id: 'auto_mud_puddle', name: 'Jalan Becek', rotationY: 0 });
        }
        if (!objs.some((o) => o.assetId === 'foam_car_wash')) {
          const fw = createSceneObjectFromCatalog('foam_car_wash', { x: 0, y: 0, z: -28 });
          if (fw) objs.push({ ...fw, id: 'auto_foam_car_wash', name: 'Cuci Mobil Berbusa', rotationY: 0 });
        }
      }
      return { ...saved, objects: objs };
    }
    return {
      name: 'Padang Rumput',
      terrain: createTerrainForPreset('padang'),
      visual: DEFAULT_VISUAL_SETTINGS,
      objects: buildPresetObjects('padang'),
      runSpeed: 12,
    };
  }, []);

  const autostartPlay = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [mode, setMode] = useState<AppMode>(autostartPlay ? 'play' : 'editor');
  const [mapName, setMapName] = useState<string>(initialData.name);
  const [terrain, setTerrain] = useState<TerrainState>(initialData.terrain);
  const terrainUndoRef = useRef<TerrainState[]>([]);
  const [undoCount, setUndoCount] = useState(0);

  const [objects, setObjects] = useState<SceneObject[]>(initialData.objects);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DockTab>('kendaraan');
  const [quality, setQuality] = useState<QualityLevel>('medium');
  const [visual, setVisual] = useState<VisualSettings>(initialData.visual);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    muted: false,
    masterVolume: 0.75,
    engineVolume: 0.35,
    sfxVolume: 0.65,
    ambientVolume: 0.18,
    musicVolume: 0.7,
    engineClass: 'truck',
    autoDucking: true,
    showNowPlaying: true,
    shuffleMusic: false,
    loopMusic: true,
    crossfadeSec: 1.5,
  });

  // Lifted music playlist state (keeps playing across panel toggles & Live Mode)
  const [musicTracks, setMusicTracks] = useState<MusicTrackItem[]>([]);
  const [activeTrackIdx, setActiveTrackIdx] = useState<number>(-1);
  const [musicPlaying, setMusicPlaying] = useState(false);

  // Permanent IndexedDB pluggable asset & map library
  const [libraryItems, setLibraryItems] = useState<LibraryItemMeta[]>([]);
  const [libraryVersion, setLibraryVersion] = useState(0);
  const libraryBytes = useMemo(() => estimateLibraryBytes(libraryItems), [libraryItems]);
  const libraryObjects = useMemo(
    () => libraryItems.filter((it) => it.kind === 'object'),
    [libraryItems],
  );

  // Import Wizard state
  const [wizardState, setWizardState] = useState<{
    file: File;
    defaultKind: 'object' | 'map';
    defaultCategory: ObjectCategory;
    manifest: PluggableManifest | null;
    busy: boolean;
    errorText: string | null;
  } | null>(null);

  // Live Studio settings (persisted in localStorage)
  const [liveSettings, setLiveSettings] = useState<LiveStudioSettings>(() => {
    try {
      const raw = localStorage.getItem(LIVE_SETTINGS_STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_LIVE_SETTINGS, ...(JSON.parse(raw) as Partial<LiveStudioSettings>), active: false };
      }
    } catch {
      // ignore
    }
    return DEFAULT_LIVE_SETTINGS;
  });
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [liveFocusedObj, setLiveFocusedObj] = useState<SceneObject | null>(null);
  const activeKidsPresetIdxRef = useRef(0);

  const [brush, setBrush] = useState<BrushSettings>({
    tool: 'none',
    radius: 8,
    strength: 0.55,
    texture: 'asphalt',
  });
  const [runSettings, setRunSettings] = useState<RunSettings>({
    active: false,
    paused: false,
    drawingTrack: false,
    speed: initialData.runSpeed,
    loop: true,
    subtle: false,
    autoTraffic: true,
    crashSlowMo: true,
  });
  const [spelling, setSpelling] = useState<SpellingSettings>({
    active: false,
    rawInput: 'ARKA,CAVA,SHANON,BUDI',
    secondsPerLetter: 5,
    celebrateSec: 2.6,
    voiceLang: 'en',
    wordIndex: 0,
  });
  const [spellingHud, setSpellingHud] = useState<SpellingHudState | null>(null);
  const [battleSettings, setBattleSettings] = useState<BattleSettings>(() => {
    try {
      const savedName = window.localStorage.getItem('flow_battle_username_v1') ?? '';
      const savedDur = window.localStorage.getItem('flow_battle_rec_dur_v1');
      const savedLoop = window.localStorage.getItem('flow_battle_rec_loop_v1') === '1';
      const savedFmtRaw = window.localStorage.getItem('flow_battle_rec_fmt_v1');
      const savedFmt = savedFmtRaw === 'webm' ? 'webm' : 'mp4';
      const savedAutoDl = window.localStorage.getItem('flow_battle_auto_dl_v1');
      return {
        ...DEFAULT_BATTLE_SETTINGS,
        heroUsername: savedName.slice(0, 16),
        recordDurationSec: savedDur ? clampRecordDurationSec(Number(savedDur)) : 59,
        recordLoop: savedLoop,
        recordFormat: savedFmt,
        autoDownload: savedAutoDl === null ? true : savedAutoDl === '1',
      };
    } catch {
      return DEFAULT_BATTLE_SETTINGS;
    }
  });
  const lastBattleZoneRef = useRef<ConcreteBattleZoneId | null>(null);
  const lastHeroSkinRef = useRef<HeroSkinId | null>(null);
  const battleAutoRecTimerRef = useRef<number | null>(null);
  const battleRecTickRef = useRef<number | null>(null);
  const battleLoopActiveRef = useRef(false);
  const battleClipSeqRef = useRef(0);
  const battleRecEndAtRef = useRef(0);
  const [autoRecStatus, setAutoRecStatus] = useState<{
    active: boolean;
    remainingSec: number;
    clipNum: number;
    looping: boolean;
  }>({ active: false, remainingSec: 0, clipNum: 0, looping: false });
  const battleBatchTimerRef = useRef<number | null>(null);
  const battleBatchQueueRef = useRef<BattleBatchShortItem[]>([]);
  const [battleBatchStatus, setBattleBatchStatus] = useState({ running: false, index: 0, total: 0 });
  const launchBattleSessionRef = useRef<
    ((overrideCfg?: {
      zoneId?: BattleZoneId;
      battleMode?: BattleSettings['battleMode'];
      waveMode?: boolean;
      waveNumber?: number;
      autoDirector?: boolean;
      killCamSlowMo?: boolean;
      spawnCoverProps?: boolean;
      heroWeaponId?: string;
      heroSkin?: HeroSkinId;
      recordAspect?: '16:9' | '9:16';
      timeOfDay?: TimeOfDay;
      weatherEffect?: SceneThemeEffect;
    }) => void) | null
  >(null);
  battleActiveRef.current = battleSettings.active;

  const isRecordingRef = useRef(false);

  const battleAutoDownloadRef = useRef(battleSettings.autoDownload !== false);
  battleAutoDownloadRef.current = battleSettings.autoDownload !== false;
  const battleRecordFormatRef = useRef<'mp4' | 'webm'>(
    battleSettings.recordFormat === 'webm' ? 'webm' : 'mp4',
  );
  battleRecordFormatRef.current = battleSettings.recordFormat === 'webm' ? 'webm' : 'mp4';

  useEffect(() => {
    try {
      window.localStorage.setItem('flow_battle_username_v1', (battleSettings.heroUsername ?? '').slice(0, 16));
      window.localStorage.setItem('flow_battle_rec_dur_v1', String(clampRecordDurationSec(battleSettings.recordDurationSec)));
      window.localStorage.setItem('flow_battle_rec_loop_v1', battleSettings.recordLoop ? '1' : '0');
      window.localStorage.setItem('flow_battle_rec_fmt_v1', battleSettings.recordFormat === 'webm' ? 'webm' : 'mp4');
      window.localStorage.setItem('flow_battle_auto_dl_v1', battleSettings.autoDownload !== false ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [
    battleSettings.heroUsername,
    battleSettings.recordDurationSec,
    battleSettings.recordLoop,
    battleSettings.recordFormat,
    battleSettings.autoDownload,
  ]);

  useEffect(() => {
    audioEngine.setTtsSuppressed(battleSettings.active);
    if (battleSettings.active) {
      setEduPopup(null);
      setToastMsg(null);
      if (eduPopupTimerRef.current !== null) {
        window.clearTimeout(eduPopupTimerRef.current);
        eduPopupTimerRef.current = null;
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    }
    return () => {
      audioEngine.setTtsSuppressed(false);
    };
  }, [audioEngine, battleSettings.active]);
  const [battleHud, setBattleHud] = useState<BattleHudState | null>(null);
  const [heroHitMarker, setHeroHitMarker] = useState<{ kind: 'hit' | 'kill'; seq: number } | null>(null);
  const hitMarkerTimerRef = useRef<number | null>(null);
  const triggerHeroHitMarker = useCallback((kind: 'hit' | 'kill') => {
    setHeroHitMarker((prev) => ({ kind, seq: (prev?.seq ?? 0) + 1 }));
    if (hitMarkerTimerRef.current !== null) window.clearTimeout(hitMarkerTimerRef.current);
    hitMarkerTimerRef.current = window.setTimeout(() => {
      setHeroHitMarker(null);
      hitMarkerTimerRef.current = null;
    }, kind === 'kill' ? 320 : 180);
  }, []);
  const [wordPlaylists, setWordPlaylists] = useState<WordPlaylist[]>(() => loadWordPlaylists());
  const [ecoMode, setEcoMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ECO_MODE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [quiz, setQuiz] = useState<QuizState>({
    active: false,
    score: 0,
    streak: 0,
    targetObjectId: null,
    targetKind: null,
    promptEn: '',
    promptId: '',
    targetLabel: '',
    targetColor: '#facc15',
    lastResult: null,
  });
  const [runPanelPos, setRunPanelPos] = useState({ x: 12, y: 76 });
  const [visibility, setVisibility] = useState<PanelVisibility>(DEFAULT_VISIBILITY);
  const [uiHidden, setUiHidden] = useState(false);

  // Panels & modals
  const [visualOpen, setVisualOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [saveMapOpen, setSaveMapOpen] = useState(false);
  const [clipsOpen, setClipsOpen] = useState(false);
  const [proOpen, setProOpen] = useState(false);
  const [thumbStudioOpen, setThumbStudioOpen] = useState(false);
  const [thumbStudioTarget, setThumbStudioTarget] = useState<{
    aspect: '16:9' | '9:16';
    frameDataUrl?: string;
    meta?: YouTubeMetadata | null;
  } | null>(null);

  // Pro Studio states (#22–#34, #37)
  const [globalLang, setGlobalLang] = useState<GlobalLangCode>('en');
  const [phonicsMode, setPhonicsMode] = useState(false);
  const [cartoonEyes, setCartoonEyes] = useState(false);
  const [countingDropActive, setCountingDropActive] = useState(false);
  const [rescueModeActive, setRescueModeActive] = useState(false);
  const [rescueSubtitle, setRescueSubtitle] = useState<string | null>(null);
  const [themeEffect, setThemeEffect] = useState<SceneThemeEffect>('none');
  const [birthdaySettings, setBirthdaySettings] = useState<BirthdaySettings>({
    active: false,
    childName: 'ARKA',
    vehicleColor: '#f472b6',
    cakeMessage: 'HAPPY BIRTHDAY',
    autoSpell: true,
  });
  const [birthdayFinale, setBirthdayFinale] = useState<{
    name: string;
    message: string;
    seq: number;
  } | null>(null);
  const [driverCtaMsg, setDriverCtaMsg] = useState<string | null>(null);
  const finaleTimerRef = useRef<number | null>(null);
  const ctaTimerRef = useRef<number | null>(null);
  const [brandingSettings, setBrandingSettings] = useState<BrandingSettings>(() => loadBrandingSettings());
  const [chatQueue, setChatQueue] = useState<ChatQueueItem[]>([]);
  const [activeViewerBadge, setActiveViewerBadge] = useState<{ viewer: string; word: string } | null>(null);
  const [runtimePlugins, setRuntimePlugins] = useState<RuntimePluginIndex>({ objects: [], maps: [] });

  // #27 Batch Shorts Factory state
  const batchQueueRef = useRef<BatchShortItem[]>([]);
  const batchTimerRef = useRef<number | null>(null);
  const [batchStatus, setBatchStatus] = useState({ running: false, currentWord: '', index: 0, total: 0 });

  // #28 Director Script Replay state
  const [directorRecording, setDirectorRecording] = useState(false);
  const [directorPlaying, setDirectorPlaying] = useState(false);
  const directorStartRef = useRef<number>(0);
  const directorFramesRef = useRef<DirectorKeyframe[]>([]);
  const [directorKeyframeCount, setDirectorKeyframeCount] = useState(0);
  const [loadedScript, setLoadedScript] = useState<DirectorScript | null>(null);
  const directorTimersRef = useRef<number[]>([]);

  useEffect(() => {
    phonicsModeRef.current = phonicsMode;
  }, [phonicsMode]);
  useEffect(() => {
    globalLangRef.current = globalLang;
  }, [globalLang]);
  useEffect(() => {
    saveBrandingSettings(brandingSettings);
  }, [brandingSettings]);
  useEffect(() => {
    void fetchRuntimePluginIndex().then(setRuntimePlugins);
  }, []);

  useEffect(() => {
    recordKeyframeRef.current = (event, value) => {
      if (!directorRecording) return;
      const t = Number(((Date.now() - directorStartRef.current) / 1000).toFixed(2));
      directorFramesRef.current.push({ t, event, value });
      setDirectorKeyframeCount(directorFramesRef.current.length);
    };
  }, [directorRecording]);

  const stopBatchShorts = useCallback(() => {
    if (batchTimerRef.current) {
      window.clearTimeout(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    batchQueueRef.current = [];
    viewportRef.current?.stopVideoRecording();
    setBatchStatus({ running: false, currentWord: '', index: 0, total: 0 });
  }, []);

  const runNextBatchItem = useCallback(
    (items: BatchShortItem[], idx: number) => {
      if (idx >= items.length) {
        stopBatchShorts();
        showToastRef.current('Batch Shorts selesai! Cek daftar klip video untuk mengunduh.');
        return;
      }
      const item = items[idx];
      setBatchStatus({ running: true, currentWord: item.word, index: idx + 1, total: items.length });
      setSpelling((prev) => ({
        ...prev,
        active: true,
        rawInput: item.word,
        wordIndex: 0,
        voiceLang: globalLangRef.current === 'id' ? 'id' : 'en',
      }));
      setMode('play');
      setRunSettings((r) => ({ ...r, active: true, paused: false }));
      viewportRef.current?.startVideoRecording('9:16', '1080p', item.filename, battleRecordFormatRef.current);
      batchTimerRef.current = window.setTimeout(() => {
        viewportRef.current?.stopVideoRecording();
        batchTimerRef.current = window.setTimeout(() => {
          runNextBatchItem(items, idx + 1);
        }, 700);
      }, Math.round(item.durationSec * 1000));
    },
    [stopBatchShorts],
  );

  const handleStartBatchShorts = useCallback(
    (rawWords: string) => {
      const items = buildBatchShortsQueue(rawWords, spelling.secondsPerLetter, spelling.celebrateSec);
      if (items.length === 0) {
        showToastRef.current('Masukkan minimal satu kata aman anak.');
        return;
      }
      audioEngine.unlock();
      batchQueueRef.current = items;
      setProOpen(false);
      runNextBatchItem(items, 0);
    },
    [audioEngine, runNextBatchItem, spelling.celebrateSec, spelling.secondsPerLetter],
  );

  const handleToggleDirectorRecord = useCallback(() => {
    if (directorRecording) {
      setDirectorRecording(false);
      const dur = Math.max(1, Number(((Date.now() - directorStartRef.current) / 1000).toFixed(1)));
      const script: DirectorScript = {
        version: 1,
        title: `Script ${new Date().toLocaleTimeString('id-ID')}`,
        createdAt: new Date().toISOString(),
        lang: globalLangRef.current,
        durationSec: dur,
        keyframes: [...directorFramesRef.current],
      };
      setLoadedScript(script);
      showToastRef.current(`Director Script disimpan (${script.keyframes.length} keyframe).`);
    } else {
      directorFramesRef.current = [];
      directorStartRef.current = Date.now();
      setDirectorKeyframeCount(0);
      setDirectorRecording(true);
      showToastRef.current('Merekam keyframe Director Script...');
    }
  }, [directorRecording]);

  const handleExportDirectorScript = useCallback(() => {
    const script: DirectorScript = loadedScript ?? {
      version: 1,
      title: `FLOW Script ${new Date().toLocaleTimeString('id-ID')}`,
      createdAt: new Date().toISOString(),
      lang: globalLangRef.current,
      durationSec: directorFramesRef.current.length > 0 ? directorFramesRef.current[directorFramesRef.current.length - 1].t : 0,
      keyframes: [...directorFramesRef.current],
    };
    const blob = new Blob([serializeDirectorScript(script)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `flow-director-script-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToastRef.current('Director Script (.json) diunduh.');
  }, [loadedScript]);

  const handleImportDirectorScript = useCallback(
    async (file: File) => {
      try {
        const parsed = validateDirectorScript(JSON.parse(await file.text()));
        if (!parsed) {
          showToastRef.current('File Director Script tidak valid.');
          return;
        }
        setLoadedScript(parsed);
        setDirectorKeyframeCount(parsed.keyframes.length);
        showToastRef.current(`Script "${parsed.title}" dimuat (${parsed.keyframes.length} keyframe).`);
      } catch {
        showToastRef.current('Gagal membaca file .json script.');
      }
    },
    [],
  );

  const handlePlayDirectorScript = useCallback(() => {
    if (!loadedScript || loadedScript.keyframes.length === 0) return;
    directorTimersRef.current.forEach((id) => window.clearTimeout(id));
    directorTimersRef.current = [];
    setDirectorPlaying(true);
    setGlobalLang(loadedScript.lang);
    loadedScript.keyframes.forEach((kf) => {
      const id = window.setTimeout(() => {
        if (kf.event === 'theme') setThemeEffect(kf.value as SceneThemeEffect);
        else if (kf.event === 'word') setSpelling((s) => ({ ...s, active: true, rawInput: kf.value, wordIndex: 0 }));
        else if (kf.event === 'rescue') setRescueModeActive(kf.value === 'on');
        else if (kf.event === 'birthday') setBirthdaySettings((b) => ({ ...b, active: kf.value === 'on' }));
        else if (kf.event === 'letter') showEduPopup('SCRIPT', kf.value, kf.value, '#f59e0b');
      }, Math.max(0, Math.round(kf.t * 1000)));
      directorTimersRef.current.push(id);
    });
    const endId = window.setTimeout(() => {
      setDirectorPlaying(false);
      showToastRef.current('Replay Director Script selesai.');
    }, Math.round((loadedScript.durationSec + 1.5) * 1000));
    directorTimersRef.current.push(endId);
    setProOpen(false);
    showToastRef.current(`Memutar Director Script "${loadedScript.title}"...`);
  }, [loadedScript, showEduPopup]);

  const handleSpawnGarageSet = useCallback(() => {
    const newGarages = GARAGE_COLOR_PALETTE.map((col, idx) => {
      const gx = -26 + idx * 10.4;
      const gz = -18;
      const gy = sampleTerrainHeight(terrain, gx, gz);
      const base = createSceneObjectFromCatalog('color_garage', { x: gx, y: gy, z: gz });
      return { ...base, color: col.hex, name: `Garasi ${col.key.toUpperCase()}` };
    });
    setObjects((prev) => [...prev, ...newGarages]);
    showToastRef.current('6 Garasi Sortir Warna ditambahkan ke peta!');
  }, [terrain]);

  const handleSpawnPlaygroundSet = useCallback(() => {
    const main = objects.find((o) => o.isMainVehicle) ?? objects[0];
    const center = main ? { x: main.position.x + 26, z: main.position.z - 28 } : { x: 24, z: -26 };
    const spawned = buildPlaygroundShowcase(
      center,
      (x, z) => sampleTerrainHeight(terrain, x, z),
      (assetId, pos) => createSceneObjectFromCatalog(assetId, pos),
      'FLOWKIDS',
    );
    setObjects((prev) => [...prev, ...spawned]);
    setProOpen(false);
    if (spawned[1]) {
      window.setTimeout(() => viewportRef.current?.focusObject(spawned[1].id), 120);
    }
    showToastRef.current('Physics Playground ditambahkan (Jembatan Goyang, Pintu Ayun, Trampolin, Cuci Mobil Berbusa, & 8 Domino)!');
  }, [objects, terrain]);

  const handleApplyThemePack = useCallback(
    (pack: ThemePackDef) => {
      setThemeEffect(pack.weatherEffect);
      setSpelling((s) => ({ ...s, rawInput: pack.words, wordIndex: 0 }));
      setVisual((v) => ({ ...v, skyTop: pack.skyTop, skyHorizon: pack.skyHorizon }));
      const spawned: SceneObject[] = [];
      pack.props.forEach((p, groupIdx) => {
        for (let i = 0; i < p.count; i++) {
          const ang = (i / Math.max(1, p.count)) * Math.PI * 2 + groupIdx * 0.6;
          const rad = 16 + groupIdx * 9;
          const px = Number((Math.cos(ang) * rad).toFixed(1));
          const pz = Number((Math.sin(ang) * rad).toFixed(1));
          const py = sampleTerrainHeight(terrain, px, pz);
          const obj = createSceneObjectFromCatalog(p.assetId, { x: px, y: py, z: pz });
          spawned.push({ ...obj, color: p.color });
        }
      });
      setObjects((prev) => [...prev.slice(0, 6), ...spawned]);
      showToastRef.current(`Theme Pack "${pack.name}" diterapkan!`);
      setProOpen(false);
    },
    [terrain],
  );

  const handleExportThemePackZip = useCallback(
    async (packId: ThemePackId) => {
      const blob = await exportThemePackZip(packId);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `flow-theme-${packId}.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToastRef.current(`Theme Pack "${packId}" (.zip) diunduh!`);
    },
    [],
  );

  const handleImportThemePackZip = useCallback(
    async (file: File) => {
      try {
        const pack = await parseThemePackZip(file);
        handleApplyThemePack(pack);
      } catch (err) {
        showToastRef.current(err instanceof Error ? err.message : 'Gagal membaca Theme Pack .zip');
      }
    },
    [handleApplyThemePack],
  );

  const handleRefreshRuntimePlugins = useCallback(async () => {
    const idx = await fetchRuntimePluginIndex();
    setRuntimePlugins(idx);
    showToastRef.current(`Index plugin dimuat (${idx.objects.length} objek, ${idx.maps.length} peta).`);
  }, []);

  const handleLoadRuntimePlugin = useCallback(
    async (entry: RuntimePluginEntry) => {
      try {
        const file = await downloadRuntimePluginFile(entry);
        if (entry.kind === 'map' && entry.ext === '.json') {
          const payload = parseBackupPayload(await file.text());
          if (payload && payload.terrain && payload.objects) {
            setTerrain(payload.terrain);
            setObjects(payload.objects);
            setMapName(payload.name);
            showToastRef.current(`Peta runtime "${payload.name}" dimuat!`);
            setProOpen(false);
            return;
          }
          showToastRef.current('Format peta JSON tidak dikenal.');
          return;
        }
        await handleUploadCustomModel(file, entry.kind === 'map' ? 'map' : 'dekorasi');
        setProOpen(false);
      } catch (err) {
        showToastRef.current(err instanceof Error ? err.message : 'Gagal memuat plugin runtime.');
      }
    },
    [],
  );

  const handleAddChatCommands = useCallback(
    (rawText: string) => {
      const items = parseLiveChatCommands(rawText);
      if (items.length === 0) {
        showToastRef.current('Tidak ada kata aman anak yang valid dari komentar.');
        return;
      }
      setChatQueue((prev) => [...prev, ...items]);
      showToastRef.current(`${items.length} request penonton masuk ke antrean!`);
    },
    [],
  );

  const handlePopNextChat = useCallback(() => {
    setChatQueue((prev) => {
      if (prev.length === 0) return prev;
      const [first, ...rest] = prev;
      setActiveViewerBadge({ viewer: first.viewer, word: first.word });
      setSpelling((s) => ({ ...s, active: true, rawInput: first.word, wordIndex: 0 }));
      setMode('play');
      setRunSettings((r) => ({ ...r, active: true, paused: false }));
      recordKeyframeRef.current?.('word', first.word);
      setProOpen(false);
      showToastRef.current(`Mengeja "${first.word}" (request @${first.viewer})!`);
      return rest;
    });
  }, []);

  // Play mode states
  const [cameraMode, setCameraMode] = useState<CameraMode>('follow');
  const [lightMode, setLightMode] = useState<LightMode>('low');
  const [turnSignal, setTurnSignal] = useState<TurnSignal>('none');
  const [hoverActive, setHoverActive] = useState(false);
  const [hornPressed, setHornPressed] = useState(false);
  const [touchInput, setTouchInput] = useState({
    throttle: 0,
    steer: 0,
    brake: false,
    ascend: 0,
  });
  const [telemetry, setTelemetry] = useState<HudTelemetry>(DEFAULT_TELEMETRY);

  // Recordings
  const [isRecordingLayer, setIsRecordingLayer] = useState(false);
  const [recordedLayers, setRecordedLayers] = useState<RecordedLayer[]>([]);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordAspect, setRecordAspect] = useState<'16:9' | '9:16'>('16:9');
  const [recordResolution, setRecordResolution] = useState<RecordResolution>('1080p');
  const [videoClips, setVideoClips] = useState<VideoClip[]>([]);
  const handleOpenThumbnailStudio = useCallback(
    (clip?: { aspect: '16:9' | '9:16'; thumbnailDataUrl?: string; youtubeMeta?: VideoClip['youtubeMeta'] }) => {
      if (clip) {
        setThumbStudioTarget({
          aspect: clip.aspect,
          frameDataUrl: viewportRef.current?.captureThumbnail() || clip.thumbnailDataUrl,
          meta: clip.youtubeMeta
            ? { ...clip.youtubeMeta, lang: globalLang }
            : null,
        });
      } else {
        setThumbStudioTarget({
          aspect: recordAspect,
          frameDataUrl: viewportRef.current?.captureThumbnail(),
          meta: null,
        });
      }
      setThumbStudioOpen(true);
    },
    [globalLang, recordAspect],
  );
  const [isOperatorRoute, setIsOperatorRoute] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#operator',
  );

  // Saved maps
  const [savedMaps, setSavedMaps] = useState<SavedMapSlot[]>(() => listSavedMaps());
  const [storageBytes, setStorageBytes] = useState(() => estimateStorageUsageBytes());

  // Toast notifications
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string, durationMs = 2600) => {
    if (battleActiveRef.current || isRecordingRef.current) return;
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), durationMs);
  }, []);
  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  // Persist Live Studio preferences (excluding active toggle)
  useEffect(() => {
    try {
      const toSave = { ...liveSettings, active: false };
      localStorage.setItem(LIVE_SETTINGS_STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // ignore
    }
  }, [liveSettings]);

  // Persist Eco GPU toggle
  useEffect(() => {
    try {
      localStorage.setItem(ECO_MODE_STORAGE_KEY, ecoMode ? '1' : '0');
    } catch {
      // ignore
    }
  }, [ecoMode]);

  // Speak Color + Vehicle Type whenever Live Focus Card switches to a vehicle (#9)
  const lastSpokenFocusIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!liveSettings.active || liveSettings.eduLanguage === 'off' || !liveFocusedObj) return;
    if (liveFocusedObj.id === lastSpokenFocusIdRef.current) return;
    lastSpokenFocusIdRef.current = liveFocusedObj.id;
    const lang = liveSettings.eduLanguage === 'id' ? 'id' : 'en';
    const phrase = formatColoredVehicleName(
      liveFocusedObj.assetId,
      liveFocusedObj.name,
      liveFocusedObj.color,
      lang,
    );
    audioEngine.playPhraseVoice(phrase, lang);
  }, [liveSettings.active, liveSettings.eduLanguage, liveFocusedObj, audioEngine]);

  // Hydrate permanent IndexedDB custom objects & maps on boot
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const items = await listLibraryItems();
      if (cancelled) return;
      setLibraryItems(items);
      for (const item of items) {
        const buf = await getLibraryItemBlob(item.key);
        if (buf && !cancelled) {
          try {
            await loadCustomModelFromBuffer(item.fileName, buf, {
              key: item.key,
              targetMaxDim: item.targetSize,
              forwardYawDeg: item.forwardYawDeg,
            });
          } catch {
            // Skip corrupted cached record without crashing app
          }
        }
      }
      if (!cancelled && items.length > 0) {
        setLibraryVersion((v) => v + 1);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Mirror mode into body dataset for accessibility & test automation
  useEffect(() => {
    document.body.dataset.state = liveSettings.active ? 'live' : mode === 'play' ? 'playing' : 'editor';
  }, [mode, liveSettings.active]);

  // Load Kids Live Preset helper
  const handleLoadKidsPreset = useCallback(
    (id: KidsPresetId) => {
      const built = buildKidsLivePreset(id);
      const idx = KIDS_LIVE_PRESETS.findIndex((p) => p.id === id);
      if (idx >= 0) activeKidsPresetIdxRef.current = idx;
      setTerrain(built.terrain);
      setObjects(built.objects);
      setMapName(built.name);
      setVisual({ ...built.visual, ...getKidsThemePatch(liveSettings.visualTheme) });
      setRunSettings((r) => ({ ...r, active: true, paused: false, speed: built.runSpeed, loop: true, drawingTrack: false }));
      setSelectedId(null);
      setLiveFocusedObj(built.objects.find((o) => o.isMainVehicle) ?? built.objects[0] ?? null);
      showToast(`Preset "${built.name}" siap siar!`);
    },
    [liveSettings.visualTheme, showToast],
  );

  // Auto-Scene Rotation timer during Live Mode
  useEffect(() => {
    if (!liveSettings.active || !liveSettings.autoSceneRotation) return;
    const ms = Math.max(1, liveSettings.sceneIntervalMin) * 60 * 1000;
    const id = window.setInterval(() => {
      activeKidsPresetIdxRef.current = (activeKidsPresetIdxRef.current + 1) % KIDS_LIVE_PRESETS.length;
      handleLoadKidsPreset(KIDS_LIVE_PRESETS[activeKidsPresetIdxRef.current].id);
    }, ms);
    return () => window.clearInterval(id);
  }, [liveSettings.active, liveSettings.autoSceneRotation, liveSettings.sceneIntervalMin, handleLoadKidsPreset]);

  // Global hotkeys (H hide UI, L Live Mode, O operator panel, 1-4 kids presets)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'KeyH') {
        setUiHidden((v) => !v);
      } else if (e.code === 'KeyL') {
        audioEngine.unlock();
        setLiveSettings((prev) => {
          const nextActive = !prev.active;
          if (nextActive) {
            setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false }));
            setBrush((b) => ({ ...b, tool: 'none' }));
            setLiveModalOpen(false);
          }
          return { ...prev, active: nextActive };
        });
      } else if (e.code === 'KeyO') {
        setLiveModalOpen((v) => !v);
      } else if (e.code === 'Digit1') {
        handleLoadKidsPreset('parade_warna');
      } else if (e.code === 'Digit2') {
        handleLoadKidsPreset('tanjakan_bola');
      } else if (e.code === 'Digit3') {
        handleLoadKidsPreset('kebun_traktor');
      } else if (e.code === 'Digit4') {
        handleLoadKidsPreset('pantai_pesawat');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [audioEngine, handleLoadKidsPreset]);

  // Listen to #operator hash route for detached Remote Operator window/tab
  useEffect(() => {
    const onHash = () => setIsOperatorRoute(window.location.hash === '#operator');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Broadcast live studio state to any open #operator tab via BroadcastChannel
  const operatorStateRef = useRef<OperatorStateSnapshot>({
    liveActive: false,
    banner: '',
    autoCamera: true,
    autoDayNight: false,
    eduLanguage: 'bilingual',
    visualTheme: 'sunny',
    gateCount: 0,
    damagePct: 0,
    mapName: 'Padang Rumput',
  });
  useEffect(() => {
    const snapshot: OperatorStateSnapshot = {
      liveActive: liveSettings.active,
      banner: liveSettings.showTitleBanner,
      autoCamera: liveSettings.autoCamera,
      autoDayNight: liveSettings.autoDayNight,
      eduLanguage: liveSettings.eduLanguage,
      visualTheme: liveSettings.visualTheme,
      gateCount: telemetry.gateCount,
      damagePct: telemetry.damagePct,
      mapName,
    };
    operatorStateRef.current = snapshot;
    if (isOperatorRoute || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(OPERATOR_CHANNEL_NAME);
    ch.postMessage({ type: 'state_sync', payload: snapshot });
    ch.close();
  }, [
    isOperatorRoute,
    liveSettings.active,
    liveSettings.showTitleBanner,
    liveSettings.autoCamera,
    liveSettings.autoDayNight,
    liveSettings.eduLanguage,
    liveSettings.visualTheme,
    telemetry.gateCount,
    telemetry.damagePct,
    mapName,
  ]);

  useEffect(() => {
    if (isOperatorRoute || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(OPERATOR_CHANNEL_NAME);
    ch.onmessage = (ev) => {
      const cmd = ev.data as OperatorCommand | undefined;
      if (!cmd) return;
      if (cmd.type === 'ping_state') {
        ch.postMessage({ type: 'state_sync', payload: operatorStateRef.current });
      } else if (cmd.type === 'toggle_live') {
        audioEngine.unlock();
        setLiveSettings((prev) => {
          const nextActive = cmd.active ?? !prev.active;
          if (nextActive) {
            setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false }));
            setBrush((b) => ({ ...b, tool: 'none' }));
            setLiveModalOpen(false);
          }
          return { ...prev, active: nextActive };
        });
      } else if (cmd.type === 'load_preset') {
        handleLoadKidsPreset(cmd.id);
      } else if (cmd.type === 'update_settings') {
        setLiveSettings((prev) => {
          const next = { ...prev, ...cmd.patch };
          if (cmd.patch.visualTheme) {
            setVisual((v) => ({ ...v, ...getKidsThemePatch(cmd.patch.visualTheme!) }));
          }
          return next;
        });
      } else if (cmd.type === 'reset_destructibles') {
        viewportRef.current?.resetDestructibles();
        showToast('Bola & kotak direset dari Remote Operator.');
      } else if (cmd.type === 'repair_vehicles') {
        viewportRef.current?.repairActiveVehicle();
        showToast('Mobil diperbaiki dari Remote Operator.');
      }
    };
    return () => ch.close();
  }, [isOperatorRoute, audioEngine, handleLoadKidsPreset, showToast]);

  // Sync audio settings & auto-ducking to engine
  useEffect(() => {
    audioEngine.setMuted(audioSettings.muted);
    audioEngine.setVolumes({
      master: audioSettings.masterVolume,
      engine: audioSettings.engineVolume,
      sfx: audioSettings.sfxVolume,
      ambient: audioSettings.ambientVolume,
      music: audioSettings.musicVolume,
    });
    audioEngine.setEngineClass(audioSettings.engineClass);
    audioEngine.setAutoDucking(audioSettings.autoDucking);
    audioEngine.setMusicPlaying(musicPlaying && musicTracks.length > 0);
  }, [audioSettings, audioEngine, musicPlaying, musicTracks.length]);

  // Soft fade-in crossfade when active track switches
  useEffect(() => {
    const el = musicAudioRef.current;
    if (!el || activeTrackIdx < 0 || !musicPlaying) return;
    const targetVol = Math.max(0, Math.min(1, audioSettings.musicVolume));
    if (audioSettings.crossfadeSec <= 0.1) {
      el.volume = targetVol;
      void el.play().catch(() => {});
      return;
    }
    el.volume = 0;
    void el.play().catch(() => {});
    const startMs = performance.now();
    const fadeMs = audioSettings.crossfadeSec * 1000;
    const timer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - startMs) / fadeMs);
      if (musicAudioRef.current) {
        musicAudioRef.current.volume = targetVol * t;
      }
      if (t >= 1) window.clearInterval(timer);
    }, 50);
    return () => window.clearInterval(timer);
  }, [activeTrackIdx, musicPlaying, audioSettings.crossfadeSec, audioSettings.musicVolume]);

  const selectedObj = useMemo(
    () => objects.find((o) => o.id === selectedId) ?? null,
    [objects, selectedId],
  );

  const trackTargetObj = useMemo(() => {
    if (selectedObj && (selectedObj.interaction === 'vehicle' || selectedObj.interaction === 'aircraft' || selectedObj.interaction === 'character')) {
      return selectedObj;
    }
    return objects.find((o) => o.isMainVehicle) ?? objects.find((o) => o.interaction === 'vehicle') ?? null;
  }, [objects, selectedObj]);

  // Terrain handlers
  const handleTerrainChange = useCallback((next: TerrainState) => {
    setTerrain((prev) => {
      if (terrainUndoRef.current.length === 0 || prev.heights !== next.heights) {
        if (terrainUndoRef.current.length > 18) terrainUndoRef.current.shift();
        terrainUndoRef.current.push(prev);
        setUndoCount(terrainUndoRef.current.length);
      }
      return next;
    });
  }, []);

  const handleUndoTerrain = useCallback(() => {
    const prev = terrainUndoRef.current.pop();
    if (prev) {
      setTerrain(prev);
      setUndoCount(terrainUndoRef.current.length);
      showToast('Perubahan tanah dibatalkan.');
    }
  }, [showToast]);

  const handleResizeTerrain = useCallback(
    (size: number, res: number) => {
      if (terrain.size === size && terrain.res === res) return;
      if (terrainUndoRef.current.length > 18) terrainUndoRef.current.shift();
      terrainUndoRef.current.push(terrain);
      setUndoCount(terrainUndoRef.current.length);
      setTerrain((prev) => resizeTerrain(prev, size, res));
      setVisual((prev) => {
        const minFog = Math.min(700, Math.round(size * 0.8));
        return prev.fogDistance < minFog ? { ...prev, fogDistance: minFog } : prev;
      });
      showToast(`Ukuran peta diubah menjadi ${size}m × ${size}m.`);
    },
    [terrain, showToast],
  );

  const handleQuickSave = useCallback(() => {
    const snap = viewportRef.current?.getObjectsLiveSnapshot() ?? objects;
    const payload = buildBackupPayload(mapName, terrain, visual, snap, runSettings.speed);
    const ok = saveAutosave(payload);
    setStorageBytes(estimateStorageUsageBytes());
    showToast(ok ? 'Peta tersimpan di penyimpanan lokal.' : 'Gagal menyimpan (memori penuh).');
  }, [mapName, terrain, visual, objects, runSettings.speed, showToast]);

  const handleSaveMapSlot = useCallback(
    (name: string) => {
      const snap = viewportRef.current?.getObjectsLiveSnapshot() ?? objects;
      const thumb = viewportRef.current?.captureThumbnail();
      const payload = buildBackupPayload(name, terrain, visual, snap, runSettings.speed);
      const next = upsertSavedMap(name, payload, thumb);
      setSavedMaps(next);
      setMapName(name);
      setSaveMapOpen(false);
      setStorageBytes(estimateStorageUsageBytes());
      showToast(`Peta "${name}" disimpan ke daftar.`);
    },
    [objects, terrain, visual, runSettings.speed, showToast],
  );

  const handleLoadPreset = useCallback(
    (id: MapPresetId) => {
      const preset = getPreset(id);
      setTerrain(createTerrainForPreset(id));
      setObjects(buildPresetObjects(id));
      setMapName(preset.name);
      setSelectedId(null);
      setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false }));
      terrainUndoRef.current = [];
      setUndoCount(0);
      showToast(`Peta "${preset.name}" dimuat.`);
    },
    [showToast],
  );

  const handleLoadSavedMap = useCallback(
    (slot: SavedMapSlot) => {
      setTerrain(slot.data.terrain);
      setVisual(slot.data.visual);
      setObjects(slot.data.objects);
      setMapName(slot.name);
      setSelectedId(null);
      setRunSettings((r) => ({ ...r, active: false, paused: false, speed: slot.data.runSpeed }));
      showToast(`Peta "${slot.name}" dimuat.`);
    },
    [showToast],
  );

  const handleResetMap = useCallback(() => {
    handleLoadPreset(terrain.presetId);
  }, [handleLoadPreset, terrain.presetId]);

  const handleResetLayout = useCallback(() => {
    setVisibility(DEFAULT_VISIBILITY);
    setRunPanelPos({ x: 12, y: 76 });
    setVisualOpen(false);
    setAudioOpen(false);
    viewportRef.current?.resetCamera();
    showToast('Tata letak panel & kamera dikembalikan.');
  }, [showToast]);

  const handleSetVehicleRole = useCallback(
    (id: string, role: 'primary' | 'secondary') => {
      setObjects((prev) => applyVehicleRole(prev, id, role));
      const target = objects.find((o) => o.id === id);
      showToast(
        `${target?.name ?? 'Kendaraan'} dijadikan ${role === 'primary' ? 'Objek Utama' : 'Objek Ke-2'}.`,
      );
    },
    [objects, showToast],
  );

  const handleSpawnAsset = useCallback(
    (item: AssetCatalogItem, role?: 'primary' | 'secondary') => {
      audioEngine.unlock();
      audioEngine.playUiClick();
      const { x: spawnX, z: spawnZ } = findClearSpawnPos(objects, item.halfExtents);
      const y =
        item.id === 'hot_air_balloon'
          ? 18
          : item.id === 'ring_gate'
            ? 10
            : sampleTerrainHeight(terrain, spawnX, spawnZ);
      const created = createSceneObjectFromCatalog(item.id, { x: spawnX, y, z: spawnZ });
      setObjects((prev) => {
        const next = [...prev, created];
        return role ? applyVehicleRole(next, created.id, role) : next;
      });
      setSelectedId(created.id);
      if (role === 'primary') {
        showToast(`${item.name} ditambahkan sebagai Objek Utama!`);
      } else if (role === 'secondary') {
        showToast(`${item.name} ditambahkan sebagai Objek Ke-2!`);
      } else {
        showToast(`${item.name} ditambahkan ke peta.`);
      }
    },
    [objects, terrain, audioEngine, showToast],
  );

  // Open Import Wizard whenever user chooses a 3D file (object or map)
  const handleUploadCustomModel = useCallback(
    async (file: File, category: ObjectCategory | 'map') => {
      const manifest = await inspectUploadedManifest(file);
      setWizardState({
        file,
        defaultKind: category === 'map' ? 'map' : 'object',
        defaultCategory: category === 'map' ? 'dekorasi' : category,
        manifest,
        busy: false,
        errorText: null,
      });
    },
    [],
  );

  const handleApplyLibraryMap = useCallback(
    (item: LibraryItemMeta) => {
      setTerrain((prev) => ({
        ...prev,
        size: Math.max(prev.size, item.targetSize),
        customMapKey: item.key,
        customMapName: item.name,
        customMapWaterLevel: item.waterLevel ?? null,
        customMapSkyHex: item.skyHorizon,
      }));
      setMapName(item.name);
      setLibraryVersion((v) => v + 1);
      window.setTimeout(() => viewportRef.current?.snapAllObjectsToGround(), 180);
      showToast(`Map kustom "${item.name}" aktif (collision raycast aktif).`, 3200);
    },
    [showToast],
  );

  const handleSpawnLibraryItem = useCallback(
    (item: LibraryItemMeta) => {
      const spawn = findClearSpawnPos(objects, item.halfExtents);
      const created: SceneObject = {
        id: createObjectId('custom'),
        name: item.name,
        assetId: 'suv_offroad',
        category: item.category,
        interaction: item.interaction,
        position: {
          x: spawn.x,
          y: sampleTerrainHeight(terrain, spawn.x, spawn.z),
          z: spawn.z,
        },
        rotationY: 0,
        scale: 1,
        color: item.color,
        visible: true,
        customModelKey: item.key,
        forwardYawDeg: item.forwardYawDeg,
        eduColorName: item.eduColorName,
        eduLabelEn: item.eduLabelEn,
        waypoints: [],
        halfExtents: { ...item.halfExtents },
        mass: 2000,
        maxSpeed: item.maxSpeed,
        soundClass: item.soundClass,
      };
      setObjects((prev) => [...prev, created]);
      setSelectedId(created.id);
      showToast(`"${item.name}" ditambahkan dari Koleksi.`);
    },
    [objects, terrain, showToast],
  );

  const handleConfirmImportWizard = useCallback(
    async (res: ImportWizardResult) => {
      if (!wizardState) return;
      setWizardState((w) => (w ? { ...w, busy: true, errorText: null } : null));
      try {
        const buffer = await wizardState.file.arrayBuffer();
        const key = `lib_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const loaded = await loadCustomModelFromBuffer(wizardState.file.name, buffer, {
          key,
          targetMaxDim: res.targetSize,
          forwardYawDeg: res.forwardYawDeg,
        });
        const thumbnail = viewportRef.current?.renderPreviewThumbnail(key);

        const meta: LibraryItemMeta = {
          key,
          kind: res.kind,
          name: res.name,
          format: loaded.format,
          fileName: wizardState.file.name,
          mimeType: wizardState.file.type || 'application/octet-stream',
          sizeBytes: buffer.byteLength,
          category: res.category,
          interaction: res.interaction,
          forwardYawDeg: res.forwardYawDeg,
          targetSize: res.targetSize,
          maxSpeed: res.maxSpeed,
          soundClass: res.soundClass,
          color: res.color,
          eduColorName: res.eduColorName || undefined,
          eduLabelEn: res.eduLabelEn || undefined,
          waterLevel: res.kind === 'map' ? res.waterLevel : undefined,
          skyHorizon: res.kind === 'map' ? res.skyHorizon : undefined,
          halfExtents: loaded.halfExtents,
          animationCount: loaded.animations.length,
          socketSummary: loaded.socketSummary,
          thumbnail,
          createdAt: new Date().toISOString(),
        };

        await saveLibraryItem(meta, buffer);
        setLibraryItems((prev) => [meta, ...prev]);
        setLibraryVersion((v) => v + 1);
        setWizardState(null);

        if (res.kind === 'map') {
          handleApplyLibraryMap(meta);
        } else {
          handleSpawnLibraryItem(meta);
        }
        setActiveTab('koleksi');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat file 3D.';
        setWizardState((w) => (w ? { ...w, busy: false, errorText: msg } : null));
      }
    },
    [wizardState, handleApplyLibraryMap, handleSpawnLibraryItem],
  );

  const handleExportLibraryZip = useCallback(
    async (item: LibraryItemMeta) => {
      try {
        showToast(`Mengemas paket "${item.name}.zip"...`);
        const blob = await exportLibraryPackZip(item);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${item.kind}-pack.zip`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`Paket "${item.name}.zip" diunduh (lengkap dengan manifest JSON).`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal mengekspor paket ZIP.', 4500);
      }
    },
    [showToast],
  );

  const handleUpdateLibraryItem = useCallback(
    async (key: string, patch: Partial<LibraryItemMeta>) => {
      try {
        const updated = await updateLibraryItemMeta(key, patch);
        if (!updated) return;
        setLibraryItems((prev) => prev.map((it) => (it.key === key ? updated : it)));
        setLibraryVersion((v) => v + 1);
        showToast(`Info "${updated.name}" diperbarui.`);
      } catch {
        showToast('Gagal menyimpan perubahan metadata ke IndexedDB.');
      }
    },
    [showToast],
  );

  const handleDeleteLibraryItem = useCallback(
    async (key: string) => {
      try {
        await deleteLibraryItem(key);
        removeCachedCustomModel(key);
        setLibraryItems((prev) => prev.filter((it) => it.key !== key));
        if (terrain.customMapKey === key) {
          setTerrain((prev) => ({ ...prev, customMapKey: undefined, customMapName: undefined }));
        }
        setLibraryVersion((v) => v + 1);
        showToast('Aset dihapus dari Koleksi lokal.');
      } catch {
        showToast('Gagal menghapus aset dari IndexedDB.');
      }
    },
    [terrain.customMapKey, showToast],
  );

  const handleUpdateObject = useCallback((id: string, patch: Partial<SceneObject>) => {
    setObjects((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }, []);

  const handleHotSwapBuiltin = useCallback(
    (targetId: string, item: AssetCatalogItem) => {
      setObjects((prev) =>
        prev.map((o) => {
          if (o.id !== targetId) return o;
          return {
            ...o,
            ...computeHotSwapPatch(o, {
              name: item.name,
              assetId: item.id,
              customModelKey: undefined,
              halfExtents: item.halfExtents,
              color: item.defaultColor,
              soundClass: item.soundClass,
            }),
          };
        }),
      );
      showToast(`Model ditukar ke ${item.name} (rute tetap aman).`);
    },
    [showToast],
  );

  const handleHotSwapCustom = useCallback(
    (targetId: string, item: LibraryItemMeta) => {
      setObjects((prev) =>
        prev.map((o) => {
          if (o.id !== targetId) return o;
          return {
            ...o,
            ...computeHotSwapPatch(o, {
              name: item.name,
              customModelKey: item.key,
              halfExtents: item.halfExtents,
              forwardYawDeg: item.forwardYawDeg,
              eduColorName: item.eduColorName,
              eduLabelEn: item.eduLabelEn,
              color: item.color,
              soundClass: item.soundClass,
            }),
          };
        }),
      );
      showToast(`Model ditukar ke "${item.name}" (rute tetap aman).`);
    },
    [showToast],
  );

  const handleObjectTransform = useCallback(
    (id: string, pos: { x: number; y: number; z: number }, rotY: number) => {
      setObjects((prev) =>
        prev.map((o) => (o.id === id ? { ...o, position: pos, rotationY: rotY } : o)),
      );
    },
    [],
  );

  const handleAddWaypoint = useCallback(
    (targetId: string, point: { x: number; y: number; z: number }) => {
      setObjects((prev) =>
        prev.map((o) =>
          o.id === targetId ? { ...o, waypoints: [...o.waypoints, point] } : o,
        ),
      );
      audioEngine.playUiClick();
    },
    [audioEngine],
  );

  const handleUndoTrackPoint = useCallback(() => {
    if (!trackTargetObj) return;
    setObjects((prev) =>
      prev.map((o) =>
        o.id === trackTargetObj.id
          ? { ...o, waypoints: o.waypoints.slice(0, -1) }
          : o,
      ),
    );
  }, [trackTargetObj]);

  const handleClearTrack = useCallback(() => {
    if (!trackTargetObj) return;
    setObjects((prev) =>
      prev.map((o) => (o.id === trackTargetObj.id ? { ...o, waypoints: [] } : o)),
    );
    showToast('Lintasan dihapus.');
  }, [trackTargetObj, showToast]);

  // #10 & #11 1-Click Auto Route A→Z and Auto Shape Tour
  const handleStartAutoTour = useCallback(
    (kind: 'az' | 'shapes') => {
      if (!trackTargetObj) {
        showToast('Tambahkan kendaraan terlebih dahulu.');
        return;
      }
      audioEngine.unlock();
      const res = buildAutoTourWaypoints(objects, kind, {
        x: trackTargetObj.position.x,
        z: trackTargetObj.position.z,
      });
      if (res.waypoints.length < 2) {
        showToast(kind === 'az' ? 'Balok huruf A–Z tidak cukup di peta ini.' : 'Bentuk 3D tidak cukup di peta ini.');
        return;
      }
      setObjects((prev) =>
        prev.map((o) => (o.id === trackTargetObj.id ? { ...o, waypoints: res.waypoints } : o)),
      );
      setSpelling((s) => ({ ...s, active: false }));
      setSpellingHud(null);
      setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false, loop: true }));
      showToast(
        kind === 'az'
          ? `Auto Route A→Z aktif (${res.visitedLabels.length} huruf berurutan)!`
          : `Auto Shape Tour aktif (${res.visitedLabels.length} bentuk 3D)!`,
        3200,
      );
    },
    [trackTargetObj, objects, audioEngine, showToast],
  );

  // #13 "Find It!" Mini-Game Quiz
  const startNextQuizRound = useCallback(
    (excludeId?: string | null, prevScore = 0, prevStreak = 0) => {
      const anchor = trackTargetObj
        ? { x: trackTargetObj.position.x, z: trackTargetObj.position.z }
        : { x: 0, z: 0 };
      const next = pickQuizTarget(objects, excludeId, anchor);
      if (!next) {
        showToast('Tidak ada objek edukasi untuk kuis di peta ini.');
        return;
      }
      setQuiz({
        active: true,
        score: prevScore,
        streak: prevStreak,
        targetObjectId: next.objectId,
        targetKind: next.kind,
        promptEn: next.promptEn,
        promptId: next.promptId,
        targetLabel: next.label,
        targetColor: next.color,
        lastResult: null,
      });
      audioEngine.playPhraseVoice(
        spelling.voiceLang === 'id' ? next.promptId : next.promptEn,
        spelling.voiceLang,
      );
    },
    [objects, trackTargetObj, audioEngine, spelling.voiceLang, showToast],
  );

  const handleToggleQuiz = useCallback(() => {
    audioEngine.unlock();
    if (quiz.active) {
      setQuiz((q) => ({ ...q, active: false, targetObjectId: null }));
      showToast('Kuis "Find It!" dihentikan.');
      return;
    }
    setSpelling((s) => ({ ...s, active: false }));
    setSpellingHud(null);
    startNextQuizRound(null, 0, 0);
    setMode('play');
    showToast('Kuis "Find It!" dimulai! Tabrak objek yang disorot cahaya kuning.');
  }, [quiz.active, audioEngine, startNextQuizRound, showToast]);

  const handleQuizHit = useCallback(
    (objectId: string) => {
      if (!quiz.active || quiz.targetObjectId !== objectId) return;
      const nextScore = quiz.score + 1;
      const nextStreak = quiz.streak + 1;
      showEduPopup(
        'LETTER',
        '★',
        spelling.voiceLang === 'id' ? 'HEBAT! BENAR!' : 'GREAT JOB!',
        '#16a34a',
      );
      audioEngine.playPhraseVoice(
        spelling.voiceLang === 'id' ? 'Hebat! Benar!' : 'Great job!',
        spelling.voiceLang,
      );
      setQuiz((q) => ({ ...q, score: nextScore, streak: nextStreak, lastResult: 'correct' }));
      window.setTimeout(() => {
        startNextQuizRound(objectId, nextScore, nextStreak);
      }, 1450);
    },
    [quiz.active, quiz.targetObjectId, quiz.score, quiz.streak, spelling.voiceLang, showEduPopup, audioEngine, startNextQuizRound],
  );

  // Mode Tempur (Roblox vs Roblox & Cars) + Universal Weapon Picker handlers
  const mainRobloxObj = useMemo(
    () => objects.find((o) => o.isMainVehicle) ?? null,
    [objects],
  );
  const isMainRoblox = isRobloxCharacter(mainRobloxObj);
  const rivalRobloxCount = useMemo(
    () => objects.filter((o) => o.assetId === 'roblox_avatar' && !o.isMainVehicle && o.visible).length,
    [objects],
  );
  const monsterCountInScene = useMemo(
    () => objects.filter((o) => o.assetId === 'monster_titan' && o.visible).length,
    [objects],
  );
  const gankCountInScene = useMemo(
    () => objects.filter((o) => o.assetId === 'gank_motor' && o.visible).length,
    [objects],
  );

  const handleUseRobloxHero = useCallback(() => {
    const existing = objects.find((o) => o.assetId === 'roblox_avatar');
    if (existing) {
      setObjects((prev) => applyVehicleRole(prev, existing.id, 'primary'));
      setSelectedId(existing.id);
      viewportRef.current?.switchActiveVehicle(existing.id);
      viewportRef.current?.focusObject(existing.id);
      showToast(`${existing.name} dijadikan Utama! Mode Tempur siap.`);
      return;
    }
    const pos = findClearSpawnPos(objects, { x: 1, z: 1 });
    const y = sampleTerrainHeight(terrain, pos.x, pos.z);
    const created = createSceneObjectFromCatalog('roblox_avatar', { x: pos.x, y, z: pos.z });
    if (!created) return;
    const hero: SceneObject = {
      ...created,
      name: 'Roblox Utama',
      color: '#facc15',
      isMainVehicle: true,
      isSecondaryVehicle: false,
    };
    setObjects((prev) => applyVehicleRole([...prev, hero], hero.id, 'primary'));
    setSelectedId(hero.id);
    window.setTimeout(() => {
      viewportRef.current?.switchActiveVehicle(hero.id);
      viewportRef.current?.focusObject(hero.id);
    }, 120);
    showToast('Karakter Roblox ditambahkan sebagai Utama! Mode Tempur siap.');
  }, [objects, terrain, showToast]);

  const handleSpawnRivalRoblox = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle) ?? objects.find((o) => o.assetId === 'roblox_avatar');
    const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
    const existingPts = objects
      .filter((o) => o.visible && (o.assetId === 'roblox_avatar' || o.assetId === 'monster_titan' || o.assetId === 'gank_motor'))
      .map((o) => ({ x: o.position.x, z: o.position.z }));
    const spots = computeBattleSpawnPositions(hero ? hero.position : { x: 0, y: 0, z: 0 }, 1, arenaLimit, {
      palette: RIVAL_ROBLOX_COLORS,
      angleOffset: 0.55 + rivalRobloxCount * 1.9,
      existingPoints: existingPts,
    });
    const spot = spots[0] ?? { x: arenaLimit * 0.65, z: -arenaLimit * 0.55, color: RIVAL_ROBLOX_COLORS[rivalRobloxCount % RIVAL_ROBLOX_COLORS.length] };
    const y = sampleTerrainHeight(terrain, spot.x, spot.z);
    const created = createSceneObjectFromCatalog('roblox_avatar', { x: spot.x, y, z: spot.z });
    if (!created) return;
    const rival: SceneObject = {
      ...created,
      name: `Rival Roblox ${rivalRobloxCount + 1}`,
      color: spot.color,
      isMainVehicle: false,
      isSecondaryVehicle: false,
    };
    setObjects((prev) => [...prev, rival]);
    showToast(`${rival.name} menyebar di area (${Math.round(spot.x)}, ${Math.round(spot.z)})!`);
  }, [objects, terrain, battleSettings.wideSpread, rivalRobloxCount, showToast]);

  const handleSpawnMonster = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle) ?? objects.find((o) => o.assetId === 'roblox_avatar');
    const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
    const existingPts = objects
      .filter((o) => o.visible && (o.assetId === 'roblox_avatar' || o.assetId === 'monster_titan' || o.assetId === 'gank_motor'))
      .map((o) => ({ x: o.position.x, z: o.position.z }));
    const spots = computeBattleSpawnPositions(hero ? hero.position : { x: 0, y: 0, z: 0 }, 1, arenaLimit, {
      palette: MONSTER_COLORS,
      angleOffset: 1.85 + monsterCountInScene * 2.1,
      minRadiusRatio: 0.42,
      maxRadiusRatio: 0.88,
      existingPoints: existingPts,
    });
    const spot = spots[0] ?? { x: -arenaLimit * 0.68, z: arenaLimit * 0.6, color: MONSTER_COLORS[monsterCountInScene % MONSTER_COLORS.length] };
    const y = sampleTerrainHeight(terrain, spot.x, spot.z);
    const created = createSceneObjectFromCatalog('monster_titan', { x: spot.x, y, z: spot.z });
    if (!created) return;
    const monster: SceneObject = {
      ...created,
      name: `Monster Raksasa ${monsterCountInScene + 1}`,
      color: spot.color,
      isMainVehicle: false,
      isSecondaryVehicle: false,
    };
    setObjects((prev) => [...prev, monster]);
    showToast(`${monster.name} muncul di (${Math.round(spot.x)}, ${Math.round(spot.z)})!`);
  }, [objects, terrain, battleSettings.wideSpread, monsterCountInScene, showToast]);

  const handleSpawnGankMotor = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle) ?? objects.find((o) => o.assetId === 'roblox_avatar');
    const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
    const existingPts = objects
      .filter((o) => o.visible && (o.assetId === 'roblox_avatar' || o.assetId === 'monster_titan' || o.assetId === 'gank_motor'))
      .map((o) => ({ x: o.position.x, z: o.position.z }));
    const spots = computeBattleSpawnPositions(hero ? hero.position : { x: 0, y: 0, z: 0 }, 1, arenaLimit, {
      palette: GANK_MOTOR_COLORS,
      angleOffset: 3.1 + gankCountInScene * 1.7,
      minRadiusRatio: 0.36,
      maxRadiusRatio: 0.86,
      existingPoints: existingPts,
    });
    const spot = spots[0] ?? { x: arenaLimit * 0.72, z: arenaLimit * 0.52, color: GANK_MOTOR_COLORS[gankCountInScene % GANK_MOTOR_COLORS.length] };
    const y = sampleTerrainHeight(terrain, spot.x, spot.z);
    const created = createSceneObjectFromCatalog('gank_motor', { x: spot.x, y, z: spot.z });
    if (!created) return;
    const biker: SceneObject = {
      ...created,
      name: `Gank Motor ${gankCountInScene + 1}`,
      color: spot.color,
      isMainVehicle: false,
      isSecondaryVehicle: false,
    };
    setObjects((prev) => [...prev, biker]);
    showToast(`${biker.name} meluncur di (${Math.round(spot.x)}, ${Math.round(spot.z)})!`);
  }, [objects, terrain, battleSettings.wideSpread, gankCountInScene, showToast]);

  const buildArenaCoverObjects = useCallback(
    (anchor: { x: number; z: number }, arenaLimit: number, seed: number): SceneObject[] => {
      const specs = computeArenaCoverLayout(anchor, arenaLimit, seed);
      const props: SceneObject[] = [];
      specs.forEach((sp, i) => {
        const gy = sampleTerrainHeight(terrain, sp.x, sp.z);
        const created = createSceneObjectFromCatalog(
          sp.kind === 'barrier' ? 'barrier' : 'crate',
          { x: sp.x, y: gy, z: sp.z },
        );
        if (!created) return;
        props.push({
          ...created,
          id: `bprop_${sp.kind}_${Date.now().toString(36)}_${i}`,
          name: sp.kind === 'barrier' ? `Cover ${i + 1}` : `Tong Peledak ${i + 1}`,
          rotationY: sp.rotationY,
          color: sp.kind === 'barrier' ? '#94a3b8' : '#dc2626',
          isBattleProp: true,
          isExplosiveBarrel: sp.kind === 'barrel',
        });
      });
      return props;
    },
    [terrain],
  );

  const launchBattleSession = useCallback(
    (overrideCfg?: {
      zoneId?: BattleZoneId;
      battleMode?: BattleSettings['battleMode'];
      waveMode?: boolean;
      waveNumber?: number;
      autoDirector?: boolean;
      killCamSlowMo?: boolean;
      spawnCoverProps?: boolean;
      heroWeaponId?: string;
      heroSkin?: HeroSkinId;
      recordAspect?: '16:9' | '9:16';
      timeOfDay?: TimeOfDay;
      weatherEffect?: SceneThemeEffect;
    }) => {
      audioEngine.unlock();
      const hero = objects.find((o) => o.isMainVehicle && o.assetId === 'roblox_avatar');
      if (!hero) {
        showToast('Pilih Karakter Roblox sebagai Utama terlebih dahulu.');
        return;
      }

      if (overrideCfg?.recordAspect) setRecordAspect(overrideCfg.recordAspect);
      if (overrideCfg?.timeOfDay) {
        const tod = overrideCfg.timeOfDay;
        setVisual((v) => ({ ...v, timeOfDay: tod, ...TIME_OF_DAY_PRESETS[tod] }));
      }
      if (overrideCfg?.weatherEffect) setThemeEffect(overrideCfg.weatherEffect);

      const effMode = overrideCfg?.battleMode ?? battleSettings.battleMode ?? 'ffa';
      const effWaveMode = overrideCfg?.waveMode ?? Boolean(battleSettings.waveMode);
      const effWaveNum = overrideCfg?.waveNumber ?? 1;
      const effSpawnCover = overrideCfg?.spawnCoverProps ?? battleSettings.spawnCoverProps !== false;
      const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
      const chosenZone = resolveBattleZone(
        overrideCfg?.zoneId ?? battleSettings.arenaZone ?? 'random',
        lastBattleZoneRef.current,
      );
      lastBattleZoneRef.current = chosenZone.id;
      const zoneSeed = Date.now() * 0.001 + Math.random() * 17;
      const zoneAnchor = computeBattleZoneAnchor(chosenZone.id, arenaLimit, zoneSeed);
      const heroGy = sampleTerrainHeight(terrain, zoneAnchor.x, zoneAnchor.z);
      const heroNextPos = { x: zoneAnchor.x, y: heroGy, z: zoneAnchor.z };
      const takenPts: Array<{ x: number; z: number }> = [{ x: zoneAnchor.x, z: zoneAnchor.z }];

      // Remove previous battle cover/props & temporary boss/ally spawns for clean reset
      const keptObjects = objects.filter(
        (o) =>
          !o.isBattleProp &&
          !o.isBoss &&
          !(o.battleTeam === 'hero' && o.id !== hero.id),
      );
      const existingRivals = keptObjects.filter(
        (o) => o.assetId === 'roblox_avatar' && o.id !== hero.id && o.visible,
      );
      const existingMonsters = keptObjects.filter((o) => o.assetId === 'monster_titan' && o.visible);
      const existingGanks = keptObjects.filter((o) => o.assetId === 'gank_motor' && o.visible);

      const effSkinId = overrideCfg?.heroSkin ?? battleSettings.heroSkin ?? pickHeroSkin(zoneSeed, lastHeroSkinRef.current).id;
      const chosenSkin = HERO_SKIN_PRESETS.find((s) => s.id === effSkinId) ?? HERO_SKIN_PRESETS[0];
      lastHeroSkinRef.current = chosenSkin.id;

      const waveCfg = effWaveMode && effMode !== 'chase' ? computeWaveConfig(effWaveNum) : null;
      const desiredRivals = waveCfg
        ? waveCfg.rivals
        : effMode === 'boss' || effMode === 'chase'
          ? 0
          : effMode === 'team'
            ? 2
            : battleSettings.targetRoblox
              ? battleSettings.rivalCount
              : 0;
      const desiredMonsters = waveCfg
        ? waveCfg.monsters
        : effMode === 'boss' || effMode === 'chase'
          ? 0
          : battleSettings.targetMonsters
            ? battleSettings.monsterCount
            : 0;
      const desiredGanks = waveCfg
        ? waveCfg.ganks
        : effMode === 'boss'
          ? 1
          : effMode === 'chase'
            ? 3
            : battleSettings.targetGanks
              ? battleSettings.gankCount
              : 0;
      const spawnBossNow = Boolean(effMode === 'boss' || effMode === 'chase' || waveCfg?.spawnBoss);

      const updatesById = new Map<string, Partial<SceneObject>>();
      updatesById.set(hero.id, {
        position: heroNextPos,
        battleTeam: 'hero',
        color: chosenSkin.color,
        ...(overrideCfg?.heroWeaponId ? { weaponOverride: overrideCfg.heroWeaponId } : {}),
      });

      const toRelocate = [...existingRivals, ...existingMonsters, ...existingGanks];
      if (toRelocate.length > 0) {
        const respreadSpots = computeBattleSpawnPositions(heroNextPos, toRelocate.length, arenaLimit, {
          existingPoints: takenPts,
          minRadiusRatio: 0.36,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(24, arenaLimit * 0.28),
          angleOffset: Math.random() * Math.PI * 2,
        });
        toRelocate.forEach((o, i) => {
          const sp = respreadSpots[i];
          if (sp) {
            updatesById.set(o.id, {
              position: { x: sp.x, y: sampleTerrainHeight(terrain, sp.x, sp.z), z: sp.z },
              battleTeam: 'enemy',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }

      const spawned: SceneObject[] = [];
      const rivalNeeded = Math.max(0, desiredRivals - existingRivals.length);
      const monsterNeeded = Math.max(0, desiredMonsters - existingMonsters.length);
      const gankNeeded = Math.max(0, desiredGanks - existingGanks.length);

      // In Team War mode, spawn 2 loyal Roblox allies (no friendly fire!)
      if (effMode === 'team') {
        const allySpots = computeBattleSpawnPositions(heroNextPos, 2, arenaLimit, {
          palette: ALLY_ROBLOX_COLORS,
          centerOverride: zoneAnchor,
          minRadiusRatio: 0.14,
          maxRadiusRatio: 0.26,
          minSeparation: 10,
          angleOffset: 0.8 + Math.random() * Math.PI,
          existingPoints: takenPts,
        });
        allySpots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(terrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog('roblox_avatar', { x: sp.x, y: gy, z: sp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `Ally ${idx + 1}`,
              color: sp.color,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'hero',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }

      if (rivalNeeded > 0) {
        const spots = computeBattleSpawnPositions(heroNextPos, rivalNeeded, arenaLimit, {
          palette: RIVAL_ROBLOX_COLORS,
          minRadiusRatio: 0.36,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(24, arenaLimit * 0.28),
          angleOffset: 0.4 + Math.random() * Math.PI * 2,
          existingPoints: takenPts,
        });
        spots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(terrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog('roblox_avatar', { x: sp.x, y: gy, z: sp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `Rival Roblox ${existingRivals.length + idx + 1}`,
              color: sp.color,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'enemy',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }
      if (monsterNeeded > 0) {
        const spots = computeBattleSpawnPositions(heroNextPos, monsterNeeded, arenaLimit, {
          palette: MONSTER_COLORS,
          angleOffset: 1.75 + Math.random() * Math.PI * 2,
          minRadiusRatio: 0.42,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(28, arenaLimit * 0.32),
          existingPoints: takenPts,
        });
        spots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(terrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog('monster_titan', { x: sp.x, y: gy, z: sp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `Monster Raksasa ${existingMonsters.length + idx + 1}`,
              color: sp.color,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'enemy',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }
      if (gankNeeded > 0) {
        const spots = computeBattleSpawnPositions(heroNextPos, gankNeeded, arenaLimit, {
          palette: GANK_MOTOR_COLORS,
          angleOffset: 3.1 + Math.random() * Math.PI * 2,
          minRadiusRatio: 0.38,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(24, arenaLimit * 0.28),
          existingPoints: takenPts,
        });
        spots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(terrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog('gank_motor', { x: sp.x, y: gy, z: sp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `Gank Motor ${existingGanks.length + idx + 1}`,
              color: sp.color,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'enemy',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }

      if (spawnBossNow) {
        const bSpots = computeBattleSpawnPositions(heroNextPos, 1, arenaLimit, {
          centerOverride: zoneAnchor,
          minRadiusRatio: 0.28,
          maxRadiusRatio: 0.45,
          minSeparation: 20,
          angleOffset: Math.random() * Math.PI * 2,
          existingPoints: takenPts,
        });
        const bSp = bSpots[0];
        if (bSp) {
          const gy = sampleTerrainHeight(terrain, bSp.x, bSp.z);
          const created = createSceneObjectFromCatalog('monster_titan', { x: bSp.x, y: gy, z: bSp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `BOSS TITAN`,
              color: '#991b1b',
              scale: waveCfg?.bossScale ?? BATTLE_BOSS_SCALE,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'enemy',
              isBoss: true,
            });
            takenPts.push({ x: bSp.x, z: bSp.z });
          }
        }
      }

      if (effSpawnCover) {
        spawned.push(...buildArenaCoverObjects(zoneAnchor, arenaLimit, zoneSeed));
      }

      setObjects([
        ...keptObjects.map((o) => (updatesById.has(o.id) ? { ...o, ...updatesById.get(o.id)! } : o)),
        ...spawned,
      ]);
      setSpelling((s) => ({ ...s, active: false }));
      setSpellingHud(null);
      setQuiz((q) => ({ ...q, active: false, targetObjectId: null }));
      setBrush((b) => ({ ...b, tool: 'none' }));
      setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false, autoTraffic: true }));
      setBattleSettings((b) => ({
        ...b,
        active: true,
        battleMode: effMode,
        waveMode: effWaveMode,
        waveNumber: effWaveNum,
        autoDirector: overrideCfg?.autoDirector ?? b.autoDirector,
        killCamSlowMo: overrideCfg?.killCamSlowMo ?? b.killCamSlowMo,
        spawnCoverProps: effSpawnCover,
        airDrops: b.airDrops !== false,
        airstrikeMode: b.airstrikeMode !== false,
        ragdollKo: b.ragdollKo !== false,
        openingHook: b.openingHook !== false,
        heroSkin: chosenSkin.id,
        sniperMode: overrideCfg?.heroWeaponId ? overrideCfg.heroWeaponId === 'sniper_rail' : b.sniperMode,
        cameraPreset: overrideCfg?.heroWeaponId === 'sniper_rail' ? 'sniper' : b.cameraPreset,
        activeZoneId: chosenZone.id,
        activeZoneLabel: chosenZone.label,
        zoneVersion: (b.zoneVersion ?? 0) + 1,
      }));
      viewportRef.current?.switchActiveVehicle(hero.id);
      setMode('play');
    },
    [audioEngine, objects, battleSettings, terrain, buildArenaCoverObjects, showToast],
  );
  launchBattleSessionRef.current = launchBattleSession;

  const handleStartBattle = useCallback(() => {
    launchBattleSession();
  }, [launchBattleSession]);

  const clearBattleAutoRecTimers = useCallback(() => {
    if (battleAutoRecTimerRef.current !== null) {
      window.clearTimeout(battleAutoRecTimerRef.current);
      battleAutoRecTimerRef.current = null;
    }
    if (battleRecTickRef.current !== null) {
      window.clearInterval(battleRecTickRef.current);
      battleRecTickRef.current = null;
    }
    battleLoopActiveRef.current = false;
    setAutoRecStatus({ active: false, remainingSec: 0, clipNum: 0, looping: false });
  }, []);

  const launchTimedBattleShort = useCallback(
    (looping: boolean, durationSec: number, res: RecordResolution) => {
      const safeDur = clampRecordDurationSec(durationSec);
      const nextClipNum = battleClipSeqRef.current + 1;
      battleClipSeqRef.current = nextClipNum;
      battleLoopActiveRef.current = looping;
      if (battleAutoRecTimerRef.current !== null) {
        window.clearTimeout(battleAutoRecTimerRef.current);
        battleAutoRecTimerRef.current = null;
      }
      if (battleRecTickRef.current !== null) {
        window.clearInterval(battleRecTickRef.current);
        battleRecTickRef.current = null;
      }

      const preset = buildOneClickShortConfig(
        Date.now() * 0.001 + Math.random() * 100,
        lastBattleZoneRef.current,
        lastHeroSkinRef.current,
      );
      const clipName = `short-${nextClipNum}-${preset.battleMode}-${preset.zone.id}-${safeDur}s-${res}`;
      launchBattleSessionRef.current?.({
        zoneId: preset.zone.id,
        battleMode: preset.battleMode,
        waveMode: preset.battleMode !== 'chase',
        waveNumber: 1,
        autoDirector: true,
        killCamSlowMo: true,
        spawnCoverProps: true,
        heroWeaponId: preset.heroWeaponId,
        heroSkin: preset.heroSkin.id,
        recordAspect: '9:16',
        timeOfDay: preset.timeOfDay,
        weatherEffect: preset.weatherEffect,
      });

      // Start recording right after the camera switches to the hero so the Opening Hook blast is captured!
      battleAutoRecTimerRef.current = window.setTimeout(() => {
        battleAutoRecTimerRef.current = null;
        const ok =
          viewportRef.current?.startVideoRecording(
            '9:16',
            res,
            clipName,
            battleRecordFormatRef.current,
          ) ?? false;
        if (!ok) {
          clearBattleAutoRecTimers();
          return;
        }
        setIsRecordingVideo(true);
        isRecordingRef.current = true;
        setToastMsg(null);
        battleRecEndAtRef.current = Date.now() + safeDur * 1000;
        setAutoRecStatus({ active: true, remainingSec: safeDur, clipNum: nextClipNum, looping });

        battleRecTickRef.current = window.setInterval(() => {
          const left = Math.max(0, Math.ceil((battleRecEndAtRef.current - Date.now()) / 1000));
          setAutoRecStatus((prev) => ({ ...prev, remainingSec: left }));
        }, 250);

        battleAutoRecTimerRef.current = window.setTimeout(() => {
          if (battleRecTickRef.current !== null) {
            window.clearInterval(battleRecTickRef.current);
            battleRecTickRef.current = null;
          }
          viewportRef.current?.stopVideoRecording();
          setIsRecordingVideo(false);
          isRecordingRef.current = false;

          if (battleLoopActiveRef.current) {
            battleAutoRecTimerRef.current = window.setTimeout(() => {
              if (battleLoopActiveRef.current) {
                launchTimedBattleShort(true, safeDur, res);
              }
            }, 750);
          } else {
            setAutoRecStatus({ active: false, remainingSec: 0, clipNum: 0, looping: false });
            showToastRef.current(`Rekaman ${safeDur} dtk selesai! Cek daftar klip video untuk unduh.`);
          }
        }, safeDur * 1000);
      }, 240);
    },
    [clearBattleAutoRecTimers],
  );

  const handleOneClickShort = useCallback(() => {
    audioEngine.unlock();
    clearBattleAutoRecTimers();
    battleClipSeqRef.current = 0;
    const dur = clampRecordDurationSec(battleSettings.recordDurationSec);
    launchTimedBattleShort(Boolean(battleSettings.recordLoop), dur, recordResolution);
  }, [audioEngine, battleSettings.recordDurationSec, battleSettings.recordLoop, clearBattleAutoRecTimers, launchTimedBattleShort, recordResolution]);

  const handleAirDropPickup = useCallback(() => {
    setObjects((prev) =>
      prev.map((o) => {
        if (!o.isMainVehicle || o.assetId !== 'roblox_avatar') return o;
        const pool = HERO_SHORT_WEAPONS.filter((w) => w !== o.weaponOverride);
        const nextWeapon = pool[Math.floor(Math.random() * pool.length)] ?? HERO_SHORT_WEAPONS[0];
        return { ...o, weaponOverride: nextWeapon };
      }),
    );
  }, []);

  const handleStopBatchBattleShorts = useCallback(() => {
    if (battleBatchTimerRef.current !== null) {
      window.clearTimeout(battleBatchTimerRef.current);
      battleBatchTimerRef.current = null;
    }
    clearBattleAutoRecTimers();
    battleBatchQueueRef.current = [];
    viewportRef.current?.stopVideoRecording();
    setIsRecordingVideo(false);
    isRecordingRef.current = false;
    setBattleBatchStatus({ running: false, index: 0, total: 0 });
  }, [clearBattleAutoRecTimers]);

  const runNextBattleBatchItem = useCallback(
    (items: BattleBatchShortItem[], idx: number) => {
      if (idx >= items.length) {
        handleStopBatchBattleShorts();
        showToastRef.current('Batch 5× Short selesai! Buka daftar klip video untuk unduh.');
        return;
      }
      const item = items[idx];
      const cfg = item.config;
      const dur = clampRecordDurationSec(item.durationSec);
      setBattleBatchStatus({ running: true, index: idx + 1, total: items.length });
      launchBattleSessionRef.current?.({
        zoneId: cfg.zone.id,
        battleMode: cfg.battleMode,
        waveMode: cfg.battleMode !== 'chase',
        waveNumber: 1,
        autoDirector: true,
        killCamSlowMo: true,
        spawnCoverProps: true,
        heroWeaponId: cfg.heroWeaponId,
        heroSkin: cfg.heroSkin.id,
        recordAspect: '9:16',
        timeOfDay: cfg.timeOfDay,
        weatherEffect: cfg.weatherEffect,
      });
      battleBatchTimerRef.current = window.setTimeout(() => {
        const ok =
          viewportRef.current?.startVideoRecording(
            '9:16',
            recordResolution,
            `${item.filename}-${dur}s-${recordResolution}`,
            battleRecordFormatRef.current,
          ) ?? false;
        if (ok) {
          setIsRecordingVideo(true);
          isRecordingRef.current = true;
          battleRecEndAtRef.current = Date.now() + dur * 1000;
          setAutoRecStatus({ active: true, remainingSec: dur, clipNum: idx + 1, looping: true });
          if (battleRecTickRef.current !== null) window.clearInterval(battleRecTickRef.current);
          battleRecTickRef.current = window.setInterval(() => {
            const left = Math.max(0, Math.ceil((battleRecEndAtRef.current - Date.now()) / 1000));
            setAutoRecStatus((prev) => ({ ...prev, remainingSec: left }));
          }, 250);
        }
        battleBatchTimerRef.current = window.setTimeout(() => {
          if (battleRecTickRef.current !== null) {
            window.clearInterval(battleRecTickRef.current);
            battleRecTickRef.current = null;
          }
          viewportRef.current?.stopVideoRecording();
          setIsRecordingVideo(false);
          isRecordingRef.current = false;
          battleBatchTimerRef.current = window.setTimeout(() => {
            runNextBattleBatchItem(items, idx + 1);
          }, 700);
        }, dur * 1000);
      }, 280);
    },
    [handleStopBatchBattleShorts, recordResolution],
  );

  const handleStartBatchBattleShorts = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle && o.assetId === 'roblox_avatar');
    if (!hero) {
      showToast('Pilih Karakter Roblox sebagai Utama terlebih dahulu.');
      return;
    }
    audioEngine.unlock();
    handleStopBatchBattleShorts();
    const dur = clampRecordDurationSec(battleSettings.recordDurationSec);
    const items = buildBattleBatchShortQueue(
      5,
      Date.now() * 0.001 + Math.random() * 100,
      lastBattleZoneRef.current,
      dur,
    );
    battleBatchQueueRef.current = items;
    runNextBattleBatchItem(items, 0);
  }, [objects, audioEngine, battleSettings.recordDurationSec, handleStopBatchBattleShorts, runNextBattleBatchItem, showToast]);

  const handleWaveCleared = useCallback(
    (finishedWave: number) => {
      const nextWave = finishedWave + 1;
      const hero = objects.find((o) => o.isMainVehicle && o.assetId === 'roblox_avatar');
      if (!hero) return;
      const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
      const waveCfg = computeWaveConfig(nextWave);
      const heroPos = hero.position;
      const takenPts: Array<{ x: number; z: number }> = [{ x: heroPos.x, z: heroPos.z }];
      const waveSpawns: SceneObject[] = [];

      const spawnBatch = (assetId: string, count: number, palette: readonly string[], prefix: string, boss = false) => {
        if (count <= 0) return;
        const spots = computeBattleSpawnPositions(heroPos, count, arenaLimit, {
          palette,
          minRadiusRatio: 0.3,
          maxRadiusRatio: 0.88,
          minSeparation: 20,
          angleOffset: Math.random() * Math.PI * 2,
          existingPoints: takenPts,
        });
        spots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(terrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog(assetId, { x: sp.x, y: gy, z: sp.z });
          if (created) {
            waveSpawns.push({
              ...created,
              id: `wv_${nextWave}_${assetId}_${Date.now().toString(36)}_${idx}`,
              name: boss ? `BOSS W${nextWave}` : `${prefix} W${nextWave}-${idx + 1}`,
              color: boss ? '#991b1b' : sp.color,
              scale: boss ? waveCfg.bossScale : created.scale,
              battleTeam: 'enemy',
              isBoss: boss,
              isMainVehicle: false,
              isSecondaryVehicle: false,
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      };

      spawnBatch('roblox_avatar', waveCfg.rivals, RIVAL_ROBLOX_COLORS, 'Rival');
      spawnBatch('gank_motor', waveCfg.ganks, GANK_MOTOR_COLORS, 'Gank');
      spawnBatch('monster_titan', waveCfg.monsters, MONSTER_COLORS, 'Monster');
      if (waveCfg.spawnBoss) spawnBatch('monster_titan', 1, ['#991b1b'], 'Boss', true);

      setObjects((prev) => [
        ...prev.filter((o) => o.id === hero.id || o.battleTeam === 'hero' || (!o.isBoss && o.assetId !== 'roblox_avatar' && o.assetId !== 'gank_motor' && o.assetId !== 'monster_titan')),
        ...waveSpawns,
      ]);
      setBattleSettings((b) => ({ ...b, waveNumber: nextWave }));
    },
    [objects, terrain, battleSettings.wideSpread],
  );

  const handleShuffleBattleZone = useCallback(
    (zoneOverride?: BattleZoneId) => {
      const hero = objects.find((o) => o.isMainVehicle && o.assetId === 'roblox_avatar');
      if (!hero) {
        showToast('Pilih Karakter Roblox sebagai Utama terlebih dahulu.');
        return;
      }
      const req = zoneOverride ?? battleSettings.arenaZone ?? 'random';
      const chosenZone = resolveBattleZone(req, lastBattleZoneRef.current);
      lastBattleZoneRef.current = chosenZone.id;
      const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
      const seed = Date.now() * 0.0013 + Math.random() * 9;
      const zoneAnchor = computeBattleZoneAnchor(chosenZone.id, arenaLimit, seed);
      const heroNextPos = { x: zoneAnchor.x, y: sampleTerrainHeight(terrain, zoneAnchor.x, zoneAnchor.z), z: zoneAnchor.z };
      const updatesById = new Map<string, { x: number; y: number; z: number }>();
      updatesById.set(hero.id, heroNextPos);

      const baseObjects = objects.filter((o) => !o.isBattleProp);
      const others = baseObjects.filter(
        (o) =>
          o.visible &&
          o.id !== hero.id &&
          (o.assetId === 'roblox_avatar' || o.assetId === 'monster_titan' || o.assetId === 'gank_motor'),
      );
      if (others.length > 0) {
        const spots = computeBattleSpawnPositions(heroNextPos, others.length, arenaLimit, {
          minRadiusRatio: 0.36,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(24, arenaLimit * 0.28),
          angleOffset: Math.random() * Math.PI * 2,
          existingPoints: [{ x: zoneAnchor.x, z: zoneAnchor.z }],
        });
        others.forEach((o, i) => {
          const sp = spots[i];
          if (sp) {
            updatesById.set(o.id, { x: sp.x, y: sampleTerrainHeight(terrain, sp.x, sp.z), z: sp.z });
          }
        });
      }
      const freshProps = battleSettings.spawnCoverProps !== false
        ? buildArenaCoverObjects(zoneAnchor, arenaLimit, seed)
        : [];
      setObjects([
        ...baseObjects.map((o) => (updatesById.has(o.id) ? { ...o, position: updatesById.get(o.id)! } : o)),
        ...freshProps,
      ]);
      setBattleSettings((b) => ({
        ...b,
        arenaZone: zoneOverride ? zoneOverride : b.arenaZone,
        activeZoneId: chosenZone.id,
        activeZoneLabel: chosenZone.label,
        zoneVersion: (b.zoneVersion ?? 0) + 1,
      }));
    },
    [objects, battleSettings.arenaZone, battleSettings.wideSpread, battleSettings.spawnCoverProps, terrain, buildArenaCoverObjects, showToast],
  );

  const handleStopBattle = useCallback(() => {
    clearBattleAutoRecTimers();
    if (battleBatchTimerRef.current !== null) {
      handleStopBatchBattleShorts();
    } else if (isRecordingRef.current) {
      viewportRef.current?.stopVideoRecording();
      setIsRecordingVideo(false);
      isRecordingRef.current = false;
    }
    setBattleSettings((b) => ({ ...b, active: false }));
    setBattleHud(null);
    setHeroHitMarker(null);
    setObjects((prev) => prev.filter((o) => !o.isBattleProp && !o.isBoss));
  }, [clearBattleAutoRecTimers, handleStopBatchBattleShorts]);

  const handleChangeWeaponForObject = useCallback(
    (objectId: string, weaponId: string) => {
      setObjects((prev) =>
        prev.map((o) =>
          o.id === objectId
            ? { ...o, weaponOverride: weaponId === 'default' ? undefined : weaponId }
            : o,
        ),
      );
    },
    [],
  );

  // #18 Save & Delete Custom Word Playlists (with #19 Kids-Safe Filter)
  const handleSavePlaylist = useCallback(
    (name: string, rawInput: string) => {
      const safe = filterKidsSafeWords(rawInput);
      if (safe.words.length === 0) {
        showToast('Tidak ada kata aman yang valid untuk disimpan.');
        return;
      }
      const nextItem: WordPlaylist = {
        id: `pl_${Date.now().toString(36)}`,
        name: name.slice(0, 18),
        rawInput: safe.safeRaw,
        builtIn: false,
      };
      setWordPlaylists((prev) => {
        const updated = [...prev, nextItem];
        saveWordPlaylists(updated);
        return updated;
      });
      showToast(`Playlist "${nextItem.name}" tersimpan!`);
    },
    [showToast],
  );

  const handleDeletePlaylist = useCallback(
    (id: string) => {
      setWordPlaylists((prev) => {
        const updated = prev.filter((p) => p.id !== id || p.builtIn);
        saveWordPlaylists(updated);
        return updated;
      });
      showToast('Playlist dihapus.');
    },
    [showToast],
  );

  const handleDuplicateObj = useCallback(
    (id: string) => {
      const src = objects.find((o) => o.id === id);
      if (!src) return;
      const copy: SceneObject = {
        ...src,
        id: createObjectId(src.assetId),
        name: `${src.name} (Salinan)`,
        isMainVehicle: false,
        position: { ...src.position, x: src.position.x + 3.2, z: src.position.z + 1.5 },
        waypoints: [],
      };
      setObjects((prev) => [...prev, copy]);
      setSelectedId(copy.id);
    },
    [objects],
  );

  const handleArrayDuplicate = useCallback(
    (id: string) => {
      const src = objects.find((o) => o.id === id);
      if (!src) return;
      const copies: SceneObject[] = [];
      for (let i = 1; i <= 3; i++) {
        copies.push({
          ...src,
          id: createObjectId(src.assetId),
          name: `${src.name} #${i + 1}`,
          isMainVehicle: false,
          position: {
            x: src.position.x + i * Math.max(2.2, src.halfExtents.x * 2.4 * src.scale),
            y: sampleTerrainHeight(
              terrain,
              src.position.x + i * Math.max(2.2, src.halfExtents.x * 2.4 * src.scale),
              src.position.z,
            ),
            z: src.position.z,
          },
          waypoints: [],
        });
      }
      setObjects((prev) => [...prev, ...copies]);
      showToast('3 salinan berjejer ditambahkan.');
    },
    [objects, terrain, showToast],
  );

  const handleDeleteObj = useCallback(
    (id: string) => {
      setObjects((prev) => prev.filter((o) => o.id !== id));
      if (selectedId === id) setSelectedId(null);
    },
    [selectedId],
  );

  const handleExportBackup = useCallback(() => {
    const snap = viewportRef.current?.getObjectsLiveSnapshot() ?? objects;
    const payload = buildBackupPayload(mapName, terrain, visual, snap, runSettings.speed);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mapName.toLowerCase().replace(/\s+/g, '-')}-flow-animation.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File cadangan JSON diunduh.');
  }, [mapName, terrain, visual, objects, runSettings.speed, showToast]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      const text = await file.text();
      const parsed = parseBackupPayload(text);
      if (!parsed) {
        showToast('File JSON cadangan tidak valid.');
        return;
      }
      setTerrain(parsed.terrain);
      setVisual(parsed.visual);
      setObjects(parsed.objects);
      setMapName(parsed.name);
      setRunSettings((r) => ({ ...r, speed: parsed.runSpeed, active: false }));
      setSelectedId(null);
      showToast(`Cadangan "${parsed.name}" dipulihkan.`);
    },
    [showToast],
  );

  const handleCycleLight = useCallback(() => {
    const order: LightMode[] = ['off', 'parking', 'low', 'high'];
    setLightMode((m) => order[(order.indexOf(m) + 1) % order.length]);
  }, []);

  const handleToggleRecordVideo = useCallback(() => {
    if (isRecordingVideo) {
      clearBattleAutoRecTimers();
      if (battleBatchTimerRef.current !== null) {
        handleStopBatchBattleShorts();
        return;
      }
      viewportRef.current?.stopVideoRecording();
      setIsRecordingVideo(false);
      isRecordingRef.current = false;
    } else {
      audioEngine.unlock();
      const ok =
        viewportRef.current?.startVideoRecording(
          recordAspect,
          recordResolution,
          undefined,
          battleSettings.recordFormat ?? 'mp4',
        ) ?? false;
      if (ok) {
        setIsRecordingVideo(true);
        isRecordingRef.current = true;
        setToastMsg(null);
      }
    }
  }, [audioEngine, clearBattleAutoRecTimers, handleStopBatchBattleShorts, isRecordingVideo, recordAspect, recordResolution]);

  const handleToggleRecordLayer = useCallback(() => {
    if (isRecordingLayer) {
      const layer = viewportRef.current?.stopLayerRecording();
      setIsRecordingLayer(false);
      if (layer) {
        setRecordedLayers((prev) => [...prev, layer]);
        showToast(`Layer "${layer.name}" disimpan & diputar ulang.`);
      }
    } else {
      viewportRef.current?.startLayerRecording();
      setIsRecordingLayer(true);
    }
  }, [isRecordingLayer, showToast]);

  const handleSetTimeOfDay = useCallback((tod: TimeOfDay) => {
    setVisual((v) => ({ ...v, timeOfDay: tod, ...TIME_OF_DAY_PRESETS[tod] }));
  }, []);

  const handleCaptureThumbnail1080 = useCallback(() => {
    const url = viewportRef.current?.captureHighResPng(1920, 1080);
    if (!url) {
      showToast('Gagal mengambil thumbnail 1080p.');
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mapName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-thumbnail-1080p.png`;
    a.click();
    showToast('Thumbnail 1920×1080 PNG diunduh!');
  }, [mapName, showToast]);

  // Music playlist controls
  const handleAddMusicTracks = useCallback((files: FileList) => {
    const added: MusicTrackItem[] = Array.from(files).map((f) => ({
      id: `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: f.name.replace(/\.(mp3|wav|ogg|m4a)$/i, ''),
      url: URL.createObjectURL(f),
    }));
    setMusicTracks((prev) => {
      const next = [...prev, ...added];
      if (activeTrackIdx === -1 && next.length > 0) setActiveTrackIdx(0);
      return next;
    });
  }, [activeTrackIdx]);

  const handleNextTrack = useCallback(() => {
    if (musicTracks.length === 0) return;
    if (audioSettings.shuffleMusic && musicTracks.length > 1) {
      const next = Math.floor(Math.random() * musicTracks.length);
      setActiveTrackIdx(next === activeTrackIdx ? (next + 1) % musicTracks.length : next);
      setMusicPlaying(true);
      return;
    }
    const nextIdx = activeTrackIdx + 1;
    if (nextIdx >= musicTracks.length) {
      if (audioSettings.loopMusic) {
        setActiveTrackIdx(0);
        setMusicPlaying(true);
      } else {
        setMusicPlaying(false);
      }
    } else {
      setActiveTrackIdx(nextIdx);
      setMusicPlaying(true);
    }
  }, [musicTracks.length, activeTrackIdx, audioSettings.shuffleMusic, audioSettings.loopMusic]);

  const handlePrevTrack = useCallback(() => {
    if (musicTracks.length === 0) return;
    const prevIdx = (activeTrackIdx - 1 + musicTracks.length) % musicTracks.length;
    setActiveTrackIdx(prevIdx);
    setMusicPlaying(true);
  }, [musicTracks.length, activeTrackIdx]);

  const handleToggleMusicPlay = useCallback(() => {
    const el = musicAudioRef.current;
    if (!el || activeTrackIdx < 0) return;
    if (musicPlaying) {
      el.pause();
      setMusicPlaying(false);
    } else {
      void el.play().catch(() => {});
      setMusicPlaying(true);
    }
  }, [activeTrackIdx, musicPlaying]);

  const hideAllUiForLive = liveSettings.active || uiHidden;
  const nowPlayingTitle =
    audioSettings.showNowPlaying && musicPlaying && activeTrackIdx >= 0
      ? musicTracks[activeTrackIdx]?.name ?? null
      : null;

  if (isOperatorRoute) {
    return (
      <RemoteOperatorView
        onReturnToStudio={() => {
          window.location.hash = '';
          setIsOperatorRoute(false);
        }}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1017]">
      {/* Persistent Lifted Music Audio Element */}
      <audio
        ref={(el) => {
          musicAudioRef.current = el;
          audioEngine.attachMusicElement(el);
        }}
        src={activeTrackIdx >= 0 ? musicTracks[activeTrackIdx]?.url : undefined}
        onEnded={handleNextTrack}
        className="hidden"
      />

      {/* Isolated Full-Viewport 3D WebGL Canvas */}
      <SimulatorViewport
        ref={viewportRef}
        mode={mode}
        quality={quality}
        terrain={terrain}
        objects={objects}
        selectedId={selectedId}
        visual={visual}
        audioSettings={audioSettings}
        brush={brush}
        runSettings={runSettings}
        cameraMode={cameraMode}
        lightMode={lightMode}
        turnSignal={turnSignal}
        hoverActive={hoverActive}
        hornPressed={hornPressed}
        touchInput={touchInput}
        recordedLayers={recordedLayers}
        audioEngine={audioEngine}
        liveSettings={liveSettings}
        libraryVersion={libraryVersion}
        onSelectObject={setSelectedId}
        onObjectTransform={handleObjectTransform}
        onAddWaypoint={handleAddWaypoint}
        onTerrainChange={handleTerrainChange}
        onTelemetry={setTelemetry}
        onFocusedObjectChange={setLiveFocusedObj}
        onVideoSaved={(clip) => {
          const hasPlayground = objects.some((o) => isPlaygroundAsset(o.assetId));
          const ytMeta = generateYouTubeMetadata({
            clipName: clip.name,
            wordsRaw: spelling.rawInput,
            lang: globalLang,
            aspect: clip.aspect,
            presetName: mapName,
            durationSec: clip.durationSec,
            hasBirthday: birthdaySettings.active,
            birthdayName: birthdaySettings.childName,
            hasPlayground,
            channelName: brandingSettings.channelName,
          });
          const rawFrame = viewportRef.current?.captureThumbnail();
          const saveWithThumb = (thumbUrl?: string) => {
            const enriched = {
              ...clip,
              thumbnailDataUrl: thumbUrl,
              youtubeMeta: {
                title: ytMeta.title,
                description: ytMeta.description,
                tags: ytMeta.tags,
                hashtags: ytMeta.hashtags,
                thumbnailHeadline: ytMeta.thumbnailHeadline,
                thumbnailBadge: ytMeta.thumbnailBadge,
              },
            };
            setVideoClips((prev) => [enriched, ...prev]);
            if (battleAutoDownloadRef.current) {
              const ext = clip.format === 'mp4' ? 'mp4' : 'webm';
              const safeBase = clip.name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'video-short';
              const a = document.createElement('a');
              a.href = clip.url;
              a.download = `${safeBase}.${ext}`;
              a.rel = 'noopener';
              document.body.appendChild(a);
              a.click();
              a.remove();
            }
          };
          if (rawFrame) {
            const img = new Image();
            img.onload = () => {
              const tw = clip.aspect === '9:16' ? 540 : 640;
              const th = clip.aspect === '9:16' ? 960 : 360;
              const c = document.createElement('canvas');
              c.width = tw;
              c.height = th;
              const ctx = c.getContext('2d');
              if (ctx) {
                drawYouTubeThumbnail(ctx, tw, th, img, img.naturalWidth, img.naturalHeight, {
                  aspect: clip.aspect,
                  headline: ytMeta.thumbnailHeadline,
                  badge: ytMeta.thumbnailBadge,
                  channelName: brandingSettings.channelName,
                  showChannel: true,
                  themeId: 'rainbow',
                });
                saveWithThumb(c.toDataURL('image/png'));
              } else {
                saveWithThumb(rawFrame);
              }
            };
            img.onerror = () => saveWithThumb(rawFrame);
            img.src = rawFrame;
          } else {
            saveWithThumb(undefined);
          }
          showToast('Video, Thumbnail & Metadata YouTube siap! Klik ikon film di kanan atas.');
        }}
        onToast={showToast}
        onLightCycle={handleCycleLight}
        onHoverToggle={() => setHoverActive((h) => !h)}
        onLetterHit={handleLetterHit}
        onShapeHit={handleShapeHit}
        onNumberHit={handleNumberHit}
        onAnimalHit={handleAnimalHit}
        onColorWash={handleColorWash}
        quizTargetId={quiz.active ? quiz.targetObjectId : null}
        onQuizHit={handleQuizHit}
        ecoMode={ecoMode}
        spelling={spelling}
        onSpellingHud={setSpellingHud}
        onSpellingWordIndex={(nextIdx) => setSpelling((s) => ({ ...s, wordIndex: nextIdx }))}
        globalLang={globalLang}
        phonicsMode={phonicsMode}
        cartoonEyes={cartoonEyes}
        countingDropActive={countingDropActive}
        rescueModeActive={rescueModeActive}
        themeEffect={themeEffect}
        birthdaySettings={birthdaySettings}
        brandingSettings={brandingSettings}
        onGarageSort={(colorKey, matched, phrase) => {
          showEduPopup(
            matched ? 'GARAGE MATCH!' : 'GARAGE',
            matched ? '★' : '●',
            phrase.toUpperCase(),
            GARAGE_COLOR_PALETTE.find((c) => c.key === colorKey)?.hex ?? '#22c55e',
          );
        }}
        onCountingTick={(count, word) => {
          showEduPopup('COUNT', String(count), word.toUpperCase(), count % 2 === 0 ? '#3b82f6' : '#f59e0b');
        }}
        onPlaygroundEvent={(kind, label, color) => {
          showEduPopup(kind, kind === 'BOING' ? '★' : kind === 'FOAM WASH' ? '●' : '!', label, color);
        }}
        onRescueActChange={(_actIdx, subtitle) => {
          setRescueSubtitle(subtitle);
        }}
        onBirthdayFinale={(word) => {
          const msg = (birthdaySettings.cakeMessage || 'HAPPY BIRTHDAY').trim().toUpperCase();
          setBirthdayFinale((prev) => ({
            name: word.toUpperCase(),
            message: msg,
            seq: (prev?.seq ?? 0) + 1,
          }));
          if (finaleTimerRef.current) window.clearTimeout(finaleTimerRef.current);
          finaleTimerRef.current = window.setTimeout(() => setBirthdayFinale(null), 5800);
        }}
        onDriverCta={(line) => {
          setDriverCtaMsg(line);
          if (ctaTimerRef.current) window.clearTimeout(ctaTimerRef.current);
          ctaTimerRef.current = window.setTimeout(() => setDriverCtaMsg(null), 6500);
        }}
        recordAspect={recordAspect}
        spellingHud={spellingHud}
        birthdayFinale={birthdayFinale}
        driverCtaMsg={driverCtaMsg}
        rescueSubtitle={rescueSubtitle}
        eduPopup={
          eduPopup && !spelling.active
            ? { tag: eduPopup.tag, big: eduPopup.big, label: eduPopup.label, color: eduPopup.color }
            : null
        }
        quizBanner={
          quiz.active && !spelling.active && quiz.targetObjectId
            ? {
                prompt: spelling.voiceLang === 'id' ? quiz.promptId : quiz.promptEn,
                targetLabel: quiz.targetLabel,
                targetColor: quiz.targetColor,
                score: quiz.score,
              }
            : null
        }
        battleSettings={battleSettings}
        onBattleHud={setBattleHud}
        onHeroHitMarker={triggerHeroHitMarker}
        onWaveCleared={handleWaveCleared}
        onAirDropPickup={handleAirDropPickup}
      />

      {/* Optional Tilt-Shift Miniature Vignette Overlay */}
      {visual.tiltShift && (
        <div
          className="fixed inset-0 z-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(11,16,23,0.34) 0%, transparent 18%, transparent 82%, rgba(11,16,23,0.34) 100%)',
          }}
        />
      )}

      {/* OBS-clean Word Builder HUD while Mode Eja Kata is active */}
      {spelling.active && spellingHud && (
        <WordBuilderHUD state={spellingHud} shortMode={recordAspect === '9:16'} />
      )}

      {/* OBS-clean "Find It!" Quiz Banner while Quiz Mode is active */}
      {quiz.active && !spelling.active && (
        <QuizHUD quiz={quiz} lang={spelling.voiceLang} shortMode={recordAspect === '9:16'} />
      )}

      {/* Battle Top Status HUD (custom username, HP bar, KO kills) + icon-only controls + Sniper crosshair */}
      {battleSettings.active && battleHud && (
        <>
          <BattleGameHud
            state={{
              ...battleHud,
              heroUsername: battleSettings.heroUsername,
              showBattleHud: battleSettings.showBattleHud !== false,
            }}
            recordAspect={recordAspect}
            isRecording={isRecordingVideo}
            hideChromeForLive={hideAllUiForLive}
          />
          {!isRecordingVideo && !hideAllUiForLive && (
            <BattleMiniControls
              state={battleHud}
              onStop={handleStopBattle}
              onUpdateBattle={(patch) => setBattleSettings((b) => ({ ...b, ...patch }))}
              onShuffleZone={() => handleShuffleBattleZone('random')}
            />
          )}
          <SniperScopeOverlay
            state={{
              ...battleHud,
              sniperActive: Boolean(
                battleSettings.autoDirector
                  ? battleHud.cameraPreset === 'sniper'
                  : battleSettings.sniperMode || battleSettings.cameraPreset === 'sniper',
              ),
              cameraPreset: battleSettings.autoDirector
                ? battleHud.cameraPreset
                : battleSettings.cameraPreset,
            }}
          />
          <HitMarkerOverlay hit={heroHitMarker} />
        </>
      )}

      {/* OBS Clean Feed Overlays (when Live Mode active) */}
      {liveSettings.active && (
        <LiveOverlays
          settings={liveSettings}
          focusedObj={liveFocusedObj}
          gateCount={telemetry.gateCount}
          nowPlayingTitle={nowPlayingTitle}
          onExitLive={() => setLiveSettings((s) => ({ ...s, active: false }))}
          onOpenOperator={() => setLiveModalOpen(true)}
        />
      )}

      {/* #33 Birthday Banner Overlay (precision-centered inside 9:16 safe box & below WordBuilderHUD) */}
      {birthdaySettings.active && !birthdayFinale && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center bg-gradient-to-r from-pink-500 via-amber-400 to-sky-500 border-4 border-white shadow-2xl ${
            recordAspect === '9:16'
              ? 'px-3.5 py-1.5 rounded-xl max-w-[min(calc(100vh*9/16-28px),90vw)]'
              : 'px-6 py-2 rounded-2xl max-w-[90vw]'
          } ${
            spelling.active && spellingHud
              ? recordAspect === '9:16'
                ? 'top-40'
                : 'top-44'
              : 'top-20'
          }`}
        >
          <div
            className={`${
              recordAspect === '9:16' ? 'text-xs sm:text-sm leading-tight' : 'text-lg sm:text-2xl whitespace-nowrap'
            } font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]`}
          >
            {buildBirthdayBanner(birthdaySettings, globalLang)}
          </div>
        </div>
      )}

      {/* #33 Grand Fireworks Birthday Finale Card (rock-solid dead-center for both 9:16 Shorts & 16:9!) */}
      {birthdayFinale && (
        <div
          key={birthdayFinale.seq}
          className={`fixed left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none text-center rounded-3xl bg-gradient-to-br from-pink-600/95 via-amber-500/95 to-purple-600/95 border-4 border-yellow-200 ring-4 ring-yellow-300/45 shadow-[0_0_55px_rgba(250,204,21,0.75)] ${
            recordAspect === '9:16'
              ? 'top-[43%] w-[min(calc(100vh*9/16-36px),88vw)] px-4 py-4'
              : 'top-[46%] max-w-[min(640px,88vw)] px-8 py-5'
          }`}
        >
          <div
            className={`${
              recordAspect === '9:16' ? 'text-[10px]' : 'text-xs sm:text-sm'
            } font-extrabold uppercase tracking-[0.2em] text-yellow-200 drop-shadow`}
          >
            {birthdayFinale.message}
          </div>
          <div
            className={`${
              recordAspect === '9:16' ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-6xl'
            } font-black text-white tracking-wider drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] mt-1 break-words`}
          >
            {birthdayFinale.name}!
          </div>
          <div
            className={`mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950/65 text-yellow-200 font-bold leading-snug ${
              recordAspect === '9:16' ? 'text-[10px]' : 'text-[11px]'
            }`}
          >
            <span>{GLOBAL_LANGUAGES[globalLang].birthdayTemplate(birthdayFinale.name)}</span>
          </div>
        </div>
      )}

      {/* Audience Growth Driver Speech Bubble CTA (precision-centered inside Shorts safe zone!) */}
      {driverCtaMsg && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none rounded-2xl bg-white text-slate-950 border-4 border-amber-400 shadow-2xl flex items-center gap-2.5 ${
            recordAspect === '9:16'
              ? 'bottom-[18%] w-[min(calc(100vh*9/16-32px),90vw)] px-3.5 py-2'
              : 'bottom-28 max-w-[min(680px,90vw)] px-5 py-2.5'
          }`}
        >
          <span
            className={`shrink-0 rounded-full bg-rose-500 text-white flex items-center justify-center font-black ${
              recordAspect === '9:16' ? 'w-7 h-7 text-xs' : 'w-8 h-8 text-xs'
            }`}
          >
            !
          </span>
          <div
            className={`${
              recordAspect === '9:16' ? 'text-[11px]' : 'text-xs sm:text-sm'
            } font-extrabold leading-snug`}
          >
            {driverCtaMsg}
          </div>
        </div>
      )}

      {/* #26 Rescue Story 3-Act Subtitle */}
      {rescueModeActive && rescueSubtitle && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border-2 border-amber-400 text-amber-200 font-extrabold shadow-xl text-center ${
            recordAspect === '9:16'
              ? 'bottom-[18%] max-w-[min(calc(100vh*9/16-32px),90vw)] text-xs'
              : `${mode === 'editor' && !hideAllUiForLive ? 'bottom-52' : 'bottom-24'} text-sm sm:text-base`
          }`}
        >
          {rescueSubtitle}
        </div>
      )}

      {/* #32 Live Chat Viewer Badge */}
      {activeViewerBadge && spelling.active && (
        <div className="fixed top-36 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-1 rounded-full bg-emerald-500/95 text-slate-950 text-xs font-extrabold shadow-lg">
          {GLOBAL_LANGUAGES[globalLang].requestPrefix} @{activeViewerBadge.viewer}
        </div>
      )}

      {/* #31 Live Branding Watermark Corner Overlay */}
      {brandingSettings.enabled && (
        <>
          <div className="fixed bottom-4 left-4 z-30 pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0d131c]/88 border border-slate-500/40 shadow-lg">
            <span className="w-1.5 h-6 rounded-full" style={{ backgroundColor: brandingSettings.accentColor }} />
            {brandingSettings.logoDataUrl && (
              <img src={brandingSettings.logoDataUrl} alt="" className="w-6 h-6 rounded object-cover" />
            )}
            <span className="text-xs font-extrabold tracking-wide text-slate-100 uppercase">
              {brandingSettings.channelName}
            </span>
          </div>
          {brandingSettings.showCta && brandingSettings.ctaText && (
            <div
              className="fixed bottom-4 right-4 z-30 pointer-events-none px-3.5 py-1.5 rounded-lg text-xs font-extrabold uppercase text-slate-950 shadow-lg"
              style={{ backgroundColor: brandingSettings.accentColor }}
            >
              {brandingSettings.ctaText}
            </div>
          )}
        </>
      )}

      {/* Floating English Letter / Shape Pop Badge (visible in Play & clean Live Mode) */}
      {eduPopup && !spelling.active && !battleSettings.active && (
        <div
          key={eduPopup.seq}
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex items-center gap-3 rounded-2xl border-4 border-white shadow-2xl ${
            recordAspect === '9:16'
              ? 'px-4 py-2 max-w-[min(calc(100vh*9/16-28px),90vw)]'
              : 'px-6 py-3'
          }`}
          style={{ backgroundColor: eduPopup.color }}
        >
          <span
            className={`${
              recordAspect === '9:16' ? 'text-3xl' : 'text-5xl'
            } font-black leading-none text-white drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]`}
          >
            {eduPopup.big}
          </span>
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/90">
              {eduPopup.tag}
            </span>
            <span
              className={`${
                recordAspect === '9:16' ? 'text-lg' : 'text-2xl'
              } font-black text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.4)] truncate`}
            >
              {eduPopup.label}
            </span>
          </div>
        </div>
      )}

      {/* Top Header Bar (hidden when recording Shorts) */}
      {!hideAllUiForLive && !isRecordingVideo && visibility.header && (
        <HeaderBar
          mode={mode}
          mapName={mapName}
          visualOpen={visualOpen}
          onToggleVisual={() => setVisualOpen((v) => !v)}
          onOpenLive={() => setLiveModalOpen(true)}
          onOpenPro={() => setProOpen(true)}
          onOpenInfo={() => setInfoOpen(true)}
          onQuickSave={handleQuickSave}
          onOpenSaveMap={() => setSaveMapOpen(true)}
          onResetMap={handleResetMap}
          onResetLayout={handleResetLayout}
          onToggleMode={() => {
            audioEngine.unlock();
            setMode((m) => (m === 'editor' ? 'play' : 'editor'));
            setBrush((b) => ({ ...b, tool: 'none' }));
            setRunSettings((r) => ({ ...r, drawingTrack: false }));
          }}
        />
      )}

      {/* Exact 9:16 Center-Crop YT Short Guide Frame (clean border only, no text during recording) */}
      {recordAspect === '9:16' && !liveSettings.active && (
        <div
          className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none"
          aria-label="9:16 Frame"
        >
          <div className={`flex-1 h-full ${isRecordingVideo ? 'bg-slate-950/65' : 'bg-slate-950/48'}`} />
          <div
            className={`relative h-full aspect-[9/16] border-2 ${
              isRecordingVideo
                ? 'border-solid border-rose-500/80 shadow-[0_0_24px_rgba(244,63,94,0.35)]'
                : 'border-dashed border-amber-300/85'
            }`}
          />
          <div className={`flex-1 h-full ${isRecordingVideo ? 'bg-slate-950/65' : 'bg-slate-950/48'}`} />
        </div>
      )}

      {/* Top-Right Utility Controls (hidden cleanly in OBS Live Mode & video recording) */}
      {!liveSettings.active && isRecordingVideo && (
        <div className="fixed top-3 right-3 z-50 flex items-center gap-1.5 pointer-events-auto">
          {autoRecStatus.active && (
            <span
              className="px-2 py-1 rounded-full bg-slate-950/85 border border-rose-500/60 text-[10px] font-mono-num font-black text-rose-100 shadow-lg"
              aria-label="Recording Countdown"
            >
              {autoRecStatus.looping ? `#${autoRecStatus.clipNum} · ` : ''}
              {formatCountdownSec(autoRecStatus.remainingSec)}
            </span>
          )}
          <button
            type="button"
            onClick={handleToggleRecordVideo}
            aria-label="Stop Recording"
            className="w-8 h-8 rounded-full bg-red-600/85 hover:bg-red-500 border border-white/40 flex items-center justify-center shadow-lg animate-pulse cursor-pointer"
          >
            <span className="w-2.5 h-2.5 rounded-[2px] bg-white" />
          </button>
        </div>
      )}
      {!liveSettings.active && !isRecordingVideo && (
        <TopRightControls
          quality={quality}
          muted={audioSettings.muted}
          uiHidden={uiHidden}
          isRecordingVideo={isRecordingVideo}
          recordAspect={recordAspect}
          recordResolution={recordResolution}
          clipCount={videoClips.length}
          visibility={visibility}
          audioOpen={audioOpen}
          ecoMode={ecoMode}
          onToggleEco={() => {
            setEcoMode((prev) => {
              const next = !prev;
              showToast(next ? 'Mode Hemat GPU aktif (bayangan & partikel diringankan).' : 'Mode Grafis Normal aktif.');
              return next;
            });
          }}
          onCycleQuality={() =>
            setQuality((q) => (q === 'low' ? 'medium' : q === 'medium' ? 'high' : 'low'))
          }
          onToggleMute={() => setAudioSettings((a) => ({ ...a, muted: !a.muted }))}
          onToggleAudioPanel={() => setAudioOpen((v) => !v)}
          onToggleHideUi={() => setUiHidden((v) => !v)}
          onToggleVisibility={(key) =>
            setVisibility((v) => ({ ...v, [key]: !v[key] }))
          }
          onToggleRecordVideo={handleToggleRecordVideo}
          onChangeAspect={setRecordAspect}
          onChangeResolution={setRecordResolution}
          onOpenClips={() => setClipsOpen(true)}
          onOpenThumbnailStudio={() => handleOpenThumbnailStudio()}
        />
      )}

      {/* Floating RUN Panel */}
      {!hideAllUiForLive && visibility.runPanel && mode === 'editor' && (
        <RunPanel
          run={runSettings}
          waypointCount={trackTargetObj?.waypoints.length ?? 0}
          targetName={trackTargetObj?.name ?? null}
          targetAssetId={trackTargetObj?.assetId ?? null}
          targetWeaponOverride={trackTargetObj?.weaponOverride ?? null}
          secondaryTargetName={objects.find((o) => o.isSecondaryVehicle)?.name ?? null}
          pos={runPanelPos}
          onMovePos={setRunPanelPos}
          onUpdate={(patch) =>
            setRunSettings((r) => ({
              ...r,
              ...patch,
              ...(patch.drawingTrack === true ? { loop: true } : {}),
            }))
          }
          onChangeTargetWeapon={
            trackTargetObj
              ? (weaponId) => handleChangeWeaponForObject(trackTargetObj.id, weaponId)
              : undefined
          }
          onUndoPoint={handleUndoTrackPoint}
          onClearTrack={handleClearTrack}
          onResetRunVehicles={() => viewportRef.current?.resetRunVehicles()}
          spelling={spelling}
          playlists={wordPlaylists}
          quiz={quiz}
          onSpellingUpdate={(patch) => setSpelling((s) => ({ ...s, ...patch }))}
          onStartSpelling={() => {
            audioEngine.unlock();
            const safe = filterKidsSafeWords(spelling.rawInput);
            if (safe.blocked.length > 0) {
              showToast(`Filter Anak melewati kata tidak aman: ${safe.blocked.join(', ')}`);
            }
            if (safe.words.length === 0) {
              showToast('Masukkan minimal 1 kata aman untuk dieja.');
              return;
            }
            setBattleSettings((b) => ({ ...b, active: false }));
            setBattleHud(null);
            setQuiz((q) => ({ ...q, active: false, targetObjectId: null }));
            setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false }));
            setBrush((b) => ({ ...b, tool: 'none' }));
            setSpelling((s) => ({ ...s, rawInput: safe.safeRaw, active: true, wordIndex: 0 }));
          }}
          onStopSpelling={() => {
            setSpelling((s) => ({ ...s, active: false }));
            setSpellingHud(null);
          }}
          onSavePlaylist={handleSavePlaylist}
          onDeletePlaylist={handleDeletePlaylist}
          onStartAutoTour={handleStartAutoTour}
          onToggleQuiz={handleToggleQuiz}
          battle={battleSettings}
          isMainRoblox={isMainRoblox}
          rivalCountInScene={rivalRobloxCount}
          monsterCountInScene={monsterCountInScene}
          gankCountInScene={gankCountInScene}
          onBattleUpdate={(patch) => setBattleSettings((b) => ({ ...b, ...patch }))}
          onStartBattle={handleStartBattle}
          onStopBattle={handleStopBattle}
          onUseRobloxHero={handleUseRobloxHero}
          onSpawnRival={handleSpawnRivalRoblox}
          onSpawnMonster={handleSpawnMonster}
          onSpawnGank={handleSpawnGankMotor}
          onShuffleZone={handleShuffleBattleZone}
          onOneClickShort={handleOneClickShort}
          onStartBatchBattleShorts={handleStartBatchBattleShorts}
          onStopBatchBattleShorts={handleStopBatchBattleShorts}
          battleBatchStatus={battleBatchStatus}
          recordResolution={recordResolution}
          onChangeRecordResolution={setRecordResolution}
        />
      )}

      {/* Editor Inspector Panel */}
      {!hideAllUiForLive && visibility.inspector && mode === 'editor' && selectedObj && (
        <InspectorPanel
          obj={selectedObj}
          libraryObjects={libraryObjects}
          onClose={() => setSelectedId(null)}
          onChange={(patch) => handleUpdateObject(selectedObj.id, patch)}
          onHotSwapBuiltin={(item) => handleHotSwapBuiltin(selectedObj.id, item)}
          onHotSwapCustom={(item) => handleHotSwapCustom(selectedObj.id, item)}
          onSnapToGround={() =>
            handleUpdateObject(selectedObj.id, {
              position: {
                ...selectedObj.position,
                y: sampleTerrainHeight(terrain, selectedObj.position.x, selectedObj.position.z),
              },
            })
          }
          onFlip180={() =>
            handleUpdateObject(selectedObj.id, {
              rotationY: selectedObj.rotationY + Math.PI,
            })
          }
          onDuplicate={() => handleDuplicateObj(selectedObj.id)}
          onArrayDuplicate={() => handleArrayDuplicate(selectedObj.id)}
          onFocus={() => viewportRef.current?.focusObject(selectedObj.id)}
          onSetMainVehicle={() => handleSetVehicleRole(selectedObj.id, 'primary')}
          onSetSecondaryVehicle={() => handleSetVehicleRole(selectedObj.id, 'secondary')}
          onStartDrawTrack={() =>
            setRunSettings((r) => ({ ...r, drawingTrack: true, loop: true }))
          }
          onClearTrack={handleClearTrack}
          onDelete={() => handleDeleteObj(selectedObj.id)}
        />
      )}

      {/* Editor Bottom Dock */}
      {!hideAllUiForLive && visibility.dock && mode === 'editor' && (
        <EditorDock
          activeTab={activeTab}
          onTabChange={setActiveTab}
          terrain={terrain}
          objects={objects}
          selectedId={selectedId}
          savedMaps={savedMaps}
          storageBytes={storageBytes}
          visual={visual}
          brush={brush}
          onLoadPreset={handleLoadPreset}
          onLoadSavedMap={handleLoadSavedMap}
          onDeleteSavedMap={(id) => {
            setSavedMaps(deleteSavedMap(id));
            setStorageBytes(estimateStorageUsageBytes());
          }}
          onDuplicateSavedMap={(id) => {
            setSavedMaps(duplicateSavedMap(id));
            setStorageBytes(estimateStorageUsageBytes());
          }}
          onSpawnAsset={handleSpawnAsset}
          onSetVehicleRole={handleSetVehicleRole}
          onUploadCustomModel={handleUploadCustomModel}
          onSelectObject={setSelectedId}
          onFocusObject={(id) => viewportRef.current?.focusObject(id)}
          onToggleObjVisible={(id) =>
            setObjects((prev) =>
              prev.map((o) => (o.id === id ? { ...o, visible: !o.visible } : o)),
            )
          }
          onDuplicateObj={handleDuplicateObj}
          onDeleteObj={handleDeleteObj}
          onUpdateVisual={(patch) => setVisual((v) => ({ ...v, ...patch }))}
          onSetTimeOfDay={handleSetTimeOfDay}
          onUpdateBrush={(patch) => setBrush((b) => ({ ...b, ...patch }))}
          onChangeGroundTint={(hex) => setTerrain((t) => ({ ...t, groundTint: hex }))}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onUndoTerrain={handleUndoTerrain}
          onResizeTerrain={handleResizeTerrain}
          canUndoTerrain={undoCount > 0}
          libraryItems={libraryItems}
          libraryBytes={libraryBytes}
          onSpawnLibraryItem={handleSpawnLibraryItem}
          onApplyLibraryMap={handleApplyLibraryMap}
          onExportLibraryZip={handleExportLibraryZip}
          onUpdateLibraryItem={handleUpdateLibraryItem}
          onDeleteLibraryItem={handleDeleteLibraryItem}
          onClearCustomMap={() => {
            setTerrain((t) => ({ ...t, customMapKey: undefined, customMapName: undefined, customMapWaterLevel: undefined }));
            showToast('Map kustom dilepas, kembali ke terrain bawaan.');
          }}
        />
      )}

      {/* Play Mode HUD (hidden cleanly during Mode Tempur and Shorts recording) */}
      {!hideAllUiForLive && !isRecordingVideo && !battleSettings.active && visibility.hud && mode === 'play' && (
        <DriveHUD
          telemetry={telemetry}
          objects={objects}
          terrainSize={terrain.size}
          cameraMode={cameraMode}
          lightMode={lightMode}
          turnSignal={turnSignal}
          isRecordingLayer={isRecordingLayer}
          recordedLayers={recordedLayers}
          recordAspect={recordAspect}
          isRecordingVideo={isRecordingVideo}
          showControls={visibility.controls}
          onCameraMode={setCameraMode}
          onCycleLight={handleCycleLight}
          onTurnSignal={setTurnSignal}
          onHornDown={() => {
            setHornPressed(true);
            audioEngine.setHorn(true);
          }}
          onHornUp={() => {
            setHornPressed(false);
            audioEngine.setHorn(false);
          }}
          onEnterExit={() => viewportRef.current?.enterOrExitVehicle()}
          onToggleHitch={() => viewportRef.current?.toggleTrailerHitch()}
          onToggleHover={() => setHoverActive((h) => !h)}
          onResetDestructibles={() => viewportRef.current?.resetDestructibles()}
          onRepairVehicle={() => viewportRef.current?.repairActiveVehicle()}
          onFireWeapon={() => viewportRef.current?.fireActiveWeapon()}
          onChangeWeapon={(weaponId) => {
            const target = objects.find((o) => o.name === telemetry.activeObjectName) ?? objects.find((o) => o.isMainVehicle);
            if (target) handleChangeWeaponForObject(target.id, weaponId);
          }}
          battleActive={battleSettings.active}
          onToggleBattle={() => {
            if (battleSettings.active) handleStopBattle();
            else handleStartBattle();
          }}
          onToggleRecordLayer={handleToggleRecordLayer}
          onDeleteLayer={(id) =>
            setRecordedLayers((prev) => prev.filter((l) => l.id !== id))
          }
          onSwitchVehicle={(id) => viewportRef.current?.switchActiveVehicle(id)}
          autoTraffic={runSettings.autoTraffic ?? true}
          onToggleAutoTraffic={(enabled) =>
            setRunSettings((r) => ({ ...r, autoTraffic: enabled }))
          }
          crashSlowMo={runSettings.crashSlowMo ?? true}
          onToggleSlowMo={(enabled) =>
            setRunSettings((r) => ({ ...r, crashSlowMo: enabled }))
          }
          stormActive={themeEffect === 'storm'}
          onToggleStorm={() =>
            setThemeEffect((prev) => (prev === 'storm' ? 'none' : 'storm'))
          }
          onTouchInput={(patch) => setTouchInput((t) => ({ ...t, ...patch }))}
        />
      )}

      {/* Floating Panels & Modals */}
      {visualOpen && !liveSettings.active && (
        <VisualStudioPanel
          visual={visual}
          onUpdate={(patch) => setVisual((v) => ({ ...v, ...patch }))}
          onResetCamera={() => viewportRef.current?.resetCamera()}
          onClose={() => setVisualOpen(false)}
        />
      )}
      {audioOpen && (
        <AudioMusicPanel
          settings={audioSettings}
          tracks={musicTracks}
          activeIdx={activeTrackIdx}
          playing={musicPlaying}
          onUpdate={(patch) => setAudioSettings((a) => ({ ...a, ...patch }))}
          onAddTracks={handleAddMusicTracks}
          onRemoveTrack={(idx) => {
            setMusicTracks((prev) => {
              const target = prev[idx];
              if (target) URL.revokeObjectURL(target.url);
              const next = prev.filter((_, i) => i !== idx);
              if (next.length === 0) {
                setActiveTrackIdx(-1);
                setMusicPlaying(false);
              } else if (activeTrackIdx >= next.length) {
                setActiveTrackIdx(0);
              }
              return next;
            });
          }}
          onSelectTrack={(idx) => {
            setActiveTrackIdx(idx);
            setMusicPlaying(true);
          }}
          onTogglePlay={handleToggleMusicPlay}
          onNextTrack={handleNextTrack}
          onPrevTrack={handlePrevTrack}
          onClose={() => setAudioOpen(false)}
        />
      )}
      {liveModalOpen && (
        <LiveStudioModal
          settings={liveSettings}
          onUpdate={(patch) => {
            setLiveSettings((prev) => {
              const next = { ...prev, ...patch };
              if (patch.visualTheme) {
                setVisual((v) => ({ ...v, ...getKidsThemePatch(patch.visualTheme!) }));
              }
              return next;
            });
          }}
          onLoadKidsPreset={handleLoadKidsPreset}
          onStartLiveMode={() => {
            audioEngine.unlock();
            setLiveSettings((s) => ({ ...s, active: true }));
            setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false }));
            setBrush((b) => ({ ...b, tool: 'none' }));
            setLiveModalOpen(false);
          }}
          onCaptureThumbnail1080={handleCaptureThumbnail1080}
          onOpenAudio={() => setAudioOpen(true)}
          onClose={() => setLiveModalOpen(false)}
        />
      )}
      <ProStudioModal
        open={proOpen}
        onClose={() => setProOpen(false)}
        globalLang={globalLang}
        onChangeLang={(lang) => {
          setGlobalLang(lang);
          setSpelling((s) => ({ ...s, voiceLang: lang === 'id' ? 'id' : 'en' }));
          showToast(`Bahasa suara: ${GLOBAL_LANGUAGES[lang].label}`);
        }}
        phonicsMode={phonicsMode}
        onTogglePhonics={() => setPhonicsMode((v) => !v)}
        cartoonEyes={cartoonEyes}
        onToggleCartoonEyes={() => setCartoonEyes((v) => !v)}
        countingDropActive={countingDropActive}
        onToggleCountingDrop={() => setCountingDropActive((v) => !v)}
        onSpawnGarageSet={handleSpawnGarageSet}
        onSpawnPlaygroundSet={handleSpawnPlaygroundSet}
        onOpenThumbnailStudio={() => {
          setProOpen(false);
          handleOpenThumbnailStudio();
        }}
        rescueModeActive={rescueModeActive}
        onToggleRescueMode={() => {
          setRescueModeActive((v) => {
            const next = !v;
            recordKeyframeRef.current?.('rescue', next ? 'on' : 'off');
            if (!next) setRescueSubtitle(null);
            return next;
          });
        }}
        themeEffect={themeEffect}
        onChangeThemeEffect={(effect) => {
          setThemeEffect(effect);
          recordKeyframeRef.current?.('theme', effect);
        }}
        birthdaySettings={birthdaySettings}
        onChangeBirthday={(next) => {
          const turningOn = next.active && !birthdaySettings.active;
          setBirthdaySettings(next);
          if (turningOn) {
            recordKeyframeRef.current?.('birthday', 'on');
            audioEngine.unlock();
            audioEngine.playBirthdaySongChime();
            audioEngine.playGlobalSpeech(buildBirthdayBanner(next, globalLang), globalLang);
            if (next.autoSpell ?? true) {
              const safeWord = (next.childName || 'ARKA').trim().toUpperCase();
              setSpelling((s) => ({
                ...s,
                active: true,
                rawInput: safeWord,
                wordIndex: 0,
                voiceLang: globalLang === 'id' ? 'id' : 'en',
              }));
              setMode('play');
              setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false }));
              recordKeyframeRef.current?.('word', safeWord);
            }
          }
        }}
        onPlayBirthdaySong={() => {
          audioEngine.unlock();
          audioEngine.playBirthdaySongChime();
          audioEngine.playGlobalSpeech(buildBirthdayBanner(birthdaySettings, globalLang), globalLang);
        }}
        onStartBirthdayWithSpell={(next) => {
          const safeWord = (next.childName || 'ARKA').trim().toUpperCase();
          setBirthdaySettings({ ...next, active: true, autoSpell: true });
          recordKeyframeRef.current?.('birthday', 'on');
          recordKeyframeRef.current?.('word', safeWord);
          audioEngine.unlock();
          audioEngine.playBirthdaySongChime();
          audioEngine.playGlobalSpeech(buildBirthdayBanner(next, globalLang), globalLang);
          setSpelling((s) => ({
            ...s,
            active: true,
            rawInput: safeWord,
            wordIndex: 0,
            voiceLang: globalLang === 'id' ? 'id' : 'en',
          }));
          setMode('play');
          setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false }));
          setProOpen(false);
          const ctaLine = GLOBAL_LANGUAGES[globalLang].ctaNameRequest;
          setDriverCtaMsg(ctaLine);
          if (ctaTimerRef.current) window.clearTimeout(ctaTimerRef.current);
          ctaTimerRef.current = window.setTimeout(() => setDriverCtaMsg(null), 5500);
          showToast(`Pesta & Eja Nama "${safeWord}" dimulai!`);
        }}
        batchStatus={batchStatus}
        onStartBatchShorts={handleStartBatchShorts}
        onStopBatchShorts={stopBatchShorts}
        directorRecording={directorRecording}
        directorPlaying={directorPlaying}
        directorKeyframeCount={directorKeyframeCount}
        loadedScript={loadedScript}
        onToggleDirectorRecord={handleToggleDirectorRecord}
        onExportDirectorScript={handleExportDirectorScript}
        onImportDirectorScript={handleImportDirectorScript}
        onPlayDirectorScript={handlePlayDirectorScript}
        chatQueue={chatQueue}
        onAddChatCommands={handleAddChatCommands}
        onPopNextChat={handlePopNextChat}
        onRemoveChatItem={(id) => setChatQueue((prev) => prev.filter((item) => item.id !== id))}
        onClearChatQueue={() => setChatQueue([])}
        brandingSettings={brandingSettings}
        onChangeBranding={setBrandingSettings}
        onApplyThemePack={handleApplyThemePack}
        onExportThemePackZip={handleExportThemePackZip}
        onImportThemePackZip={handleImportThemePackZip}
        runtimePlugins={runtimePlugins}
        onRefreshRuntimePlugins={handleRefreshRuntimePlugins}
        onLoadRuntimePlugin={handleLoadRuntimePlugin}
      />
      {wizardState && (
        <ImportWizardModal
          file={wizardState.file}
          defaultKind={wizardState.defaultKind}
          defaultCategory={wizardState.defaultCategory}
          manifest={wizardState.manifest}
          busy={wizardState.busy}
          errorText={wizardState.errorText}
          onConfirm={handleConfirmImportWizard}
          onClose={() => setWizardState(null)}
        />
      )}
      {infoOpen && <InfoHelpModal onClose={() => setInfoOpen(false)} />}
      {saveMapOpen && (
        <SaveMapModal
          defaultName={mapName}
          onSave={handleSaveMapSlot}
          onClose={() => setSaveMapOpen(false)}
        />
      )}
      {clipsOpen && (
        <VideoClipsModal
          clips={videoClips}
          onDelete={(id) => setVideoClips((prev) => prev.filter((c) => c.id !== id))}
          onOpenThumbnail={(clip) => {
            setClipsOpen(false);
            handleOpenThumbnailStudio(clip);
          }}
          onClose={() => setClipsOpen(false)}
        />
      )}
      <ThumbnailStudioModal
        open={thumbStudioOpen}
        onClose={() => setThumbStudioOpen(false)}
        initialAspect={thumbStudioTarget?.aspect ?? recordAspect}
        initialFrameDataUrl={thumbStudioTarget?.frameDataUrl}
        initialMeta={thumbStudioTarget?.meta}
        globalLang={globalLang}
        wordsRaw={spelling.rawInput}
        presetName={mapName}
        channelName={brandingSettings.channelName}
        hasBirthday={birthdaySettings.active}
        birthdayName={birthdaySettings.childName}
        hasPlayground={objects.some((o) => isPlaygroundAsset(o.assetId))}
        onCaptureNewFrame={() => viewportRef.current?.captureThumbnail()}
        onToast={showToast}
      />

      {/* Track Drawing Banner */}
      {runSettings.drawingTrack && mode === 'editor' && !liveSettings.active && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-bold shadow-xl flex items-center gap-3 pointer-events-auto">
          <span>Mode Gambar Lintasan: Klik tanah untuk menambah titik</span>
          <button
            type="button"
            onClick={() => setRunSettings((r) => ({ ...r, drawingTrack: false }))}
            className="px-2 py-0.5 rounded bg-slate-950 text-white text-[10px] cursor-pointer"
          >
            Selesai
          </button>
        </div>
      )}

      {/* Toast Notification (hidden in OBS Live Clean Feed, Mode Tempur, and Shorts recording) */}
      {toastMsg && !liveSettings.active && !battleSettings.active && !isRecordingVideo && (
        <div
          role="status"
          className={`fixed left-1/2 -translate-x-1/2 z-40 text-center px-4 py-2 rounded-lg bg-[#101722]/96 border border-amber-500/50 text-xs font-medium text-slate-100 shadow-2xl pointer-events-none ${
            mode === 'editor' ? 'bottom-[198px]' : recordAspect === '9:16' ? 'bottom-11' : 'bottom-6'
          } ${
            recordAspect === '9:16'
              ? 'max-w-[min(calc(100vh*9/16-28px),90vw)]'
              : 'max-w-[90vw]'
          }`}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
