import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  GripHorizontal,
  Pause,
  Play,
  RotateCcw,
  Route,
  Square,
  Trash2,
  Undo2,
  Eye,
  Crosshair,
} from 'lucide-react';
import type { QuizState, RecordResolution, RunSettings, SpellingSettings, WordPlaylist } from '../sim/types.ts';
import type { BattleSettings, BattleZoneId } from '../sim/battle.ts';
import { getAllWeaponChoices, getWeaponForAsset } from '../sim/weapons.ts';
import { SpellingControls } from './SpellingPanel.tsx';
import { BattleControls } from './BattlePanel.tsx';

interface RunPanelProps {
  run: RunSettings;
  waypointCount: number;
  targetName: string | null;
  targetAssetId?: string | null;
  targetWeaponOverride?: string | null;
  secondaryTargetName?: string | null;
  pos: { x: number; y: number };
  onMovePos: (p: { x: number; y: number }) => void;
  onUpdate: (patch: Partial<RunSettings>) => void;
  onChangeTargetWeapon?: (weaponId: string) => void;
  onUndoPoint: () => void;
  onClearTrack: () => void;
  onResetRunVehicles: () => void;
  spelling?: SpellingSettings;
  playlists?: WordPlaylist[];
  quiz?: QuizState;
  onSpellingUpdate?: (patch: Partial<SpellingSettings>) => void;
  onStartSpelling?: () => void;
  onStopSpelling?: () => void;
  onSavePlaylist?: (name: string, rawInput: string) => void;
  onDeletePlaylist?: (id: string) => void;
  onStartAutoTour?: (kind: 'az' | 'shapes') => void;
  onToggleQuiz?: () => void;
  battle?: BattleSettings;
  isMainRoblox?: boolean;
  rivalCountInScene?: number;
  monsterCountInScene?: number;
  gankCountInScene?: number;
  onBattleUpdate?: (patch: Partial<BattleSettings>) => void;
  onStartBattle?: () => void;
  onStopBattle?: () => void;
  onUseRobloxHero?: () => void;
  onSpawnRival?: () => void;
  onSpawnMonster?: () => void;
  onSpawnGank?: () => void;
  onShuffleZone?: (zoneOverride?: BattleZoneId) => void;
  onOneClickShort?: () => void;
  onStartBatchBattleShorts?: () => void;
  onStopBatchBattleShorts?: () => void;
  battleBatchStatus?: { running: boolean; index: number; total: number };
  recordResolution?: RecordResolution;
  onChangeRecordResolution?: (res: RecordResolution) => void;
}

export function RunPanel({
  run,
  waypointCount,
  targetName,
  targetAssetId,
  targetWeaponOverride,
  secondaryTargetName,
  pos,
  onMovePos,
  onUpdate,
  onChangeTargetWeapon,
  onUndoPoint,
  onClearTrack,
  onResetRunVehicles,
  spelling,
  playlists,
  quiz,
  onSpellingUpdate,
  onStartSpelling,
  onStopSpelling,
  onSavePlaylist,
  onDeletePlaylist,
  onStartAutoTour,
  onToggleQuiz,
  battle,
  isMainRoblox = false,
  rivalCountInScene = 0,
  monsterCountInScene = 0,
  gankCountInScene = 0,
  onBattleUpdate,
  onStartBattle,
  onStopBattle,
  onUseRobloxHero,
  onSpawnRival,
  onSpawnMonster,
  onSpawnGank,
  onShuffleZone,
  onOneClickShort,
  onStartBatchBattleShorts,
  onStopBatchBattleShorts,
  battleBatchStatus,
  recordResolution,
  onChangeRecordResolution,
}: RunPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const dragRef = useRef<{ ox: number; oy: number } | null>(null);

  const onHeaderPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { ox: e.clientX - pos.x, oy: e.clientY - pos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onHeaderPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const nx = Math.max(8, Math.min(window.innerWidth - 260, e.clientX - dragRef.current.ox));
    const ny = Math.max(60, Math.min(window.innerHeight - 100, e.clientY - dragRef.current.oy));
    onMovePos({ x: nx, y: ny });
  };
  const onHeaderPointerUp = () => {
    dragRef.current = null;
  };

  const kmh = Math.round(run.speed * 3.6);

  return (
    <section
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
      aria-label="Panel RUN Lintasan Otomatis"
      className={`fixed z-25 w-[248px] rounded-lg border border-slate-500/25 shadow-xl pointer-events-auto transition-opacity ${
        run.subtle ? 'bg-[#0d131c]/55 opacity-75 hover:opacity-100' : 'bg-[#0d131c]/92'
      }`}
    >
      {/* Draggable header */}
      <div
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={onHeaderPointerUp}
        className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-600/30 cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-[11px] font-bold tracking-wider uppercase text-amber-400 truncate">
            RUN Lintasan
          </span>
          <span className="text-[10px] font-mono-num text-slate-400">({waypointCount})</span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdate({ subtle: !run.subtle });
            }}
            title={run.subtle ? 'Mode Jelas' : 'Mode Samar'}
            aria-label="Toggle Transparansi Panel RUN"
            className="p-1 rounded hover:bg-slate-700/60 text-slate-300 cursor-pointer"
          >
            <Eye className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCollapsed((c) => !c);
            }}
            title={collapsed ? 'Perluas' : 'Lipat'}
            aria-label="Lipat Panel RUN"
            className="p-1 rounded hover:bg-slate-700/60 text-slate-300 cursor-pointer"
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-2.5 space-y-2 max-h-[calc(100vh-305px)] overflow-y-auto studio-scroll">
          <div className="space-y-0.5 text-[11px] text-slate-300">
            <div className="truncate">
              Utama: <span className="font-semibold text-emerald-300">{targetName ?? 'Kendaraan Utama'}</span>
            </div>
            {secondaryTargetName && (
              <div className="truncate">
                Ke-2: <span className="font-semibold text-sky-300">{secondaryTargetName}</span>
              </div>
            )}
          </div>

          {targetAssetId && onChangeTargetWeapon && (
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Crosshair className="w-3 h-3" />
                <span>Senjata Utama</span>
              </div>
              <select
                value={targetWeaponOverride || 'default'}
                onChange={(e) => onChangeTargetWeapon(e.target.value)}
                aria-label="Pilih Jenis Senjata Utama"
                className="w-full px-2 py-1 rounded bg-slate-900 border border-amber-500/40 text-[11px] font-semibold text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                <option value="default">
                  Bawaan ({getWeaponForAsset(targetAssetId).weaponName})
                </option>
                {getAllWeaponChoices().map((w) => (
                  <option key={w.weaponId} value={w.weaponId}>
                    {w.weaponName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {battle && onBattleUpdate && onStartBattle && onStopBattle && onUseRobloxHero && onSpawnRival && (
            <BattleControls
              isMainRoblox={isMainRoblox}
              battle={battle}
              rivalCountInScene={rivalCountInScene}
              monsterCountInScene={monsterCountInScene}
              gankCountInScene={gankCountInScene}
              onUpdate={onBattleUpdate}
              onStartBattle={onStartBattle}
              onStopBattle={onStopBattle}
              onUseRobloxHero={onUseRobloxHero}
              onSpawnRival={onSpawnRival}
              onSpawnMonster={onSpawnMonster}
              onSpawnGank={onSpawnGank}
              onShuffleZone={onShuffleZone}
              onOneClickShort={onOneClickShort}
              onStartBatchShorts={onStartBatchBattleShorts}
              onStopBatchShorts={onStopBatchBattleShorts}
              batchStatus={battleBatchStatus}
              recordResolution={recordResolution}
              onChangeRecordResolution={onChangeRecordResolution}
            />
          )}

          {/* Draw / Undo / Clear Track */}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => onUpdate({ drawingTrack: !run.drawingTrack })}
              className={`col-span-1 flex items-center justify-center gap-1 py-1.5 px-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                run.drawingTrack
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/40'
              }`}
              title="Klik tanah untuk menambah titik lintasan"
            >
              <Route className="w-3 h-3" />
              <span>{run.drawingTrack ? 'Aktif' : 'Jalur'}</span>
            </button>
            <button
              type="button"
              onClick={onUndoPoint}
              className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-[11px] text-slate-200 cursor-pointer"
              title="Hapus titik terakhir"
            >
              <Undo2 className="w-3 h-3" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={onClearTrack}
              className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-red-500/20 hover:text-red-300 border border-slate-600/40 text-[11px] text-slate-300 cursor-pointer"
              title="Hapus seluruh lintasan"
            >
              <Trash2 className="w-3 h-3" />
              <span>Hapus</span>
            </button>
          </div>

          {/* RUN / Pause / Reset */}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => onUpdate({ active: !run.active, paused: false, drawingTrack: false })}
              className={`flex items-center justify-center gap-1 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
                run.active
                  ? 'bg-red-500 hover:bg-red-400 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {run.active ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
              <span>{run.active ? 'Stop' : 'RUN'}</span>
            </button>
            <button
              type="button"
              disabled={!run.active}
              onClick={() => onUpdate({ paused: !run.paused })}
              className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600/40 text-[11px] text-slate-200 cursor-pointer"
            >
              <Pause className="w-3 h-3" />
              <span>{run.paused ? 'Lanjut' : 'Jeda'}</span>
            </button>
            <button
              type="button"
              onClick={onResetRunVehicles}
              className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-[11px] text-slate-200 cursor-pointer"
              title="Kembalikan ke titik awal"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Awal</span>
            </button>
          </div>

          {/* Speed Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Kecepatan RUN</span>
              <span className="font-mono-num font-semibold text-amber-300">{kmh} km/j</span>
            </div>
            <input
              type="range"
              min={3}
              max={32}
              step={1}
              value={run.speed}
              onChange={(e) => onUpdate({ speed: Number(e.target.value) })}
              className="w-full studio-range"
              aria-label="Kecepatan RUN"
            />
          </div>

          <label className="flex items-center justify-between text-[11px] text-slate-300 cursor-pointer">
            <span>Putar Ulang (Loop)</span>
            <input
              type="checkbox"
              checked={run.loop}
              onChange={(e) => onUpdate({ loop: e.target.checked })}
              className="accent-emerald-500 cursor-pointer"
            />
          </label>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-amber-200">
              <span>Mobil Lain</span>
              <span className="font-semibold text-[10px]">
                {(run.autoTraffic ?? true) ? 'Aktif Jalan' : 'Berhenti'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onUpdate({ autoTraffic: true })}
                aria-pressed={run.autoTraffic ?? true}
                className={`py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                  run.autoTraffic ?? true
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600/40'
                }`}
              >
                Jalan
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ autoTraffic: false })}
                aria-pressed={!(run.autoTraffic ?? true)}
                className={`py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                  !(run.autoTraffic ?? true)
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600/40'
                }`}
              >
                Berhenti
              </button>
            </div>
          </div>

          <label className="flex items-center justify-between text-[11px] text-sky-200 cursor-pointer">
            <span>Slow-Mo Tabrakan</span>
            <input
              type="checkbox"
              checked={run.crashSlowMo ?? true}
              onChange={(e) => onUpdate({ crashSlowMo: e.target.checked })}
              className="accent-sky-500 cursor-pointer"
            />
          </label>

          {spelling &&
            playlists &&
            quiz &&
            onSpellingUpdate &&
            onStartSpelling &&
            onStopSpelling &&
            onSavePlaylist &&
            onDeletePlaylist &&
            onStartAutoTour &&
            onToggleQuiz && (
              <SpellingControls
                spelling={spelling}
                playlists={playlists}
                quiz={quiz}
                onUpdate={onSpellingUpdate}
                onStartSpelling={onStartSpelling}
                onStopSpelling={onStopSpelling}
                onSavePlaylist={onSavePlaylist}
                onDeletePlaylist={onDeletePlaylist}
                onStartAutoTour={onStartAutoTour}
                onToggleQuiz={onToggleQuiz}
              />
            )}
        </div>
      )}
    </section>
  );
}
