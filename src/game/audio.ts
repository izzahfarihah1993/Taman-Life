// Cozy, cute procedural Web Audio synthesizer (kalimba / bubble-pop / music-box style)

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unlocked = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.unlocked = true;
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || !this.unlocked) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  /** Soft rounded bell/kalimba pluck with gentle pitch glide and optional overtone */
  private playPluck(
    freq: number,
    duration = 0.16,
    volume = 0.08,
    delay = 0,
    endFreq?: number,
    withSparkle = false,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);

    if (withSparkle) {
      const bell = ctx.createOscillator();
      const bGain = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq * 2, now);
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.linearRampToValueAtTime(volume * 0.32, now + 0.008);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.72);
      bell.connect(bGain);
      bGain.connect(ctx.destination);
      bell.start(now);
      bell.stop(now + duration);
    }
  }

  /** Cute bubble-pop tap for buttons & tabs */
  public playClick(): void {
    const base = 540 + (Math.random() - 0.5) * 90;
    this.playPluck(base, 0.085, 0.06, 0, base * 1.38);
  }

  /** Bright cheerful kalimba welcome chime */
  public playStart(): void {
    this.playPluck(523.25, 0.2, 0.075, 0, undefined, true);
    this.playPluck(659.25, 0.2, 0.075, 0.08, undefined, true);
    this.playPluck(783.99, 0.22, 0.075, 0.16, undefined, true);
    this.playPluck(1046.5, 0.38, 0.08, 0.24, undefined, true);
  }

  /** Soft tippy-tap footstep */
  public playStep(): void {
    const pitch = 210 + Math.random() * 55;
    this.playPluck(pitch, 0.048, 0.018, 0, 120);
  }

  /** Sparkling coin/upgrade chime */
  public playCash(): void {
    this.playPluck(987.77, 0.14, 0.065, 0, undefined, true);
    this.playPluck(1318.51, 0.28, 0.07, 0.075, undefined, true);
  }

  /** Cute water droplet plip-plop */
  public playWater(): void {
    this.playPluck(420, 0.11, 0.06, 0, 760);
    this.playPluck(560, 0.12, 0.055, 0.065, 980);
  }

  /** Happy garden harvest sparkle */
  public playHarvest(): void {
    this.playPluck(587.33, 0.14, 0.065, 0, undefined, true);
    this.playPluck(739.99, 0.14, 0.065, 0.065, undefined, true);
    this.playPluck(880, 0.16, 0.065, 0.13, undefined, true);
    this.playPluck(1174.66, 0.34, 0.075, 0.195, undefined, true);
  }

  /** Cozy little Animal-Crossing-style friendly chirp */
  public playTalk(): void {
    const base = 440 + Math.random() * 90;
    this.playPluck(base, 0.07, 0.05, 0, base * 1.24);
    this.playPluck(base * 1.18, 0.08, 0.045, 0.065, base * 0.96);
    this.playPluck(base * 1.06, 0.07, 0.04, 0.13, base * 1.22);
  }

  /** Sweet music-box heart chord */
  public playLove(): void {
    this.playPluck(523.25, 0.24, 0.065, 0, undefined, true);
    this.playPluck(659.25, 0.24, 0.065, 0.09, undefined, true);
    this.playPluck(783.99, 0.28, 0.065, 0.18, undefined, true);
    this.playPluck(1046.5, 0.45, 0.075, 0.27, undefined, true);
  }

  /** Gentle birthday chime */
  public playYearChime(): void {
    this.playPluck(587.33, 0.2, 0.05, 0, undefined, true);
    this.playPluck(880, 0.32, 0.055, 0.09, undefined, true);
  }

  /** Soft gentle boop instead of harsh buzz */
  public playBad(): void {
    this.playPluck(330, 0.12, 0.05, 0, 260);
    this.playPluck(260, 0.16, 0.045, 0.09, 210);
  }

  /** Sad little music-box sigh when proposal is rejected */
  public playRejected(): void {
    this.playPluck(493.88, 0.24, 0.065, 0, 460);
    this.playPluck(440, 0.24, 0.065, 0.18, 405);
    this.playPluck(349.23, 0.45, 0.065, 0.36, 293.66);
  }

  /** Adorable tiny soft kitty meow chirp */
  public playMeow(): void {
    const start = 690 + Math.random() * 90;
    this.playPluck(start, 0.16, 0.062, 0, start * 1.32);
    this.playPluck(start * 1.3, 0.22, 0.052, 0.11, start * 0.9);
  }

  /** Bouncy happy puppy double-yip */
  public playBark(): void {
    const pitch = 390 + Math.random() * 65;
    this.playPluck(pitch, 0.08, 0.065, 0, pitch * 1.48);
    this.playPluck(pitch * 1.18, 0.09, 0.06, 0.095, pitch * 1.32);
  }

  /** Celebratory pet adoption sparkle melody */
  public playAdopt(): void {
    this.playPluck(659.25, 0.16, 0.07, 0, undefined, true);
    this.playPluck(783.99, 0.16, 0.07, 0.08, undefined, true);
    this.playPluck(987.77, 0.18, 0.07, 0.16, undefined, true);
    this.playPluck(1318.51, 0.42, 0.08, 0.24, undefined, true);
  }
}

export const sound = new SoundEngine();
