// A friend challenge: the whole match packed into the link. It sits after the #, which browsers never send to the server.
import { BALLS, cleanName, total, outsIn } from './share.js';
const VERSION = 1, GROUNDS = { s: 'stadium', g: 'gully' }, MODES = { e: 'easy', m: 'medium', h: 'hard', l: 'legend' }; // raise VERSION if the balls or rules ever change, or old links would play differently
const key = (map, v) => Object.keys(map).find((k) => map[k] === v);
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);
// The same seed and use always give the same run of numbers.
export function seeded(seed, use = 0) {
  let a = Math.imul(seed ^ Math.imul(use + 1, 0x9e3779b1), 0x85ebca6b) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
}
const safe = (s) => encodeURIComponent(s).replace(/[!'()*.~_-]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`); // chat apps drop some marks at the end of a link
export function pack({ seed, ground, mode, list, name = '' }) {
  return `#c=${[VERSION, seed.toString(36), key(GROUNDS, ground) + key(MODES, mode), list.map((b) => b.runs + (b.out ? 'w' : '')).join(''), ...(name ? [safe(name)] : [])].join('.')}`;
}
// Returns the challenge, null if the address has none, or false if it has one that cannot be read.
export function unpack(hash) {
  if (!String(hash).startsWith('#c=')) return null;
  const m = /^#c=(\d+)\.([0-9a-z]{1,6})\.([sg])([emhl])\.((?:[0-8]w?)+)(?:\.([^.]*))?$/.exec(hash); if (!m || +m[1] !== VERSION) return false;
  const list = m[5].match(/\dw?/g).map((b) => ({ runs: +b[0], out: b.length > 1 })), seed = parseInt(m[2], 36); if (list.length !== BALLS || seed >= 2 ** 31) return false;
  let name = ''; try { name = cleanName(decodeURIComponent(m[6] ?? '')); } catch { /* a cut-off name: do without */ }
  return { seed, ground: GROUNDS[m[3]], mode: MODES[m[4]], list, name };
}
// More runs wins. If level, fewer times out wins. After that it is a tie.
export function judge(mine, theirs, who) {
  const them = who === 'Your friend' ? 'your friend' : who, d = total(mine) - total(theirs), o = outsIn(theirs) - outsIn(mine), runs = (n) => `${n} run${n === 1 ? '' : 's'}`;
  if (d > 0) return { won: 1, text: `You beat ${them} by ${runs(d)}!` };
  if (d < 0) return { won: -1, text: `${who} wins by ${runs(-d)}` };
  return o > 0 ? { won: 1, text: `You beat ${them}! Level on runs, out fewer times` } : o < 0 ? { won: -1, text: `${who} wins. Level on runs, out fewer times` } : { won: 0, text: `It's a tie with ${them}!` };
}
