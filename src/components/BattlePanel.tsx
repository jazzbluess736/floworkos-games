import { Clapperboard, Crosshair, Map, Maximize2, Play, Plus, Shuffle, Square, Swords, User, MapPin, Zap } from 'lucide-react';
import {
  BATTLE_ZONES,
  type BattleCameraPreset,
  type BattleHudState,
  type BattleMode,
  type BattleSettings,
  type BattleZoneId,
} from '../sim/battle.ts';

interface BattleControlsProps {
  isMainRoblox: boolean;
  battle: BattleSettings;
  rivalCountInScene: number;
  monsterCountInScene?: number;
  gankCountInScene?: number;
  onUpdate: (patch: Partial<BattleSettings>) => void;
  onStartBattle: () => void;
  onStopBattle: () => void;
  onUseRobloxHero: () => void;
  onSpawnRival: () => void;
  onSpawnMonster?: () => void;
  onSpawnGank?: () => void;
  onShuffleZone?: (zoneOverride?: BattleZoneId) => void;
  onOneClickShort?: () => void;
}

const BATTLE_MODES: Array<{ id: BattleMode; label: string; title: string }> = [
  { id: 'ffa', label: 'FFA', title: 'Free-for-All: semua saling serang' },
  { id: 'team', label: 'Team', title: 'Team War: Hero + sekutu vs Monster & Gank' },
  { id: 'boss', label: 'Boss', title: '1 vs Boss: duel melawan Boss Monster Raksasa' },
];

const CAMERA_PRESETS: Array<{ id: BattleCameraPreset; label: string; title: string }> = [
  { id: 'wide', label: 'Luas', title: 'Kamera panorama luas di zona pertempuran' },
  { id: 'top', label: 'Peta', title: 'Kamera dari atas melihat seluruh map' },
  { id: 'follow', label: 'Ikuti', title: 'Kamera mengikuti hero dari dekat' },
  { id: 'sniper', label: 'Sniper', title: 'Mode bidik Sniper jarak jauh' },
];

/**
 * Compact Mode Tempur (Multi-Zone Roblox, Monster Raksasa & Gank Motor Battle Mode)
 * placed inside RunPanel right alongside Senjata Utama and Jalur.
 */
export function BattleControls({
  isMainRoblox,
  battle,
  rivalCountInScene,
  monsterCountInScene = 0,
  gankCountInScene = 0,
  onUpdate,
  onStartBattle,
  onStopBattle,
  onUseRobloxHero,
  onSpawnRival,
  onSpawnMonster,
  onSpawnGank,
  onShuffleZone,
  onOneClickShort,
}: BattleControlsProps) {
  const activeCam: BattleCameraPreset = battle.cameraPreset ?? 'wide';
  const activeMode: BattleMode = battle.battleMode ?? 'ffa';

  return (
    <div className="pt-2 mt-2 border-t border-slate-600/35 space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-300">
          <Swords className="w-3 h-3" /> Mode Tempur
          <span className="ml-1 px-1 py-0.2 rounded bg-amber-500/20 border border-amber-400/45 text-[8px] font-black text-amber-200">
            30×
          </span>
        </span>
        {isMainRoblox && (
          <span className="text-[9px] font-mono-num font-bold text-slate-300">
            {rivalCountInScene}R · {monsterCountInScene}M · {gankCountInScene}G
          </span>
        )}
      </div>

      {!isMainRoblox ? (
        <div className="rounded-md bg-slate-900/75 border border-slate-700/60 p-2 space-y-1.5">
          <p className="text-[10px] leading-snug text-slate-400">
            Pilih <span className="text-rose-200 font-semibold">Karakter Roblox</span> sebagai Utama untuk perang di pojok/samping/tengah map melawan Rival, <span className="text-orange-300 font-semibold">Monster</span> &amp; <span className="text-amber-300 font-semibold">Gank Motor</span>.
          </p>
          <button
            type="button"
            onClick={onUseRobloxHero}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-[10px] font-bold text-rose-100 cursor-pointer transition-colors"
          >
            <User className="w-3 h-3" />
            <span>Pakai Roblox Utama</span>
          </button>
        </div>
      ) : (
        <div className="space-y-1.5">
          {/* Zona Arena Selector (anti-duplicate YouTube locations: pojok, samping, tengah, acak) */}
          <div className="flex items-center gap-1">
            <div className="relative flex-1 min-w-0">
              <MapPin className="w-2.5 h-2.5 text-emerald-300 absolute left-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Zona Arena Tempur"
                value={battle.arenaZone ?? 'random'}
                onChange={(e) => {
                  const nextZone = e.target.value as BattleZoneId;
                  onUpdate({ arenaZone: nextZone });
                  if (battle.active && onShuffleZone) onShuffleZone(nextZone);
                }}
                className="w-full pl-5 pr-1.5 py-1 rounded bg-slate-900/90 border border-emerald-500/40 text-[9.5px] font-bold text-emerald-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
              >
                <option value="random">Acak Zona (Anti-Duplikat YT)</option>
                {BATTLE_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>
            {onShuffleZone && (
              <button
                type="button"
                title="Pindah ke pojok / samping / tengah map lain"
                onClick={() => onShuffleZone('random')}
                className="shrink-0 flex items-center gap-1 px-1.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[9px] font-bold text-emerald-100 cursor-pointer"
              >
                <Shuffle className="w-2.5 h-2.5" />
                <span>Acak</span>
              </button>
            )}
          </div>

          {/* 1-Klik Rekam Short Preset Button */}
          {onOneClickShort && (
            <button
              type="button"
              onClick={onOneClickShort}
              title="Acak zona, cuaca, waktu & senjata + 9:16 bersih + Auto-Kamera + Wave + Kill-Cam"
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 text-[10px] font-black uppercase tracking-wide cursor-pointer shadow-sm transition-all"
            >
              <Zap className="w-3 h-3 fill-current" />
              <span>1-Klik Short</span>
            </button>
          )}

          {/* Mode Duel selector: FFA / Team War / 1 vs Boss */}
          <div className="grid grid-cols-3 gap-1">
            {BATTLE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                title={m.title}
                onClick={() => onUpdate({ battleMode: m.id })}
                className={`py-1 rounded text-[9px] font-bold cursor-pointer transition-colors border ${
                  activeMode === m.id
                    ? 'bg-amber-500/30 border-amber-400/75 text-amber-100'
                    : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Shorts v2 cinematic & arena feature toggles */}
          <div className="grid grid-cols-4 gap-1">
            <label
              className="flex items-center justify-center gap-0.5 py-1 px-0.5 rounded bg-slate-900/80 border border-violet-500/35 text-[8.5px] font-bold text-violet-200 cursor-pointer"
              title="Auto-Director acak: Fokus 5–12 detik / Auto Discover 2–4 detik"
            >
              <input
                type="checkbox"
                checked={Boolean(battle.autoDirector)}
                onChange={(e) => onUpdate({ autoDirector: e.target.checked })}
                className="accent-violet-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>Cam</span>
            </label>
            <label
              className="flex items-center justify-center gap-0.5 py-1 px-0.5 rounded bg-slate-900/80 border border-cyan-500/35 text-[8.5px] font-bold text-cyan-200 cursor-pointer"
              title="Gelombang Musuh (Wave 1 -> 2 -> Boss)"
            >
              <input
                type="checkbox"
                checked={Boolean(battle.waveMode)}
                onChange={(e) => onUpdate({ waveMode: e.target.checked, waveNumber: 1 })}
                className="accent-cyan-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>Wave</span>
            </label>
            <label
              className="flex items-center justify-center gap-0.5 py-1 px-0.5 rounded bg-slate-900/80 border border-rose-500/35 text-[8.5px] font-bold text-rose-200 cursor-pointer"
              title="Slow-Mo Kill-Cam saat KO dramatis"
            >
              <input
                type="checkbox"
                checked={battle.killCamSlowMo !== false}
                onChange={(e) => onUpdate({ killCamSlowMo: e.target.checked })}
                className="accent-rose-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>Slow</span>
            </label>
            <label
              className="flex items-center justify-center gap-0.5 py-1 px-0.5 rounded bg-slate-900/80 border border-orange-500/35 text-[8.5px] font-bold text-orange-200 cursor-pointer"
              title="Barikade cover & tong merah peledak berantai"
            >
              <input
                type="checkbox"
                checked={battle.spawnCoverProps !== false}
                onChange={(e) => onUpdate({ spawnCoverProps: e.target.checked })}
                className="accent-orange-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>Tong</span>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-1">
            <label className="flex items-center justify-center gap-1 py-1 px-1 rounded bg-slate-900/80 border border-slate-700/60 text-[9px] font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={battle.targetRoblox}
                onChange={(e) => onUpdate({ targetRoblox: e.target.checked })}
                className="accent-rose-500 w-3 h-3 cursor-pointer"
              />
              <span>Roblox</span>
            </label>
            <label className="flex items-center justify-center gap-1 py-1 px-1 rounded bg-slate-900/80 border border-slate-700/60 text-[9px] font-bold text-orange-200 cursor-pointer">
              <input
                type="checkbox"
                checked={battle.targetMonsters}
                onChange={(e) => onUpdate({ targetMonsters: e.target.checked })}
                className="accent-orange-500 w-3 h-3 cursor-pointer"
              />
              <span>Monster</span>
            </label>
            <label className="flex items-center justify-center gap-1 py-1 px-1 rounded bg-slate-900/80 border border-slate-700/60 text-[9px] font-bold text-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={battle.targetGanks}
                onChange={(e) => onUpdate({ targetGanks: e.target.checked })}
                className="accent-amber-400 w-3 h-3 cursor-pointer"
              />
              <span>Gank</span>
            </label>
            <label className="flex items-center justify-center gap-1 py-1 px-1 rounded bg-slate-900/80 border border-slate-700/60 text-[9px] font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={battle.targetCars}
                onChange={(e) => onUpdate({ targetCars: e.target.checked })}
                className="accent-amber-500 w-3 h-3 cursor-pointer"
              />
              <span>Mobil</span>
            </label>
            <label className="flex items-center justify-center gap-1 py-1 px-1 rounded bg-slate-900/80 border border-slate-700/60 text-[9px] font-bold text-sky-200 cursor-pointer">
              <input
                type="checkbox"
                checked={battle.mutualFire}
                onChange={(e) => onUpdate({ mutualFire: e.target.checked })}
                className="accent-sky-500 w-3 h-3 cursor-pointer"
              />
              <span>Balas</span>
            </label>
            <label
              className="flex items-center justify-center gap-1 py-1 px-1 rounded bg-slate-900/80 border border-emerald-500/40 text-[9px] font-bold text-emerald-200 cursor-pointer"
              title="Sebarkan pasukan di seluruh luas map"
            >
              <input
                type="checkbox"
                checked={battle.wideSpread}
                onChange={(e) => onUpdate({ wideSpread: e.target.checked })}
                className="accent-emerald-500 w-3 h-3 cursor-pointer"
              />
              <span>Sebar</span>
            </label>
          </div>

          {/* Mode Sniper toggle + Camera Preset Strip */}
          <div className="space-y-1">
            <label
              className={`flex items-center justify-between py-1 px-2 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                battle.sniperMode
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                  : 'bg-slate-900/80 border-slate-700/60 text-slate-200 hover:border-sky-500/40'
              }`}
              title="Aktifkan senjata Sniper Taktis jarak jauh & bidikan reticle"
            >
              <span className="flex items-center gap-1.5">
                <Crosshair className="w-3 h-3 text-sky-300" />
                <span>Mode Sniper</span>
              </span>
              <input
                type="checkbox"
                checked={Boolean(battle.sniperMode)}
                onChange={(e) =>
                  onUpdate({
                    sniperMode: e.target.checked,
                    cameraPreset: e.target.checked ? 'sniper' : activeCam === 'sniper' ? 'wide' : activeCam,
                  })
                }
                className="accent-sky-400 w-3.5 h-3.5 cursor-pointer"
              />
            </label>
            <div className="grid grid-cols-4 gap-1">
              {CAMERA_PRESETS.map((p) => {
                const selected = activeCam === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    title={p.title}
                    onClick={() =>
                      onUpdate({
                        cameraPreset: p.id,
                        ...(p.id === 'sniper' ? { sniperMode: true } : {}),
                      })
                    }
                    className={`py-1 rounded text-[9px] font-bold cursor-pointer transition-colors border ${
                      selected
                        ? 'bg-sky-500/30 border-sky-400/70 text-sky-100'
                        : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={onSpawnRival}
              title="Tambah 1 Rival Roblox di sekitar zona"
              className="flex items-center justify-center gap-0.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-rose-500/35 text-[9px] font-bold text-rose-200 cursor-pointer"
            >
              <Plus className="w-2.5 h-2.5" />
              <span>Rival</span>
            </button>
            {onSpawnMonster && (
              <button
                type="button"
                onClick={onSpawnMonster}
                title="Tambah 1 Monster Raksasa di sekitar zona"
                className="flex items-center justify-center gap-0.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-orange-500/35 text-[9px] font-bold text-orange-200 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5" />
                <span>Monster</span>
              </button>
            )}
            {onSpawnGank && (
              <button
                type="button"
                onClick={onSpawnGank}
                title="Tambah 1 Motor Gank di sekitar zona"
                className="flex items-center justify-center gap-0.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-amber-500/35 text-[9px] font-bold text-amber-200 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5" />
                <span>Gank</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={battle.active ? onStopBattle : onStartBattle}
            className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
              battle.active
                ? 'bg-red-500 hover:bg-red-400 text-white'
                : 'bg-rose-500 hover:bg-rose-400 text-white'
            }`}
          >
            {battle.active ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{battle.active ? 'Stop Tempur' : 'Mulai Tempur'}</span>
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Icon-only, zero-text floating cluster placed discreetly at top-right during live Mode Tempur.
 * Hidden automatically when recording Shorts or in clean OBS Live Mode so footage has ZERO text overlay.
 */
export function BattleMiniControls({
  state,
  onStop,
  onUpdateBattle,
  onShuffleZone,
}: {
  state: BattleHudState;
  onStop: () => void;
  onUpdateBattle: (patch: Partial<BattleSettings>) => void;
  onShuffleZone: () => void;
}) {
  if (!state.active) return null;
  const camPreset: BattleCameraPreset = state.cameraPreset ?? 'wide';

  return (
    <div
      className="fixed top-16 right-3 z-40 pointer-events-auto flex items-center gap-1 p-1 rounded-xl bg-[#0d131c]/75 border border-slate-500/35 backdrop-blur-sm shadow-xl"
      aria-label="Battle Controls"
    >
      <button
        type="button"
        aria-label="Wide"
        onClick={() => onUpdateBattle({ cameraPreset: 'wide', sniperMode: false })}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          camPreset === 'wide' && !state.sniperActive
            ? 'bg-sky-500/35 text-sky-100 border border-sky-400/70'
            : 'text-slate-300 hover:bg-slate-800 border border-transparent'
        }`}
      >
        <Maximize2 className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Map"
        onClick={() => onUpdateBattle({ cameraPreset: 'top', sniperMode: false })}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          camPreset === 'top'
            ? 'bg-sky-500/35 text-sky-100 border border-sky-400/70'
            : 'text-slate-300 hover:bg-slate-800 border border-transparent'
        }`}
      >
        <Map className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Sniper"
        onClick={() => {
          const next = !state.sniperActive;
          onUpdateBattle({
            sniperMode: next,
            cameraPreset: next ? 'sniper' : 'wide',
          });
        }}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          state.sniperActive
            ? 'bg-sky-500 text-slate-950 border border-sky-300'
            : 'text-sky-200 hover:bg-sky-500/20 border border-transparent'
        }`}
      >
        <Crosshair className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="AutoCam"
        onClick={() => onUpdateBattle({ autoDirector: !state.autoDirector })}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          state.autoDirector
            ? 'bg-violet-500 text-white border border-violet-300'
            : 'text-violet-200 hover:bg-violet-500/20 border border-transparent'
        }`}
      >
        <Clapperboard className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Shuffle"
        onClick={onShuffleZone}
        className="p-1.5 rounded-lg text-emerald-200 hover:bg-emerald-500/25 border border-transparent cursor-pointer transition-colors"
      >
        <Shuffle className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Stop"
        onClick={onStop}
        className="p-1.5 rounded-lg bg-red-500/85 hover:bg-red-500 text-white cursor-pointer transition-colors"
      >
        <Square className="w-3.5 h-3.5 fill-current" />
      </button>
    </div>
  );
}

/**
 * Pure geometric tactical Sniper crosshair — ZERO text labels, razor-sharp cyan rings & red dot
 * so recordings and Shorts stay completely clean while locking directly onto the live target.
 */
export function SniperScopeOverlay({ state }: { state: BattleHudState }) {
  if (!state.active || !state.sniperActive || state.cameraPreset !== 'sniper') return null;
  const locked = Boolean(state.activeTargetName);

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center"
      aria-label="Sniper"
    >
      <div className="relative w-64 h-64 flex items-center justify-center">
        <div
          className={`absolute inset-0 rounded-full border transition-colors ${
            locked
              ? 'border-sky-300/75 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
              : 'border-sky-400/45 shadow-[0_0_16px_rgba(56,189,248,0.12)]'
          }`}
        />
        <div className={`absolute w-16 h-16 rounded-full border ${locked ? 'border-rose-400/80' : 'border-sky-300/55'}`} />

        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[108px] h-[1.5px] bg-sky-300/80" />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[108px] h-[1.5px] bg-sky-300/80" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[108px] w-[1.5px] bg-sky-300/80" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[108px] w-[1.5px] bg-sky-300/80" />

        <div
          className={`w-2 h-2 rounded-full ${
            locked
              ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.98)]'
              : 'bg-sky-300/85 shadow-[0_0_6px_rgba(56,189,248,0.85)]'
          }`}
        />

        <div className="absolute -top-3 -left-3 w-5 h-5 border-t-2 border-l-2 border-sky-300/75" />
        <div className="absolute -top-3 -right-3 w-5 h-5 border-t-2 border-r-2 border-sky-300/75" />
        <div className="absolute -bottom-3 -left-3 w-5 h-5 border-b-2 border-l-2 border-sky-300/75" />
        <div className="absolute -bottom-3 -right-3 w-5 h-5 border-b-2 border-r-2 border-sky-300/75" />
      </div>
    </div>
  );
}

/**
 * Pure geometric Hit-Marker X-flash (ZERO text) shown briefly when hero lands a hit or KO.
 */
export function HitMarkerOverlay({ hit }: { hit: { kind: 'hit' | 'kill'; seq: number } | null }) {
  if (!hit) return null;
  const isKill = hit.kind === 'kill';
  const stroke = isKill ? '#fb7185' : '#fef08a';
  const glow = isKill ? 'drop-shadow(0 0 8px rgba(244,63,94,0.95))' : 'drop-shadow(0 0 5px rgba(250,204,21,0.85))';
  return (
    <div
      key={hit.seq}
      className="fixed inset-0 z-35 pointer-events-none flex items-center justify-center"
      aria-hidden="true"
    >
      <svg
        width={isKill ? 64 : 44}
        height={isKill ? 64 : 44}
        viewBox="0 0 64 64"
        style={{ filter: glow }}
      >
        <line x1="12" y1="12" x2="24" y2="24" stroke={stroke} strokeWidth={isKill ? 4.5 : 3.2} strokeLinecap="round" />
        <line x1="52" y1="12" x2="40" y2="24" stroke={stroke} strokeWidth={isKill ? 4.5 : 3.2} strokeLinecap="round" />
        <line x1="12" y1="52" x2="24" y2="40" stroke={stroke} strokeWidth={isKill ? 4.5 : 3.2} strokeLinecap="round" />
        <line x1="52" y1="52" x2="40" y2="40" stroke={stroke} strokeWidth={isKill ? 4.5 : 3.2} strokeLinecap="round" />
        {isKill && (
          <circle cx="32" cy="32" r="24" fill="none" stroke="#f43f5e" strokeWidth="2" strokeOpacity="0.65" />
        )}
      </svg>
    </div>
  );
}

