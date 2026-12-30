import test from 'node:test'; import assert from 'node:assert/strict';
import { SwingTracker } from '../src/swing.js';
import { delivery, randomPlan, strike, flight, outcome, timing, BAT_Z, ROPE } from '../src/game.js';
const from = { x: 0.45, y: 2.2, z: -18.8 }, hit = { x: 0.1, y: 0.6, z: BAT_Z };
const swings = (pts) => { const out = [], s = new SwingTracker((w) => out.push(w)); for (const p of pts) s.update(...p); s.poll(1e6); return out; };

test('a quick hand sweep at 30 frames a second is one swing with the right direction', () => {
  const pts = []; for (let i = 0; i < 30; i++) { const u = Math.max(0, Math.min(1, (i - 12) / 5)); pts.push([0.4 + 0.6 * u * u * (3 - 2 * u), 0.5, i * 33]); }
  const w = swings(pts); assert.equal(w.length, 1); assert.ok(w[0].side > 0.95); assert.ok(Math.abs(w[0].t - 14.5 * 33) < 40, `peak at ${w[0].t}`);
});
test('a resting, jittery hand is not a swing', () => { const p = []; for (let i = 0; i < 90; i++) p.push([0.5 + 0.008 * Math.sin(i * 2.1), 0.5 + 0.008 * Math.cos(i * 1.7), i * 33]); assert.equal(swings(p).length, 0); });
test('a swing still counts when tracking drops out half way', () => { assert.equal(swings([[0.4, 0.5, 0], [0.4, 0.5, 33], [0.5, 0.45, 66], [0.95, 0.3, 200]]).length, 1); });
test('every delivery starts at the hand, bounces once and reaches the bat at a playable height', () => {
  for (let i = 0; i < 500; i++) {
    const d = delivery(from, randomPlan()), a = d.at(0), b = d.at(d.arrive); assert.ok(Math.abs(a.y - 2.2) < 1e-9 && Math.abs(d.at(d.bounce).y - 0.036) < 1e-6);
    assert.ok(Math.abs(b.z - BAT_Z) < 1e-6); assert.ok(b.y > 0.1 && b.y < 1.7, `height ${b.y}`); assert.ok(d.arrive > 0.35 && d.arrive < 0.6, `time ${d.arrive}`);
  }
});
test('some balls hit the stumps and some do not', () => { let n = 0; for (let i = 0; i < 1000; i++) n += delivery(from, randomPlan()).hitsStumps; assert.ok(n > 100 && n < 800, String(n)); });
test('bat direction sends the ball that way; far too early or late misses', () => {
  assert.ok(strike({ speed: 4, side: 0.9, up: 0 }, 0).vx > 20); assert.ok(strike({ speed: 4, side: -0.9, up: 0 }, 0).vx < -20); assert.ok(strike({ speed: 4, side: 0, up: 0 }, 0).vz < -30);
  assert.equal(strike({ speed: 4, side: 0, up: 0 }, 200), null); assert.equal(timing(-120), 'poor');
});
test('a hard, perfectly timed lofted straight hit is six; a soft push is not a boundary', () => {
  assert.equal(outcome(flight(hit, strike({ speed: 5, side: 0, up: 1 }, 0))).runs, 6);
  assert.ok(outcome(flight(hit, strike({ speed: 1.3, side: 0.3, up: 0 }, 0))).runs < 4);
});
test('mixed swings give a believable spread of results', () => {
  const n = { out: 0, 4: 0, 6: 0, low: 0 };
  for (let i = 0; i < 3000; i++) { const s = strike({ speed: 1.5 + Math.random() * 3.5, side: Math.random() * 2 - 1, up: Math.random() * 1.6 - 0.8 }, (Math.random() - 0.5) * 240); const o = outcome(flight(hit, s)); if (o.out) n.out++; else if (o.runs >= 4) n[o.runs]++; else n.low++; }
  console.log(n); for (const k in n) assert.ok(n[k] > 60, `${k}: ${n[k]}`);
});
test('the swipe picks a sensible stroke, and a soft one is a dead bat worth nothing', async () => {
  const { strokeFor } = await import('../src/game.js'), k = (speed, side, up) => strokeFor({ speed, side, up });
  assert.deepEqual([k(0.5, 0, 1), k(3, 0, -1), k(3, 0.05, 0.99), k(3, 0.6, 0.5), k(3, 0.97, 0.1), k(3, -0.95, 0.2), k(3, -0.5, 0)], ['defence', 'straight', 'loft', 'cover', 'cut', 'pull', 'flick']);
  const by = (side, up, y, speed = 3) => strokeFor({ speed, side, up }, y); assert.deepEqual([by(0.95, 0.2, 0.4), by(0.95, 0.2, 0.8), by(0.6, 0.6, 0.4), by(0.6, 0.6, 0.9), by(-0.95, 0.2, 0.4), by(-0.95, 0.2, 0.7), by(-0.95, 0.2, 0.95), by(-0.2, 0.9, 0.5), by(0, 1, 0.4, 0.5), by(0, 1, 0.9, 0.5)], ['square', 'cut', 'cover', 'punch', 'sweep', 'pull', 'hook', 'ondrive', 'defence', 'block']);
  const v = strike({ speed: 0.5, side: 0, up: 1 }, 0); assert.ok(v.soft && v.vy < 0.5); assert.equal(outcome(flight(hit, v), undefined, v.soft).runs, 0);
});
test('a ball that stops in a gap is still run for, never a silent dot', () => { let n = 0; for (let i = 0; i < 4000; i++) { const s = strike({ speed: 1.4 + Math.random() * 3, side: Math.random() * 2 - 1, up: -0.5 }, 0), o = outcome(flight(hit, s)); assert.notEqual(o.text, 'Dot ball'); if (o.i * 0.02 > 3) n += o.runs > 0; } assert.ok(n > 20, String(n)); });
test('the spinner is slower, turns a long way, usually in towards the legs, and stays playable', async () => {
  const { spinPlan } = await import('../src/game.js'); let legs = 0, stumps = 0; const n = 2000;
  for (let i = 0; i < n; i++) {
    const d = delivery(from, spinPlan()), b = d.at(d.arrive), p = d.at(d.bounce), a = d.at(0), before = (p.x - a.x) / (p.z - a.z), after = (b.x - p.x) / (b.z - p.z), turn = after - before;
    assert.ok(Math.abs(turn) > 0.04, `turn ${turn}`); if (turn < 0) legs++; stumps += d.hitsStumps; assert.ok(b.y > 0.1 && b.y < 1.2, `height ${b.y}`); assert.ok(d.arrive > 0.7 && d.arrive < 1, `time ${d.arrive}`); assert.ok(d.kmh > 70 && d.kmh < 88);
  }
  assert.ok(legs > n * 0.6 && legs < n * 0.85); assert.ok(stumps > n * 0.1 && stumps < n * 0.9);
});
test('a left-hander is the exact mirror of a right-hander', async () => {
  const { strikeFor } = await import('../src/game.js');
  for (const err of [0, 60, -60, 120, -120]) for (const side of [0.9, 0.5, 0, -0.5, -0.9]) { const r = strikeFor(1, { speed: 3, side, up: 0.4 }, err, () => 0.5), l = strikeFor(-1, { speed: 3, side: -side, up: 0.4 }, err, () => 0.5); assert.ok(Math.abs(r.vx + l.vx) < 1e-9 && r.vy === l.vy && r.vz === l.vz); }
});
test('batters are home before a safe throw arrives, short of the crease when run out, and never run on dots, catches or boundaries', async () => {
  const { chase, contact } = await import('../src/game.js'); let safe = 0, out = 0;
  for (let i = 0; i < 6000; i++) {
    const v = strike({ speed: 1 + Math.random() * 2, side: Math.random() * 2 - 1, up: Math.random() - 0.3 }, (Math.random() - 0.5) * 100); const o = outcome(flight(hit, contact(v, 0.3))), r = chase(o, 0.5);
    if (o.out || !o.runs || o.runs >= 4) { assert.equal(r, null); continue; } const done = r.start + r.n * r.per; assert.ok(r.release < r.back && r.release > o.t); assert.ok(r.per > 1.9 && r.per < 3.6, `per ${r.per}`);
    if (r.out) { out++; assert.ok(done > r.back + 0.3 && r.runs === o.runs - 1); } else { safe++; assert.ok(done <= r.back - 0.19 && r.runs === o.runs); }
  } assert.ok(safe > 500 && out > 50, `${safe} ${out}`);
});
test('choosing runs: a prompt tap is safe where the game would run, waiting can cost a wicket, and hopeless runs are not offered', async () => {
  const { ask, another, go, settleRun, progress, contact } = await import('../src/game.js'); let ones = 0, outs = 0, more = 0;
  for (let i = 0; i < 6000; i++) {
    const v = strike({ speed: 1 + Math.random() * 2, side: Math.random() * 2 - 1, up: Math.random() - 0.3 }, (Math.random() - 0.5) * 100), o = outcome(flight(hit, contact(v, 0.3))); if (o.back === undefined || o.caught) { assert.ok(!ask(o, 2)?.live); continue; }
    const r = ask(o, 2); if (o.runs) { assert.ok(another(r, 0.6)); go(r, 0.6); settleRun(r); assert.ok(!r.out && r.runs === 1); ones++; }
    const g = ask(o, 2); for (let t = 0.4; t < 9; t += 0.05) go(g, t); settleRun(g); assert.ok(g.n <= 3 && g.legs.every((s) => s < g.release)); assert.equal(g.runs, g.legs.filter((s) => s + 2 <= g.back).length); outs += g.out; more += g.runs > o.runs; assert.equal(Math.round(progress(g, 99)), g.n);
    assert.equal(another(ask(o, 2), o.back), '');
  } assert.ok(ones > 500 && outs > 100, `${ones} ${outs} ${more}`);
});
test('the left-armers: the quick is fast and playable, the spinner mostly turns the other way, and both come from the other side', async () => {
  const { leftPlan, leftSpinPlan } = await import('../src/game.js'), left = { ...from, x: -from.x }, n = 2000; let away = 0, hit = [0, 0];
  for (let i = 0; i < n; i++) for (const [j, make] of [leftPlan, leftSpinPlan].entries()) {
    const d = delivery(left, make()), b = d.at(d.arrive), p = d.at(d.bounce), a = d.at(0), turn = (b.x - p.x) / (b.z - p.z) - (p.x - a.x) / (p.z - a.z); hit[j] += d.hitsStumps;
    assert.ok(Math.abs(b.x) < 0.75, `line ${b.x}`); assert.ok(b.y > 0.1 && b.y < 1.5, `height ${b.y}`); if (j) { away += turn > 0.04; assert.ok(d.kmh >= 73 && d.kmh < 93 && d.arrive > 0.6); } else assert.ok(d.kmh >= 126 && d.kmh <= 144);
  } assert.ok(away > n * 0.6 && away < n * 0.85, String(away)); assert.ok(hit.every((h) => h > n * 0.1 && h < n * 0.9), String(hit));
});
test('any two bowlers, in any order, each as likely as the next, and never the same one twice', async () => {
  const { draw } = await import('../src/game.js'), seen = {}; for (let i = 0; i < 12000; i++) { const o = draw(4); assert.equal(new Set(o).size, 2); seen[o] = (seen[o] ?? 0) + 1; }
  assert.equal(Object.keys(seen).length, 12); for (const k in seen) assert.ok(seen[k] > 800 && seen[k] < 1200, k + ' ' + seen[k]);
});
test('every ball plainly hits or plainly misses the stumps, and that never changes the result or the ball the bat meets', async () => {
  const { plain, randomPlan, spinPlan, leftPlan, leftSpinPlan } = await import('../src/game.js'); let hit = 0, miss = 0;
  for (let i = 0; i < 6000; i++) { const make = [randomPlan, spinPlan, leftPlan, leftSpinPlan][i % 4], d = delivery(i % 4 > 1 ? { ...from, x: -from.x } : from, make()), at = plain(d), s = at(d.stumps); assert.deepEqual(at(d.arrive), d.at(d.arrive));
    if (d.hitsStumps) { hit++; assert.ok(Math.abs(s.x) <= 0.1001 && s.y <= 0.6201); } else { miss++; assert.ok(Math.abs(s.x) >= 0.2199 || s.y >= 0.8799, `${s.x} ${s.y}`); } }
  assert.ok(hit > 500 && miss > 500);
});
test('the ball leaves the bat at its own speed, never stops or turns back, and is at the stumps exactly when time runs out', async () => {
  const { hang, lateBy } = await import('../src/game.js'), { LEVELS } = await import('../src/levels.js');
  for (const l of Object.values(LEVELS)) for (const span of [0.03, 0.04, 0.055, 0.08]) for (const slow of [l.slow, Math.min(1, l.slow * 1.5)]) { const w = lateBy(l.strict) / 1000; assert.ok(Math.abs(hang(w, span, w, slow) - span) < 1e-9); assert.equal(hang(0, span, w, slow), 0); let was = 0; for (let e = 0.005; e <= w; e += 0.005) { const v = hang(e, span, w, slow); assert.ok(v > was); was = v; } }
});
test('late swings are judged harder than early ones, and none counts once the ball is at the stumps', async () => {
  const { judged, lateBy, timing } = await import('../src/game.js'), { LEVELS } = await import('../src/levels.js');
  for (const l of Object.values(LEVELS)) { assert.equal(judged(-100, l.strict), -100 * l.strict); assert.ok(judged(100, l.strict) > 1.3 * 100 * l.strict); assert.ok(lateBy(l.strict) < 240); assert.notEqual(timing(judged(lateBy(l.strict) - 25, l.strict)), 'miss'); }
});
test('fancy shots: down and across goes behind the wicket, for either hand, and the card says why', async () => {
  const { strokeFor, strikeFor, reason } = await import('../src/game.js'), of = (side, up, y, speed = 3) => strokeFor({ speed, side, up }, y);
  assert.deepEqual([of(0.7, -0.7, 0.7), of(0.7, -0.7, 0.4), of(-0.7, -0.7, 0.7), of(-0.7, -0.7, 0.4), of(0.93, 0.36, 0.95), of(-0.2, 0.97, 0.35)], ['latecut', 'reverse', 'glance', 'scoop', 'uppercut', 'helicopter']);
  for (const hand of [1, -1]) for (const y of [0.4, 0.7]) for (const side of [0.7, -0.7]) for (let i = 0; i < 50; i++) { const v = strikeFor(hand, { speed: 3, side, up: -0.7, y }, 0); assert.ok(v.vz > 0 && Math.sign(v.vx) === Math.sign(side), 'goes behind, on the side of the swipe'); }
  assert.equal(reason({ speed: 2, side: -0.97, up: 0.1 }, 0.4), 'Low ball, swipe left'); assert.equal(reason({ speed: 3, side: 0.6, up: 0.8 }, 0.9), 'High ball, fast swipe up and right'); assert.equal(reason({ speed: 0.4, side: 0, up: 1 }, 0.7), 'Thigh-high ball, slow swipe');
});
test('each reason on the shot card means exactly one shot', async () => {
  const { strokeFor, reason, STROKES } = await import('../src/game.js'), seen = new Map(), shots = new Set();
  for (const speed of [0.5, 1.5, 2.8, 3.4]) for (let y = 0.28; y < 1.05; y += 0.01) for (let a = -180; a < 180; a += 0.5) { const s = { speed, side: Math.sin(a * Math.PI / 180), up: Math.cos(a * Math.PI / 180) }, why = reason(s, y), shot = strokeFor(s, y); shots.add(shot); assert.equal(seen.get(why) ?? shot, shot, why); seen.set(why, shot); }
  assert.deepEqual([...shots].sort(), Object.keys(STROKES).sort()); // and every shot can be played
});
