// All sound is synthesised with WebAudio oscillators and noise — there are
// no audio files. The context is created lazily on the first user gesture
// (browsers refuse one before that) and every call is a no-op until then,
// so screenshot staging and silent autoplay never touch it.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  /** Call from a click or key handler; safe to call again and again. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.context = new Ctor();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.35;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  /** One oscillator blip: frequency slides from f0 to f1 over `seconds`. */
  blip(f0, f1, seconds, type = 'square', volume = 0.5) {
    if (!this.context || this.muted) return;
    const t = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + seconds);
  }

  /** A short burst of filtered noise, for explosions and hull hits. */
  noise(seconds, volume = 0.6, cutoff = 1200) {
    if (!this.context || this.muted) return;
    const t = this.context.currentTime;
    const frames = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, frames, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t);
  }

  shoot() { this.blip(880, 220, 0.09, 'square', 0.18); }
  explosion(size) { this.noise(size === 'large' ? 0.4 : 0.22, 0.55, size === 'large' ? 700 : 1100); this.blip(160, 40, 0.25, 'sawtooth', 0.3); }
  split() { this.blip(300, 90, 0.16, 'triangle', 0.35); }
  coreCatch() { this.blip(660, 1320, 0.16, 'sine', 0.5); this.blip(990, 1980, 0.22, 'sine', 0.3); }
  coreLost() { this.blip(420, 140, 0.25, 'sine', 0.3); }
  graze() { this.blip(1250, 1250, 0.05, 'sine', 0.16); }
  hurt() { this.noise(0.35, 0.8, 500); this.blip(220, 55, 0.4, 'sawtooth', 0.55); }
  waveHorn() { this.blip(392, 392, 0.12, 'square', 0.3); this.blip(587, 587, 0.18, 'square', 0.3); }
  gameOver() { this.blip(523, 523, 0.16, 'triangle', 0.4); this.blip(392, 392, 0.16, 'triangle', 0.4); this.blip(262, 131, 0.42, 'triangle', 0.45); }
}
