// The sounds of the gully, all made in code. Each takes a kit { c, noise, out }, a start time and a volume.
const rnd = (a, b) => a + Math.random() * (b - a);
function env(k, t, vol, up, len, to = k.out) { const g = k.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + up); g.gain.setValueAtTime(vol, t + Math.max(up, len * 0.55)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(to); return g; }
function ping(k, t, vol, len, to = k.out) { const g = k.c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(to); return g; }
function osc(k, t, len, type, from, to, dest) { const o = k.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(dest); o.start(t); o.stop(t + len + 0.02); return o; }
function band(k, type, f, q, dest) { const b = k.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; }
function hiss(k, t, len, dest) { const s = k.c.createBufferSource(); s.buffer = k.noise; s.loop = true; s.connect(dest); s.start(t, Math.random() * 2); s.stop(t + len + 0.02); }
// One shouted syllable: a buzz through three mouth shapes. v is the vowel.
const VOWEL = { a: [800, 1250, 2700], e: [480, 1900, 2600], o: [480, 850, 2500], i: [320, 2300, 3000] };
function voice(k, t, len, from, to, v, vol, size = 1) { const g = env(k, t, vol, 0.03, len), o = k.c.createGain(); VOWEL[v].forEach((f, i) => { const a = k.c.createGain(); a.gain.value = [1, 0.6, 0.25][i] * 2.2; a.connect(g); o.connect(band(k, 'bandpass', f * size, 6, a)); }); const s = osc(k, t, len, 'sawtooth', from, to, o), w = k.c.createOscillator(), d = k.c.createGain(); w.frequency.value = rnd(5, 8); d.gain.value = from * 0.025; w.connect(d); d.connect(s.frequency); w.start(t); w.stop(t + len); }

export const AMBIENT = {
  horn(k, t, v) { for (const [d, l] of [[0, 0.16], [0.22, rnd(0.2, 0.45)]]) { const g = env(k, t + d, v * 0.25, 0.01, l, band(k, 'lowpass', 2200, 1, k.out)); osc(k, t + d, l, 'square', 415, 410, g); osc(k, t + d, l, 'square', 523, 518, g); } },
  bell(k, t, v) { for (let i = 0; i < 9; i++) for (const f of [2350, 3720]) osc(k, t + i * 0.055, 0.2, 'sine', f, f * 0.998, ping(k, t + i * 0.055, v * 0.3, 0.2)); },
  sparrows(k, t, v) { for (let i = 0; i < 6; i++) { const a = t + i * rnd(0.11, 0.17), f = rnd(3300, 4600); osc(k, a, 0.07, 'sine', f, f * 0.72, env(k, a, v * 0.35, 0.008, 0.07)); } },
  crow(k, t, v) { for (let i = 0; i < 2; i++) { const a = t + i * 0.42, g = env(k, a, v * 0.8, 0.03, 0.3, band(k, 'bandpass', 1300, 1.6, k.out)); osc(k, a, 0.3, 'sawtooth', 620, 470, g); hiss(k, a, 0.3, g); } },
  cooker(k, t, v) { const g = env(k, t, v * 1.1, 0.35, 1.5); hiss(k, t, 1.5, band(k, 'bandpass', 3100, 5, g)); osc(k, t, 1.5, 'sine', 2500, 2900, env(k, t, v * 0.09, 0.4, 1.4)); },
  dog(k, t, v) { for (const d of [0, 0.28, 0.75]) { const g = env(k, t + d, v * 0.9, 0.01, 0.15, band(k, 'bandpass', 750, 1.2, k.out)); osc(k, t + d, 0.15, 'sawtooth', 480, 210, g); hiss(k, t + d, 0.1, g); } },
  cow(k, t, v) { voice(k, t, 1.5, 125, 145, 'o', v * 0.9, 0.7); },
  hammer(k, t, v) { for (let i = 0; i < 4; i++) for (const f of [1150, 2870]) osc(k, t + i * 0.33, 0.22, 'triangle', f, f * 0.99, ping(k, t + i * 0.33, v * 0.3, 0.22)); },
  kids(k, t, v) { for (let i = 0; i < 4; i++) voice(k, t + i * rnd(0.18, 0.28), rnd(0.14, 0.3), rnd(300, 420), rnd(280, 460), 'aeio'[i], v * 0.5, 1.25); },
};
export const EVENT = {
  wall(k, t, v = 1) { osc(k, t, 0.2, 'triangle', 170, 70, ping(k, t, v * 0.8, 0.2)); hiss(k, t, 0.09, band(k, 'lowpass', 900, 1, ping(k, t, v * 0.8, 0.09))); },
  smash(k, t, v = 1) { hiss(k, t, 0.3, band(k, 'highpass', 2600, 1, ping(k, t, v * 0.8, 0.28))); for (let i = 0; i < 20; i++) { const a = t + Math.random() ** 1.6 * 0.75, f = rnd(2200, 6500), l = rnd(0.06, 0.22); osc(k, a, l, 'sine', f, f * 0.98, ping(k, a, v * rnd(0.06, 0.2), l)); } },
  roof(k, t, v = 1) { for (const [d, q] of [[0, 1], [0.19, 0.6], [0.32, 0.4], [0.41, 0.25]]) { for (const f of [310, 540, 890, 1370]) osc(k, t + d, 0.16, 'square', f, f * 0.97, ping(k, t + d, v * q * 0.12, 0.16)); hiss(k, t + d, 0.08, band(k, 'bandpass', 1900, 1, ping(k, t + d, v * q * 0.6, 0.08))); } },
  tower(k, t, v = 1) { for (const [f, l] of [[98, 1.9], [157, 1.5], [271, 1.1], [433, 0.7]]) osc(k, t, l, 'sine', f, f * 0.99, ping(k, t, v * 0.27, l)); hiss(k, t + 0.1, 1.7, band(k, 'bandpass', 1500, 0.6, env(k, t + 0.1, v * 0.55, 0.12, 1.7))); for (let i = 0; i < 12; i++) { const a = t + 0.5 + Math.random() * 1.3; osc(k, a, 0.07, 'sine', rnd(500, 900), rnd(1100, 1700), ping(k, a, v * 0.12, 0.07)); } },
  sharma(k, t, v = 1) { let a = t; for (const [l, f, e, w] of [[0.2, 190, 240, 'a'], [0.42, 260, 185, 'e'], [0.13, 215, 220, 'o'], [0.13, 225, 230, 'a'], [0.16, 240, 235, 'i'], [0.5, 275, 165, 'o']]) { voice(k, a, l, f, e, w, v * 0.95); a += l * 0.95 + 0.04; } },
  cheer(k, t, v = 1) { for (let i = 0; i < 11; i++) { const a = t + rnd(0, 0.35), f = rnd(270, 470); voice(k, a, rnd(0.7, 1.5), f, f * rnd(1.05, 1.3), i % 3 ? 'e' : 'a', v * 0.17, rnd(1.1, 1.35)); } for (let i = 0; i < 16; i++) { const a = t + 0.2 + i * 0.1 + rnd(0, 0.05); hiss(k, a, 0.04, band(k, 'bandpass', rnd(1100, 1700), 1.2, ping(k, a, v * 0.35, 0.04))); } },
  whistle(k, t, v = 1) { osc(k, t, 0.22, 'sine', 1900, 2900, env(k, t, v * 0.25, 0.03, 0.22)); osc(k, t + 0.26, 0.5, 'sine', 2900, 1700, env(k, t + 0.26, v * 0.25, 0.03, 0.5)); },
  dhol(k, t, v = 1) { 'D-tDttD-D-tDttD'.split('').forEach((b, i) => { const a = t + i * 0.115; if (b === 'D') osc(k, a, 0.2, 'sine', 150, 62, ping(k, a, v * 0.75, 0.2)); if (b !== '-') hiss(k, a, 0.05, band(k, 'bandpass', b === 'D' ? 900 : 2300, 1.5, ping(k, a, v * 0.5, 0.05))); }); },
  groan(k, t, v = 1) { for (let i = 0; i < 9; i++) { const f = rnd(230, 400); voice(k, t + rnd(0, 0.15), rnd(0.7, 1.1), f, f * 0.62, 'o', v * 0.2, 1.2); } },
};
// Short lines shown with the result.
const LINES = { tower: ['Tanki hila di!', 'Aaj paani nahi aayega!'], balcony: ['Gayi ball Sharma ji ke ghar!', 'Sharma ji aa gaye, bhaago!'], smash: ['Kaanch toot gaya, bhaago!', 'Khidki gayi!'], full: ['Seedha deewar pe!', 'Deewar hil gayi!'], house: ['Kya shot hai!', 'Seedha ghar pe!'], roof: ['Chhat pe gayi!', 'Ball kaun laayega?'], wall: ['Deewar hila di!', 'Ekdum mast!'], caught: ['Pakad liya!', 'Haath mein de di!'], bowled: ['Danda ud gaya!', 'Chalo, agla kaun?'], dot: ['Arre, maar na!', 'Dekh ke khel!'] };
export const line = (what) => LINES[what] ? LINES[what][Math.floor(Math.random() * LINES[what].length)] : '';
