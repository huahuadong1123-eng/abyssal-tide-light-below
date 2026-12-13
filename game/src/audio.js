// Tiny WebAudio synth: no audio files, everything is oscillators and noise.
class SoundBoard {
  constructor() {
    this.ctx = null;
  }

  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  splash() { this.tone(320, 0.22, 'sine', 0.06, 90); }
  bite() { this.tone(1180, 0.12, 'triangle', 0.1); this.tone(1560, 0.16, 'triangle', 0.07); }
  hook() { this.tone(520, 0.14, 'square', 0.05, 880); }
  snap() { this.tone(900, 0.2, 'sawtooth', 0.07, 120); }
  caught(rare) {
    const notes = rare ? [659, 880, 1175, 1568] : [659, 880, 1175];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.09), i * 90));
  }
  coins() { this.tone(1568, 0.1, 'square', 0.045); setTimeout(() => this.tone(2093, 0.16, 'square', 0.045), 70); }
  offer() { this.tone(392, 0.7, 'sine', 0.09, 784); this.tone(587, 0.7, 'sine', 0.05, 1175); }
  boom() { this.tone(140, 0.5, 'sawtooth', 0.12, 40); this.tone(70, 0.6, 'sine', 0.14, 30); }
  pickup() { this.tone(988, 0.12, 'triangle', 0.09); setTimeout(() => this.tone(1319, 0.16, 'triangle', 0.09), 80); }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.34, 'triangle', 0.1), i * 140)); }
}
