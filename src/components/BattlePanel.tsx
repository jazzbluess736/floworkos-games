import { Clapperboard, Crosshair, Film, Map, Maximize2, Play, Plus, Repeat, Shuffle, Square, Swords, User, MapPin, Zap } from 'lucide-react';
import {
  BATTLE_ZONES,
  clampRecordDurationSec,
  computeBattleTotalKills,
  sanitizeHeroUsername,
  type BattleCameraPreset,
  type BattleHudState,
  type BattleMode,
  type BattleSettings,
  type BattleZoneId,
} from '../sim/battle.ts';
import type { RecordResolution } from '../sim/types.ts';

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
  onStartBatchShorts?: () => void;
  onStopBatchShorts?: () => void;
  batchStatus?: { running: boolean; index: number; total: number };
  recordResolution?: RecordResolution;
  onChangeRecordResolution?: (res: RecordResolution) => void;
}

const BATTLE_MODES: Array<{ id: BattleMode; label: string; title: string }> = [
  { id: 'ffa', label: 'FFA', title: 'Free-for-All: semua saling serang' },
  { id: 'team', label: 'Team', title: 'Team War: Hero + sekutu vs Monster & Gank' },
  { id: 'boss', label: 'Boss', title: '1 vs Boss: duel melawan Boss Monster Raksasa' },
  { id: 'chase', label: 'Chase', title: 'Kejar-kejaran: Hero lari keliling map dikejar Boss & Gank Motor' },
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
  onStartBatchShorts,
  onStopBatchShorts,
  batchStatus,
  recordResolution = '1080p',
  onChangeRecordResolution,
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

          {/* Custom gamer username + top HUD toggle (saved in localStorage) */}
          <div className="flex items-center gap-1">
            <div className="relative flex-1 min-w-0">
              <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-black text-sky-400 pointer-events-none">
                @
              </span>
              <input
                type="text"
                maxLength={16}
                aria-label="Username Hero"
                placeholder="PLAYER"
                value={battle.heroUsername ?? ''}
                onChange={(e) => onUpdate({ heroUsername: e.target.value.slice(0, 16) })}
                className="w-full pl-4 pr-1.5 py-1 rounded bg-slate-900/90 border border-sky-500/35 text-[9.5px] font-bold text-sky-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>
            <label
              className="shrink-0 flex items-center gap-1 px-1.5 py-1 rounded bg-slate-900/80 border border-slate-600/45 text-[8.5px] font-bold text-slate-200 cursor-pointer"
              title="Tampilkan bar HP, KO & username di atas layar dan rekaman"
            >
              <input
                type="checkbox"
                checked={battle.showBattleHud !== false}
                onChange={(e) => onUpdate({ showBattleHud: e.target.checked })}
                className="accent-sky-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>HUD</span>
            </label>
          </div>

          {/* Video resolution picker (1080p / 2K / 4K) for auto-record Short & Batch */}
          {onChangeRecordResolution && (
            <div className="grid grid-cols-3 gap-1">
              {(['1080p', '2k', '4k'] as const).map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => onChangeRecordResolution(res)}
                  aria-pressed={recordResolution === res}
                  title={`Resolusi otomatis saat klik 1-Klik Short & Batch (${res.toUpperCase()})`}
                  className={`py-0.5 rounded text-[9px] font-black uppercase tracking-wide border cursor-pointer transition-colors ${
                    recordResolution === res
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800'
                  }`}
                >
                  {res === '1080p' ? '1080p' : res.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          {/* Output format picker (MP4 ready for Canva / WebM) + Auto-Download toggle */}
          <div className="flex items-center gap-1">
            <div className="grid grid-cols-2 gap-0.5 flex-1">
              {(['mp4', 'webm'] as const).map((fmt) => {
                const activeFmt = battle.recordFormat ?? 'mp4';
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onUpdate({ recordFormat: fmt })}
                    aria-pressed={activeFmt === fmt}
                    title={
                      fmt === 'mp4'
                        ? 'Format MP4 (siap langsung edit di Canva & CapCut)'
                        : 'Format WebM (ukuran lebih ringan)'
                    }
                    className={`py-0.5 rounded text-[8.5px] font-black uppercase border cursor-pointer transition-colors ${
                      activeFmt === fmt
                        ? 'bg-sky-400 text-slate-950 border-sky-300'
                        : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800'
                    }`}
                  >
                    {fmt.toUpperCase()}
                  </button>
                );
              })}
            </div>
            <label
              className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/85 border border-emerald-500/40 text-[8.5px] font-bold text-emerald-200 cursor-pointer"
              title="Otomatis langsung unduh file video begitu durasi selesai"
            >
              <input
                type="checkbox"
                checked={battle.autoDownload !== false}
                onChange={(e) => onUpdate({ autoDownload: e.target.checked })}
                className="accent-emerald-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>Auto Unduh</span>
            </label>
          </div>

          {/* Custom Short Duration (YT Shorts max 59s) + Auto-Loop Continuous Recording */}
          <div className="space-y-1">
            <div className="flex items-center gap-1">
              <div className="grid grid-cols-4 gap-0.5 flex-1">
                {([15, 30, 45, 59] as const).map((sec) => {
                  const curDur = clampRecordDurationSec(battle.recordDurationSec);
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onUpdate({ recordDurationSec: sec })}
                      aria-pressed={curDur === sec}
                      title={`Durasi tiap video Short: ${sec} detik`}
                      className={`py-0.5 rounded text-[8.5px] font-black font-mono-num border cursor-pointer transition-colors ${
                        curDur === sec
                          ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                          : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800'
                      }`}
                    >
                      {sec}s
                    </button>
                  );
                })}
              </div>
              <input
                type="number"
                min={5}
                max={180}
                step={1}
                aria-label="Durasi Rekam (detik)"
                value={clampRecordDurationSec(battle.recordDurationSec)}
                onChange={(e) => onUpdate({ recordDurationSec: clampRecordDurationSec(Number(e.target.value)) })}
                className="w-11 px-1 py-0.5 rounded bg-slate-900/90 border border-emerald-500/40 text-[9px] font-mono-num font-bold text-emerald-200 text-center focus:outline-none focus:border-emerald-400"
              />
            </div>
            <label
              className={`flex items-center justify-between px-2 py-1 rounded border text-[9px] font-bold cursor-pointer transition-colors ${
                battle.recordLoop
                  ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100'
                  : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:border-emerald-500/40'
              }`}
              title="Loop otomatis: setiap N detik simpan 1 video lalu langsung rekam video baru dengan zona, skin, mode & cuaca beda"
            >
              <span className="flex items-center gap-1">
                <Repeat className="w-2.5 h-2.5" />
                <span>
                  Loop Tiap {clampRecordDurationSec(battle.recordDurationSec)} dtk
                </span>
              </span>
              <input
                type="checkbox"
                checked={Boolean(battle.recordLoop)}
                onChange={(e) => onUpdate({ recordLoop: e.target.checked })}
                className="accent-emerald-400 w-3 h-3 cursor-pointer"
              />
            </label>
          </div>

          {/* 1-Klik Short (AUTO-RECORD!) & Batch 5x Short Preset Buttons */}
          {(onOneClickShort || onStartBatchShorts) && (
            <div className="grid grid-cols-2 gap-1">
              {onOneClickShort && (
                <button
                  type="button"
                  onClick={onOneClickShort}
                  title={
                    battle.recordLoop
                      ? `Mulai LOOP rekam otomatis 9:16 (${recordResolution.toUpperCase()}) tiap ${clampRecordDurationSec(battle.recordDurationSec)} detik`
                      : `Mulai tempur 9:16 + OTOMATIS rekam ${clampRecordDurationSec(battle.recordDurationSec)} dtk (${recordResolution.toUpperCase()})`
                  }
                  className="flex items-center justify-center gap-1 py-1.5 rounded bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 text-[9.5px] font-black uppercase tracking-wide cursor-pointer shadow-sm transition-all"
                >
                  {battle.recordLoop ? (
                    <Repeat className="w-3 h-3 shrink-0" />
                  ) : (
                    <Zap className="w-3 h-3 fill-current shrink-0" />
                  )}
                  <span>
                    {battle.recordLoop
                      ? `Loop ${clampRecordDurationSec(battle.recordDurationSec)}s`
                      : `Rec ${clampRecordDurationSec(battle.recordDurationSec)}s`}
                  </span>
                </button>
              )}
              {(onStartBatchShorts || onStopBatchShorts) && (
                <button
                  type="button"
                  onClick={batchStatus?.running ? onStopBatchShorts : onStartBatchShorts}
                  title={`Rekam otomatis 5 video 9:16 (${clampRecordDurationSec(battle.recordDurationSec)} dtk/klip, ${recordResolution.toUpperCase()}) beda zona, skin, mode & cuaca`}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded text-[9.5px] font-black uppercase tracking-wide cursor-pointer shadow-sm transition-all ${
                    batchStatus?.running
                      ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse'
                      : 'bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-400 hover:to-fuchsia-400 text-white'
                  }`}
                >
                  {batchStatus?.running ? (
                    <>
                      <Square className="w-2.5 h-2.5 fill-current shrink-0" />
                      <span>
                        Stop ({batchStatus.index}/{batchStatus.total})
                      </span>
                    </>
                  ) : (
                    <>
                      <Film className="w-3 h-3 shrink-0" />
                      <span>Batch 5× Short</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Mode Duel selector: FFA / Team War / Boss / Chase */}
          <div className="grid grid-cols-4 gap-1">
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

          {/* Shorts v3 spectacle toggles: Air Drop, Meteor, Ragdoll KO, Opening Hook */}
          <div className="grid grid-cols-4 gap-1">
            <label
              className="flex items-center justify-center gap-0.5 py-1 px-0.5 rounded bg-slate-900/80 border border-sky-500/35 text-[8.5px] font-bold text-sky-200 cursor-pointer"
              title="Air Drop parasut jatuh dari langit (heal + upgrade senjata)"
            >
              <input
                type="checkbox"
                checked={battle.airDrops !== false}
                onChange={(e) => onUpdate({ airDrops: e.target.checked })}
                className="accent-sky-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>Drop</span>
            </label>
            <label
              className="flex items-center justify-center gap-0.5 py-1 px-0.5 rounded bg-slate-900/80 border border-red-500/35 text-[8.5px] font-bold text-red-200 cursor-pointer"
              title="Hujan meteor / airstrike acak dengan lingkaran peringatan merah"
            >
              <input
                type="checkbox"
                checked={battle.airstrikeMode !== false}
                onChange={(e) => onUpdate({ airstrikeMode: e.target.checked })}
                className="accent-red-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>Meteor</span>
            </label>
            <label
              className="flex items-center justify-center gap-0.5 py-1 px-0.5 rounded bg-slate-900/80 border border-amber-500/35 text-[8.5px] font-bold text-amber-200 cursor-pointer"
              title="Efek mental / ragdoll melayang berputar saat musuh KO"
            >
              <input
                type="checkbox"
                checked={battle.ragdollKo !== false}
                onChange={(e) => onUpdate({ ragdollKo: e.target.checked })}
                className="accent-amber-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>Mental</span>
            </label>
            <label
              className="flex items-center justify-center gap-0.5 py-1 px-0.5 rounded bg-slate-900/80 border border-fuchsia-500/35 text-[8.5px] font-bold text-fuchsia-200 cursor-pointer"
              title="Hook ledakan otomatis di detik ke-0 saat perang mulai"
            >
              <input
                type="checkbox"
                checked={battle.openingHook !== false}
                onChange={(e) => onUpdate({ openingHook: e.target.checked })}
                className="accent-fuchsia-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>Hook</span>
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

/**
 * Compact top Battle HUD (custom username, HP bar, KO kills, enemies left, wave/mode).
 * Styled to match the recorded canvas overlay pixel-for-pixel with zero Indonesian text.
 */
export function BattleTopHud({
  state,
  recordAspect,
  isRecording,
}: {
  state: BattleHudState;
  recordAspect: '16:9' | '9:16';
  isRecording: boolean;
}) {
  if (!state.active || state.showBattleHud === false) return null;
  const hp = Math.max(0, Math.min(100, Math.round(state.heroHpPct)));
  const hpBarClass =
    hp > 55 ? 'bg-emerald-500' : hp > 25 ? 'bg-amber-400' : 'bg-rose-500';
  const totalKills = state.totalKills ?? computeBattleTotalKills(state);
  const enemiesLeft =
    Math.max(0, state.rivalAliveCount) +
    Math.max(0, state.monsterAliveCount) +
    Math.max(0, state.gankAliveCount);
  const cleanUser = sanitizeHeroUsername(state.heroUsername);
  const displayUser = (cleanUser || 'PLAYER').toUpperCase();
  const modeTag =
    state.battleMode === 'chase'
      ? 'CHASE'
      : state.battleMode === 'boss'
        ? 'BOSS'
        : `W${Math.max(1, state.waveNumber ?? 1)}`;
  const topClass = isRecording ? 'top-4' : recordAspect === '9:16' ? 'top-[58px]' : 'top-[56px]';

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3 py-1.5 rounded-xl bg-[#090e18]/85 border backdrop-blur-sm shadow-xl ${topClass} ${
        recordAspect === '9:16' ? 'w-[min(86vw,340px)]' : 'w-[min(92vw,390px)]'
      } ${hp <= 25 ? 'border-rose-500/85' : 'border-slate-400/35'}`}
      aria-label="Battle Status HUD"
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-black tracking-wide leading-none mb-1.5">
        <span className="text-sky-300 truncate max-w-[46%]">@{displayUser}</span>
        <span className="flex items-center gap-1.5 text-amber-200 font-mono-num shrink-0">
          <span>KO {totalKills}</span>
          <span className="text-slate-500">•</span>
          <span>{enemiesLeft} LEFT</span>
          <span className="text-slate-500">•</span>
          <span className="px-1 py-0.5 rounded bg-slate-800/90 text-[9px] text-rose-200 border border-slate-600/50">
            {modeTag}
          </span>
        </span>
      </div>
      <div className="relative h-2.5 w-full rounded-full bg-slate-800/95 overflow-hidden border border-slate-700/60">
        <div
          className={`h-full rounded-full transition-all duration-150 ${hpBarClass}`}
          style={{ width: `${hp}%` }}
        />
        <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black font-mono-num text-white drop-shadow">
          {hp}%
        </span>
      </div>
    </div>
  );
}


