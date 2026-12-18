class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('betuliget_muted') === 'true';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('betuliget_muted', String(this.muted));
    } catch {
      // ignore storage errors
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType, gainPeak: number, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTileSelect() {
    this.playTone(520, 0.08, 'sine', 0.06);
  }

  public playTileRemove() {
    this.playTone(380, 0.07, 'sine', 0.045);
  }

  public playShuffle() {
    this.playTone(330, 0.06, 'triangle', 0.04, 0);
    this.playTone(410, 0.06, 'triangle', 0.04, 0.045);
  }

  public playWordAccepted(wordLength: number) {
    const base = wordLength >= 6 ? 523.25 : 440;
    this.playTone(base, 0.16, 'sine', 0.07, 0);
    this.playTone(base * 1.25, 0.18, 'sine', 0.065, 0.07);
    if (wordLength >= 6) {
      this.playTone(base * 1.5, 0.24, 'sine', 0.06, 0.14);
    }
  }

  public playWordRejected() {
    this.playTone(210, 0.14, 'triangle', 0.055, 0);
    this.playTone(185, 0.16, 'triangle', 0.045, 0.06);
  }

  public playRoundEnd() {
    this.playTone(440, 0.25, 'sine', 0.06, 0);
    this.playTone(554.37, 0.3, 'sine', 0.06, 0.12);
    this.playTone(659.25, 0.42, 'sine', 0.065, 0.24);
  }
}

export const soundEngine = new SoundEngine();
