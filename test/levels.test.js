import test from 'node:test'; import assert from 'node:assert/strict';
import { LEVELS, lands } from '../src/levels.js'; import { strike, contact, flight, outcome, BAT_Z } from '../src/game.js';
const bell = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / 0.707; };
// A player whose timing wanders by `off` ms, swiping in random directions, mostly attacking.
function overs(l, off, n = 2500) { const t = { runs: 0, out: 0, miss: 0, four: 0, six: 0 }; for (let i = 0; i < n * 6; i++) { const a = (Math.random() - 0.5) * 2 * Math.PI, w = { speed: 1.6 + Math.random() * 2, side: Math.sin(a), up: Math.cos(a) }, v = strike(w, bell() * off * l.strict, Math.random, l.power, false, l.least); if (!v) { t.miss++; continue; } const o = outcome(flight({ x: 0.1, y: 0.6, z: BAT_Z }, contact(v, l.clean)), l.field, v.soft, { run: l.run, safe: lands(l, v) }); t.runs += o.runs; if (o.out) t.out++; if (o.runs === 4) t.four++; if (o.runs === 6) t.six++; } for (const k in t) t[k] = +(t[k] / n).toFixed(2); return t; }
test('each level is clearly harder than the one before, for beginners and good players', () => {
  for (const off of [120, 60]) { const r = Object.entries(LEVELS).map(([k, l]) => [k, overs(l, off)]); console.log('timing wanders by', off, 'ms; per over:'); for (const [k, v] of r) console.log(' ', k, JSON.stringify(v)); for (let i = 1; i < r.length; i++) { assert.ok(r[i][1].runs < r[i - 1][1].runs * 0.98, r[i][0]); } assert.ok(r[0][1].out < 0.5); }
});
test('on Easy and Medium a relaxed swipe is a real shot that scores', () => {
  for (const l of [LEVELS.easy, LEVELS.medium]) { let runs = 0; const n = 6000; for (let i = 0; i < n; i++) { const a = (Math.random() - 0.5) * Math.PI, v = strike({ speed: 1.2, side: Math.sin(a), up: Math.cos(a) }, (Math.random() - 0.4) * 400 * l.strict, Math.random, l.power, false, l.least); assert.ok(!v?.soft); if (v) runs += outcome(flight({ x: 0.1, y: 0.6, z: BAT_Z }, contact(v, l.clean)), l.field, v.soft, { run: l.run, safe: lands(l, v) }).runs; } assert.ok(runs / n * 6 > 8, `${runs / n * 6}`); }
});
test('on every level and ground, connected shots mix boundaries, running and balls to fielders', async () => {
  const { gullyPlan } = await import('../src/gullyplan.js');
  for (const low of [false, true]) for (const [name, l] of Object.entries(LEVELS)) { let four = 0, ran = 0, dot = 0, n = 0; for (let i = 0; i < 2500; i++) { const a = (Math.random() - 0.5) * 2.4, w = { speed: 1 + Math.random() * 1.8, side: Math.sin(a), up: Math.random() < 0.75 ? Math.cos(a) : -0.3 }, v = strike(w, bell() * 80 * l.strict, Math.random, l.power, low, l.least); if (!v) continue; const o = outcome(flight({ x: 0.1, y: 0.6, z: BAT_Z }, contact(v, l.clean, low), low ? gullyPlan() : undefined), low ? l.gully : l.field, v.soft, { single: low ? 2.7 : undefined, run: l.run, safe: lands(l, v) }); n++; if (o.runs >= 4) four++; else if (o.runs) ran++; else if (!o.out) dot++; }
    assert.ok(four / n > 0.12 && four / n < 0.7, `${name} ${low} boundaries ${four / n}`); assert.ok(ran / n > 0.1, `${name} ${low} ran ${ran / n}`); assert.ok(dot / n > 0.05, `${name} ${low} dots ${dot / n}`); }
});
