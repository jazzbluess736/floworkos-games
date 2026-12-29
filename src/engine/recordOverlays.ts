import type { SpellingHudState } from '../components/SpellingPanel.tsx';
import {
  computeBattleGameHudLayout,
  type BattleEventBadge,
  type BattleKillFeedEntry,
  type BattleMinimapBlip,
  type BattleWeaponHudInfo,
} from '../sim/battleHud.ts';

export interface BattleCanvasHudData {
  username: string;
  hpPct: number;
  ghostHpPct?: number;
  kills: number;
  wave: number;
  mode: string;
  enemiesLeft: number;
  compassDeg?: number;
  compassLabel?: string;
  zoneCode?: string;
  radarSweepDeg?: number;
  weaponHud?: BattleWeaponHudInfo | null;
  minimapBlips?: BattleMinimapBlip[];
  killFeed?: BattleKillFeedEntry[];
  streakLabel?: string | null;
  activeEventBadge?: BattleEventBadge | null;
}

export interface RecordOverlayState {
  isPortrait: boolean;
  spellingActive: boolean;
  spellingHud: SpellingHudState | null;
  birthdayActive: boolean;
  birthdayBannerText: string;
  birthdayFinale: {
    name: string;
    message: string;
    wishLine: string;
  } | null;
  driverCtaMsg: string | null;
  rescueSubtitle: string | null;
  eduPopup: {
    tag: string;
    big: string;
    label: string;
    color: string;
  } | null;
  quizBanner: {
    prompt: string;
    targetLabel: string;
    targetColor: string;
    score: number;
  } | null;
  battleHud?: BattleCanvasHudData | null;
}

export interface OverlayLayoutMetrics {
  scale: number;
  safePadX: number;
  contentMaxW: number;
  centerX: number;
  wordHudTopY: number;
  wordTileW: number;
  wordTileH: number;
  wordTileGap: number;
  birthdayBannerY: number;
  birthdayBannerMaxW: number;
  finaleCenterY: number;
  finaleCardW: number;
  ctaBottomY: number;
  ctaMaxW: number;
}

/**
 * Pure layout calculator for recorded video overlays (both 9:16 Shorts and 16:9).
 * Guarantees dead-center X alignment, zero vertical overlap between WordBuilderHUD
 * and Birthday Banner, and Shorts-safe bottom margins.
 */
export function computeOverlayLayout(
  w: number,
  h: number,
  hasSpellingHud: boolean,
  letterCount: number,
): OverlayLayoutMetrics {
  const isPortrait = h > w;
  const scale = isPortrait
    ? Math.max(0.45, Math.min(2.0, w / 1080))
    : Math.max(0.45, Math.min(2.0, h / 1080));
  const safePadX = isPortrait ? Math.round(w * 0.06) : Math.round(w * 0.05);
  const contentMaxW = Math.max(120, w - safePadX * 2);
  const centerX = w / 2;

  const wordHudTopY = isPortrait ? Math.round(h * 0.085) : Math.round(h * 0.06);
  const nLetters = Math.max(1, letterCount);
  const idealGap = Math.round(14 * scale);
  const idealTileW = Math.round((isPortrait ? 92 : 76) * scale);
  const maxInnerW = contentMaxW - Math.round(52 * scale);
  const fitTileW = Math.floor((maxInnerW - idealGap * (nLetters - 1)) / nLetters);
  const wordTileW = Math.max(24, Math.min(idealTileW, fitTileW));
  const wordTileH = Math.round(wordTileW * 1.12);
  const wordTileGap = Math.max(4, Math.min(idealGap, Math.floor(wordTileW * 0.16)));

  const wordHudBottomY = hasSpellingHud
    ? wordHudTopY + wordTileH + Math.round(92 * scale)
    : Math.round(h * 0.08);
  const birthdayBannerY = hasSpellingHud
    ? Math.max(wordHudBottomY, wordHudTopY + wordTileH + Math.round(88 * scale))
    : wordHudTopY;
  const birthdayBannerMaxW = contentMaxW;

  const finaleCenterY = isPortrait ? Math.round(h * 0.43) : Math.round(h * 0.46);
  const finaleCardW = Math.min(contentMaxW, Math.round((isPortrait ? 920 : 880) * scale));

  // Stay cleanly above YouTube Shorts bottom title/audio bar in 9:16
  const ctaBottomY = isPortrait ? Math.round(h * 0.815) : Math.round(h * 0.885);
  const ctaMaxW = Math.min(contentMaxW, Math.round((isPortrait ? 920 : 1080) * scale));

  return {
    scale,
    safePadX,
    contentMaxW,
    centerX,
    wordHudTopY,
    wordTileW,
    wordTileH,
    wordTileGap,
    birthdayBannerY,
    birthdayBannerMaxW,
    finaleCenterY,
    finaleCardW,
    ctaBottomY,
    ctaMaxW,
  };
}

/**
 * Splits text into wrapped lines that fit inside maxWidth using a pluggable width measurer.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (s: string) => number,
  maxLines = 4,
): string[] {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (measureWidth(candidate) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        current = rest;
        break;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, radius));
}

function drawCenteredPill(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  text: string,
  maxW: number,
  fontSize: number,
  opts: {
    fill: string | CanvasGradient;
    stroke?: string;
    strokeW?: number;
    textColor: string;
    padX: number;
    padY: number;
    radius: number;
  },
): number {
  ctx.save();
  let fSz = fontSize;
  ctx.font = `900 ${fSz}px sans-serif`;
  const innerMax = Math.max(40, maxW - opts.padX * 2);
  while (fSz > 12 && ctx.measureText(text).width > innerMax) {
    fSz -= 2;
    ctx.font = `900 ${fSz}px sans-serif`;
  }
  const tw = Math.min(innerMax, ctx.measureText(text).width);
  const pillW = Math.min(maxW, tw + opts.padX * 2);
  const pillH = fSz + opts.padY * 2;
  const x = centerX - pillW / 2;

  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = Math.max(6, fSz * 0.35);
  ctx.shadowOffsetY = Math.max(2, fSz * 0.12);
  drawRoundedRect(ctx, x, topY, pillW, pillH, opts.radius);
  ctx.fillStyle = opts.fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  if (opts.stroke && (opts.strokeW ?? 0) > 0) {
    ctx.lineWidth = opts.strokeW!;
    ctx.strokeStyle = opts.stroke;
    ctx.stroke();
  }

  ctx.fillStyle = opts.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, centerX, topY + pillH / 2 + 1, innerMax);
  ctx.restore();
  return pillH;
}

/**
 * Draws all live studio UI overlays (WordBuilderHUD, Birthday Banner,
 * Grand Fireworks Birthday Finale Card, Driver CTA Speech Bubble, Quiz,
 * Edu Popup, Rescue Subtitle) directly onto the recording canvas so recorded
 * YT Shorts (9:16) and 16:9 videos match the live preview pixel-for-pixel.
 */
export function drawStudioOverlaysOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: RecordOverlayState,
): void {
  const letterCount = state.spellingHud?.word.length ?? 0;
  const hasSpelling = Boolean(state.spellingActive && state.spellingHud);
  const m = computeOverlayLayout(w, h, hasSpelling, letterCount);
  const s = m.scale;

  // 1. WordBuilderHUD (top-center)
  if (hasSpelling && state.spellingHud) {
    const hud = state.spellingHud;
    const isCeleb = hud.phase === 'celebrating';
    const n = hud.word.length;
    const boxPadX = Math.round(24 * s);
    const boxPadY = Math.round(18 * s);
    const rowW = n * m.wordTileW + Math.max(0, n - 1) * m.wordTileGap;
    const boxW = Math.min(m.contentMaxW, rowW + boxPadX * 2);
    const boxH = m.wordTileH + boxPadY * 2;
    const boxX = m.centerX - boxW / 2;
    const boxY = m.wordHudTopY;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = Math.round(20 * s);
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, Math.round(26 * s));
    if (isCeleb) {
      const grad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY);
      grad.addColorStop(0, '#fbbf24');
      grad.addColorStop(0.5, '#ec4899');
      grad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = Math.max(2, Math.round(5 * s));
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(12, 19, 31, 0.88)';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, Math.round(3 * s));
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    const startX = m.centerX - rowW / 2;
    const tileFont = Math.max(16, Math.round(m.wordTileH * 0.56));
    for (let i = 0; i < n; i++) {
      const ch = hud.word[i];
      const hit = i < hud.hitCount;
      const isNext = !isCeleb && i === hud.nextLetterIndex;
      const tx = startX + i * (m.wordTileW + m.wordTileGap);
      const ty = boxY + boxPadY;
      const tileColor = hud.colors[i % Math.max(1, hud.colors.length)] ?? '#3b82f6';

      drawRoundedRect(ctx, tx, ty, m.wordTileW, m.wordTileH, Math.round(16 * s));
      ctx.fillStyle = hit ? tileColor : isNext ? 'rgba(30, 41, 59, 0.96)' : 'rgba(15, 23, 42, 0.78)';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, Math.round((hit || isNext ? 4 : 2.5) * s));
      ctx.strokeStyle = hit ? '#ffffff' : isNext ? '#fcd34d' : 'rgba(100,116,139,0.6)';
      ctx.stroke();

      ctx.fillStyle = hit || isNext ? '#ffffff' : '#64748b';
      ctx.font = `900 ${tileFont}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, tx + m.wordTileW / 2, ty + m.wordTileH / 2 + 1);
    }

    // Status pill right below tiles
    const statusY = boxY + boxH + Math.round(14 * s);
    if (isCeleb) {
      drawCenteredPill(ctx, m.centerX, statusY, `★ ${hud.word}! ★`, m.contentMaxW, Math.round(28 * s), {
        fill: '#ffffff',
        textColor: '#0f172a',
        padX: Math.round(26 * s),
        padY: Math.round(8 * s),
        radius: Math.round(24 * s),
      });
    } else {
      const nextCh = hud.word[hud.nextLetterIndex] ?? '';
      const label = `${hud.wordIndex + 1}/${hud.totalWords} · NEXT ${nextCh} (${hud.secToNextLetter.toFixed(1)}S)`;
      drawCenteredPill(ctx, m.centerX, statusY, label, m.contentMaxW, Math.round(20 * s), {
        fill: 'rgba(12, 19, 31, 0.85)',
        stroke: 'rgba(148,163,184,0.45)',
        strokeW: Math.max(1, Math.round(2 * s)),
        textColor: '#f8fafc',
        padX: Math.round(22 * s),
        padY: Math.round(7 * s),
        radius: Math.round(20 * s),
      });
    }
    ctx.restore();
  }

  // 2. Birthday Banner (centered cleanly below WordBuilderHUD, hidden during Finale card)
  if (state.birthdayActive && !state.birthdayFinale && state.birthdayBannerText) {
    ctx.save();
    const bannerHalf = m.birthdayBannerMaxW / 2;
    const bGrad = ctx.createLinearGradient(m.centerX - bannerHalf, m.birthdayBannerY, m.centerX + bannerHalf, m.birthdayBannerY);
    bGrad.addColorStop(0, '#ec4899');
    bGrad.addColorStop(0.5, '#fbbf24');
    bGrad.addColorStop(1, '#0ea5e9');
    drawCenteredPill(
      ctx,
      m.centerX,
      m.birthdayBannerY,
      state.birthdayBannerText,
      m.birthdayBannerMaxW,
      Math.round((state.isPortrait ? 44 : 38) * s),
      {
        fill: bGrad,
        stroke: '#ffffff',
        strokeW: Math.max(2, Math.round(7 * s)),
        textColor: '#ffffff',
        padX: Math.round(32 * s),
        padY: Math.round(14 * s),
        radius: Math.round(28 * s),
      },
    );
    ctx.restore();
  }

  // 3. Quiz HUD (when active without spelling)
  if (!hasSpelling && state.quizBanner) {
    const q = state.quizBanner;
    drawCenteredPill(
      ctx,
      m.centerX,
      m.wordHudTopY,
      `FIND IT! ${q.prompt}  [★ ${q.score}]`,
      m.contentMaxW,
      Math.round(30 * s),
      {
        fill: 'rgba(13, 19, 28, 0.92)',
        stroke: '#fbbf24',
        strokeW: Math.max(2, Math.round(4 * s)),
        textColor: '#ffffff',
        padX: Math.round(26 * s),
        padY: Math.round(14 * s),
        radius: Math.round(22 * s),
      },
    );
  }

  // 4. Edu Popup (when hit without spelling)
  if (!hasSpelling && state.eduPopup) {
    const ep = state.eduPopup;
    drawCenteredPill(
      ctx,
      m.centerX,
      m.wordHudTopY + Math.round(80 * s),
      `${ep.big}  ·  ${ep.label}`,
      m.contentMaxW,
      Math.round(42 * s),
      {
        fill: ep.color || '#3b82f6',
        stroke: '#ffffff',
        strokeW: Math.max(2, Math.round(6 * s)),
        textColor: '#ffffff',
        padX: Math.round(34 * s),
        padY: Math.round(16 * s),
        radius: Math.round(26 * s),
      },
    );
  }

  // 5. Grand Fireworks Birthday Finale Card (dead-center!)
  if (state.birthdayFinale) {
    const f = state.birthdayFinale;
    const cardW = m.finaleCardW;
    const innerW = cardW - Math.round(64 * s);
    ctx.save();

    // Auto-size child name so even long names never clip inside 9:16
    let nameFont = Math.round((state.isPortrait ? 116 : 96) * s);
    const nameText = `${f.name.toUpperCase()}!`;
    ctx.font = `900 ${nameFont}px sans-serif`;
    while (nameFont > 24 && ctx.measureText(nameText).width > innerW) {
      nameFont -= 4;
      ctx.font = `900 ${nameFont}px sans-serif`;
    }

    const msgFont = Math.round((state.isPortrait ? 30 : 26) * s);
    ctx.font = `800 ${msgFont}px sans-serif`;
    const msgLines = wrapTextLines(f.message.toUpperCase(), innerW, (t) => ctx.measureText(t).width, 2);

    const wishFont = Math.round((state.isPortrait ? 26 : 22) * s);
    ctx.font = `700 ${wishFont}px sans-serif`;
    const wishLines = wrapTextLines(f.wishLine, innerW - Math.round(28 * s), (t) => ctx.measureText(t).width, 2);

    const padV = Math.round(36 * s);
    const gap1 = Math.round(14 * s);
    const gap2 = Math.round(22 * s);
    const msgH = msgLines.length * (msgFont * 1.24);
    const nameH = nameFont * 1.08;
    const wishBoxH = wishLines.length * (wishFont * 1.26) + Math.round(20 * s);
    const cardH = padV * 2 + msgH + gap1 + nameH + gap2 + wishBoxH;
    const cardX = m.centerX - cardW / 2;
    const cardY = m.finaleCenterY - cardH / 2;

    // Outer glow + rich gradient card
    ctx.shadowColor = 'rgba(250, 204, 21, 0.75)';
    ctx.shadowBlur = Math.round(44 * s);
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, Math.round(36 * s));
    const fg = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    fg.addColorStop(0, 'rgba(219, 39, 119, 0.96)');
    fg.addColorStop(0.5, 'rgba(245, 158, 11, 0.96)');
    fg.addColorStop(1, 'rgba(147, 51, 234, 0.96)');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(3, Math.round(8 * s));
    ctx.strokeStyle = '#fef08a';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let cy = cardY + padV;

    // Top custom cake message
    ctx.fillStyle = '#fef08a';
    ctx.font = `800 ${msgFont}px sans-serif`;
    for (const line of msgLines) {
      ctx.fillText(line, m.centerX, cy + msgFont * 0.62, innerW);
      cy += msgFont * 1.24;
    }
    cy += gap1;

    // Giant child name
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = Math.round(12 * s);
    ctx.shadowOffsetY = Math.round(4 * s);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${nameFont}px sans-serif`;
    ctx.fillText(nameText, m.centerX, cy + nameH * 0.5, innerW);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    cy += nameH + gap2;

    // Localized birthday wish badge
    const wishW = Math.min(innerW, Math.max(Math.round(280 * s), cardW - Math.round(84 * s)));
    drawRoundedRect(ctx, m.centerX - wishW / 2, cy, wishW, wishBoxH, Math.round(20 * s));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = `700 ${wishFont}px sans-serif`;
    let wy = cy + Math.round(10 * s);
    for (const line of wishLines) {
      ctx.fillText(line, m.centerX, wy + wishFont * 0.63, wishW - Math.round(20 * s));
      wy += wishFont * 1.26;
    }
    ctx.restore();
  }

  // 6. Driver Speech Bubble CTA (Subscribe, Like & Comment Name!) — centered in Shorts safe zone
  if (state.driverCtaMsg) {
    ctx.save();
    const maxW = m.ctaMaxW;
    const badgeSz = Math.round(52 * s);
    const padX = Math.round(24 * s);
    const padY = Math.round(18 * s);
    const gap = Math.round(16 * s);
    const textMaxW = Math.max(80, maxW - padX * 2 - badgeSz - gap);
    const fontSz = Math.round((state.isPortrait ? 30 : 24) * s);
    ctx.font = `800 ${fontSz}px sans-serif`;
    const lines = wrapTextLines(state.driverCtaMsg, textMaxW, (t) => ctx.measureText(t).width, 3);
    const maxLineW = lines.reduce((acc, l) => Math.max(acc, ctx.measureText(l).width), 0);
    const bubbleW = Math.min(maxW, padX * 2 + badgeSz + gap + maxLineW);
    const textH = lines.length * (fontSz * 1.26);
    const bubbleH = Math.max(badgeSz + padY * 1.4, textH + padY * 2);
    const bx = m.centerX - bubbleW / 2;
    const by = m.ctaBottomY - bubbleH;

    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = Math.round(22 * s);
    drawRoundedRect(ctx, bx, by, bubbleW, bubbleH, Math.round(24 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(2, Math.round(6 * s));
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    // Red ! badge on left
    const cx = bx + padX + badgeSz / 2;
    const cy = by + bubbleH / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, badgeSz / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#f43f5e';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(fontSz * 1.05)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', cx, cy + 1);

    // Wrapped CTA text
    ctx.fillStyle = '#0f172a';
    ctx.font = `800 ${fontSz}px sans-serif`;
    ctx.textAlign = 'left';
    const tx = bx + padX + badgeSz + gap;
    let ty = by + (bubbleH - textH) / 2;
    for (const line of lines) {
      ctx.fillText(line, tx, ty + fontSz * 0.63, textMaxW);
      ty += fontSz * 1.26;
    }
    ctx.restore();
  }

  // 7. Rescue Story Subtitle (only when no CTA bubble is occupying bottom safe spot)
  if (!state.driverCtaMsg && state.rescueSubtitle) {
    drawCenteredPill(
      ctx,
      m.centerX,
      m.ctaBottomY - Math.round(62 * s),
      state.rescueSubtitle,
      m.ctaMaxW,
      Math.round(24 * s),
      {
        fill: 'rgba(2, 6, 23, 0.92)',
        stroke: '#fbbf24',
        strokeW: Math.max(2, Math.round(3 * s)),
        textColor: '#fde68a',
        padX: Math.round(26 * s),
        padY: Math.round(12 * s),
        radius: Math.round(18 * s),
      },
    );
  }

  // 8. Full Tactical Battle Game HUD (Top Bar + Ghost HP + Compass + Radar Minimap + Kill Feed + Streak + Weapon Card + Event Alert + Vignette)
  if (state.battleHud) {
    const bh = state.battleHud;
    const g = computeBattleGameHudLayout(w, h);
    const gs = g.scale;
    const hpClamped = Math.max(0, Math.min(100, Math.round(bh.hpPct)));
    const ghostClamped = Math.max(hpClamped, Math.min(100, Math.round(bh.ghostHpPct ?? hpClamped)));
    const hpColor = hpClamped > 55 ? '#10b981' : hpClamped > 25 ? '#f59e0b' : '#ef4444';
    const rawUser = bh.username.trim();
    const displayUser = rawUser ? rawUser.toUpperCase() : 'PLAYER';
    const modeTag = bh.mode === 'chase' ? 'CHASE' : bh.mode === 'boss' ? 'BOSS' : `W${Math.max(1, bh.wave)}`;

    const drawChamferRect = (x: number, y: number, rw: number, rh: number, ch: number) => {
      const c = Math.min(ch, rw / 4, rh / 4);
      ctx.beginPath();
      ctx.moveTo(x + c, y);
      ctx.lineTo(x + rw - c, y);
      ctx.lineTo(x + rw, y + c);
      ctx.lineTo(x + rw, y + rh - c);
      ctx.lineTo(x + rw - c, y + rh);
      ctx.lineTo(x + c, y + rh);
      ctx.lineTo(x, y + rh - c);
      ctx.lineTo(x, y + c);
      ctx.closePath();
    };

    ctx.save();

    // 8a. Low-HP peripheral red vignette
    if (hpClamped <= 30) {
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(239, 68, 68, 0)');
      vig.addColorStop(1, `rgba(239, 68, 68, ${hpClamped <= 15 ? 0.52 : 0.32})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // 8b. Chamfered Top Status Bar
    const padInner = Math.round(22 * gs);
    ctx.shadowColor = 'rgba(0,0,0,0.58)';
    ctx.shadowBlur = Math.round(18 * gs);
    drawChamferRect(g.topBarX, g.topBarY, g.topBarW, g.topBarH, Math.round(18 * gs));
    ctx.fillStyle = 'rgba(8, 13, 22, 0.88)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.5, Math.round(3 * gs));
    ctx.strokeStyle = hpClamped > 25 ? 'rgba(148, 163, 184, 0.44)' : 'rgba(244, 63, 94, 0.92)';
    ctx.stroke();

    // Mode tag badge + @username on left
    const rowY = g.topBarY + g.topBarH * 0.34;
    const tagFont = Math.max(11, Math.round(g.topBarH * 0.24));
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `900 ${Math.max(10, Math.round(tagFont * 0.8))}px monospace`;
    const mPad = Math.round(12 * gs);
    const mW = ctx.measureText(modeTag).width + mPad * 2;
    const mH = Math.round(tagFont * 1.15);
    drawRoundedRect(ctx, g.topBarX + padInner, rowY - mH / 2, mW, mH, Math.round(5 * gs));
    ctx.fillStyle = bh.mode === 'boss' ? 'rgba(190,18,60,0.88)' : bh.mode === 'chase' ? 'rgba(180,83,9,0.88)' : 'rgba(30,41,59,0.94)';
    ctx.fill();
    ctx.lineWidth = Math.max(1, Math.round(1.5 * gs));
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.stroke();
    ctx.fillStyle = '#ffe4e6';
    ctx.textAlign = 'center';
    ctx.fillText(modeTag, g.topBarX + padInner + mW / 2, rowY + 0.5);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 ${tagFont}px sans-serif`;
    const userX = g.topBarX + padInner + mW + Math.round(12 * gs);
    ctx.fillText(`@${displayUser}`, userX, rowY, g.topBarW * 0.44);

    // KO & ALIVE counters on right
    const statFont = Math.max(11, Math.round(g.topBarH * 0.23));
    ctx.textAlign = 'right';
    ctx.font = `900 ${statFont}px monospace`;
    const rightSummary = `KO ${bh.kills}   |   ALIVE ${bh.enemiesLeft}`;
    ctx.fillStyle = '#fde68a';
    ctx.fillText(rightSummary, g.topBarX + g.topBarW - padInner, rowY, g.topBarW * 0.46);

    // HP bar with delayed trailing damage ghost bar
    const hpTrackX = g.topBarX + padInner;
    const hpTrackY = g.topBarY + g.topBarH * 0.65;
    const hpTrackW = g.topBarW - padInner * 2;
    const hpTrackH = Math.max(10, Math.round(g.topBarH * 0.22));
    drawRoundedRect(ctx, hpTrackX, hpTrackY, hpTrackW, hpTrackH, Math.round(4 * gs));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fill();
    ctx.lineWidth = Math.max(1, Math.round(1.5 * gs));
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.72)';
    ctx.stroke();

    if (ghostClamped > hpClamped) {
      const gw = Math.max(hpTrackH, Math.round((hpTrackW * ghostClamped) / 100));
      drawRoundedRect(ctx, hpTrackX, hpTrackY, gw, hpTrackH, Math.round(4 * gs));
      ctx.fillStyle = 'rgba(253, 186, 116, 0.78)';
      ctx.fill();
    }
    if (hpClamped > 0) {
      const fw = Math.max(hpTrackH, Math.round((hpTrackW * hpClamped) / 100));
      drawRoundedRect(ctx, hpTrackX, hpTrackY, fw, hpTrackH, Math.round(4 * gs));
      ctx.fillStyle = hpColor;
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(9, Math.round(hpTrackH * 0.72))}px monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('HP', hpTrackX + Math.round(10 * gs), hpTrackY + hpTrackH / 2 + 0.5);
    ctx.textAlign = 'right';
    ctx.fillText(`${hpClamped}%`, hpTrackX + hpTrackW - Math.round(10 * gs), hpTrackY + hpTrackH / 2 + 0.5);

    // 8c. Compass heading strip right below top bar
    const cW = Math.round(210 * gs);
    const cH = Math.round(26 * gs);
    const cX = w / 2 - cW / 2;
    drawChamferRect(cX, g.compassY, cW, cH, Math.round(8 * gs));
    ctx.fillStyle = 'rgba(8, 13, 22, 0.80)';
    ctx.fill();
    ctx.lineWidth = Math.max(1, Math.round(1.5 * gs));
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.max(10, Math.round(15 * gs))}px monospace`;
    ctx.fillStyle = '#fde047';
    const cDeg = String(bh.compassDeg ?? 0).padStart(3, '0');
    const cLabel = bh.compassLabel ?? 'N';
    ctx.fillText(`W  ·  ${cLabel} ${cDeg}°  ·  E`, w / 2, g.compassY + cH / 2 + 0.5);

    // 8d. Circular Tactical Minimap Radar (top-left)
    const rcx = g.radarX + g.radarSize / 2;
    const rcy = g.radarY + g.radarSize / 2;
    const rr = g.radarSize / 2 - Math.round(6 * gs);
    ctx.save();
    ctx.beginPath();
    ctx.arc(rcx, rcy, g.radarSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(6, 14, 24, 0.88)';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, Math.round(3 * gs));
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.62)';
    ctx.stroke();
    ctx.clip();

    // Grid rings & axes
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = Math.max(1, Math.round(1.5 * gs));
    for (const frac of [0.33, 0.66, 1]) {
      ctx.beginPath();
      ctx.arc(rcx, rcy, rr * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(rcx, rcy - rr);
    ctx.lineTo(rcx, rcy + rr);
    ctx.moveTo(rcx - rr, rcy);
    ctx.lineTo(rcx + rr, rcy);
    ctx.stroke();

    // Sweep wedge
    const sweepRad = (((bh.radarSweepDeg ?? 0) - 90) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.arc(rcx, rcy, rr, sweepRad, sweepRad + Math.PI * 0.24);
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.lineTo(rcx + Math.cos(sweepRad) * rr, rcy + Math.sin(sweepRad) * rr);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.88)';
    ctx.lineWidth = Math.max(1.2, Math.round(2 * gs));
    ctx.stroke();

    // Live radar blips
    const blips = bh.minimapBlips ?? [];
    for (const b of blips) {
      const bx = rcx + b.nx * (rr - Math.round(6 * gs));
      const by = rcy + b.ny * (rr - Math.round(6 * gs));
      if (b.kind === 'hero') {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-(b.yawRad ?? 0));
        ctx.beginPath();
        ctx.moveTo(0, -10 * gs);
        ctx.lineTo(8 * gs, 9 * gs);
        ctx.lineTo(0, 4 * gs);
        ctx.lineTo(-8 * gs, 9 * gs);
        ctx.closePath();
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.lineWidth = Math.max(1, 2 * gs);
        ctx.strokeStyle = '#082f49';
        ctx.stroke();
        ctx.restore();
      } else if (b.kind === 'boss') {
        ctx.save();
        ctx.translate(bx, by);
        ctx.beginPath();
        ctx.arc(0, 0, 11 * gs, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(251,113,133,0.9)';
        ctx.lineWidth = Math.max(1, 2.2 * gs);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -9 * gs);
        ctx.lineTo(8 * gs, 0);
        ctx.lineTo(0, 9 * gs);
        ctx.lineTo(-8 * gs, 0);
        ctx.closePath();
        ctx.fillStyle = '#f43f5e';
        ctx.fill();
        ctx.restore();
      } else if (b.kind === 'airdrop') {
        const sAd = Math.round(12 * gs);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(bx - sAd / 2, by - sAd / 2, sAd, sAd);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 2 * gs);
        ctx.strokeRect(bx - sAd / 2, by - sAd / 2, sAd, sAd);
      } else if (b.kind === 'meteor') {
        ctx.beginPath();
        ctx.arc(bx, by, 8.5 * gs, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239,68,68,0.28)';
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = Math.max(1, 2.2 * gs);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(bx, by, (b.kind === 'monster' ? 6.5 : 5.2) * gs, 0, Math.PI * 2);
        ctx.fillStyle = b.kind === 'monster' ? '#f97316' : b.kind === 'gank' ? '#facc15' : '#ef4444';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(1, 1.5 * gs);
        ctx.stroke();
      }
    }

    // North tick + zone code
    ctx.fillStyle = '#bae6fd';
    ctx.font = `900 ${Math.max(9, Math.round(14 * gs))}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('N', rcx, g.radarY + Math.round(18 * gs));
    const zCode = bh.zoneCode ?? 'ARENA';
    ctx.fillStyle = 'rgba(8, 15, 26, 0.85)';
    drawRoundedRect(ctx, rcx - Math.round(38 * gs), g.radarY + g.radarSize - Math.round(28 * gs), Math.round(76 * gs), Math.round(20 * gs), Math.round(5 * gs));
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = `900 ${Math.max(8, Math.round(13 * gs))}px monospace`;
    ctx.fillText(zCode, rcx, g.radarY + g.radarSize - Math.round(18 * gs));
    ctx.restore();

    // 8e. Live Kill Feed (top-right, max 3 rows)
    const feed = (bh.killFeed ?? []).slice(0, 3);
    let fy = g.killFeedY;
    const kfH = Math.round(36 * gs);
    const kfGap = Math.round(8 * gs);
    const kfFont = Math.max(10, Math.round(17 * gs));
    for (const item of feed) {
      const txt = `${item.killer}  [${item.weaponTag}]  ${item.victim}`;
      ctx.font = `800 ${kfFont}px sans-serif`;
      const rowW = Math.min(g.killFeedW, ctx.measureText(txt).width + Math.round(28 * gs));
      const rx = g.killFeedX + g.killFeedW - rowW;
      drawChamferRect(rx, fy, rowW, kfH, Math.round(8 * gs));
      ctx.fillStyle = item.isBoss
        ? 'rgba(127,29,29,0.90)'
        : item.heroInvolved === 'killer'
          ? 'rgba(12,24,38,0.90)'
          : item.heroInvolved === 'victim'
            ? 'rgba(90,18,28,0.90)'
            : 'rgba(9,14,24,0.82)';
      ctx.fill();
      ctx.lineWidth = Math.max(1, Math.round(2 * gs));
      ctx.strokeStyle = item.isBoss
        ? 'rgba(250,204,21,0.88)'
        : item.heroInvolved === 'killer'
          ? 'rgba(56,189,248,0.75)'
          : item.heroInvolved === 'victim'
            ? 'rgba(244,63,94,0.8)'
            : 'rgba(148,163,184,0.35)';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = item.isBoss ? '#fef08a' : item.heroInvolved === 'killer' ? '#7dd3fc' : '#f1f5f9';
      ctx.fillText(txt, rx + rowW / 2, fy + kfH / 2 + 0.5, rowW - Math.round(16 * gs));
      fy += kfH + kfGap;
    }

    // 8f. Multi-Kill Streak Banner (brief center-top pop)
    if (bh.streakLabel) {
      const sbFont = Math.max(16, Math.round(34 * gs));
      ctx.font = `900 ${sbFont}px sans-serif`;
      const sbW = Math.min(w * 0.72, ctx.measureText(bh.streakLabel).width + Math.round(64 * gs));
      const sbH = Math.round(54 * gs);
      const sbX = w / 2 - sbW / 2;
      const sbY = g.streakCenterY - sbH / 2;
      ctx.shadowColor = 'rgba(245, 158, 11, 0.65)';
      ctx.shadowBlur = Math.round(24 * gs);
      drawChamferRect(sbX, sbY, sbW, sbH, Math.round(16 * gs));
      ctx.fillStyle = 'rgba(124, 29, 29, 0.92)';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = Math.max(2, Math.round(4 * gs));
      ctx.strokeStyle = '#fde047';
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bh.streakLabel, w / 2, sbY + sbH / 2 + 1);
    }

    // 8g. Active World Event Alert (AIRDROP / METEOR) right above Weapon Card
    if (bh.activeEventBadge) {
      const ev = bh.activeEventBadge;
      const evText = ev.distM !== null ? `${ev.label}  ${ev.distM}M` : ev.label;
      const evFont = Math.max(10, Math.round(17 * gs));
      ctx.font = `900 ${evFont}px monospace`;
      const evW = ctx.measureText(evText).width + Math.round(34 * gs);
      const evH = Math.round(34 * gs);
      const evX = g.weaponX + g.weaponW - evW;
      drawChamferRect(evX, g.eventBadgeY, evW, evH, Math.round(9 * gs));
      ctx.fillStyle = 'rgba(8, 13, 22, 0.90)';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, Math.round(2.5 * gs));
      ctx.strokeStyle = ev.color;
      ctx.stroke();
      ctx.fillStyle = ev.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(evText, evX + evW / 2, g.eventBadgeY + evH / 2 + 0.5);
    }

    // 8h. Bottom-Right Weapon Loadout Card (active weapon silhouette, category, damage pips, cooldown bar, TGT dist)
    if (bh.weaponHud) {
      const wp = bh.weaponHud;
      const ready = wp.cooldownPct >= 99;
      drawChamferRect(g.weaponX, g.weaponY, g.weaponW, g.weaponH, Math.round(18 * gs));
      ctx.fillStyle = 'rgba(8, 13, 22, 0.90)';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, Math.round(2.8 * gs));
      ctx.strokeStyle = ready ? 'rgba(56, 189, 248, 0.72)' : 'rgba(148, 163, 184, 0.4)';
      ctx.stroke();

      const wpPad = Math.round(18 * gs);
      const wRow1Y = g.weaponY + Math.round(22 * gs);
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${Math.max(9, Math.round(15 * gs))}px monospace`;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(wp.category, g.weaponX + wpPad, wRow1Y);
      ctx.textAlign = 'right';
      ctx.fillStyle = ready ? '#6ee7b7' : '#fde047';
      ctx.fillText(ready ? 'READY' : `${wp.cooldownPct}%`, g.weaponX + g.weaponW - wpPad, wRow1Y);

      // Minimal stylized weapon silhouette on left
      const sx = g.weaponX + wpPad;
      const sy = g.weaponY + Math.round(54 * gs);
      ctx.fillStyle = wp.color;
      drawRoundedRect(ctx, sx, sy - Math.round(10 * gs), Math.round(84 * gs), Math.round(16 * gs), Math.round(4 * gs));
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(sx + Math.round(18 * gs), sy + Math.round(6 * gs), Math.round(14 * gs), Math.round(12 * gs));
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx + Math.round(84 * gs), sy - Math.round(6 * gs), Math.round(14 * gs), Math.round(8 * gs));

      // Weapon Name + Damage pips on right
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(12, Math.round(23 * gs))}px sans-serif`;
      ctx.fillText(wp.name, g.weaponX + g.weaponW - wpPad, sy - Math.round(4 * gs), g.weaponW - wpPad * 2 - Math.round(104 * gs));
      const pipW = Math.round(16 * gs);
      const pipH = Math.round(7 * gs);
      const pipGap = Math.round(4 * gs);
      const pipStartX = g.weaponX + g.weaponW - wpPad - (5 * pipW + 4 * pipGap);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i < wp.damageRating ? wp.color : 'rgba(71, 85, 105, 0.7)';
        ctx.fillRect(pipStartX + i * (pipW + pipGap), sy + Math.round(10 * gs), pipW, pipH);
      }

      // Charge / Cooldown Bar
      const cbY = g.weaponY + g.weaponH - Math.round(36 * gs);
      const cbW = g.weaponW - wpPad * 2;
      const cbH = Math.max(6, Math.round(10 * gs));
      drawRoundedRect(ctx, g.weaponX + wpPad, cbY, cbW, cbH, Math.round(3 * gs));
      ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
      ctx.fill();
      if (wp.cooldownPct > 0) {
        drawRoundedRect(ctx, g.weaponX + wpPad, cbY, Math.max(cbH, Math.round((cbW * wp.cooldownPct) / 100)), cbH, Math.round(3 * gs));
        ctx.fillStyle = ready ? '#22d3ee' : wp.color;
        ctx.fill();
      }

      // Bottom ROF & Target Distance line
      const wRowBotY = g.weaponY + g.weaponH - Math.round(14 * gs);
      ctx.font = `800 ${Math.max(9, Math.round(14 * gs))}px monospace`;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`ROF x${wp.fireRateMult.toFixed(1)}`, g.weaponX + wpPad, wRowBotY);
      ctx.textAlign = 'right';
      ctx.fillStyle = wp.lockedDistM !== null ? '#fde047' : '#64748b';
      ctx.fillText(
        wp.lockedDistM !== null ? `TGT ${wp.lockedDistM}M` : 'SCANNING',
        g.weaponX + g.weaponW - wpPad,
        wRowBotY,
      );
    }

    ctx.restore();
  }
}

