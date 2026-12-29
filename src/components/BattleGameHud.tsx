import type {
  BattleEventBadge,
  BattleKillFeedEntry,
  BattleMinimapBlip,
  BattleWeaponHudInfo,
  WeaponIconShape,
} from '../sim/battleHud.ts';
import {
  computeBattleTotalKills,
  sanitizeHeroUsername,
  type BattleHudState,
} from '../sim/battle.ts';

function WeaponSilhouetteIcon({
  shape,
  color,
}: {
  shape: WeaponIconShape;
  color: string;
}) {
  const stroke = '#0b1017';
  switch (shape) {
    case 'sniper':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M4 15h14l4-4h38v3H42l-2 3H25l-4 6h-5l3-6H4z" fill={color} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="24" y="6" width="16" height="4" rx="1" fill="#e2e8f0" stroke={stroke} strokeWidth="1.2" />
          <line x1="20" y1="8" x2="24" y2="8" stroke="#38bdf8" strokeWidth="1.5" />
          <line x1="40" y1="8" x2="44" y2="8" stroke="#38bdf8" strokeWidth="1.5" />
        </svg>
      );
    case 'bazooka':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <rect x="6" y="8" width="44" height="10" rx="2" fill={color} stroke={stroke} strokeWidth="1.5" />
          <path d="M50 6l9 7-9 7z" fill="#fef08a" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="20" y="18" width="6" height="6" rx="1" fill="#cbd5e1" stroke={stroke} strokeWidth="1.2" />
          <rect x="33" y="4" width="6" height="4" rx="1" fill="#e2e8f0" stroke={stroke} strokeWidth="1.1" />
        </svg>
      );
    case 'missile':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M10 9h34l12 4-12 4H10l4-4z" fill={color} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 9L5 3h9l5 6M12 17l-7 6h9l5-6" fill="#fecaca" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="42" cy="13" r="2.2" fill="#fef08a" />
        </svg>
      );
    case 'mg':
    case 'smg':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M8 9h32v4h16v3H40v2H26l-3 5h-5l2-5h-7v-3H8z" fill={color} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="28" y="15" width="5" height="9" rx="1" transform="rotate(-12 28 15)" fill="#e2e8f0" stroke={stroke} strokeWidth="1.2" />
          <line x1="12" y1="12" x2="36" y2="12" stroke="#0f172a" strokeWidth="1.5" strokeDasharray="3 2" />
        </svg>
      );
    case 'plasma':
    case 'laser':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M6 10h26l6-3h20v4H42l-2 2 2 2h16v4H38l-6-3H6z" fill={color} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="28" cy="13" r="3" fill="#ffffff" />
          <line x1="44" y1="9" x2="56" y2="9" stroke="#e0f2fe" strokeWidth="1.8" />
        </svg>
      );
    case 'pulse':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <circle cx="32" cy="13" r="5" fill={color} stroke={stroke} strokeWidth="1.4" />
          <circle cx="32" cy="13" r="9.5" fill="none" stroke={color} strokeWidth="2" strokeDasharray="8 4" />
          <path d="M10 13h9M45 13h9" stroke="#e0f2fe" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'flame':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <rect x="6" y="10" width="32" height="7" rx="2" fill="#cbd5e1" stroke={stroke} strokeWidth="1.4" />
          <path d="M38 13c4-7 13-9 18-4-4 1-5 3-2 4 3 1 1 5-4 6-5 1-10-1-12-6z" fill={color} stroke="#fef08a" strokeWidth="1.2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M8 9h38l4 4-4 4H8z" fill={color} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="14" cy="13" r="5" fill="#e2e8f0" stroke={stroke} strokeWidth="1.3" />
          <rect x="46" y="11" width="12" height="4" rx="1" fill="#fef08a" stroke={stroke} strokeWidth="1.1" />
        </svg>
      );
  }
}

function TacticalRadar({
  blips,
  sweepDeg,
  zoneCode,
  compact,
}: {
  blips: BattleMinimapBlip[];
  sweepDeg: number;
  zoneCode: string;
  compact: boolean;
}) {
  const sz = compact ? 84 : 102;
  const half = sz / 2;
  const r = half - 5;

  return (
    <div
      className="relative rounded-full overflow-hidden border border-sky-400/55 shadow-[0_6px_20px_rgba(0,0,0,0.65)]"
      style={{
        width: sz,
        height: sz,
        backgroundColor: 'rgba(6, 14, 24, 0.88)',
      }}
      aria-label="Tactical Radar"
    >
      <svg width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} className="block">
        {/* Concentric grid rings */}
        <circle cx={half} cy={half} r={r} fill="none" stroke="rgba(56,189,248,0.28)" strokeWidth="1" />
        <circle cx={half} cy={half} r={r * 0.66} fill="none" stroke="rgba(56,189,248,0.2)" strokeWidth="1" strokeDasharray="3 3" />
        <circle cx={half} cy={half} r={r * 0.33} fill="none" stroke="rgba(56,189,248,0.18)" strokeWidth="1" />
        <line x1={half} y1={5} x2={half} y2={sz - 5} stroke="rgba(56,189,248,0.2)" strokeWidth="1" />
        <line x1={5} y1={half} x2={sz - 5} y2={half} stroke="rgba(56,189,248,0.2)" strokeWidth="1" />

        {/* Rotating radar sweep wedge */}
        <g transform={`rotate(${sweepDeg} ${half} ${half})`}>
          <path
            d={`M ${half} ${half} L ${half} ${half - r} A ${r} ${r} 0 0 1 ${half + r * 0.68} ${half - r * 0.73} Z`}
            fill="rgba(56,189,248,0.22)"
          />
          <line x1={half} y1={half} x2={half} y2={half - r} stroke="rgba(125,211,252,0.85)" strokeWidth="1.2" />
        </g>

        {/* Live blips */}
        {blips.map((b) => {
          const cx = half + b.nx * (r - 3);
          const cy = half + b.ny * (r - 3);
          if (b.kind === 'hero') {
            const deg = b.yawRad !== undefined ? (-b.yawRad * 180) / Math.PI : 0;
            return (
              <g key={b.id} transform={`translate(${cx} ${cy}) rotate(${deg})`}>
                <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#38bdf8" stroke="#082f49" strokeWidth="1" />
              </g>
            );
          }
          if (b.kind === 'boss') {
            return (
              <g key={b.id} transform={`translate(${cx} ${cy})`}>
                <circle r="6" fill="none" stroke="#fb7185" strokeWidth="1.3" opacity="0.85" />
                <polygon points="0,-5 4.5,0 0,5 -4.5,0" fill="#f43f5e" stroke="#ffffff" strokeWidth="0.9" />
              </g>
            );
          }
          if (b.kind === 'airdrop') {
            return (
              <g key={b.id} transform={`translate(${cx} ${cy})`}>
                <rect x="-3.5" y="-3.5" width="7" height="7" rx="1" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
                <circle r="6.5" fill="none" stroke="#7dd3fc" strokeWidth="1" opacity="0.7" />
              </g>
            );
          }
          if (b.kind === 'meteor') {
            return (
              <circle key={b.id} cx={cx} cy={cy} r="4.8" fill="rgba(239,68,68,0.28)" stroke="#ef4444" strokeWidth="1.2" />
            );
          }
          const fill =
            b.kind === 'monster' ? '#f97316' : b.kind === 'gank' ? '#facc15' : '#ef4444';
          const dotR = b.kind === 'monster' ? 3.5 : 2.8;
          return <circle key={b.id} cx={cx} cy={cy} r={dotR} fill={fill} stroke="#0f172a" strokeWidth="0.8" />;
        })}

        {/* North tick */}
        <text
          x={half}
          y={11}
          textAnchor="middle"
          fill="#bae6fd"
          fontSize="7"
          fontWeight="900"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          N
        </text>
      </svg>
      <div className="pointer-events-none absolute bottom-0.5 inset-x-0 flex justify-center">
        <span
          className="px-1.5 rounded text-[7px] font-mono-num font-black tracking-wider text-sky-200/95"
          style={{ backgroundColor: 'rgba(8, 15, 26, 0.85)' }}
        >
          {zoneCode}
        </span>
      </div>
    </div>
  );
}

function KillFeedList({
  feed,
  compact,
}: {
  feed: BattleKillFeedEntry[];
  compact: boolean;
}) {
  if (feed.length === 0) return null;
  return (
    <div
      className={`flex flex-col items-end gap-1 ${compact ? 'max-w-[162px]' : 'max-w-[240px]'}`}
      aria-label="Kill Feed"
    >
      {feed.slice(0, 3).map((item) => {
        const bg = item.isBoss
          ? 'rgba(127, 29, 29, 0.88)'
          : item.heroInvolved === 'killer'
            ? 'rgba(12, 24, 38, 0.90)'
            : item.heroInvolved === 'victim'
              ? 'rgba(90, 18, 28, 0.90)'
              : 'rgba(9, 14, 24, 0.82)';
        const borderColor = item.isBoss
          ? 'rgba(250, 204, 21, 0.85)'
          : item.heroInvolved === 'killer'
            ? 'rgba(56, 189, 248, 0.72)'
            : item.heroInvolved === 'victim'
              ? 'rgba(244, 63, 94, 0.8)'
              : 'rgba(148, 163, 184, 0.35)';
        return (
          <div
            key={item.id}
            className="flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-extrabold tracking-tight border shadow-md whitespace-nowrap"
            style={{
              backgroundColor: bg,
              borderColor,
              clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
            }}
          >
            <span
              className={
                item.heroInvolved === 'killer'
                  ? 'text-sky-300'
                  : 'text-slate-200'
              }
            >
              {item.killer}
            </span>
            <span className="text-[8px] font-mono-num font-bold text-amber-300">
              [{item.weaponTag}]
            </span>
            <span
              className={
                item.isBoss
                  ? 'text-yellow-300'
                  : item.heroInvolved === 'victim'
                    ? 'text-rose-300'
                    : 'text-rose-200'
              }
            >
              {item.victim}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function WeaponLoadoutCard({
  weapon,
  compact,
}: {
  weapon: BattleWeaponHudInfo;
  compact: boolean;
}) {
  const ready = weapon.cooldownPct >= 99;
  return (
    <div
      className={`border shadow-[0_8px_24px_rgba(0,0,0,0.6)] ${
        compact ? 'w-[148px] px-2 py-1.5' : 'w-[196px] px-2.5 py-2'
      }`}
      style={{
        backgroundColor: 'rgba(8, 13, 22, 0.88)',
        borderColor: ready ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.35)',
        clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
      }}
      aria-label="Active Weapon"
    >
      <div className="flex items-center justify-between gap-1 leading-none mb-1">
        <span className="text-[8px] font-mono-num font-black tracking-wider text-slate-300">
          {weapon.category}
        </span>
        <span
          className={`text-[8px] font-mono-num font-black tracking-wider ${
            ready ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          {ready ? 'READY' : `${weapon.cooldownPct}%`}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 mb-1">
        <WeaponSilhouetteIcon shape={weapon.iconShape} color={weapon.color} />
        <div className="text-right min-w-0">
          <div
            className={`font-black tracking-tight text-white truncate leading-tight ${
              compact ? 'text-[10px]' : 'text-[12px]'
            }`}
          >
            {weapon.name}
          </div>
          <div className="flex items-center justify-end gap-0.5 mt-0.5">
            {[1, 2, 3, 4, 5].map((pip) => (
              <span
                key={pip}
                className="inline-block h-1 w-2 rounded-[1px]"
                style={{
                  backgroundColor: pip <= weapon.damageRating ? weapon.color : 'rgba(71,85,105,0.65)',
                }}
              />
            ))}
          </div>
        </div>
      </div>
      {/* Cooldown / charge bar */}
      <div className="h-1.5 w-full bg-slate-800/95 overflow-hidden rounded-[2px] mb-1">
        <div
          className="h-full transition-all duration-100"
          style={{
            width: `${weapon.cooldownPct}%`,
            backgroundColor: ready ? '#22d3ee' : weapon.color,
          }}
        />
      </div>
      <div className="flex items-center justify-between text-[8px] font-mono-num font-bold text-slate-300 leading-none">
        <span>ROF x{weapon.fireRateMult.toFixed(1)}</span>
        <span className={weapon.lockedDistM !== null ? 'text-amber-300' : 'text-slate-500'}>
          {weapon.lockedDistM !== null ? `TGT ${weapon.lockedDistM}M` : 'SCANNING'}
        </span>
      </div>
    </div>
  );
}

function ActiveEventAlert({ badge }: { badge: BattleEventBadge }) {
  return (
    <div
      className="flex items-center gap-1.5 px-2.5 py-1 border text-[9px] font-mono-num font-black tracking-wider shadow-lg whitespace-nowrap"
      style={{
        backgroundColor: 'rgba(8, 13, 22, 0.90)',
        borderColor: badge.color,
        color: '#f8fafc',
        clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)',
      }}
    >
      <span
        className="inline-block w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: badge.color }}
      />
      <span>{badge.label}</span>
      {badge.distM !== null && (
        <span style={{ color: badge.color }}>{badge.distM}M</span>
      )}
    </div>
  );
}

/**
 * Full tactical game HUD (Top Bar + Ghost HP + Compass Strip + Live Minimap Radar +
 * Kill Feed + Multi-Kill Streak Banner + Weapon Loadout Card + Event Alert + Low-HP Vignette).
 * Mirrors `drawStudioOverlaysOnCanvas` 1:1 with ZERO Indonesian UI text and zero backdrop-blur.
 */
export function BattleGameHud({
  state,
  recordAspect,
  isRecording,
  hideChromeForLive,
}: {
  state: BattleHudState;
  recordAspect: '16:9' | '9:16';
  isRecording: boolean;
  hideChromeForLive?: boolean;
}) {
  if (!state.active || state.showBattleHud === false) return null;

  const isPortrait = recordAspect === '9:16';
  const hp = Math.max(0, Math.min(100, Math.round(state.heroHpPct)));
  const ghostHp = Math.max(hp, Math.min(100, Math.round(state.heroGhostHpPct ?? hp)));
  const hpBarColor = hp > 55 ? '#10b981' : hp > 25 ? '#f59e0b' : '#ef4444';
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
  const compassDeg = state.compassDeg ?? 0;
  const compassLabel = state.compassLabel ?? 'N';
  const blips = state.minimapBlips ?? [];
  const killFeed = state.killFeed ?? [];
  const zoneCode = state.zoneCode ?? 'ARENA';
  const sweepDeg = state.radarSweepDeg ?? 0;
  const showStudioOffset = !isRecording && !hideChromeForLive;

  const innerHud = (
    <div
      className="relative w-full h-full pointer-events-none"
      aria-label="Battle Game HUD"
    >
      {/* Low-HP peripheral damage vignette */}
      {hp <= 30 && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-200"
          style={{
            boxShadow: `inset 0 0 ${isPortrait ? 84 : 110}px rgba(239,68,68,${hp <= 15 ? 0.55 : 0.34})`,
          }}
          aria-hidden="true"
        />
      )}

      {/* Top Center Status Bar + Compass Strip */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 ${
          isPortrait ? 'w-[92%]' : 'w-[min(48vw,430px)]'
        } ${showStudioOffset ? 'top-[56px]' : 'top-3'}`}
      >
        <div
          className="w-full px-3 py-1.5 border shadow-[0_8px_24px_rgba(0,0,0,0.62)]"
          style={{
            backgroundColor: 'rgba(8, 13, 22, 0.88)',
            borderColor: hp <= 25 ? 'rgba(244, 63, 94, 0.92)' : 'rgba(148, 163, 184, 0.42)',
            clipPath: 'polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)',
          }}
        >
          <div className="flex items-center justify-between gap-2 leading-none mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="px-1.5 py-0.5 text-[8px] font-mono-num font-black tracking-wider text-rose-100 border"
                style={{
                  backgroundColor:
                    state.battleMode === 'boss'
                      ? 'rgba(190, 18, 60, 0.85)'
                      : state.battleMode === 'chase'
                        ? 'rgba(180, 83, 9, 0.85)'
                        : 'rgba(30, 41, 59, 0.92)',
                  borderColor: 'rgba(255,255,255,0.22)',
                }}
              >
                {modeTag}
              </span>
              <span className="text-[11px] font-black tracking-wide text-sky-300 truncate">
                @{displayUser}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono-num text-[10px] font-black shrink-0">
              <span className="text-amber-300">
                <span className="text-[8px] text-slate-400 mr-0.5">KO</span>
                {totalKills}
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-rose-200">
                <span className="text-[8px] text-slate-400 mr-0.5">ALIVE</span>
                {enemiesLeft}
              </span>
            </div>
          </div>

          {/* HP Track with delayed trailing damage ghost bar */}
          <div className="relative h-2.5 w-full bg-slate-900/95 overflow-hidden border border-slate-700/75 rounded-[2px]">
            {ghostHp > hp && (
              <div
                className="absolute inset-y-0 left-0 bg-orange-300/75 transition-all duration-300"
                style={{ width: `${ghostHp}%` }}
              />
            )}
            <div
              className="absolute inset-y-0 left-0 transition-all duration-100"
              style={{
                width: `${hp}%`,
                backgroundColor: hpBarColor,
              }}
            />
            <span className="relative z-10 flex items-center justify-between px-1.5 h-full text-[8px] font-mono-num font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
              <span>HP</span>
              <span>{hp}%</span>
            </span>
          </div>
        </div>

        {/* Minimal Tactical Compass Heading Strip */}
        <div
          className="px-2.5 py-0.5 text-[8px] font-mono-num font-black tracking-[0.18em] text-sky-200 border border-slate-500/35"
          style={{
            backgroundColor: 'rgba(8, 13, 22, 0.78)',
            clipPath: 'polygon(6px 0, calc(100% - 6px) 0, 100% 100%, 0 100%)',
          }}
        >
          <span>W</span>
          <span className="text-slate-600 mx-1.5">·</span>
          <span className="text-amber-300">
            {compassLabel} {String(compassDeg).padStart(3, '0')}°
          </span>
          <span className="text-slate-600 mx-1.5">·</span>
          <span>E</span>
        </div>
      </div>

      {/* Top-Left Live Tactical Radar Minimap */}
      <div
        className={`absolute ${
          isPortrait
            ? showStudioOffset
              ? 'top-[136px] left-3'
              : 'top-[88px] left-3'
            : showStudioOffset
              ? 'top-[56px] left-3'
              : 'top-3 left-3'
        }`}
      >
        <TacticalRadar
          blips={blips}
          sweepDeg={sweepDeg}
          zoneCode={zoneCode}
          compact={isPortrait}
        />
      </div>

      {/* Top-Right Live Kill Feed */}
      <div
        className={`absolute ${
          isPortrait
            ? showStudioOffset
              ? 'top-[136px] right-3'
              : 'top-[88px] right-3'
            : showStudioOffset
              ? 'top-[102px] right-3'
              : 'top-3 right-3'
        }`}
      >
        <KillFeedList feed={killFeed} compact={isPortrait} />
      </div>

      {/* Center-Top Brief Kill Streak Banner (DOUBLE KO / TRIPLE KO / RAMPAGE / GODLIKE) */}
      {state.streakLabel && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 ${
            isPortrait ? 'top-[25%]' : 'top-[22%]'
          }`}
        >
          <div
            className="px-4 py-1 text-center border-2 border-yellow-300 shadow-[0_8px_28px_rgba(245,158,11,0.55)]"
            style={{
              backgroundColor: 'rgba(124, 29, 29, 0.90)',
              clipPath: 'polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%)',
            }}
          >
            <div className="text-[14px] font-black tracking-[0.14em] text-yellow-200 leading-tight whitespace-nowrap drop-shadow">
              {state.streakLabel}
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Right Weapon Loadout Card + Active World Event Alert (Shorts-safe bottom margin!) */}
      <div
        className={`absolute right-3 flex flex-col items-end gap-1.5 ${
          isPortrait ? 'bottom-[19%]' : 'bottom-4'
        }`}
      >
        {state.activeEventBadge && <ActiveEventAlert badge={state.activeEventBadge} />}
        {state.weaponHud && (
          <WeaponLoadoutCard weapon={state.weaponHud} compact={isPortrait} />
        )}
      </div>
    </div>
  );

  // Align live preview HUD strictly inside the 9:16 center-crop Shorts frame when portrait mode is active
  if (isPortrait) {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none">
        <div className="relative h-full aspect-[9/16]">{innerHud}</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {innerHud}
    </div>
  );
}
