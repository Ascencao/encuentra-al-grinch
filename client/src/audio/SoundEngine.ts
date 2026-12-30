const AUDIO_MUTED_KEY = 'grinch_audio_muted';
const AUDIO_VOLUME_KEY = 'grinch_audio_volume';

function readStoredMuted(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(AUDIO_MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

function readStoredVolume(): number {
  try {
    if (typeof window === 'undefined') return 1;
    const raw = window.localStorage.getItem(AUDIO_VOLUME_KEY);
    if (raw === null) return 1;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
  } catch {
    return 1;
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = readStoredMuted();
  private masterVolume = readStoredVolume();

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AUDIO_MUTED_KEY, String(muted));
      }
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(volume: number): void {
    const clamped = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 1;
    this.masterVolume = clamped;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AUDIO_VOLUME_KEY, String(clamped));
      }
    } catch {
      // Ignore storage errors
    }
  }

  getVolume(): number {
    return this.masterVolume;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0
  ): void {
    const effectiveVolume = volume * this.masterVolume;
    if (effectiveVolume <= 0.0002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(effectiveVolume, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Crisp 16-bit blip when clicking or selecting a sprite/button */
  clayTap(): void {
    this.playTone(440, 587.33, 0.06, 'square', 0.055);
  }

  /** Warm retro slide when stepping through rules or storytelling */
  stepSwipe(): void {
    this.playTone(392, 523.25, 0.08, 'triangle', 0.08);
    this.playTone(523.25, 659.25, 0.08, 'square', 0.045, 0.045);
  }

  /** Festive 16-bit chime on confirming action or clue */
  confirmBell(): void {
    this.playTone(659.25, 659.25, 0.11, 'square', 0.05);
    this.playTone(987.77, 987.77, 0.18, 'triangle', 0.085, 0.06);
  }

  /** Low mysterious synth swell when night falls */
  nightFall(): void {
    this.playTone(261.63, 196, 0.22, 'triangle', 0.09);
    this.playTone(196, 130.81, 0.34, 'triangle', 0.085, 0.12);
  }

  /** Bright cozy arpeggio on dawn narration */
  dawnChime(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.16, 'triangle', 0.08, idx * 0.06);
    });
  }

  /** Sparkling shield arpeggio when Duende saves a target */
  duendeSave(): void {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.15, 'square', 0.045, idx * 0.05);
    });
  }

  /** Retro drop sound on elimination */
  eliminatedThud(): void {
    this.playTone(240, 110, 0.18, 'square', 0.06);
    this.playTone(140, 62, 0.28, 'triangle', 0.1, 0.08);
  }

  /** Crisp clock tick for final 10 seconds */
  timerTick(): void {
    this.playTone(880, 740, 0.045, 'square', 0.04);
  }

  /** Soft two-note notification ping for unread chat messages */
  chatPing(): void {
    this.playTone(660, 720, 0.08, 'triangle', 0.065);
    this.playTone(880, 920, 0.1, 'sine', 0.06, 0.075);
  }

  /** Victory fanfare */
  victoryFanfare(isGrinch: boolean): void {
    if (isGrinch) {
      const notes = [330, 311, 293, 247, 220];
      notes.forEach((n, i) => this.playTone(n, n, 0.2, 'square', 0.055, i * 0.11));
    } else {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, i) => this.playTone(n, n, 0.22, 'triangle', 0.09, i * 0.095));
    }
  }
}

export const soundEngine = new SoundEngine();

// Unlock Web Audio on first user touch/pointer gesture (required by iOS Safari)
if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    soundEngine.unlock();
    window.removeEventListener('touchstart', unlockAudio);
    window.removeEventListener('pointerdown', unlockAudio);
  };
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
}
