// Tiny WebAudio sound effects for RunePath. Optional, no assets.
// DOM-dependent (AudioContext), engine-agnostic.

export class SoundFX {
  private ctx: AudioContext | null = null;
  muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gain = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  rotate() { this.tone(520, 0.08, 'triangle', 0.05); }
  place() { this.tone(440, 0.09, 'triangle', 0.05); }
  clear() { this.tone(220, 0.1, 'sine', 0.05); }
  win() { this.tone(523, 0.12, 'triangle', 0.07); this.tone(659, 0.12, 'triangle', 0.07, 0.1); this.tone(784, 0.22, 'triangle', 0.08, 0.2); }
  hint() { this.tone(660, 0.1, 'sine', 0.05); }
  error() { this.tone(180, 0.15, 'sawtooth', 0.04); }
}
