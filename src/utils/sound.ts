class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private unlocked: boolean = false;

  constructor() {
    if (typeof window === 'undefined') return;
    try {
      this.muted = window.localStorage.getItem('betuliget_muted') === 'true';
    } catch {
      this.muted = false;
    }
    this.installAutoUnlock();
  }

  private installAutoUnlock() {
    if (typeof window === 'undefined') return;
    const onFirstGesture = () => {
      this.unlock();
      if (this.unlocked && this.ctx && this.ctx.state === 'running') {
        window.removeEventListener('pointerdown', onFirstGesture, true);
        window.removeEventListener('touchstart', onFirstGesture, true);
        window.removeEventListener('keydown', onFirstGesture, true);
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    // One-sample silent buffer unlocks Web Audio reliably on iOS/mobile Safari
    if (!this.unlocked) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        this.unlocked = true;
      } catch {
        // Ignore unlock errors on restricted devices
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem('betuliget_muted', String(this.muted));
    } catch {
      // ignore storage errors
    }
    if (!this.muted) {
      this.unlock();
      this.playTileSelect();
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // Quick clean attack + smooth decay so small phone speakers reproduce it clearly
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playChime(freq: number, duration: number, peak: number, delay = 0) {
    // Base sine + quiet octave triangle overtone cuts through small mobile speakers warmly
    this.playTone(freq, duration, 'sine', peak, delay);
    this.playTone(freq * 2, duration * 0.65, 'triangle', peak * 0.28, delay);
  }

  public playTileSelect() {
    this.playChime(560, 0.09, 0.14);
  }

  public playTileRemove() {
    this.playTone(400, 0.085, 'triangle', 0.11);
  }

  public playShuffle() {
    this.playTone(350, 0.075, 'triangle', 0.11, 0);
    this.playTone(450, 0.08, 'triangle', 0.11, 0.045);
  }

  public playWordAccepted(wordLength: number) {
    const base = wordLength >= 6 ? 523.25 : 440;
    this.playChime(base, 0.19, 0.17, 0);
    this.playChime(base * 1.25, 0.22, 0.16, 0.075);
    if (wordLength >= 6) {
      this.playChime(base * 1.5, 0.28, 0.16, 0.15);
    }
  }

  public playWordRejected() {
    this.playTone(230, 0.15, 'triangle', 0.16, 0);
    this.playTone(190, 0.18, 'triangle', 0.14, 0.065);
  }

  public playRoundEnd() {
    this.playChime(440, 0.28, 0.16, 0);
    this.playChime(554.37, 0.32, 0.16, 0.13);
    this.playChime(659.25, 0.45, 0.19, 0.26);
  }
}

export const soundEngine = new SoundEngine();
