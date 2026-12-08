// Tiny synthesised sound kit (no audio files).
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; this.noise = null; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
    } catch { this.ctx = null; }
  }
  ok() { return this.ctx && !this.muted; }
  burst({ dur = 0.2, f0 = 800, f1 = 2000, q = 1, gain = 0.4, type = 'bandpass', delay = 0 }) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource(); src.buffer = this.noise;
    const flt = this.ctx.createBiquadFilter(); flt.type = type; flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t); flt.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  tone({ f0 = 440, f1 = f0, dur = 0.15, gain = 0.25, type = 'sine', delay = 0 }) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  swoosh() { this.burst({ dur: 0.18, f0: 600, f1: 4200, q: 0.8, gain: 0.25 }); }
  slice() { this.burst({ dur: 0.12, f0: 2600, f1: 900, q: 2, gain: 0.35 }); this.tone({ f0: 180, f1: 60, dur: 0.12, gain: 0.25 }); }
  clank() { this.tone({ f0: 1400, f1: 1100, dur: 0.25, gain: 0.18, type: 'triangle' }); this.tone({ f0: 2100, f1: 1800, dur: 0.18, gain: 0.08, type: 'square' }); }
  splash() { this.burst({ dur: 0.3, f0: 1400, f1: 300, q: 0.7, gain: 0.3, type: 'lowpass' }); this.tone({ f0: 520 + Math.random() * 200, f1: 900, dur: 0.08, gain: 0.08 }); }
  bonus() { [660, 880, 1320].forEach((f, i) => this.tone({ f0: f, dur: 0.14, gain: 0.16, type: 'triangle', delay: i * 0.07 })); }
  boom() { this.burst({ dur: 1.1, f0: 900, f1: 60, q: 0.5, gain: 0.8, type: 'lowpass' }); this.tone({ f0: 90, f1: 30, dur: 0.8, gain: 0.5 }); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone({ f0: f, dur: 0.22, gain: 0.18, type: 'triangle', delay: i * 0.11 })); }
  lose() { [392, 330, 262].forEach((f, i) => this.tone({ f0: f, f1: f * 0.97, dur: 0.3, gain: 0.16, type: 'triangle', delay: i * 0.16 })); }
  tick() { this.tone({ f0: 1800, dur: 0.04, gain: 0.08, type: 'square' }); }
}
