import * as THREE from 'three';
import type { EngineSoundClass } from '../sim/types.ts';
import { getLetterNoteFreq, getShapeLabel, getShapeNoteFreq, normalizeAlphabetLetter } from '../sim/pluggable.ts';
import { getAnimalEduInfo, getNumberNoteFreq, getNumberWordEn, getNumberWordId, normalizeNumberValue } from '../sim/edu.ts';
import { GLOBAL_LANGUAGES, getPhonicsInfo, type GlobalLangCode } from '../sim/studioPro.ts';

export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private started = false;
  private muted = false;
  private masterVol = 0.7;
  private engineVol = 0.45;
  private sfxVol = 0.7;
  private ambientVol = 0.2;
  private musicVol = 0.55;
  private currentClass: EngineSoundClass = 'truck';
  private hornOsc: OscillatorNode | null = null;
  private hornGain: GainNode | null = null;
  private lastTickTime = 0;
  private autoDucking = true;
  private musicPlaying = false;
  private speechDuckUntil = 0;
  private limiter: DynamicsCompressorNode | null = null;
  private sfxGainNode: GainNode | null = null;
  private sfxLimiter: DynamicsCompressorNode | null = null;
  private lastWeaponSfxAt = 0;
  private lastExplosionSfxAt = 0;
  private lastWaterSfxAt = 0;
  private activeWeaponVoices = 0;
  private activeExplosionVoices = 0;

  // Custom playlist audio element & WebM recording audio tap
  private musicEl: HTMLAudioElement | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private musicSourceMap = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();

  public unlock(): void {
    if (this.started) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      // Soft limiter prevents loud spikes for kids' ears
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -8;
      this.limiter.knee.value = 18;
      this.limiter.ratio.value = 8;
      this.limiter.attack.value = 0.005;
      this.limiter.release.value = 0.15;
      this.masterGain.connect(this.limiter);
      this.limiter.connect(this.ctx.destination);
      // Dedicated SFX limiter bus so overlapping gunshots/explosions NEVER clip, echo, or distort
      this.sfxGainNode = this.ctx.createGain();
      this.sfxGainNode.gain.value = 0.72;
      this.sfxLimiter = this.ctx.createDynamicsCompressor();
      this.sfxLimiter.threshold.value = -14;
      this.sfxLimiter.knee.value = 6;
      this.sfxLimiter.ratio.value = 16;
      this.sfxLimiter.attack.value = 0.002;
      this.sfxLimiter.release.value = 0.08;
      this.sfxGainNode.connect(this.sfxLimiter);
      this.sfxLimiter.connect(this.masterGain);
      // Parallel audio tap feeding MediaRecorder so recorded WebM videos capture full studio sound!
      if (typeof this.ctx.createMediaStreamDestination === 'function') {
        this.recordDest = this.ctx.createMediaStreamDestination();
        this.limiter.connect(this.recordDest);
      }

      // Engine synth
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 320;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.value = 27.5;

      this.engineOsc.connect(this.engineFilter);
      this.engineSubOsc.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.engineOsc.start();
      this.engineSubOsc.start();

      // Gentle ambient wind noise
      const bufSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      this.ambientFilter = this.ctx.createBiquadFilter();
      this.ambientFilter.type = 'bandpass';
      this.ambientFilter.frequency.value = 380;
      this.ambientFilter.Q.value = 0.7;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambientVol * 0.08;

      noiseSrc.connect(this.ambientFilter);
      this.ambientFilter.connect(this.ambientGain);
      this.ambientGain.connect(this.masterGain);
      noiseSrc.start();

      this.started = true;
      if (this.musicEl) {
        this.connectMusicElementToGraph(this.musicEl);
      }
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  private connectMusicElementToGraph(el: HTMLAudioElement): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.musicSourceMap.has(el)) return;
    try {
      const src = this.ctx.createMediaElementSource(el);
      src.connect(this.masterGain);
      this.musicSourceMap.set(el, src);
      // masterGain now controls mute/master volume for this element so avoid double-muting
      el.muted = false;
    } catch {
      // Element may already be bound or cross-origin restricted; leave direct element playback intact
    }
  }

  /**
   * Returns live audio tracks capturing the full mixed studio audio graph
   * (engine, SFX, chimes, fireworks, birthday song, ambient, local playlist music)
   * for muxing into MediaRecorder WebM streams.
   */
  public getRecordingAudioTracks(): MediaStreamTrack[] {
    this.unlock();
    if (!this.recordDest) return [];
    return this.recordDest.stream.getAudioTracks().filter((t) => t.readyState === 'live');
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.04);
    }
    if (this.musicEl && !this.musicSourceMap.has(this.musicEl)) {
      this.musicEl.muted = muted;
    }
  }

  public setVolumes(opts: {
    master?: number;
    engine?: number;
    sfx?: number;
    ambient?: number;
    music?: number;
  }): void {
    if (opts.engine !== undefined) this.engineVol = opts.engine;
    if (opts.sfx !== undefined) this.sfxVol = opts.sfx;
    if (opts.ambient !== undefined) {
      this.ambientVol = opts.ambient;
      if (this.ambientGain && this.ctx) {
        this.ambientGain.gain.setTargetAtTime(this.ambientVol * 0.09, this.ctx.currentTime, 0.08);
      }
    }
    if (opts.music !== undefined) {
      this.musicVol = opts.music;
      if (this.musicEl) this.musicEl.volume = Math.max(0, Math.min(1, opts.music));
    }
    if (opts.master !== undefined) {
      this.masterVol = opts.master;
      if (this.masterGain && this.ctx && !this.muted) {
        this.masterGain.gain.setTargetAtTime(opts.master, this.ctx.currentTime, 0.04);
      }
    }
  }

  public setAutoDucking(enabled: boolean): void {
    this.autoDucking = enabled;
  }

  public setMusicPlaying(playing: boolean): void {
    this.musicPlaying = playing;
  }

  private isSpeechDucking(): boolean {
    return this.autoDucking && performance.now() < this.speechDuckUntil;
  }

  private getDuckFactor(): number {
    if (!this.autoDucking) return 1.0;
    if (performance.now() < this.speechDuckUntil) return 0.22;
    return this.musicPlaying ? 0.35 : 1.0;
  }

  private applyMusicDuckVolume(): void {
    if (!this.musicEl) return;
    const duck = this.isSpeechDucking() ? 0.28 : 1.0;
    this.musicEl.volume = Math.max(0, Math.min(1, this.musicVol * duck));
  }

  public setEngineClass(cls: EngineSoundClass): void {
    this.currentClass = cls;
    if (!this.engineOsc || !this.engineSubOsc) return;
    if (cls === 'truck' || cls === 'tractor') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'square';
    } else if (cls === 'aircraft' || cls === 'heli') {
      this.engineOsc.type = 'triangle';
      this.engineSubOsc.type = 'sawtooth';
    } else {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
    }
  }

  public updateEngine(active: boolean, speedAbs: number, maxSpeed: number): void {
    if (!this.started || !this.ctx || !this.engineGain || !this.engineOsc || !this.engineSubOsc || !this.engineFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }

    const ratio = Math.min(1.4, speedAbs / Math.max(5, maxSpeed));
    let baseFreq = 62;
    let maxFreq = 165;
    let filterBase = 260;

    if (this.currentClass === 'truck') {
      baseFreq = 42;
      maxFreq = 108;
      filterBase = 210;
    } else if (this.currentClass === 'tractor') {
      baseFreq = 32;
      maxFreq = 78;
      filterBase = 175;
    } else if (this.currentClass === 'aircraft') {
      baseFreq = 95;
      maxFreq = 240;
      filterBase = 520;
    } else if (this.currentClass === 'heli') {
      baseFreq = 22;
      maxFreq = 48;
      filterBase = 180;
    }

    const f = baseFreq + (maxFreq - baseFreq) * ratio;
    this.engineOsc.frequency.setTargetAtTime(f, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(f * 0.5, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(filterBase + ratio * 650, now, 0.06);
    this.engineGain.gain.setTargetAtTime(
      Math.max(0.008, (0.04 + ratio * 0.085) * this.engineVol * this.getDuckFactor()),
      now,
      0.08,
    );
    this.applyMusicDuckVolume();
  }

  public setHorn(on: boolean): void {
    if (on) {
      this.unlock();
      if (!this.ctx || !this.masterGain || this.hornOsc) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const isHeavy = this.currentClass === 'truck' || this.currentClass === 'tractor';
      osc.type = isHeavy ? 'sawtooth' : 'square';
      osc.frequency.value = isHeavy ? 185 : 392;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = isHeavy ? 620 : 1200;
      gain.gain.value = 0.14 * this.sfxVol;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      this.hornOsc = osc;
      this.hornGain = gain;
    } else if (this.hornOsc && this.hornGain && this.ctx) {
      try {
        this.hornGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
        this.hornOsc.stop(this.ctx.currentTime + 0.08);
      } catch {
        // ignore
      }
      this.hornOsc = null;
      this.hornGain = null;
    }
  }

  public playImpact(strength = 0.6): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140 * (0.9 + Math.random() * 0.2), now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    gain.gain.setValueAtTime(Math.min(0.24, strength * 0.22 * this.sfxVol * this.getDuckFactor()), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playGateDing(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 gentle chime
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.11 * this.sfxVol * this.getDuckFactor(), now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.36);
    });
  }

  public playPop(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
    gain.gain.setValueAtTime(0.1 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playBoing(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.25);
    gain.gain.setValueAtTime(0.12 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playTrampolineBoing(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.4);
    gain.gain.setValueAtTime(0.2 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playDominoClack(chainStep = 0): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    // Playful ascending wooden marimba-like clack along domino chains
    const semitones = Math.min(18, Math.max(0, chainStep));
    const baseFreq = 320 * Math.pow(2, semitones / 12);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.4, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.06);
    gain.gain.setValueAtTime(0.16 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playSwingGateWhoosh(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.28);
    gain.gain.setValueAtTime(0.12 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playFoamWashBubbles(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523, 659, 784, 1046];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.8, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.09);
      gain.gain.setValueAtTime(0.11 * this.sfxVol * this.getDuckFactor(), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  private lastCrashAt = 0;
  private lastScreamAt = 0;
  private lastLetterVoiceAt = 0;

  public playCrash(strength = 0.7): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCrashAt < 0.16) return;
    this.lastCrashAt = now;
    const s = Math.max(0.25, Math.min(1, strength));
    // Metallic crunch noise burst
    const len = Math.floor(this.ctx.sampleRate * 0.22);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(750 + s * 450, now);
    bp.Q.value = 1.1;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.22 * s * this.sfxVol * this.getDuckFactor(), now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
    // Low chassis thud
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.18);
    g.gain.setValueAtTime(0.18 * s * this.sfxVol * this.getDuckFactor(), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playCartoonScream(kind: 'human' | 'animal'): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastScreamAt < 0.35) return;
    this.lastScreamAt = now;

    // Expressive kid-safe cartoon yelp/scream (formant sweep + vibrato)
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (kind === 'human') {
      // Funny "WHOA-aaaah!" cartoon yell
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.48);
      lfo.frequency.value = 18;
      lfoGain.gain.value = 26;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350, now);
      filter.frequency.exponentialRampToValueAtTime(780, now + 0.48);
      filter.Q.value = 2.4;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16 * this.sfxVol * this.getDuckFactor(), now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    } else {
      // Cute funny animal "EEEK/MOO-eep!" yelp
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(560 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(410, now + 0.34);
      lfo.frequency.value = 24;
      lfoGain.gain.value = 34;
      filter.type = 'bandpass';
      filter.frequency.value = 1650;
      filter.Q.value = 2.8;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15 * this.sfxVol * this.getDuckFactor(), now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    }

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    lfo.start(now);
    const stopAt = kind === 'human' ? now + 0.52 : now + 0.38;
    osc.stop(stopAt);
    lfo.stop(stopAt);
  }

  private playEduChime(freq: number): void {
    if (!this.started || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16 * this.sfxVol * this.getDuckFactor(), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.38);
    overtone.stop(now + 0.38);
  }

  private ttsSuppressed = false;

  /** Suppress all TTS announcements (e.g. during Mode Tempur) while keeping weapon & explosion SFX active. */
  public setTtsSuppressed(suppressed: boolean): void {
    this.ttsSuppressed = suppressed;
    if (suppressed && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors
      }
      this.speechDuckUntil = 0;
      this.applyMusicDuckVolume();
    }
  }

  private speakEdu(text: string, lang: 'en' | 'id' = 'en'): void {
    if (this.ttsSuppressed) return;
    // Duck music & engine firmly while educational speech plays so English/ID pronunciation stays crystal clear
    const estMs = Math.max(1200, Math.min(3400, 900 + text.length * 85));
    this.speechDuckUntil = performance.now() + estMs;
    this.applyMusicDuckVolume();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices();
      if (lang === 'id') {
        const idVoice = voices.find((v) => /^id\b/i.test(v.lang));
        if (idVoice) {
          utter.voice = idVoice;
          utter.lang = idVoice.lang;
        } else {
          utter.lang = 'id-ID';
        }
      } else {
        const enUsVoice = voices.find((v) => /^en-US\b/i.test(v.lang));
        const enVoice = enUsVoice ?? voices.find((v) => /^en\b/i.test(v.lang));
        if (enVoice) {
          utter.voice = enVoice;
          utter.lang = enVoice.lang;
        } else {
          utter.lang = 'en-US';
        }
      }
      utter.volume = Math.max(0, Math.min(1, this.masterVol * Math.max(0.7, this.sfxVol) * 1.1));
      utter.rate = text.length > 1 ? 0.92 : 0.94;
      utter.pitch = 1.1;
      utter.onend = () => {
        this.speechDuckUntil = 0;
        this.applyMusicDuckVolume();
      };
      utter.onerror = () => {
        this.speechDuckUntil = 0;
        this.applyMusicDuckVolume();
      };
      synth.speak(utter);
    } catch {
      // Ignore TTS failure in headless/restricted browsers; chime already played
    }
  }

  /**
   * Speaks the exact hit alphabet letter (A–Z) in EN (default) or ID
   * layered with a cheerful xylophone chime note so it always sounds lively even without TTS voices.
   */
  public playLetterVoice(rawLetter: string, lang: 'en' | 'id' = 'en'): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLetterVoiceAt < 260) return;
    this.lastLetterVoiceAt = nowMs;

    const letter = normalizeAlphabetLetter(rawLetter);
    this.playEduChime(getLetterNoteFreq(letter));
    this.speakEdu(letter, lang);
  }

  /**
   * Plays a joyful rising fanfare chime and speaks the complete spelled word (e.g. "ARKA!").
   */
  public playWordVoice(word: string, lang: 'en' | 'id' = 'en'): void {
    if (this.muted) return;
    const clean = word.trim().toUpperCase();
    if (!clean) return;
    if (this.started && this.ctx && this.masterGain) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = this.ctx.currentTime + idx * 0.085;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.14 * this.sfxVol * this.getDuckFactor(), t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.44);
      });
    }
    this.speakEdu(clean.toLowerCase(), lang);
  }

  /**
   * Speaks the English geometric shape name ("Triangle", "Sphere", "Cube", "Star", etc.)
   * layered with a tuned xylophone chime for global kids education.
   */
  public playShapeVoice(rawShape: string): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLetterVoiceAt < 260) return;
    this.lastLetterVoiceAt = nowMs;

    const label = getShapeLabel(rawShape);
    this.playEduChime(getShapeNoteFreq(rawShape));
    this.speakEdu(label, 'en');
  }

  /** Speaks numbers 1–20 ("One".."Twenty" or "Satu".."Dua Puluh") with tuned marimba chime. */
  public playNumberVoice(rawNum: string | number, lang: 'en' | 'id' = 'en'): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLetterVoiceAt < 260) return;
    this.lastLetterVoiceAt = nowMs;

    const n = normalizeNumberValue(rawNum);
    this.playEduChime(getNumberNoteFreq(n));
    this.speakEdu(lang === 'id' ? getNumberWordId(n) : getNumberWordEn(n), lang);
  }

  /** Speaks educational animal name & sound ("Cow! Moo!", "Dog! Woof!", etc.). */
  public playAnimalVoice(assetId: string, lang: 'en' | 'id' = 'en'): void {
    if (this.muted) return;
    const info = getAnimalEduInfo(assetId);
    if (!info) {
      this.playCartoonScream('animal');
      return;
    }
    this.playEduChime(info.pitchHz * 1.5);
    this.speakEdu(lang === 'id' ? info.voiceLineId : info.voiceLineEn, lang);
  }

  /** Speaks any short educational phrase (e.g. "Blue Dump Truck!", "Where is the Star?"). */
  public playPhraseVoice(text: string, lang: 'en' | 'id' = 'en'): void {
    if (this.muted || !text.trim()) return;
    this.speakEdu(text, lang);
  }

  /** Sparkly rising arpeggio for Color Tunnel / Car Wash repaint events. */
  public playTunnelWashChime(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 987.77, 1318.5];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.055);
      gain.gain.setValueAtTime(0.001, now + i * 0.055);
      gain.gain.linearRampToValueAtTime(0.11 * this.sfxVol, now + i * 0.055 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.36);
    });
  }

  /** Cheerful celebratory chime when viewer/driver finds the Quiz target. */
  public playQuizSuccessFanfare(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [587.33, 739.99, 880, 1174.66];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      gain.gain.setValueAtTime(0.14 * this.sfxVol, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.42);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.44);
    });
  }

  /** #29 Multi-language global TTS speech with music auto-ducking. */
  public playGlobalSpeech(text: string, langCode: GlobalLangCode = 'en'): void {
    if (this.muted || this.ttsSuppressed || !text.trim()) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      this.speechDuckUntil = performance.now() + 2600;
      this.applyMusicDuckVolume();
      const targetBcp = GLOBAL_LANGUAGES[langCode]?.bcp47 ?? 'en-US';
      const prefix = targetBcp.split('-')[0].toLowerCase();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices();
      const exact = voices.find((v) => v.lang.toLowerCase() === targetBcp.toLowerCase());
      const matched = exact ?? voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (matched) {
        utter.voice = matched;
        utter.lang = matched.lang;
      } else {
        utter.lang = targetBcp;
      }
      utter.volume = Math.max(0, Math.min(1, this.masterVol * Math.max(0.75, this.sfxVol) * 1.1));
      utter.rate = 0.94;
      utter.pitch = 1.08;
      utter.onend = () => {
        this.speechDuckUntil = 0;
        this.applyMusicDuckVolume();
      };
      utter.onerror = () => {
        this.speechDuckUntil = 0;
        this.applyMusicDuckVolume();
      };
      synth.speak(utter);
    } catch {
      // ignore restricted TTS environments
    }
  }

  /** #25 Phonics voice: "A is for Apple!" + tuned chime. */
  public playPhonicsVoice(rawLetter: string, langCode: GlobalLangCode = 'en'): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLetterVoiceAt < 300) return;
    this.lastLetterVoiceAt = nowMs;
    const info = getPhonicsInfo(rawLetter);
    this.playEduChime(getLetterNoteFreq(info.letter));
    this.playGlobalSpeech(info.speechLine, langCode === 'id' ? 'en' : langCode);
  }

  /** #23 Color Sorting Garage celebration chime. */
  public playGarageSuccessChime(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      gain.gain.setValueAtTime(0.13 * this.sfxVol, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.36);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.38);
    });
  }

  /** #24 Ascending marimba pop chime for Counting Physics Drop (1 → 20). */
  public playCountPopChime(n: number): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freq = getNumberNoteFreq(n);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.08);
    gain.gain.setValueAtTime(0.14 * this.sfxVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  /** #33 Cheerful short "Happy Birthday" Web Audio melody. */
  public playBirthdaySongChime(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const melody: [number, number][] = [
      [261.63, 0.2], [261.63, 0.2], [293.66, 0.38], [261.63, 0.38], [349.23, 0.38], [329.63, 0.65],
      [261.63, 0.2], [261.63, 0.2], [293.66, 0.38], [261.63, 0.38], [392.0, 0.38], [349.23, 0.7],
    ];
    let offset = 0;
    for (const [freq, dur] of melody) {
      if (!this.ctx || !this.masterGain) break;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 2, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.12 * this.sfxVol, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur * 0.92);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + dur);
      offset += dur;
    }
  }

  /** Synthesized sky firework pop & crackle boom for Birthday Finale. */
  public playFireworkBurst(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Soft booming thump
    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(160, now);
    boom.frequency.exponentialRampToValueAtTime(42, now + 0.38);
    boomGain.gain.setValueAtTime(0.24 * this.sfxVol, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    boom.connect(boomGain);
    boomGain.connect(this.masterGain);
    boom.start(now);
    boom.stop(now + 0.44);

    // Sparkling crackle chimes high in the sky
    const sparkleNotes = [1046.5, 1318.5, 1567.98, 1760, 2093];
    sparkleNotes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + 0.04 + idx * 0.055;
      const s = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      s.type = 'triangle';
      s.frequency.setValueAtTime(f + Math.random() * 90, t);
      sg.gain.setValueAtTime(0.001, t);
      sg.gain.linearRampToValueAtTime(0.08 * this.sfxVol, t + 0.01);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      s.connect(sg);
      sg.connect(this.masterGain);
      s.start(t);
      s.stop(t + 0.3);
    });
  }

  /** Heavy procedural vehicle explosion boom with polyphony cap & limiter so many enemies never distort. */
  public playExplosion(strength = 0.9, opts?: { priority?: boolean; distanceScale?: number }): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const priority = Boolean(opts?.priority);
    const distScale = Math.max(0, Math.min(1, opts?.distanceScale ?? 1));
    if (distScale <= 0.05) return;
    if (!priority && (now - this.lastExplosionSfxAt < 0.24 || this.activeExplosionVoices >= 2)) return;
    if (priority && now - this.lastExplosionSfxAt < 0.09) return;
    this.lastExplosionSfxAt = now;
    this.activeExplosionVoices += 1;

    const bus = this.sfxGainNode ?? this.masterGain;
    const voiceAtten = 1 / Math.sqrt(this.activeExplosionVoices);
    const s = Math.max(0.25, Math.min(1.0, strength)) * distScale * voiceAtten;

    // Deep sub-bass boom (tight tail avoids mud/echo during busy fights)
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(112, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.44);
    const lowFilter = this.ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.setValueAtTime(240, now);
    lowFilter.frequency.exponentialRampToValueAtTime(65, now + 0.42);
    subGain.gain.setValueAtTime(0.22 * s * this.sfxVol, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    sub.connect(lowFilter);
    lowFilter.connect(subGain);
    subGain.connect(bus);
    sub.onended = () => {
      this.activeExplosionVoices = Math.max(0, this.activeExplosionVoices - 1);
    };
    sub.start(now);
    sub.stop(now + 0.48);

    // Crisp blast crackle tail
    const len = Math.floor(this.ctx.sampleRate * 0.38);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.24));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const band = this.ctx.createBiquadFilter();
    band.type = 'lowpass';
    band.frequency.setValueAtTime(1500, now);
    band.frequency.exponentialRampToValueAtTime(240, now + 0.36);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.18 * s * this.sfxVol, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.37);
    noise.connect(band);
    band.connect(nGain);
    nGain.connect(bus);
    noise.start(now);
  }

  /** Subtle warm fire crackle tick for burning vehicles. */
  public playFireCrackle(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.055);
    gain.gain.setValueAtTime(0.04 * this.sfxVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Alternating kids-safe emergency siren pulse for police car, fire truck, and ambulance. */
  public playSirenPulse(kind: 'police_car' | 'fire_truck' | 'ambulance' = 'police_car'): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = kind === 'fire_truck' ? 'triangle' : 'sine';
    const lo = kind === 'fire_truck' ? 520 : kind === 'ambulance' ? 590 : 660;
    const hi = kind === 'fire_truck' ? 760 : kind === 'ambulance' ? 840 : 940;
    osc.frequency.setValueAtTime(lo, now);
    osc.frequency.linearRampToValueAtTime(hi, now + 0.18);
    osc.frequency.linearRampToValueAtTime(lo, now + 0.36);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055 * this.sfxVol * this.getDuckFactor(), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  /** Pressurized water hose whoosh while a fire truck extinguishes flames. */
  public playWaterSpray(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastWaterSfxAt < 0.16) return;
    this.lastWaterSfxAt = now;
    const bufLen = Math.floor(this.ctx.sampleRate * 0.18);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * 0.85;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650 + Math.random() * 350, now);
    filter.Q.value = 0.85;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06 * this.sfxVol * this.getDuckFactor(), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGainNode ?? this.masterGain);
    src.start(now);
  }

  /** Soft deep rolling thunder rumble during lightning strikes. */
  public playThunder(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bufLen = Math.floor(this.ctx.sampleRate * 1.15);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.pow(1 - i / bufLen, 1.8);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(165, now);
    filter.frequency.exponentialRampToValueAtTime(52, now + 1.1);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.12);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  /** Distinct procedural weapon fire audio tailored per vehicle weapon archetype. */
  public playWeaponFire(
    kind:
      | 'boulder_cannon'
      | 'crate_mortar'
      | 'sonic_pulse'
      | 'harpoon_rail'
      | 'twin_plasma'
      | 'water_cannon'
      | 'emp_burst'
      | 'heal_wave'
      | 'hay_launcher'
      | 'seismic_slam'
      | 'dual_mg'
      | 'heat_missile'
      | 'air_rocket'
      | 'laser_beam'
      | 'naval_cannon'
      | 'bazoka_blok'
      | 'lava_breath'
      | 'biker_smg'
      | 'sniper_rail'
      | 'energy_bolt',
    opts?: { priority?: boolean; distanceScale?: number },
  ): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    if (kind === 'water_cannon') {
      this.playWaterSpray();
      return;
    }
    const now = this.ctx.currentTime;
    const priority = Boolean(opts?.priority);
    const distScale = Math.max(0, Math.min(1, opts?.distanceScale ?? 1));
    if (distScale <= 0.05) return;
    if (!priority && (now - this.lastWeaponSfxAt < 0.115 || this.activeWeaponVoices >= 3)) return;
    if (priority && now - this.lastWeaponSfxAt < 0.055) return;
    this.lastWeaponSfxAt = now;
    this.activeWeaponVoices += 1;

    const voiceAtten = 1 / Math.sqrt(this.activeWeaponVoices);
    const vol = this.sfxVol * this.getDuckFactor() * distScale * voiceAtten;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.sfxGainNode ?? this.masterGain);
    osc.onended = () => {
      this.activeWeaponVoices = Math.max(0, this.activeWeaponVoices - 1);
    };

    if (kind === 'dual_mg' || kind === 'biker_smg') {
      osc.type = 'sawtooth';
      const baseFreq = kind === 'biker_smg' ? 280 : 240;
      osc.frequency.setValueAtTime(baseFreq + Math.random() * 65, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.085);
      gain.gain.setValueAtTime(0.15 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (kind === 'sniper_rail') {
      // Sharp supersonic sniper crack + resonant tail
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.19);
      gain.gain.setValueAtTime(0.28 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (kind === 'lava_breath') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.36);
      gain.gain.setValueAtTime(0.26 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (kind === 'bazoka_blok') {
      // Deep roaring RPG bazooka launch thump + whoosh sweep
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
      gain.gain.setValueAtTime(0.32 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      osc.start(now);
      osc.stop(now + 0.48);
    } else if (kind === 'naval_cannon') {
      // Deep booming ship cannon blast
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.42);
      gain.gain.setValueAtTime(0.32 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.48);
    } else if (kind === 'twin_plasma' || kind === 'energy_bolt') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
      gain.gain.setValueAtTime(0.11 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === 'laser_beam') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(1240, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.24);
      gain.gain.setValueAtTime(0.095 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (kind === 'emp_burst') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.42);
      gain.gain.setValueAtTime(0.22 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (kind === 'sonic_pulse') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.55);
      gain.gain.setValueAtTime(0.26 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (kind === 'heal_wave') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.32);
      gain.gain.setValueAtTime(0.14 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (kind === 'heat_missile' || kind === 'air_rocket') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(420, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.38);
      gain.gain.setValueAtTime(0.14 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.42);
    } else {
      // Heavy cannon / mortar / boulder / harpoon / hay / seismic slam
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'harpoon_rail' ? 480 : 155, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.34);
      gain.gain.setValueAtTime(0.28 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now);
      osc.stop(now + 0.38);
    }
  }

  public playUiClick(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 540;
    gain.gain.setValueAtTime(0.045 * this.sfxVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public tickTurnSignal(active: boolean, elapsedSec: number): void {
    if (!active || !this.started || !this.ctx || !this.masterGain || this.muted) return;
    if (elapsedSec - this.lastTickTime >= 0.45) {
      this.lastTickTime = elapsedSec;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 780;
      gain.gain.setValueAtTime(0.018 * this.sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.03);
    }
  }

  public attachMusicElement(el: HTMLAudioElement | null): void {
    this.musicEl = el;
    if (el) {
      el.volume = this.musicVol;
      if (this.started) {
        this.connectMusicElementToGraph(el);
      } else {
        el.muted = this.muted;
      }
    }
  }

  public dispose(): void {
    this.setHorn(false);
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.started = false;
  }
}

export interface EngineAudioCandidate {
  soundClass: EngineSoundClass;
  speedAbs: number;
  maxSpeed: number;
  isCharacter?: boolean;
}

export interface ActiveEngineDecision {
  active: boolean;
  soundClass: EngineSoundClass;
  speedAbs: number;
  maxSpeed: number;
}

/**
 * Picks the best WebM MediaRecorder MIME type with Opus audio support first
 * so recorded videos always preserve synchronized sound.
 */
export function pickRecordMimeType(isSupported: (mime: string) => boolean): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (isSupported(mime)) return mime;
  }
  return 'video/webm';
}

export interface RecordMimeSelection {
  mimeType: string;
  format: 'mp4' | 'webm';
  fellBack: boolean;
}

/** Ordered MediaRecorder MIME candidates prioritizing genuine Canva-ready MP4 H.264/AAC first */
export function getRecordMimeCandidates(preferredFormat: 'mp4' | 'webm'): string[] {
  const mp4Candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1.4D401F,mp4a.40.2',
    'video/mp4;codecs=avc1.640028,mp4a.40.2',
    'video/mp4;codecs=avc1.42001E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1,opus',
    'video/mp4;codecs=avc1',
    'video/mp4;codecs=vp9,opus',
    'video/mp4',
  ];
  const webmCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  return preferredFormat === 'mp4' ? [...mp4Candidates, ...webmCandidates] : [...webmCandidates];
}

/**
 * Picks the best supported MediaRecorder MIME type matching preferred format ('mp4' | 'webm').
 * Never fakes an MP4 extension if the browser only supports WebM.
 */
export function pickRecordMimeTypeForFormat(
  isSupported: (mime: string) => boolean,
  preferredFormat: 'mp4' | 'webm',
): RecordMimeSelection {
  const candidates = getRecordMimeCandidates(preferredFormat);
  for (const mime of candidates) {
    if (isSupported(mime)) {
      const actualFormat: 'mp4' | 'webm' = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
      return {
        mimeType: mime,
        format: actualFormat,
        fellBack: preferredFormat === 'mp4' && actualFormat !== 'mp4',
      };
    }
  }
  return {
    mimeType: 'video/webm',
    format: 'webm',
    fellBack: preferredFormat === 'mp4',
  };
}

/**
 * Unified engine sound arbiter across Manual, Spelling (Mode Eja/Baca),
 * Auto-Track/Waypoints (RUN), and Rescue Story modes so autonomous vehicles
 * always emit realistic engine RPM audio instead of going silent.
 */
export function resolveActiveEngineAudio(input: {
  mode: 'editor' | 'play';
  paused: boolean;
  spellingActive: boolean;
  spellingRunner?: EngineAudioCandidate | null;
  rescueActive: boolean;
  rescueActIndex?: number;
  runActive: boolean;
  autoRunMovers: EngineAudioCandidate[];
  manualVehicle?: EngineAudioCandidate | null;
}): ActiveEngineDecision {
  if (input.mode !== 'play') {
    return { active: false, soundClass: 'truck', speedAbs: 0, maxSpeed: 20 };
  }
  if (input.spellingActive && input.spellingRunner) {
    if (input.paused) {
      return {
        active: false,
        soundClass: input.spellingRunner.soundClass,
        speedAbs: 0,
        maxSpeed: Math.max(5, input.spellingRunner.maxSpeed),
      };
    }
    return {
      active: !input.spellingRunner.isCharacter,
      soundClass: input.spellingRunner.soundClass,
      speedAbs: Math.max(0.6, input.spellingRunner.speedAbs),
      maxSpeed: Math.max(5, input.spellingRunner.maxSpeed),
    };
  }
  if (input.rescueActive && !input.paused) {
    const moving = (input.rescueActIndex ?? 0) > 0;
    return {
      active: true,
      soundClass: 'truck',
      speedAbs: moving ? 8.5 : 1.5,
      maxSpeed: 18,
    };
  }
  if (input.runActive && !input.paused && input.autoRunMovers.length > 0) {
    let best = input.autoRunMovers[0];
    for (let i = 1; i < input.autoRunMovers.length; i++) {
      if (input.autoRunMovers[i].speedAbs > best.speedAbs) {
        best = input.autoRunMovers[i];
      }
    }
    if (!best.isCharacter) {
      return {
        active: true,
        soundClass: best.soundClass,
        speedAbs: Math.max(0.6, best.speedAbs),
        maxSpeed: Math.max(5, best.maxSpeed),
      };
    }
  }
  if (input.manualVehicle && !input.manualVehicle.isCharacter) {
    return {
      active: true,
      soundClass: input.manualVehicle.soundClass,
      speedAbs: input.manualVehicle.speedAbs,
      maxSpeed: Math.max(5, input.manualVehicle.maxSpeed),
    };
  }
  return { active: false, soundClass: 'sedan', speedAbs: 0, maxSpeed: 20 };
}

export const _unusedVecRef = new THREE.Vector3();
