// Synthesised rink sounds (no audio files): the thump of a release, the clack of granite,
// the hiss of brooms on ice and a small bell when an end is scored.

export class RinkSound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sweepNode = null;
    this.sweepGain = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, seconds, type = 'sine', gain = 0.15, when = 0, endFreq = null) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + seconds);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, freq, gain = 0.2, when = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  release(power) {
    this.tone(120 - power * 30, 0.16, 'sine', 0.22, 0, 60);
    this.noise(0.22, 900 + power * 500, 0.08);
  }

  clack(power) {
    const p = Math.min(1, power / 500);
    this.tone(760 + p * 300, 0.07, 'triangle', 0.28 * (0.4 + p));
    this.noise(0.06, 2200, 0.3 * (0.4 + p));
    this.tone(210, 0.1, 'sine', 0.12 * (0.4 + p), 0.005, 120);
  }

  board() {
    this.tone(90, 0.12, 'sine', 0.16, 0, 55);
  }

  out() {
    this.tone(320, 0.22, 'sine', 0.1, 0, 180);
  }

  end(teamScored) {
    if (teamScored) {
      this.tone(660, 0.18, 'sine', 0.14, 0);
      this.tone(880, 0.24, 'sine', 0.14, 0.14);
      this.tone(1100, 0.3, 'sine', 0.12, 0.28);
    } else {
      this.tone(440, 0.25, 'sine', 0.1, 0);
    }
  }

  final() {
    this.tone(523, 0.2, 'triangle', 0.14, 0);
    this.tone(659, 0.2, 'triangle', 0.14, 0.16);
    this.tone(784, 0.42, 'triangle', 0.16, 0.32);
  }

  startSweep() {
    if (!this.ctx || this.sweepNode) return;
    const length = Math.floor(this.ctx.sampleRate * 0.5);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1500;
    filter.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.linearRampToValueAtTime(0.1, this.ctx.currentTime + 0.08);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    this.sweepNode = src;
    this.sweepGain = g;
  }

  stopSweep() {
    if (!this.sweepNode) return;
    const src = this.sweepNode;
    const g = this.sweepGain;
    try {
      g.gain.cancelScheduledValues(this.ctx.currentTime);
      g.gain.setValueAtTime(g.gain.value, this.ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.12);
      src.stop(this.ctx.currentTime + 0.14);
    } catch { /* already stopped */ }
    this.sweepNode = null;
    this.sweepGain = null;
  }
}
