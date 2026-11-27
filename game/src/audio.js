// audio.js — every sound in Gobble Dash is synthesized with WebAudio:
// no audio files, no network. A gobble is a wobbling square wave pushed
// through a band-pass filter, a knife is a falling whistle, the oven is
// filtered noise. The context is created lazily on the first user gesture,
// as browsers require, and M toggles mute.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.lastGobbleAt = 0;
  }

  // Create (or resume) the AudioContext. Safe to call on every gesture.
  ensure() {
    if (this.ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone({ type = 'sine', from = 440, to = null, dur = 0.15, gain = 0.2, delay = 0, curve = 'exp' }) {
    if (!this.ensure() || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== null) {
      if (curve === 'lin') osc.frequency.linearRampToValueAtTime(to, t0 + dur);
      else osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    }
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise({ dur = 0.2, gain = 0.15, delay = 0, freq = 1200, q = 0.8, sweepTo = null }) {
    if (!this.ensure() || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t0);
    if (sweepTo !== null) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  // The turkey's signature: three quick wobbles of a band-passed square wave.
  gobble() {
    if (!this.ensure() || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastGobbleAt < 0.25) return;
    this.lastGobbleAt = now;
    for (let i = 0; i < 3; i++) {
      this._tone({ type: 'square', from: 320, to: 180, dur: 0.09, gain: 0.12, delay: i * 0.085 });
    }
  }

  cluck() {
    this._tone({ type: 'triangle', from: 700, to: 420, dur: 0.07, gain: 0.16 });
  }

  dashWhoosh() {
    this._noise({ dur: 0.22, gain: 0.18, freq: 600, sweepTo: 2400, q: 1.2 });
  }

  cornPickup() {
    this._tone({ type: 'sine', from: 880, to: 1320, dur: 0.09, gain: 0.18, curve: 'lin' });
    this._tone({ type: 'sine', from: 1320, to: 1760, dur: 0.08, gain: 0.12, delay: 0.06, curve: 'lin' });
  }

  featherPickup() {
    [660, 880, 1100, 1470].forEach((f, i) =>
      this._tone({ type: 'triangle', from: f, dur: 0.12, gain: 0.16, delay: i * 0.07 }));
  }

  knifeWhistle() {
    this._tone({ type: 'sine', from: 2400, to: 500, dur: 0.45, gain: 0.1 });
  }

  knifeStick() {
    this._noise({ dur: 0.08, gain: 0.22, freq: 300, q: 0.6 });
    this._tone({ type: 'square', from: 160, to: 60, dur: 0.1, gain: 0.14 });
  }

  ovenSizzle() {
    this._noise({ dur: 0.3, gain: 0.1, freq: 4000, q: 0.5 });
  }

  spotted() {
    this._tone({ type: 'sawtooth', from: 520, to: 980, dur: 0.12, gain: 0.14, curve: 'lin' });
  }

  caughtSting() {
    this._tone({ type: 'sawtooth', from: 300, to: 90, dur: 0.5, gain: 0.22 });
    this.gobble();
  }

  stageClear() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this._tone({ type: 'triangle', from: f, dur: 0.16, gain: 0.18, delay: i * 0.1 }));
  }

  escapeFanfare() {
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) =>
      this._tone({ type: 'square', from: f, dur: 0.18, gain: 0.12, delay: i * 0.11 }));
    this._noise({ dur: 0.5, gain: 0.05, freq: 6000, q: 0.4, delay: 0.2 });
  }

  gateOpen() {
    this._tone({ type: 'triangle', from: 440, to: 880, dur: 0.25, gain: 0.16, curve: 'lin' });
  }

  // A soft wooden click for menus and confirms.
  uiClick() {
    this._tone({ type: 'triangle', from: 620, to: 380, dur: 0.06, gain: 0.14 });
    this._noise({ dur: 0.03, gain: 0.05, freq: 1800, q: 1 });
  }
}
