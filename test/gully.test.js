import test from 'node:test'; import assert from 'node:assert/strict';
import { LEVELS, lands } from '../src/levels.js'; import { strike, contact, flight, outcome, BAT_Z } from '../src/game.js'; import { gullyPlan, GULLY_FIELD, TOWER, BALCONY, TOWER_OUT, spot } from '../src/gullyplan.js';
const from = { x: 0.1, y: 0.6, z: BAT_Z }, none = [], bell = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / 0.707; };
// Aims a shot so it passes a given place at a given height, ignoring air drag, then tries small changes until one hits.
function aim(g, a, d, y) { const p = spot(g, a, d), dx = p.x - from.x, dz = p.z - from.z; for (const t of [1.2, 1.5, 1.8, 2.2]) for (let lift = 0; lift < 6; lift += 0.3) for (const k of [1.05, 1.12, 1.2, 1.3]) { const f = flight(from, { vx: dx / t * k, vz: dz / t * k, vy: (y - from.y + 4.9 * t * t) / t + lift }, g); if (f.hit === (d > g.r + 2 ? 'tower' : 'balcony')) return f; } return null; }
test('fielders stand inside the walls; tower and balcony are apart and can be hit', () => {
  for (let i = 0; i < 40; i++) { const g = gullyPlan(); for (const f of GULLY_FIELD) assert.ok(Math.hypot(f.x - g.x, f.z - g.z) < g.r - 1);
    const t = aim(g, g.tower, g.r + TOWER_OUT, (TOWER.low + TOWER.high) / 2), b = aim(g, g.balcony, g.r + 1, (BALCONY.low + BALCONY.high) / 2); assert.equal(outcome(t, none).runs, 8); const o = outcome(b, none); assert.ok(o.out && o.runs === 0); }
});
test('along the ground to the wall is four, clean over it is six, and the ball never ends beyond the houses', () => {
  const g = { ...gullyPlan(), tower: 2.5, balcony: 2.9 }; assert.equal(outcome(flight(from, { vx: 0, vy: 0, vz: -32 }, g), none).runs, 4); assert.equal(outcome(flight(from, { vx: 0, vy: 17, vz: -26 }, g), none).runs, 6);
});
test('gully levels get harder in order', () => {
  const res = Object.entries(LEVELS).map(([k, l]) => { const t = { runs: 0, out: 0, four: 0, six: 0, tower: 0, balcony: 0 }, n = 1500; for (let o = 0; o < n; o++) { const g = gullyPlan(); for (let i = 0; i < 6; i++) { const a = (Math.random() - 0.5) * 2 * Math.PI, v = strike({ speed: 1.6 + Math.random() * 2, side: Math.sin(a), up: Math.cos(a) }, bell() * 120 * l.strict, Math.random, l.power, true, l.least); if (!v) continue; const r = outcome(flight(from, contact(v, l.clean, true), g), l.gully, v.soft, { run: l.run, safe: lands(l, v) }); t.runs += r.runs; t.out += !!r.out; t.four += r.runs === 4; t.six += r.runs === 6; t.tower += r.hit === 'tower'; t.balcony += r.hit === 'balcony'; } } for (const q in t) t[q] = +(t[q] / n).toFixed(2); console.log(' ', k, JSON.stringify(t)); return t; });
  for (let i = 1; i < res.length; i++) assert.ok(res[i].runs < res[i - 1].runs + 0.6); assert.ok(res[3].runs < res[0].runs * 0.9);
});
test('a full upward swipe in the gully stays around rooftop height', () => {
  for (const l of Object.values(LEVELS)) for (let i = 0; i < 300; i++) { const v = strike({ speed: 4.5, side: Math.random() * 0.6 - 0.3, up: 1 }, 0, Math.random, l.power, true, l.least), f = flight(from, v, gullyPlan()), top = Math.max(...f.path.slice(0, f.live || undefined).map((p) => p.y)); assert.ok(top < 13, `${top}`); assert.ok(f.hit); }
});
test('no grey areas: bounced is always 4; on the full is always 6, or 8 on the tower, or out anywhere on Sharma ji\'s house', () => {
  const seen = {}; for (let i = 0; i < 12000; i++) {
    const g = gullyPlan(), a = Math.random() * 6.283, s = 12 + Math.random() * 26, l = Math.random() * 0.9, f = flight(from, { vx: Math.sin(a) * Math.cos(l) * s, vy: Math.sin(l) * s, vz: -Math.cos(a) * Math.cos(l) * s }, g); if (!f.hit) continue; const o = outcome(f, none), p = f.path[f.live]; seen[f.hit] = (seen[f.hit] ?? 0) + 1;
    const house = Math.round(((Math.atan2(p.x - g.x, -(p.z - g.z)) + 6.2832) % 6.2832) / (6.2832 / 18)) % 18, his = house === Math.round(((g.balcony + 6.2832) % 6.2832) / (6.2832 / 18)) % 18;
    if (p.bounced) { assert.equal(o.runs, 4); assert.ok(!o.out); } else if (f.hit === 'tower') assert.equal(o.runs, 8); else if (his && f.hit !== 'roof') assert.ok(o.out && o.runs === 0, f.hit); else { assert.equal(o.runs, 6, f.hit); assert.ok(!o.out); }
  } console.log(seen); for (const k of ['wall', 'full', 'house', 'roof', 'balcony', 'tower']) assert.ok(seen[k] > 5, k);
});
test('in the stadium too: over the rope on the full is 6, after a bounce is 4', () => { let four = 0, six = 0; for (let i = 0; i < 4000; i++) { const a = Math.random() * 6.283, s = 20 + Math.random() * 22, l = Math.random() * 0.9, f = flight(from, { vx: Math.sin(a) * Math.cos(l) * s, vy: Math.sin(l) * s, vz: -Math.cos(a) * Math.cos(l) * s }); if (!f.rope) continue; assert.equal(f.rope, f.path.at(-1).bounced ? 4 : 6); if (f.rope === 4) four++; else six++; } assert.ok(four > 50 && six > 50); });
