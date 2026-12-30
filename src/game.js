// Ball, bat and fielding rules. Metres and seconds. Batter's stumps at z = 0, bowler's end at z = -20.12.
// +x is the batter's right, which is the off side for a right-hander.
import { meets } from './gullyplan.js';
export const BAT_Z = -1.4, G = 9.8, ROPE = { x: 0, z: -10, r: 68 }, BALL_R = 0.036;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;

export const FIELD = [
  { name: 'slip', x: 2.4, z: 13 }, { name: 'point', x: 22, z: 10 }, { name: 'cover', x: 23, z: -18 }, { name: 'mid-off', x: 10, z: -34 }, { name: 'mid-on', x: -11, z: -34 },
  { name: 'midwicket', x: -24, z: -17 }, { name: 'square leg', x: -22, z: 13 }, { name: 'fine leg', x: -30, z: 40 }, { name: 'third man', x: 30, z: 42 }, { name: 'keeper', x: 0.4, z: 12 },
];

export function randomPlan(rnd = Math.random) { // pace in m/s, where it pitches, and the line at the stumps
  return { pace: 37 + rnd() * 6, length: 4.5 + rnd() * 5, line: -0.12 + rnd() * 0.5, seam: (rnd() - 0.5) * 0.24 };
}
// Slow and looping, and it turns a long way off the pitch: usually in towards the batter's legs, now and then the other way (the googly).
export function spinPlan(rnd = Math.random) {
  const googly = rnd() < 0.28; return { pace: 20.5 + rnd() * 3, length: 3.2 + rnd() * 2.6, line: -0.12 + rnd() * 0.42, seam: googly ? 0.3 + rnd() * 0.2 : -0.35 - rnd() * 0.25, googly };
}
// Left-arm quick: angled across from the other side, now and then ducking back in late.
export function leftPlan(rnd = Math.random) {
  const back = rnd() < 0.35; return { pace: 35 + rnd() * 5, length: 4.2 + rnd() * 4.5, line: -0.12 + rnd() * 0.46, seam: back ? -0.2 - rnd() * 0.12 : (rnd() - 0.4) * 0.2, back };
}
// Left-arm spin: turns the opposite way to the other spinner, now and then skidding straight on, a bit quicker.
export function leftSpinPlan(rnd = Math.random) {
  const skid = rnd() < 0.28; return { pace: (skid ? 23 : 20.5) + rnd() * 2.5, length: 3.2 + rnd() * 2.4, line: -0.12 + rnd() * 0.42, seam: skid ? -0.04 - rnd() * 0.06 : 0.3 + rnd() * 0.25, skid };
}
// Which bowlers you face, and in what order: any two of them, every pair as likely as the next.
export function draw(count, spells = 2, rnd = Math.random) {
  const all = Array.from({ length: count }, (_, i) => i), out = []; while (out.length < spells) out.push(...all.splice(Math.floor(rnd() * all.length), 1)); return out;
}
export function delivery(from, plan) {
  const bz = -plan.length, t1 = (bz - from.z) / plan.pace, vy = (BALL_R - from.y + 0.5 * G * t1 * t1) / t1;
  const pace2 = plan.pace * 0.87, up = -(vy - G * t1) * 0.52, aim = plan.line - plan.seam, k = (bz - from.z) / -from.z;
  const bx = from.x + (aim - from.x) * k, vx = (bx - from.x) / t1, vx2 = (plan.line - bx) / (-bz / pace2);
  const at = (t) => {
    if (t <= t1) return { x: from.x + vx * t, y: from.y + vy * t - 0.5 * G * t * t, z: from.z + plan.pace * t };
    const s = t - t1; return { x: bx + vx2 * s, y: Math.max(BALL_R, BALL_R + up * s - 0.5 * G * s * s), z: bz + pace2 * s };
  };
  const arrive = t1 + (BAT_Z - bz) / pace2, stumps = t1 - bz / pace2, s = at(stumps);
  return { at, bounce: t1, arrive, stumps, kmh: Math.round(plan.pace * 3.6), hitsStumps: Math.abs(s.x) < 0.15 && s.y < 0.75 };
}

// Errors are in ms at full speed; slower settings shrink them first.
export const WINDOW = 150; // ms either side of perfect in which the bat can touch the ball
export function timing(err) { const e = Math.abs(err); return e <= 40 ? 'perfect' : e <= 95 ? 'good' : e <= WINDOW ? 'poor' : 'miss'; }

// After the bat the ball is nudged a few centimetres, so it plainly hits the stumps or plainly misses. What happens never changes, only how clear it is.
export function plain(del) {
  const s = del.at(del.stumps); let x = s.x, y = s.y;
  if (del.hitsStumps) { x = Math.max(-0.1, Math.min(0.1, x)); y = Math.min(0.62, y); } else if (Math.abs(x) < 0.22 && y < 0.88) { if (y >= 0.75) y = 0.88; else x = x < 0 ? -0.22 : 0.22; }
  return (t) => { const p = del.at(t), u = Math.max(0, (t - del.arrive) / (del.stumps - del.arrive)); return { x: p.x + (x - s.x) * u, y: Math.max(BALL_R, p.y + (y - s.y) * Math.min(1, u)), z: p.z }; };
}
// How long a late swing still counts, in ms: a little beyond a fair hit. The ball gets to the stumps exactly then, so nothing is decided after it has gone by.
export const lateBy = (ease) => 95 * late(ease) / ease + 20;
// Late swings are judged harder than early ones: once the ball is past the bat there is little left to hit.
// The faster levels have little time to spare, so they are cut less.
const late = (ease) => 0.45 + ease * 0.5;
export const judged = (err, ease) => err * ease / (err > 0 ? late(ease) : 1);
// Ball time gone by since it reached the bat, for real time e. It leaves the bat at its own speed (slow), then hangs a little to arrive at the stumps, span away, after the wait.
export function hang(e, span, wait, slow) {
  if (span / slow >= wait) return e * span / wait; const soft = 0.2 * span / slow, k = (t) => soft * (1 - Math.exp(-t / soft)), c = (span - slow * k(wait)) / (wait - k(wait)); return c * e + (slow - c) * k(e);
}

// Which stroke a swipe asks for.
export const SOFT = 0.7; // only a really slow swipe defends; a relaxed one is a proper shot
// y: how high the ball is at the bat. Low balls are played off the front foot, high ones off the back foot.
// The words on the shot card (reason, below) use these same limits, so each reason means exactly one shot.
const YORKER = 0.38, LOW = 0.5, HIGH = 0.75, SQUARE = 0.88, WIDE = 0.3, SLIGHT = 0.12, FAST = 2.8;
export function strokeFor({ speed, side, up }, y = 0.7) {
  if (speed < SOFT) return y > HIGH ? 'block' : 'defence'; const across = Math.abs(side);
  if (across > SQUARE) { if (side < 0) return y < LOW ? 'sweep' : y > HIGH ? 'hook' : 'pull'; return y < LOW ? 'square' : y > HIGH && up > 0.2 ? 'uppercut' : 'cut'; }
  if (up < -0.35 && across > WIDE) return side > 0 ? (y < LOW ? 'reverse' : 'latecut') : y < LOW ? 'scoop' : 'glance'; // down and across: behind the wicket
  if (up > 0 && side <= WIDE && y < YORKER && speed > FAST) return 'helicopter';
  if (side > WIDE) return y > HIGH ? 'punch' : 'cover'; if (side < -WIDE) return 'flick'; if (side < -SLIGHT) return 'ondrive'; return up > 0 ? 'loft' : 'straight';
}
export const STROKES = { defence: 'Defence', straight: 'Straight drive', cover: 'Cover drive', loft: 'Lofted drive', cut: 'Square cut', pull: 'Pull shot', flick: 'Flick', ondrive: 'On drive', square: 'Square drive', punch: 'Back-foot punch', block: 'Back-foot defence', sweep: 'Sweep', hook: 'Hook shot', latecut: 'Late cut', reverse: 'Reverse sweep', glance: 'Leg glance', scoop: 'Scoop', uppercut: 'Upper cut', helicopter: 'Helicopter shot' };
// Shots that send the ball behind the wicket: how far round (degrees from straight), how high, and how much of the swing's speed is used.
const BEHIND = { latecut: { from: 112, to: 146, lift: 3, use: 0.95 }, reverse: { from: 102, to: 128, lift: 5, use: 1 }, glance: { from: 112, to: 146, lift: 3, use: 0.95 }, scoop: { from: 142, to: 164, lift: 40, use: 0.72 }, uppercut: { from: 116, to: 138, lift: 34, use: 0.85 } };
// Why the game chose that shot, in words: the height of the ball and the swipe as seen on the screen.
export function reason({ speed, side, up }, y) {
  const ball = y < YORKER ? 'Very low ball' : y < LOW ? 'Low ball' : y > HIGH ? 'High ball' : 'Thigh-high ball', across = Math.abs(side), way = side > 0 ? 'right' : 'left', tall = up > 0 ? 'up' : 'down'; if (speed < SOFT) return `${ball}, slow swipe`;
  const swipe = across > SQUARE ? way + (up > 0.2 ? ' and slightly up' : '') : across > WIDE ? `${tall} and ${way}` : across > SLIGHT ? `${tall} and slightly ${way}` : `straight ${tall}`;
  return `${ball}, ${speed > FAST ? 'fast swipe' : 'swipe'} ${swipe}`;
}

// swing: { speed, side, up }, err: ms late (+) or early (-). Returns the ball's velocity off the bat, or null for a miss.
// The same swing for either batter: side is 1 for a right-hander, -1 for a left-hander, whose off side is on the left.
export function strikeFor(side, swing, ...rest) { const v = strike({ ...swing, side: swing.side * side }, ...rest); if (v) { v.vx *= side; v.angle *= side; } return v; }
export function strike(swing, err, rnd = Math.random, boost = 1, low = false, least = 0.12) { // least: power of the gentlest shot. // low: the gully, where hits stay at rooftop height
  const q = timing(err); if (q === 'miss') return null;
  const power = least + (1 - least) * clamp((swing.speed - SOFT) / 2.8, 0, 1); let angle, lift, speed;
  if (q === 'poor') {
    speed = 9 + power * 13; lift = low ? 10 + rnd() * 28 : 12 + rnd() * 50;
    angle = err > 0 ? 125 + rnd() * 45 : -(20 + rnd() * 50); // late: thick edge behind; early: skied to leg
  } else if (swing.speed < SOFT) { speed = 3.5 + swing.speed * 1.5; lift = 1; angle = swing.side * 35; // dead bat
  } else {
    angle = Math.asin(clamp(swing.side, -1, 1)) / RAD * 1.05 + err * 0.16;
    speed = (13 + power * 26) * boost * (q === 'perfect' ? 1 : 0.84); lift = swing.up <= 0.15 ? 3 : low ? 5 + swing.up * 15 : 10 + swing.up * 30 * (0.6 + power * 0.4);
    if (q === 'good') lift += rnd() * (low ? 3 : 8);
    const back = BEHIND[strokeFor(swing, swing.y)]; if (back) { angle = Math.sign(swing.side) * (back.from + (back.to - back.from) * rnd()); speed *= back.use; lift = low && back.lift > 20 ? back.lift * 0.6 : back.lift; }
  }
  const a = angle * RAD, l = lift * RAD;
  return { q, power, soft: q !== 'poor' && swing.speed < SOFT, angle, lift, vx: Math.sin(a) * Math.cos(l) * speed, vy: Math.sin(l) * speed, vz: -Math.cos(a) * Math.cos(l) * speed };
}

export const STEP = 0.02;
// Where on the bat it hit. Not every well-timed shot comes out of the middle, so some roll to a fielder, some drop into a gap.
// clean: the level's chance of the middle of the bat; perfect timing makes it likelier. low: the gully, which is smaller.
export function contact(v, clean, low = false, rnd = Math.random) {
  if (v.soft || v.q === 'poor' || rnd() < clean + (v.q === 'perfect' ? 0.15 : 0)) return v;
  const kind = rnd(), was = Math.hypot(v.vx, v.vy, v.vz), a = Math.atan2(v.vx, -v.vz) + (rnd() - 0.5) * 0.5; let speed, lift, feel;
  if (kind < 0.5) { speed = (low ? 7.5 : 10.5) + rnd() * (low ? 7 : 11); lift = -4 + rnd() * 6; feel = 'Off the bottom of the bat'; } // bounces away along the ground
  else if (kind < 0.85) { speed = (low ? 9 : 12.5) + rnd() * (low ? 4 : 8); lift = 22 + rnd() * 20; feel = 'Off the toe of the bat'; } // a short chip that drops
  else { speed = was * (0.55 + rnd() * 0.2); lift = 3 + rnd() * 7; feel = 'Not quite the middle'; }
  speed = Math.min(speed, was); const l = lift * RAD; return { ...v, feel, lift, vx: Math.sin(a) * Math.cos(l) * speed, vy: Math.sin(l) * speed, vz: -Math.cos(a) * Math.cos(l) * speed };
}
export function flight(from, v, gully = null) {
  const seen = {}; let found = null, live = 0, stop = Infinity;
  let { x, y, z } = from, { vx, vy, vz } = v, bounced = false; const path = [{ x, y, z, bounced }];
  for (let i = 1; i < 700; i++) {
    const s = Math.hypot(vx, vy, vz), d = 0.0055 * s * STEP; vx -= vx * d; vy -= vy * d + G * STEP; vz -= vz * d;
    x += vx * STEP; y += vy * STEP; z += vz * STEP;
    if (y < BALL_R) { y = BALL_R; bounced = true; if (vy < -1) { vy *= -0.45; vx *= 0.8; vz *= 0.8; } else { vy = 0; const h = Math.hypot(vx, vz), f = Math.max(0, 1 - 3.2 * STEP / (h || 1)); vx *= f; vz *= f; } }
    path.push({ x, y, z, bounced });
    if (gully) {
      if (i > stop) break; const m = !(found?.back || found?.hit === 'tower') && Math.hypot(x - gully.x, z - gully.z) > gully.r ? meets(gully, path[i], seen) : null;
      if (m) { found = m; live ||= i; stop = i + (m.back ? 40 : m.land ? 30 : 45); if (m.land) { vx *= 0.2; vz *= 0.2; vy = 4.5; } if (m.back) { vx *= -0.28; vz *= -0.28; vy *= 0.3; } }
      if (found) continue;
    } else if (Math.hypot(x - ROPE.x, z - ROPE.z) > ROPE.r) return { path, rope: bounced ? 4 : 6 };
    if (bounced && Math.hypot(vx, vz) < 0.1) break;
  }
  return found ? { path, rope: found.runs, hit: found.hit, live } : { path, rope: 0 };
}

// Works out who gets to the ball first, and what the batter earns.
export function outcome({ path, rope, hit, live = path.length }, field = FIELD, soft = false, { run = 6.6, safe = false, single = 2.9 } = {}) { // single: seconds needed to steal one run, less in the small gully. // safe: this one cannot be caught
  if (soft) return { runs: 0, soft, text: 'Defended', end: Math.min(path.length - 1, 70) };
  let best = null, drop = false;
  for (let i = 15; i < live && !best; i++) {
    const p = path[i], t = i * STEP; if (p.y > 2.4) continue; if (safe && !p.bounced) { drop ||= field.some((f) => !f.off && Math.hypot(p.x - f.x, p.z - f.z) < 0.9 + Math.max(0, t - 0.4) * run); continue; } // it reached a fielder on the full, but he puts it down
    let near = Infinity;
    field.forEach((f, n) => { if (f.off) return; const d = Math.hypot(p.x - f.x, p.z - f.z), can = 0.9 + Math.max(0, t - 0.4) * run; if (d < can && d < near) { near = d; best = { who: n, name: f.name, i, t, x: p.x, z: p.z, caught: !p.bounced }; } });
  }
  if (!best && hit) return { rope, runs: rope, hit, out: hit === 'balcony', end: path.length - 1, text: { balcony: "Sharma ji's house. OUT!", tower: 'Water tower! 8!', wall: 'Bounced to the wall. FOUR!', full: 'Wall on the full. SIX!' }[hit] ?? 'SIX!' };
  if (!best && !rope) { // it stopped in a gap: the nearest fielder runs all the way to it
    const p = path.at(-1); field.forEach((f, n) => { if (f.off) return; const t = Math.max((path.length - 1) * STEP, 0.4 + (Math.hypot(p.x - f.x, p.z - f.z) - 0.9) / run); if (!best || t < best.t) best = { who: n, name: f.name, i: Math.ceil(t / STEP), t, x: p.x, z: p.z, caught: false }; });
  }
  if (!best) return { runs: rope, rope, text: rope === 6 ? 'SIX!' : rope === 4 ? 'FOUR!' : 'Dot ball', end: path.length - 1 };
  if (best.caught) return { ...best, out: true, runs: 0, end: best.i, text: `Caught at ${best.name}!` };
  // the fielder throws at the nearer stumps; the keeper, already at one end, throws to the other
  const near = Math.hypot(best.x, best.z), away = Math.hypot(best.x, best.z + PITCH), quick = best.t + 0.6 + Math.min(near, away) / THROW, runs = quick < single ? 0 : quick < 5.1 ? 1 : quick < 7.7 ? 2 : 3, far = best.name === 'keeper' || away < near, dist = far ? away : near;
  return { ...best, drop, runs, far, dist, back: best.t + 0.6 + dist / THROW, end: best.i, text: runs ? `${runs} run${runs > 1 ? 's' : ''}` : drop ? 'Dropped!' : `Straight to ${best.name}` };
}
// When the player decides the runs. legs: when each run sets off. per: seconds for one run.
export const MOST = 3;
export function ask(res, per) { const live = res.back !== undefined && !res.caught; return res.soft ? null : { manual: true, live, legs: [], start: Infinity, n: 0, per, far: !!res.far, out: false, release: live ? res.back - res.dist / THROW : Infinity, back: live ? res.back : Infinity }; }
const sets = (r, t) => Math.max(t, r.n ? r.legs[r.n - 1] + r.per : 0); // when the next run could start
// Is another run on? Says 'safe', 'risky', or nothing once it is hopeless or the throw is on its way.
export function another(r, t) { if (r.n >= MOST || t >= r.release || sets(r, t) >= r.release) return ''; const spare = r.back - sets(r, t) - r.per; return spare > 0.35 ? 'safe' : spare > -0.35 ? 'risky' : ''; }
export function go(r, t) { if (!another(r, t)) return false; r.legs.push(sets(r, t)); r.n = r.legs.length; r.start = r.legs[0]; return true; }
export function settleRun(r) { const last = r.n ? r.legs[r.n - 1] + r.per : 0; r.out = last > r.back; r.runs = r.n - (r.out ? 1 : 0); r.tight = !r.out && r.n > 0 && r.back - last < 0.35; return r; }
// How many runs along they are, at time t.
export function progress(r, t) { if (!r.manual) return Math.min(r.n, (t - r.start) / r.per); let u = 0; r.legs.forEach((s, i) => { if (t > s) u = i + Math.min(1, (t - s) / r.per); }); return u; }
// The running between the wickets for a fielded ball, decided by the game. All times are seconds from the hit. Tight runs are sometimes run out.
export const PITCH = 20.12, THROW = 26;
export function chase(res, risk = 0, rnd = Math.random) {
  if (!res.runs || res.back === undefined) return null; const start = 0.3, n = res.runs, spare = (res.back - 0.2 - start) / n, tight = spare < 2.7, out = tight && rnd() < risk;
  return { live: true, n, start, per: out ? (res.back + 0.4 - start) / n : Math.min(3.1, spare), release: res.back - res.dist / THROW, back: res.back, far: res.far, tight, out, runs: out ? n - 1 : n };
}
