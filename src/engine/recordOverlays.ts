import type { SpellingHudState } from '../components/SpellingPanel.tsx';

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
  battleHud?: {
    username: string;
    hpPct: number;
    kills: number;
    wave: number;
    mode: string;
    enemiesLeft: number;
  } | null;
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

  // 8. Compact Battle Top HUD (custom username, HP bar, Kills, Wave/Mode) — zero Indonesian text
  if (state.battleHud) {
    const bh = state.battleHud;
    const hpClamped = Math.max(0, Math.min(100, Math.round(bh.hpPct)));
    const hpColor = hpClamped > 55 ? '#22c55e' : hpClamped > 25 ? '#f59e0b' : '#f43f5e';
    const barW = Math.min(m.contentMaxW, Math.round((state.isPortrait ? 920 : 860) * s));
    const barH = Math.round((state.isPortrait ? 104 : 82) * s);
    const bx = m.centerX - barW / 2;
    const by = state.isPortrait ? Math.round(h * 0.048) : Math.round(h * 0.032);
    const padX = Math.round(24 * s);
    const radius = Math.round(barH * 0.32);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.48)';
    ctx.shadowBlur = Math.round(18 * s);
    drawRoundedRect(ctx, bx, by, barW, barH, radius);
    ctx.fillStyle = 'rgba(9, 14, 24, 0.84)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.5, Math.round(3 * s));
    ctx.strokeStyle = hpClamped > 25 ? 'rgba(148, 163, 184, 0.45)' : 'rgba(244, 63, 94, 0.9)';
    ctx.stroke();

    const rowY = by + barH * 0.36;
    const hpTrackY = by + barH * 0.67;
    const hpTrackH = Math.max(8, Math.round(barH * 0.2));
    const hpTrackW = barW - padX * 2;
    const hpTrackX = bx + padX;

    // Username + Mode/Wave tag on left
    const tagFont = Math.max(13, Math.round(barH * 0.27));
    const rawUser = bh.username.trim();
    const displayUser = rawUser ? rawUser.toUpperCase() : 'PLAYER';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 ${tagFont}px sans-serif`;
    ctx.fillText(`@${displayUser}`, hpTrackX, rowY, hpTrackW * 0.48);

    // Kill badge + Enemies left + Wave/Mode pill on right
    const badgeFont = Math.max(12, Math.round(barH * 0.24));
    ctx.textAlign = 'right';
    ctx.font = `900 ${badgeFont}px sans-serif`;
    const modeTag = bh.mode === 'chase' ? 'CHASE' : bh.mode === 'boss' ? 'BOSS' : `W${Math.max(1, bh.wave)}`;
    const rightSummary = `KO ${bh.kills}   •   ${bh.enemiesLeft} LEFT   •   ${modeTag}`;
    ctx.fillStyle = '#fde68a';
    ctx.fillText(rightSummary, bx + barW - padX, rowY, hpTrackW * 0.56);

    // HP bar background track
    drawRoundedRect(ctx, hpTrackX, hpTrackY, hpTrackW, hpTrackH, hpTrackH / 2);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
    ctx.fill();

    // HP bar fill
    if (hpClamped > 0) {
      const fillW = Math.max(hpTrackH, Math.round((hpTrackW * hpClamped) / 100));
      drawRoundedRect(ctx, hpTrackX, hpTrackY, fillW, hpTrackH, hpTrackH / 2);
      ctx.fillStyle = hpColor;
      ctx.fill();
    }

    // HP% crisp label inside track right-aligned
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(10, Math.round(hpTrackH * 0.78))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`${hpClamped}%`, m.centerX, hpTrackY + hpTrackH / 2 + 0.5);
    ctx.restore();
  }
}

