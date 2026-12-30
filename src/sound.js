// All sound is made in code: crowd, footsteps, bat and stumps. The gully adds the sounds in street.js.
import { AMBIENT, EVENT } from './street.js';
export class Sound {
  street = false; muted = false; wait = 1; last = '';
  start() {
    if (this.c) { this.c.resume(); return; } const c = this.c = new AudioContext(), b = this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.7; const even = c.createDynamicsCompressor(); even.threshold.value = -10; even.ratio.value = 12; even.attack.value = 0.002; this.out.connect(even); even.connect(c.destination); this.crowd = c.createGain(); this.crowd.gain.value = 0.03; this.crowd.connect(this.out);
    for (const [f, q, v] of [[450, 0.8, 1], [950, 1.2, 0.6]]) { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.value = v; s.connect(l); l.connect(g); g.connect(this.crowd); s.start(0, f / 400); }
  }
  level(v, k = 0.4) { this.c && this.crowd.gain.setTargetAtTime(v * (this.street ? 0.45 : 1), this.c.currentTime, k); }
  roar(v) { if (!this.c) return; this.level(v, 0.12); clearTimeout(this.q); this.q = setTimeout(() => this.level(0.03, 1.3), 2200); }
  mute(on) { this.muted = on; if (this.c) this.out.gain.setTargetAtTime(on ? 0 : 0.7, this.c.currentTime, 0.02); }
  sleep(on) { if (this.c) on ? this.c.suspend() : this.c.resume(); }
  say(name, delay = 0, vol = 1) { if (this.c) EVENT[name]({ c: this.c, noise: this.noise, out: this.out }, this.c.currentTime + delay, vol); }
  // Now and then something happens somewhere in the street, to the left or right and never the same thing twice running.
  tick(dt) {
    if (!this.c || !this.street || (this.wait -= dt) > 0) return; this.wait = 1.4 + Math.random() * 2.6; const c = this.c, names = Object.keys(AMBIENT).filter((n) => n !== this.last), p = c.createStereoPanner();
    this.last = names[Math.floor(Math.random() * names.length)]; p.pan.value = Math.random() * 1.6 - 0.8; p.connect(this.out); setTimeout(() => p.disconnect(), 4000); AMBIENT[this.last]({ c, noise: this.noise, out: p }, c.currentTime + 0.02, 0.2 + Math.random() * 0.2);
  }
  hit(freq, vol, len, noisy = 0.5) {
    if (!this.c) return; const c = this.c, t = c.currentTime, g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); g.connect(this.out);
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + len); o.connect(g); o.start(t); o.stop(t + len);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), n = c.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq * 2.5; n.gain.value = noisy; s.connect(f); f.connect(n); n.connect(g); s.start(t, Math.random()); s.stop(t + len);
  }
  step(near) { this.hit(75, 0.05 + near * 0.3, 0.09); } bat(p) { this.hit(620, 0.3 + p * 0.6, 0.13, 0.8); } pitch() { this.hit(180, 0.25, 0.08); }
  stumps() { this.hit(900, 0.7, 0.16, 1); setTimeout(() => this.hit(1300, 0.4, 0.1), 70); }
}
