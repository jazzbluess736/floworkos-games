import {
  Camera,
  Circle,
  Compass,
  Crosshair,
  Droplets,
  Link2,
  Megaphone,
  RotateCcw,
  Square,
  Trash2,
  Sun,
  LogOut,
  PlaneLanding,
  Wrench,
} from 'lucide-react';
import type {
  CameraMode,
  HudTelemetry,
  LightMode,
  RecordedLayer,
  SceneObject,
  TurnSignal,
} from '../sim/types.ts';
import { getAllWeaponChoices, getWeaponForAsset, getWeaponForObject } from '../sim/weapons.ts';

interface DriveHUDProps {
  telemetry: HudTelemetry;
  objects: SceneObject[];
  terrainSize: number;
  cameraMode: CameraMode;
  lightMode: LightMode;
  turnSignal: TurnSignal;
  isRecordingLayer: boolean;
  recordedLayers: RecordedLayer[];
  recordAspect: '16:9' | '9:16';
  isRecordingVideo: boolean;
  showControls: boolean;
  onCameraMode: (m: CameraMode) => void;
  onCycleLight: () => void;
  onTurnSignal: (s: TurnSignal) => void;
  onHornDown: () => void;
  onHornUp: () => void;
  onEnterExit: () => void;
  onToggleHitch: () => void;
  onToggleHover: () => void;
  onResetDestructibles: () => void;
  onRepairVehicle: () => void;
  onToggleRecordLayer: () => void;
  onDeleteLayer: (id: string) => void;
  onSwitchVehicle?: (id: string) => void;
  autoTraffic?: boolean;
  onToggleAutoTraffic?: (enabled: boolean) => void;
  crashSlowMo?: boolean;
  onToggleSlowMo?: (enabled: boolean) => void;
  stormActive?: boolean;
  onToggleStorm?: () => void;
  onFireWeapon?: () => void;
  onChangeWeapon?: (weaponId: string) => void;
  battleActive?: boolean;
  onToggleBattle?: () => void;
  onTouchInput: (patch: Partial<{ throttle: number; steer: number; brake: boolean; ascend: number }>) => void;
}

const LIGHT_LABEL: Record<LightMode, string> = {
  off: 'Mati',
  parking: 'Senja',
  low: 'Utama',
  high: 'Jauh',
};

const CAM_MODES: { id: CameraMode; label: string }[] = [
  { id: 'follow', label: 'Ikuti' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'cockpit', label: 'Kabin' },
  { id: 'cinematic', label: 'Sinem' },
  { id: 'top', label: 'Atas' },
];

export function DriveHUD({
  telemetry,
  objects,
  terrainSize,
  cameraMode,
  lightMode,
  turnSignal,
  isRecordingLayer,
  recordedLayers,
  recordAspect,
  isRecordingVideo,
  showControls,
  onCameraMode,
  onCycleLight,
  onTurnSignal,
  onHornDown,
  onHornUp,
  onEnterExit,
  onToggleHitch,
  onToggleHover,
  onResetDestructibles,
  onRepairVehicle,
  onToggleRecordLayer,
  onDeleteLayer,
  onSwitchVehicle,
  autoTraffic = true,
  onToggleAutoTraffic,
  crashSlowMo = true,
  onToggleSlowMo,
  stormActive = false,
  onToggleStorm,
  onFireWeapon,
  onChangeWeapon,
  battleActive = false,
  onToggleBattle,
  onTouchInput,
}: DriveHUDProps) {
  const primaryVeh = objects.find((o) => o.isMainVehicle);
  const secondaryVeh = objects.find((o) => o.isSecondaryVehicle);
  const half = terrainSize / 2;
  const toRadar = (v: number) => `${Math.max(4, Math.min(96, ((v + half) / terrainSize) * 100))}%`;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none" aria-label="HUD Simulasi">
      {/* Sleek panoramic Cabin Windshield Frame (open center view, zero solid mesh blocking) */}
      {cameraMode === 'cockpit' && !telemetry.isCharacter && (
        <div className="fixed inset-0 pointer-events-none" aria-label="Bingkai Kabin">
          {/* Subtle top tinted windshield visor */}
          <div className="absolute top-0 inset-x-0 h-10 bg-gradient-to-b from-slate-950/55 via-slate-950/15 to-transparent" />
          {/* Slender left & right A-pillars tucked at extreme viewport edges */}
          <div className="absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-slate-950/75 to-transparent" />
          <div className="absolute inset-y-0 right-0 w-3.5 bg-gradient-to-l from-slate-950/75 to-transparent" />
          {/* Low curved dashboard lip */}
          <div className="absolute bottom-0 inset-x-0 h-14 bg-gradient-to-t from-slate-950/80 via-slate-900/25 to-transparent" />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[56vw] max-w-[640px] h-5 rounded-t-full border-t-2 border-slate-700/60 bg-slate-950/55" />
        </div>
      )}

      {/* Top-Left Mini-Map Radar */}
      <div className="fixed top-[72px] left-3 w-32 h-32 rounded-lg bg-[#0d131c]/88 border border-slate-500/30 shadow-xl overflow-hidden pointer-events-auto">
        <div className="absolute inset-0">
          {objects.map((o) => {
            const isPlayer = o.name === telemetry.activeObjectName;
            if (isPlayer) return null;
            return (
              <span
                key={o.id}
                className={`absolute w-1.5 h-1.5 rounded-full -translate-x-1/2 -translate-y-1/2 ${
                  o.interaction === 'vehicle' || o.interaction === 'aircraft'
                    ? 'bg-sky-400'
                    : o.interaction === 'dynamic'
                      ? 'bg-pink-400'
                      : 'bg-slate-400/60'
                }`}
                style={{ left: toRadar(o.position.x), top: toRadar(o.position.z) }}
              />
            );
          })}
          {/* Player dot */}
          <span
            className="absolute w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950 -translate-x-1/2 -translate-y-1/2"
            style={{
              left: toRadar(telemetry.playerPos.x),
              top: toRadar(telemetry.playerPos.z),
            }}
          />
        </div>
        <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[9px] font-mono-num text-slate-300">
          <span className="flex items-center gap-0.5">
            <Compass className="w-2.5 h-2.5 text-amber-400" />
            {telemetry.headingDeg}°
          </span>
          <span>{telemetry.fps} FPS</span>
        </div>
      </div>

      {/* Multi-Layer Record & Replay Box */}
      <div className="fixed top-[210px] left-3 w-44 rounded-lg bg-[#0d131c]/88 border border-slate-500/30 p-2 space-y-1.5 pointer-events-auto">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
            Multi-Layer ({recordedLayers.length})
          </span>
          <button
            type="button"
            onClick={onToggleRecordLayer}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
              isRecordingLayer
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
            }`}
          >
            {isRecordingLayer ? (
              <>
                <Square className="w-2.5 h-2.5 fill-current" /> Stop
              </>
            ) : (
              <>
                <Circle className="w-2.5 h-2.5 fill-rose-500 text-rose-500" /> Rekam
              </>
            )}
          </button>
        </div>
        {recordedLayers.length > 0 && (
          <div className="space-y-1 max-h-20 overflow-y-auto studio-scroll">
            {recordedLayers.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between px-1.5 py-0.5 rounded bg-slate-800/80 text-[10px] text-slate-200"
              >
                <span className="truncate">{l.name}</span>
                <button
                  type="button"
                  onClick={() => onDeleteLayer(l.id)}
                  className="text-slate-400 hover:text-red-300 cursor-pointer"
                  aria-label="Hapus layer"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Contextual Action Banner */}
      {(telemetry.canEnterVehicle || telemetry.canHitchTrailer || telemetry.isHitched) && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 flex items-center gap-2 pointer-events-auto">
          {telemetry.canEnterVehicle && (
            <button
              type="button"
              onClick={onEnterExit}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold shadow-lg cursor-pointer"
            >
              [F] Masuk {telemetry.canEnterVehicle}
            </button>
          )}
          {(telemetry.canHitchTrailer || telemetry.isHitched) && (
            <button
              type="button"
              onClick={onToggleHitch}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold shadow-lg cursor-pointer"
            >
              [C] {telemetry.isHitched ? 'Lepas Trailer' : 'Sambung Trailer'}
            </button>
          )}
        </div>
      )}

      {/* Bottom-Left Camera & Controls Cluster */}
      {showControls && (
        <div className="fixed bottom-3 left-3 flex flex-col gap-1.5 pointer-events-auto max-w-[calc(100vw-260px)]">
          {(onSwitchVehicle || onToggleAutoTraffic) && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0d131c]/90 border border-slate-500/30 shadow-lg w-fit flex-wrap">
              {onSwitchVehicle && primaryVeh && (
                <button
                  type="button"
                  onClick={() => onSwitchVehicle(primaryVeh.id)}
                  className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    telemetry.activeObjectName === primaryVeh.name
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-emerald-300 hover:bg-emerald-500/20'
                  }`}
                >
                  ★ {primaryVeh.name}
                </button>
              )}
              {onSwitchVehicle && secondaryVeh && (
                <button
                  type="button"
                  onClick={() => onSwitchVehicle(secondaryVeh.id)}
                  className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    telemetry.activeObjectName === secondaryVeh.name
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-sky-300 hover:bg-sky-500/20'
                  }`}
                >
                  ◆ {secondaryVeh.name}
                </button>
              )}
              {onToggleAutoTraffic && (
                <button
                  type="button"
                  onClick={() => onToggleAutoTraffic(!autoTraffic)}
                  title="Atur kendaraan lain jalan atau berhenti"
                  aria-label={autoTraffic ? 'Mobil Lain Jalan' : 'Mobil Lain Berhenti'}
                  className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                    autoTraffic
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40 hover:bg-amber-500/35'
                      : 'bg-rose-500/25 text-rose-200 border border-rose-400/40 hover:bg-rose-500/35'
                  }`}
                >
                  {autoTraffic ? 'Mobil Lain: Jalan' : 'Mobil Lain: Berhenti'}
                </button>
              )}
              {onToggleSlowMo && (
                <button
                  type="button"
                  onClick={() => onToggleSlowMo(!crashSlowMo)}
                  title="Slow-motion saat tabrakan besar"
                  className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                    crashSlowMo
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40 hover:bg-sky-500/35'
                      : 'text-slate-400 hover:bg-slate-700/60'
                  }`}
                >
                  Slow-Mo: {crashSlowMo ? 'ON' : 'OFF'}
                </button>
              )}
              {onToggleStorm && (
                <button
                  type="button"
                  onClick={onToggleStorm}
                  title="Cuaca badai petir & hujan lebat"
                  className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                    stormActive
                      ? 'bg-indigo-500/40 text-indigo-100 border border-indigo-300/50'
                      : 'text-slate-300 hover:bg-slate-700/60'
                  }`}
                >
                  Badai: {stormActive ? 'ON' : 'OFF'}
                </button>
              )}
            </div>
          )}
          {/* Camera Mode */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0d131c]/90 border border-slate-500/30 shadow-lg">
            <Camera className="w-3.5 h-3.5 text-sky-400 mx-1" />
            {CAM_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onCameraMode(m.id)}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  cameraMode === m.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-700/60'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Lights, Signals, Horn, Exit, Reset */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0d131c]/90 border border-slate-500/30 shadow-lg flex-wrap">
            <button
              type="button"
              onClick={onCycleLight}
              title="Lampu (K)"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                lightMode !== 'off' ? 'bg-amber-500/25 text-amber-300' : 'text-slate-300 hover:bg-slate-700/60'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{LIGHT_LABEL[lightMode]}</span>
            </button>
            <button
              type="button"
              onClick={() => onTurnSignal(turnSignal === 'left' ? 'none' : 'left')}
              className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                turnSignal === 'left' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-700/60'
              }`}
            >
              ◀ Sein
            </button>
            <button
              type="button"
              onClick={() => onTurnSignal(turnSignal === 'right' ? 'none' : 'right')}
              className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                turnSignal === 'right' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-700/60'
              }`}
            >
              Sein ▶
            </button>
            <button
              type="button"
              onPointerDown={onHornDown}
              onPointerUp={onHornUp}
              onPointerLeave={onHornUp}
              title="Klakson (B)"
              className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-slate-200 hover:bg-slate-700/60 cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5 text-amber-400" />
              <span>B</span>
            </button>
            {telemetry.isAircraft ? (
              <>
                <button
                  type="button"
                  onPointerDown={() => onTouchInput({ ascend: 1 })}
                  onPointerUp={() => onTouchInput({ ascend: 0 })}
                  onPointerLeave={() => onTouchInput({ ascend: 0 })}
                  onPointerCancel={() => onTouchInput({ ascend: 0 })}
                  title="Tahan untuk Naik (Space)"
                  className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-sky-500/25 text-sky-200 border border-sky-400/40 hover:bg-sky-500/35 active:bg-sky-500 active:text-slate-950 cursor-pointer"
                >
                  <span>▲ Naik</span>
                </button>
                <button
                  type="button"
                  onPointerDown={() => onTouchInput({ ascend: -1 })}
                  onPointerUp={() => onTouchInput({ ascend: 0 })}
                  onPointerLeave={() => onTouchInput({ ascend: 0 })}
                  onPointerCancel={() => onTouchInput({ ascend: 0 })}
                  title="Tahan untuk Turun (Shift / Ctrl / C / Q)"
                  className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-amber-500/25 text-amber-200 border border-amber-400/40 hover:bg-amber-500/35 active:bg-amber-500 active:text-slate-950 cursor-pointer"
                >
                  <span>▼ Turun</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleHover}
                  title="Mode Melayang (V)"
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    telemetry.hoverActive ? 'bg-sky-500 text-slate-950' : 'text-slate-200 hover:bg-slate-700/60'
                  }`}
                >
                  <PlaneLanding className="w-3.5 h-3.5" />
                  <span>Hover</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onToggleHitch}
                title="Sambung/Lepas Trailer (C)"
                className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-slate-200 hover:bg-slate-700/60 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>C</span>
              </button>
            )}
            <button
              type="button"
              onClick={onEnterExit}
              title="Masuk/Keluar Kendaraan (F)"
              className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-slate-200 hover:bg-slate-700/60 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-sky-400" />
              <span>F</span>
            </button>
            {onFireWeapon && (() => {
              const matchedObj =
                objects.find(
                  (o) =>
                    o.name === telemetry.activeObjectName &&
                    o.assetId === telemetry.activeAssetId,
                ) ?? primaryVeh;
              const liveWeapon = matchedObj ? getWeaponForObject(matchedObj) : null;
              const displayWeaponName = liveWeapon?.weaponName ?? telemetry.activeWeaponName;
              const displayWeaponColor = liveWeapon?.color ?? telemetry.activeWeaponColor ?? '#f59e0b';
              const displayAssetId = matchedObj?.assetId ?? telemetry.activeAssetId;
              if (!displayWeaponName) return null;
              return (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onFireWeapon}
                    title={`Tembak ${displayWeaponName} (${telemetry.activeWeaponKey ?? 'E'})`}
                    className="relative overflow-hidden flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-bold text-slate-950 cursor-pointer border border-white/25 transition-transform active:scale-95"
                    style={{
                      backgroundColor: displayWeaponColor,
                      opacity: (telemetry.activeWeaponReadyPct ?? 100) >= 99 ? 1 : 0.65,
                    }}
                  >
                    <span
                      className="absolute inset-y-0 left-0 bg-black/25 pointer-events-none transition-all duration-75"
                      style={{ width: `${Math.max(0, 100 - (telemetry.activeWeaponReadyPct ?? 100))}%` }}
                    />
                    <Crosshair className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">[{telemetry.activeWeaponKey ?? 'E'}] {displayWeaponName}</span>
                  </button>
                  {onChangeWeapon && displayAssetId && (
                    <select
                      value={matchedObj?.weaponOverride || 'default'}
                      onChange={(e) => onChangeWeapon(e.target.value)}
                      aria-label="Ganti Senjata"
                      title="Pilih jenis senjata untuk karakter ini"
                      className="px-1.5 py-1 rounded bg-slate-900 border border-amber-400/40 text-[10px] font-semibold text-amber-100 cursor-pointer focus:outline-none focus:border-amber-400"
                    >
                      <option value="default">
                        Bawaan ({getWeaponForAsset(displayAssetId).weaponName})
                      </option>
                      {getAllWeaponChoices().map((w) => (
                        <option key={w.weaponId} value={w.weaponId}>
                          {w.weaponName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              );
            })()}
            {onToggleBattle && telemetry.activeAssetId === 'roblox_avatar' && (
              <button
                type="button"
                onClick={onToggleBattle}
                title="Mode Tempur Roblox (perang & saling tembak)"
                className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer border transition-colors ${
                  battleActive
                    ? 'bg-red-500 text-white border-red-300'
                    : 'bg-rose-500/20 text-rose-200 border-rose-400/40 hover:bg-rose-500/35'
                }`}
              >
                {battleActive ? 'Stop Tempur' : 'Mode Tempur'}
              </button>
            )}
            {telemetry.brokenCount > 0 && (
              <button
                type="button"
                onClick={onResetDestructibles}
                title="Kembalikan Objek Hancur"
                className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-rose-300 hover:bg-slate-700/60 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{telemetry.brokenCount}/{telemetry.destructibleTotal}</span>
              </button>
            )}
            {telemetry.damagePct > 0 && (
              <button
                type="button"
                onClick={onRepairVehicle}
                title="Perbaiki Mobil Penyok (R)"
                className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-rose-500/20 text-rose-200 hover:bg-rose-500/35 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>{telemetry.damagePct}% · R</span>
              </button>
            )}
            {(telemetry.dirtPct ?? 0) > 0 && (
              <div
                title="Tingkat lumpur — lewati Mesin Cuci Mobil untuk membersihkan"
                className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-amber-900/55 text-amber-200 border border-amber-500/35"
              >
                <Droplets className="w-3.5 h-3.5 text-amber-300" />
                <span>Kotor {telemetry.dirtPct}%</span>
              </div>
            )}
          </div>

          <div className="text-[11px] font-medium text-slate-200 px-2.5 py-1 rounded-md bg-[#0d131c]/88 border border-slate-500/25 shadow-md whitespace-nowrap">
            {telemetry.isAircraft
              ? 'WASD Terbang · E Senjata · Space Naik · Shift/Ctrl/C/Q Turun · V Hover · F Keluar'
              : 'WASD Kemudi · E Senjata · Space Rem · B Klakson · K Lampu · R Perbaiki · C Trailer · F Keluar'}
          </div>
        </div>
      )}

      {/* Bottom-Right Speedometer / Altitude Gauge */}
      <div className="fixed bottom-3 right-3 rounded-lg bg-[#0d131c]/92 border border-slate-500/30 shadow-2xl px-4 py-2.5 flex items-end gap-4 pointer-events-auto">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400 truncate max-w-[140px]">
            {telemetry.activeObjectName}
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-4xl font-bold font-mono-num text-amber-400 leading-none">
              {telemetry.speedKmh}
            </span>
            <span className="text-xs font-mono-num text-slate-300">km/j</span>
          </div>
        </div>
        <div className="flex flex-col items-end justify-between border-l border-slate-600/40 pl-3 gap-1">
          {telemetry.isAircraft ? (
            <>
              <span className="text-[9px] uppercase tracking-wider text-sky-400">ALT</span>
              <span className="text-lg font-bold font-mono-num text-sky-300 leading-none">
                {telemetry.altitudeM}m
              </span>
            </>
          ) : (
            <>
              <span className="text-[9px] uppercase tracking-wider text-slate-400">GEAR</span>
              <span className="text-xl font-bold font-mono-num text-emerald-400 leading-none">
                {telemetry.gear}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Mobile Touch Controls (coarse pointer only) */}
      <div className="hidden [@media(pointer:coarse)]:flex fixed bottom-24 left-3 right-3 justify-between pointer-events-none">
        <div className="flex gap-2 pointer-events-auto">
          <button
            type="button"
            onPointerDown={() => onTouchInput({ steer: 1 })}
            onPointerUp={() => onTouchInput({ steer: 0 })}
            onPointerCancel={() => onTouchInput({ steer: 0 })}
            className="w-12 h-12 rounded-lg bg-[#0d131c]/80 border border-slate-500/40 text-lg font-bold text-white"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchInput({ steer: -1 })}
            onPointerUp={() => onTouchInput({ steer: 0 })}
            onPointerCancel={() => onTouchInput({ steer: 0 })}
            className="w-12 h-12 rounded-lg bg-[#0d131c]/80 border border-slate-500/40 text-lg font-bold text-white"
          >
            ▶
          </button>
        </div>
        <div className="flex gap-2 pointer-events-auto">
          <button
            type="button"
            onPointerDown={() => onTouchInput({ throttle: -1 })}
            onPointerUp={() => onTouchInput({ throttle: 0 })}
            onPointerCancel={() => onTouchInput({ throttle: 0 })}
            className="w-12 h-12 rounded-lg bg-rose-600/80 border border-rose-300/40 text-xs font-bold text-white"
          >
            R
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchInput({ throttle: 1 })}
            onPointerUp={() => onTouchInput({ throttle: 0 })}
            onPointerCancel={() => onTouchInput({ throttle: 0 })}
            className="w-14 h-12 rounded-lg bg-emerald-600/85 border border-emerald-300/40 text-xs font-bold text-white"
          >
            GAS
          </button>
        </div>
      </div>
    </div>
  );
}
