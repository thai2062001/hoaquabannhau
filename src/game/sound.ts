class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private lastPlayed: Record<string, number> = {};
  public muted = false;
  public bgmEnabled = true;

  private canPlay(key: string, minGapMs: number): boolean {
    const now = performance.now();
    const prev = this.lastPlayed[key] ?? 0;
    if (now - prev < minGapMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    return buf;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) this.stopBgm();
    return this.muted;
  }

  public toggleBgm(): boolean {
    this.bgmEnabled = !this.bgmEnabled;
    if (!this.bgmEnabled) this.stopBgm();
    else this.startBgm();
    return this.bgmEnabled;
  }

  /** Gentle procedural Japanese Koto/Sakura pentatonic BGM loop */
  public startBgm(): void {
    if (this.muted || !this.bgmEnabled || this.bgmTimer !== null) return;
    // Japanese Hirajoshi/Yo peaceful garden melody (Hz)
    const melody = [
      293.66, 329.63, 392.0, 440.0, 587.33, 440.0, 392.0, 329.63,
      293.66, 392.0, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0,
    ];
    const bass = [146.83, 146.83, 196.0, 196.0, 164.81, 164.81, 146.83, 110.0];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled || document.hidden) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const idx = this.bgmStep % melody.length;

      // Soft plucked koto note
      const note = melody[idx];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, t);
      g.gain.setValueAtTime(0.026, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.44);

      // Warm bass every 2 beats
      if (this.bgmStep % 2 === 0) {
        const bFreq = bass[Math.floor(this.bgmStep / 2) % bass.length];
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bFreq, t);
        bGain.gain.setValueAtTime(0.022, t);
        bGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.72);
        bOsc.connect(bGain).connect(ctx.destination);
        bOsc.start(t);
        bOsc.stop(t + 0.74);
      }

      this.bgmStep++;
    }, 390);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playPlant(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, t);
    sub.frequency.exponentialRampToValueAtTime(75, t + 0.08);
    subGain.gain.setValueAtTime(0.18, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    sub.connect(subGain).connect(ctx.destination);
    sub.start(t);
    sub.stop(t + 0.11);

    const pop = ctx.createOscillator();
    const popGain = ctx.createGain();
    pop.type = 'triangle';
    pop.frequency.setValueAtTime(320, t + 0.015);
    pop.frequency.exponentialRampToValueAtTime(640, t + 0.09);
    popGain.gain.setValueAtTime(0.11, t + 0.015);
    popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    pop.connect(popGain).connect(ctx.destination);
    pop.start(t + 0.015);
    pop.stop(t + 0.14);
  }

  /** Sparkling arpeggio when upgrading a plant to Lv.2 / Lv.3 */
  public playMerge(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.3, 659.3, 784.0, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.04);
      g.gain.setValueAtTime(0.11, t + i * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.04 + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.04);
      osc.stop(t + i * 0.04 + 0.24);
    });
  }

  /** Crisp bamboo spear slash */
  public playSpear(): void {
    if (!this.canPlay('spear', 75)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(2200, t);
    f.frequency.exponentialRampToValueAtTime(750, t + 0.09);
    f.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    n.connect(f).connect(g).connect(ctx.destination);
    n.start(t);
    n.stop(t + 0.11);
  }

  /** Soft golden shimmer for Lotus Healer */
  public playHeal(): void {
    if (!this.canPlay('heal', 140)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [659.3, 987.8].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.06);
      g.gain.setValueAtTime(0.055, t + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.28);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.06);
      osc.stop(t + i * 0.06 + 0.3);
    });
  }

  public playBossSlam(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const sub = ctx.createOscillator();
    const g = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(115, t);
    sub.frequency.exponentialRampToValueAtTime(36, t + 0.36);
    g.gain.setValueAtTime(0.26, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    sub.connect(g).connect(ctx.destination);
    sub.start(t);
    sub.stop(t + 0.4);
  }

  /** High-impact anime katana draw + cherry blossom sonic slash */
  public playKatanaSlash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Metallic katana ring
    [1760, 2637, 3520].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.015);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, t + 0.45);
      g.gain.setValueAtTime(0.08 / (i + 1), t + i * 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.46);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.015);
      osc.stop(t + 0.48);
    });
    // Wind whoosh + bass drop
    const n = ctx.createBufferSource();
    n.buffer = this.getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(3200, t);
    f.frequency.exponentialRampToValueAtTime(420, t + 0.25);
    f.Q.value = 1.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    n.connect(f).connect(ng).connect(ctx.destination);
    n.start(t);
    n.stop(t + 0.3);

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, t);
    sub.frequency.exponentialRampToValueAtTime(42, t + 0.3);
    sg.gain.setValueAtTime(0.28, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    sub.connect(sg).connect(ctx.destination);
    sub.start(t);
    sub.stop(t + 0.33);
  }

  /** Distinct anime chimes & shatters for all 6 Elemental Reactions + Elemental Ward Break */
  public playReaction(
    kind: 'melt' | 'shatter' | 'vortex' | 'superconduct' | 'overload' | 'bloom_burn' | 'ward_break',
  ): void {
    if (!this.canPlay(`react_${kind}`, kind === 'ward_break' ? 110 : 85)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (kind === 'ward_break') {
      // Crisp crystalline barrier shatter + satisfying low break punch!
      [2100, 2950, 3820].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + i * 0.018);
        osc.frequency.exponentialRampToValueAtTime(f * 0.62, t + i * 0.018 + 0.19);
        g.gain.setValueAtTime(0.08, t + i * 0.018);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.018 + 0.21);
        osc.connect(g).connect(ctx.destination);
        osc.start(t + i * 0.018);
        osc.stop(t + i * 0.018 + 0.22);
      });
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(160, t);
      sub.frequency.exponentialRampToValueAtTime(48, t + 0.16);
      sg.gain.setValueAtTime(0.16, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      sub.connect(sg).connect(ctx.destination);
      sub.start(t);
      sub.stop(t + 0.19);
      return;
    }

    if (kind === 'overload') {
      // Thunder-fire shock blast!
      const boom = ctx.createOscillator();
      const bg = ctx.createGain();
      boom.type = 'sawtooth';
      boom.frequency.setValueAtTime(185, t);
      boom.frequency.exponentialRampToValueAtTime(42, t + 0.24);
      bg.gain.setValueAtTime(0.18, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      boom.connect(bg).connect(ctx.destination);
      boom.start(t);
      boom.stop(t + 0.27);
    }

    const freqs =
      kind === 'shatter'
        ? [1480, 2217, 2960]
        : kind === 'superconduct'
          ? [1180, 1760, 2640]
          : kind === 'overload'
            ? [440, 880, 1320]
            : kind === 'bloom_burn'
              ? [587, 880, 1480]
              : kind === 'melt'
                ? [520, 780, 1170]
                : [660, 880, 1320];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = kind === 'shatter' || kind === 'superconduct' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.022);
      g.gain.setValueAtTime(0.075, t + i * 0.022);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.022 + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.022);
      osc.stop(t + i * 0.022 + 0.24);
    });
  }

  public playSwap(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.09);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  public playBoonPick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [587.3, 784.0, 987.8, 1174.7].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.05);
      g.gain.setValueAtTime(0.1, t + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.26);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.05);
      osc.stop(t + i * 0.05 + 0.28);
    });
  }

  public playShovel(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(620, t);
    filt.frequency.exponentialRampToValueAtTime(220, t + 0.12);
    filt.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    src.connect(filt).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.14);
  }

  public playShoot(kind: 'pea' | 'ice' | 'wasabi' | 'mortar' = 'pea'): void {
    if (!this.canPlay(`shoot_${kind}`, kind === 'mortar' ? 85 : 55)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (kind === 'mortar') {
      const thump = ctx.createOscillator();
      const g = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(195, t);
      thump.frequency.exponentialRampToValueAtTime(68, t + 0.14);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      thump.connect(g).connect(ctx.destination);
      thump.start(t);
      thump.stop(t + 0.17);

      const whistle = ctx.createOscillator();
      const wg = ctx.createGain();
      whistle.type = 'sine';
      whistle.frequency.setValueAtTime(520, t + 0.02);
      whistle.frequency.exponentialRampToValueAtTime(860, t + 0.14);
      wg.gain.setValueAtTime(0.035, t + 0.02);
      wg.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      whistle.connect(wg).connect(ctx.destination);
      whistle.start(t + 0.02);
      whistle.stop(t + 0.16);
      return;
    }

    const punch = ctx.createOscillator();
    const pg = ctx.createGain();
    punch.type = 'triangle';
    const baseFreq = kind === 'wasabi' ? 280 : kind === 'ice' ? 240 : 210;
    punch.frequency.setValueAtTime(baseFreq * (0.94 + Math.random() * 0.12), t);
    punch.frequency.exponentialRampToValueAtTime(72, t + 0.085);
    pg.gain.setValueAtTime(kind === 'wasabi' ? 0.095 : 0.11, t);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    punch.connect(pg).connect(ctx.destination);
    punch.start(t);
    punch.stop(t + 0.1);

    const n = ctx.createBufferSource();
    n.buffer = this.getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = kind === 'ice' ? 2400 : kind === 'wasabi' ? 1800 : 1200;
    f.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(kind === 'ice' ? 0.045 : 0.055, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    n.connect(f).connect(ng).connect(ctx.destination);
    n.start(t);
    n.stop(t + 0.06);

    if (kind === 'ice') {
      const bell = ctx.createOscillator();
      const bg = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(1180 + Math.random() * 140, t);
      bg.gain.setValueAtTime(0.032, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      bell.connect(bg).connect(ctx.destination);
      bell.start(t);
      bell.stop(t + 0.12);
    }
  }

  public playHit(kind: 'normal' | 'ice' | 'armor' | 'mortar' = 'normal'): void {
    if (!this.canPlay(`hit_${kind}`, kind === 'mortar' ? 70 : 45)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (kind === 'mortar') {
      const boom = ctx.createOscillator();
      const g = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(148, t);
      boom.frequency.exponentialRampToValueAtTime(44, t + 0.19);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      boom.connect(g).connect(ctx.destination);
      boom.start(t);
      boom.stop(t + 0.22);
      return;
    }

    if (kind === 'ice') {
      [1380, 1920, 2480].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq + Math.random() * 140, t + i * 0.012);
        g.gain.setValueAtTime(0.036 / (i * 0.35 + 1), t + i * 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.012 + 0.085);
        osc.connect(g).connect(ctx.destination);
        osc.start(t + i * 0.012);
        osc.stop(t + i * 0.012 + 0.095);
      });
      return;
    }

    if (kind === 'armor') {
      // Crisp metallic clink + dull thud for armored Samurai Beetle / Tanuki / Boss
      const clink = ctx.createOscillator();
      const cg = ctx.createGain();
      clink.type = 'triangle';
      clink.frequency.setValueAtTime(1480 + Math.random() * 220, t);
      clink.frequency.exponentialRampToValueAtTime(860, t + 0.075);
      cg.gain.setValueAtTime(0.055, t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      clink.connect(cg).connect(ctx.destination);
      clink.start(t);
      clink.stop(t + 0.09);

      const thud = ctx.createOscillator();
      const tg = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(210, t);
      thud.frequency.exponentialRampToValueAtTime(82, t + 0.065);
      tg.gain.setValueAtTime(0.075, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      thud.connect(tg).connect(ctx.destination);
      thud.start(t);
      thud.stop(t + 0.08);
      return;
    }

    // Punchy tactile pop + short impact snap for normal hits
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195 + Math.random() * 40, t);
    osc.frequency.exponentialRampToValueAtTime(64, t + 0.065);
    gain.gain.setValueAtTime(0.068, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);

    const snap = ctx.createBufferSource();
    snap.buffer = this.getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1850;
    f.Q.value = 1.6;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.036, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    snap.connect(f).connect(sg).connect(ctx.destination);
    snap.start(t);
    snap.stop(t + 0.04);
  }

  /** Heavy anime Crit impact: punchy sub-bass thump + crisp metallic slash overtone */
  public playCritHit(): void {
    if (!this.canPlay('crit_hit', 65)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Low bass impact thump
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(175, t);
    sub.frequency.exponentialRampToValueAtTime(48, t + 0.13);
    sg.gain.setValueAtTime(0.16, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.145);
    sub.connect(sg).connect(ctx.destination);
    sub.start(t);
    sub.stop(t + 0.155);

    // High crystalline slash zing
    const zing = ctx.createOscillator();
    const zg = ctx.createGain();
    zing.type = 'triangle';
    zing.frequency.setValueAtTime(1640, t);
    zing.frequency.exponentialRampToValueAtTime(2480, t + 0.04);
    zing.frequency.exponentialRampToValueAtTime(1120, t + 0.14);
    zg.gain.setValueAtTime(0.075, t);
    zg.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    zing.connect(zg).connect(ctx.destination);
    zing.start(t);
    zing.stop(t + 0.16);
  }

  public playSun(): void {
    if (!this.canPlay('sun', 55)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [587.3, 784.0, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.042);
      gain.gain.setValueAtTime(0.085, t + i * 0.042);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.042 + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.042);
      osc.stop(t + i * 0.042 + 0.25);
    });
  }

  public playExplosion(): void {
    if (!this.canPlay('explosion', 110)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, t);
    sub.frequency.exponentialRampToValueAtTime(34, t + 0.42);
    sg.gain.setValueAtTime(0.36, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    sub.connect(sg).connect(ctx.destination);
    sub.start(t);
    sub.stop(t + 0.46);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + 0.42);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(t);
    noise.stop(t + 0.45);
  }

  public playWaveHorn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const drum = ctx.createOscillator();
    const dg = ctx.createGain();
    drum.type = 'sine';
    drum.frequency.setValueAtTime(110, t);
    drum.frequency.exponentialRampToValueAtTime(52, t + 0.28);
    dg.gain.setValueAtTime(0.24, t);
    dg.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    drum.connect(dg).connect(ctx.destination);
    drum.start(t);
    drum.stop(t + 0.33);
  }

  public playWaveClear(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.3, 659.3, 784.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.07);
      g.gain.setValueAtTime(0.095, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.32);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.34);
    });
  }

  public playKill(): void {
    if (!this.canPlay('kill', 65)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(720, t + 0.11);
    gain.gain.setValueAtTime(0.085, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  public playEzrealWave(): void {
    if (!this.canPlay('ezreal_wave', 140)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.3, 784.0, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + i * 0.03 + 0.22);
      g.gain.setValueAtTime(0.08, t + i * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.03 + 0.26);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.03);
      osc.stop(t + i * 0.03 + 0.28);
    });
    const n = ctx.createBufferSource();
    n.buffer = this.getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1400, t);
    f.frequency.exponentialRampToValueAtTime(2800, t + 0.22);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.11, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    n.connect(f).connect(ng).connect(ctx.destination);
    n.start(t);
    n.stop(t + 0.27);
  }

  public playRyzePortal(isWarp = false): void {
    if (!this.canPlay(isWarp ? 'ryze_warp' : 'ryze_open', 120)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    if (isWarp) {
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(1120, t + 0.18);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    } else {
      osc.frequency.setValueAtTime(480, t);
      osc.frequency.exponentialRampToValueAtTime(260, t + 0.26);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    }
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  public playLaserBeam(): void {
    if (!this.canPlay('lux_laser', 140)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const saw = ctx.createOscillator();
    const sg = ctx.createGain();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(880, t);
    saw.frequency.exponentialRampToValueAtTime(160, t + 0.34);
    sg.gain.setValueAtTime(0.14, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    saw.connect(sg).connect(ctx.destination);
    saw.start(t);
    saw.stop(t + 0.38);

    const high = ctx.createOscillator();
    const hg = ctx.createGain();
    high.type = 'sine';
    high.frequency.setValueAtTime(1960, t);
    high.frequency.exponentialRampToValueAtTime(980, t + 0.26);
    hg.gain.setValueAtTime(0.07, t);
    hg.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    high.connect(hg).connect(ctx.destination);
    high.start(t);
    high.stop(t + 0.3);
  }

  public playVortexPull(): void {
    if (!this.canPlay('vortex_pull', 140)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.32);
    g.gain.setValueAtTime(0.13, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  }

  public playFanfare(win: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = win ? [523.3, 659.3, 784.0, 987.8, 1046.5] : [330, 294, 247, 196];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = win ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + i * 0.11);
      gain.gain.setValueAtTime(win ? 0.12 : 0.065, t + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.38);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.11);
      osc.stop(t + i * 0.11 + 0.4);
    });
  }
}

export const sound = new SoundEngine();
