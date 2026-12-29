import { useState } from 'react';
import {
  Play,
  Square,
  Sparkles,
  Volume2,
  Shuffle,
  BookmarkPlus,
  Trash2,
  ShieldCheck,
  Route,
  Shapes,
  HelpCircle,
  Trophy,
} from 'lucide-react';
import type { QuizState, SpellingSettings, WordPlaylist } from '../sim/types.ts';
import { filterKidsSafeWords } from '../sim/edu.ts';

export interface SpellingHudState {
  word: string;
  wordIndex: number;
  totalWords: number;
  hitCount: number;
  nextLetterIndex: number;
  secToNextLetter: number;
  phase: 'approach' | 'driving' | 'celebrating';
  colors: string[];
  archetypeLabel?: string;
}

interface SpellingPanelProps {
  spelling: SpellingSettings;
  playlists: WordPlaylist[];
  quiz: QuizState;
  onUpdate: (patch: Partial<SpellingSettings>) => void;
  onStartSpelling: () => void;
  onStopSpelling: () => void;
  onSavePlaylist: (name: string, rawInput: string) => void;
  onDeletePlaylist: (id: string) => void;
  onStartAutoTour: (kind: 'az' | 'shapes') => void;
  onToggleQuiz: () => void;
}

/**
 * Compact control panel for Word Spelling Track, Saved Word Playlists,
 * Kids-Safe Word Filter, 1-Click Auto A→Z / Shapes Tours, and "Find It!" Quiz.
 */
export function SpellingControls({
  spelling,
  playlists,
  quiz,
  onUpdate,
  onStartSpelling,
  onStopSpelling,
  onSavePlaylist,
  onDeletePlaylist,
  onStartAutoTour,
  onToggleQuiz,
}: SpellingPanelProps) {
  const [savingList, setSavingList] = useState(false);
  const [listName, setListName] = useState('');

  const filtered = filterKidsSafeWords(spelling.rawInput);
  const words = filtered.words;

  return (
    <div className="pt-2 mt-2 border-t border-slate-600/35 space-y-2">
      {/* 1-Click Auto Tours (#10 A→Z, #11 Shapes) */}
      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => onStartAutoTour('az')}
          title="Buat jalur otomatis melewati balok A→Z berurutan"
          className="flex items-center justify-center gap-1 py-1.5 px-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[10px] font-bold text-amber-200 cursor-pointer transition-colors"
        >
          <Route className="w-3 h-3" /> Auto A→Z
        </button>
        <button
          type="button"
          onClick={() => onStartAutoTour('shapes')}
          title="Buat jalur otomatis melewati 10 bentuk 3D"
          className="flex items-center justify-center gap-1 py-1.5 px-1 rounded bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/40 text-[10px] font-bold text-fuchsia-200 cursor-pointer transition-colors"
        >
          <Shapes className="w-3 h-3" /> Shape Tour
        </button>
      </div>

      {/* #13 "Find It!" Mini-Game Quiz Toggle */}
      <button
        type="button"
        onClick={onToggleQuiz}
        className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
          quiz.active
            ? 'bg-amber-400 text-slate-950 border-white shadow'
            : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-amber-400/35'
        }`}
      >
        <HelpCircle className="w-3.5 h-3.5" />
        <span>{quiz.active ? `Stop Kuis "Find It!" (Skor ${quiz.score})` : 'Mulai Kuis "Find It!"'}</span>
      </button>

      {/* Spelling Header */}
      <div className="flex items-center justify-between pt-1">
        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
          <Sparkles className="w-3 h-3" /> Mode Eja Kata
        </span>
        <div className="flex items-center gap-1 rounded bg-slate-900/90 p-0.5 border border-slate-700/60">
          {(['en', 'id'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onUpdate({ voiceLang: lang })}
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase cursor-pointer transition-colors ${
                spelling.voiceLang === lang
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      {/* #18 Saved Word Playlists */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            Playlist Kata
          </span>
          <button
            type="button"
            onClick={() => setSavingList((v) => !v)}
            title="Simpan daftar kata saat ini sebagai playlist"
            className="flex items-center gap-0.5 text-[9px] font-bold text-emerald-300 hover:text-emerald-200 cursor-pointer"
          >
            <BookmarkPlus className="w-3 h-3" /> Simpan
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {playlists.map((pl) => {
            const isSelected = spelling.rawInput.trim().toUpperCase() === pl.rawInput.toUpperCase();
            return (
              <div key={pl.id} className="flex items-center">
                <button
                  type="button"
                  onClick={() => onUpdate({ rawInput: pl.rawInput, wordIndex: 0 })}
                  className={`px-1.5 py-0.5 text-[9px] font-bold border cursor-pointer transition-colors ${
                    pl.builtIn ? 'rounded' : 'rounded-l'
                  } ${
                    isSelected
                      ? 'bg-sky-500/30 border-sky-400 text-sky-100'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {pl.name}
                </button>
                {!pl.builtIn && (
                  <button
                    type="button"
                    onClick={() => onDeletePlaylist(pl.id)}
                    aria-label={`Hapus playlist ${pl.name}`}
                    className="px-1 py-0.5 rounded-r border border-l-0 border-slate-700 bg-slate-900 hover:bg-rose-500/25 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {savingList && (
          <div className="flex items-center gap-1 pt-0.5">
            <input
              type="text"
              value={listName}
              maxLength={18}
              onChange={(e) => setListName(e.target.value)}
              placeholder="Nama playlist..."
              className="flex-1 min-w-0 px-1.5 py-1 rounded bg-slate-950 border border-emerald-500/40 text-[10px] text-slate-100"
            />
            <button
              type="button"
              disabled={!listName.trim() || words.length === 0}
              onClick={() => {
                onSavePlaylist(listName.trim(), filtered.safeRaw);
                setListName('');
                setSavingList(false);
              }}
              className="px-2 py-1 rounded bg-emerald-500 text-slate-950 text-[10px] font-bold disabled:opacity-40 cursor-pointer"
            >
              OK
            </button>
          </div>
        )}
      </div>

      {/* Comma-separated Word Input with Kids-Safe indicator */}
      <div className="space-y-1">
        <input
          type="text"
          value={spelling.rawInput}
          onChange={(e) => onUpdate({ rawInput: e.target.value })}
          placeholder="ARKA,CAVA,SHANON,BUDI"
          aria-label="Daftar kata atau nama dipisah koma"
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/50 text-[11px] font-bold uppercase tracking-wide text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
        />
        {filtered.blocked.length > 0 && (
          <div className="flex items-center gap-1 text-[9px] font-semibold text-amber-300 bg-amber-500/12 border border-amber-400/30 rounded px-1.5 py-0.5">
            <ShieldCheck className="w-3 h-3 shrink-0" />
            <span className="truncate">
              Filter Anak aktif: {filtered.blocked.join(', ')} dilewati
            </span>
          </div>
        )}
      </div>

      {words.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {words.slice(0, 6).map((w, idx) => (
            <span
              key={`${w}-${idx}`}
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${
                spelling.active && idx === spelling.wordIndex % words.length
                  ? 'bg-amber-400 text-slate-950 border-white'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700'
              }`}
            >
              {w}
            </span>
          ))}
          {words.length > 6 && (
            <span className="text-[9px] text-slate-400 self-center">+{words.length - 6}</span>
          )}
        </div>
      )}

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400">Jarak Waktu / Huruf</span>
          <span className="font-mono-num font-bold text-sky-300">{spelling.secondsPerLetter} dtk</span>
        </div>
        <input
          type="range"
          min={3}
          max={8}
          step={0.5}
          value={spelling.secondsPerLetter}
          onChange={(e) => onUpdate({ secondsPerLetter: Number(e.target.value) })}
          className="w-full studio-range"
          aria-label="Detik per huruf"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={words.length === 0 && !spelling.active}
          onClick={spelling.active ? onStopSpelling : onStartSpelling}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-40 ${
            spelling.active
              ? 'bg-rose-500 hover:bg-rose-400 text-white'
              : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
          }`}
        >
          {spelling.active ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
          <span>{spelling.active ? 'Stop Eja Kata' : 'Mulai Eja Kata'}</span>
        </button>
        <button
          type="button"
          disabled={words.length === 0}
          onClick={() => onUpdate({ rerollSeed: (spelling.rerollSeed ?? 0) + 1 })}
          title="Acak ulang jalur & bentuk tikungan"
          aria-label="Acak jalur baru"
          className="px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-amber-300 cursor-pointer disabled:opacity-40 transition-colors"
        >
          <Shuffle className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/**
 * OBS-clean top-center Word Builder HUD shown while Mode Eja Kata is active.
 */
export function WordBuilderHUD({
  state,
  shortMode = false,
}: {
  state: SpellingHudState;
  shortMode?: boolean;
}) {
  const isCelebrating = state.phase === 'celebrating';
  const len = Math.max(1, state.word.length);
  const tileClass = shortMode
    ? len >= 8
      ? 'w-6 h-7 text-xs rounded-md'
      : len >= 6
        ? 'w-7 h-8 text-sm rounded-lg'
        : 'w-9 h-10 text-xl rounded-xl'
    : 'w-11 h-12 text-2xl rounded-xl';

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none flex flex-col items-center gap-1.5 ${
        shortMode ? 'top-16 max-w-[min(calc(100vh*9/16-24px),92vw)]' : 'top-16'
      }`}
    >
      <div
        className={`flex items-center justify-center ${
          shortMode ? 'gap-1 px-2.5 py-2' : 'gap-2 px-4 py-2.5'
        } rounded-2xl border-2 shadow-2xl transition-transform duration-300 ${
          isCelebrating
            ? 'bg-gradient-to-r from-amber-400 via-pink-500 to-sky-500 border-white scale-105'
            : 'bg-[#0c131f]/88 border-white/40 scale-100'
        }`}
      >
        {state.word.split('').map((ch, idx) => {
          const hit = idx < state.hitCount;
          const isNext = !isCelebrating && idx === state.nextLetterIndex;
          const bg = state.colors[idx % state.colors.length] ?? '#3b82f6';
          return (
            <div
              key={`${state.word}-${idx}`}
              className={`${tileClass} flex items-center justify-center border-2 font-black transition-all duration-200 ${
                hit
                  ? 'text-white border-white shadow-lg scale-105'
                  : isNext
                    ? 'text-white/95 border-amber-300 bg-slate-800/90 scale-105 ring-2 ring-amber-400/70'
                    : 'text-slate-500 border-slate-600/60 bg-slate-900/70'
              }`}
              style={hit ? { backgroundColor: bg } : undefined}
            >
              {ch}
            </div>
          );
        })}
      </div>

      {isCelebrating ? (
        <div className="flex items-center gap-1.5 px-4 py-1 rounded-full bg-white text-slate-950 font-black text-xs sm:text-sm tracking-widest uppercase shadow-xl">
          <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>{state.word}!</span>
        </div>
      ) : (
        <div className="px-3 py-0.5 rounded-full bg-[#0c131f]/85 border border-slate-500/40 text-[10px] font-bold tracking-wider uppercase text-slate-200 text-center whitespace-nowrap">
          {state.archetypeLabel && !shortMode ? (
            <>
              <span className="text-emerald-300">{state.archetypeLabel}</span> ·{' '}
            </>
          ) : null}
          {state.wordIndex + 1}/{state.totalWords} · Next{' '}
          <span className="text-amber-300">{state.word[state.nextLetterIndex] ?? ''}</span>{' '}
          <span className="font-mono-num text-sky-300">({state.secToNextLetter.toFixed(1)}s)</span>
        </div>
      )}
    </div>
  );
}

/**
 * #13 OBS-clean "Find It!" Quiz Banner shown during interactive quiz mode.
 */
export function QuizHUD({
  quiz,
  lang,
  shortMode = false,
}: {
  quiz: QuizState;
  lang: 'en' | 'id';
  shortMode?: boolean;
}) {
  if (!quiz.active || !quiz.targetObjectId) return null;
  const prompt = lang === 'id' ? quiz.promptId : quiz.promptEn;

  return (
    <div
      className={`fixed top-16 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#0d131c]/92 border-2 border-amber-400 shadow-2xl ${
        shortMode ? 'max-w-[min(calc(100vh*9/16-24px),92vw)]' : ''
      }`}
    >
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-base border-2 border-white shadow shrink-0"
        style={{ backgroundColor: quiz.targetColor }}
      >
        {quiz.targetLabel.length <= 2 ? (
          quiz.targetLabel
        ) : (
          <HelpCircle className="w-5 h-5" />
        )}
      </div>
      <div className="leading-tight min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
          Find It! Quiz
        </div>
        <div className={`${shortMode ? 'text-xs' : 'text-base sm:text-lg'} font-black text-white truncate`}>
          {prompt}
        </div>
      </div>
      <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-400 text-slate-950 font-black text-xs shrink-0">
        <Trophy className="w-3.5 h-3.5" />
        <span className="font-mono-num">{quiz.score}</span>
      </div>
    </div>
  );
}
