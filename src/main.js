import * as THREE from 'three';
import { Person, bowl, PACE, SPINNER, LEFT_QUICK, LEFT_SPIN, runPose, mix, idle, PICK, HOLD, TAKE, SHOW, READY, KEEP, BACK, FLING, RUN_TIME } from './people.js';
import { Batter } from './batter.js';
import { buildGround, buildBat } from './ground.js';
import { FIELD, BAT_Z, STEP, WINDOW, strokeFor, STROKES, SOFT, reason, delivery, randomPlan, spinPlan, leftPlan, leftSpinPlan, draw, strikeFor, contact, plain, lateBy, judged, hang, flight, outcome, chase, ask, another, go, settleRun, progress, PITCH, timing } from './game.js';
import { LEVELS, lands } from './levels.js';
import { newSeed, seeded, pack, unpack, judge } from './challenge.js';
import { gullyPlan, whereabouts } from './gullyplan.js';
import { buildGully } from './gully.js';
import { SwingTracker } from './swing.js';
import { CameraBat } from './camera.js';
import { Sound } from './sound.js';
import { line } from './street.js';
import { BALLS, symbol, total, outsIn, verdict, message, goal, advice, cleanName, NAME_MAX, chipColour, picture, send } from './share.js';

const $ = (id) => document.getElementById(id), phone = matchMedia('(pointer: coarse)').matches, renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.6 : 1.5)); renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 600); scene.fog = new THREE.Fog('#dce9ef', 120, 700);
scene.add(new THREE.HemisphereLight('#dcebff', '#6f7f4a', 1.9)); const sun = new THREE.DirectionalLight('#fff0d2', 3.4); sun.position.set(28, 48, 6); sun.target.position.set(0, 0, -14); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 130 }); scene.add(sun, sun.target);
const ground = buildGround(scene), sound = new Sound();
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14), new THREE.MeshStandardMaterial({ color: '#c4160f', emissive: '#b00a04', emissiveIntensity: 0.55, roughness: 0.32 })); ball.castShadow = true;
for (const x of [-0.0045, 0, 0.0045]) { const s = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(0.0362 ** 2 - x * x), 0.0011, 6, 40).rotateY(Math.PI / 2).translate(x, 0, 0), new THREE.MeshBasicMaterial({ color: '#f3e6cf' })); ball.add(s); } // the stitched seam
scene.add(ball);
// From behind, the bat always hides the ball just as they meet. So for that moment the ball shows through, with a quick flash where it was hit.
const through = new THREE.Mesh(ball.geometry, new THREE.MeshStandardMaterial({ color: '#c4160f', emissive: '#b00a04', emissiveIntensity: 0.55, roughness: 0.32, transparent: true, depthTest: false })); through.renderOrder = 6; through.visible = false; scene.add(through);
const flash = new THREE.Mesh(new THREE.RingGeometry(0.62, 1, 28), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, depthTest: false, depthWrite: false, fog: false })); flash.renderOrder = 5; flash.visible = false; scene.add(flash);
const VIEW = { x: 0.45, y: 1.5, z: 2.3, look: 0.5, turn: -0.9 }; // the batting view: low, and a little to the off side so the batter does not block the ball
const halo = new THREE.Mesh(new THREE.CircleGeometry(0.056, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })); scene.add(halo); // a white edge, so the ball shows against busy houses
const trail = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(ball.geometry, new THREE.MeshBasicMaterial({ color: '#fff1e0', transparent: true, opacity: 0.2 * (1 - i / 14), depthWrite: false })); scene.add(m); return m; }), past = [];

// The people. Each ground has its own set, made the first time it is needed.
const skins = ['#a9714b', '#8d5a3a', '#c08a61', '#7a4d31'], casual = ['#d8432f', '#f0f0ea', '#e8a21c', '#7b3f93', '#2c8a50', '#58a7d8', '#e79aa5', '#39445c', '#c96b4a', '#cfe0a8'];
function makeCast(gully) {
  const group = new THREE.Group(), add = (look, x = 0, z = 0) => { const p = new Person(look); p.group.position.set(x, 0, z); group.add(p.group); return p; }, kit = { shirt: '#147a55', trousers: '#147a55', trim: '#ffcf33' }; scene.add(group);
  const bowlers = [add(gully ? { shirt: '#c0392b', trousers: '#39445c', skin: '#b98258', longHair: true } : { ...kit, skin: '#b98258', longHair: true, number: '99' }),
    add(gully ? { shirt: '#e9a03b', trousers: '#f1ead8', skin: '#8d5a3a', hair: '#c9c6bf', beard: true, moustache: true, kurta: true } : { ...kit, skin: '#8d5a3a', hair: '#c9c6bf', beard: true, moustache: true, number: '11' }),
    add(gully ? { shirt: '#2c8a50', trousers: '#23262c', skin: '#a9714b', beard: true, lefty: true } : { ...kit, skin: '#a9714b', beard: true, number: '56', lefty: true }),
    add(gully ? { shirt: '#58a7d8', trousers: '#6b5a45', skin: '#7a4d31', cap: '#d8432f', moustache: true, lefty: true } : { ...kit, skin: '#7a4d31', cap: '#0c4f37', moustache: true, number: '27', lefty: true })];
  Object.assign(bowlers[0], { style: PACE, name: 'Express Bunty', about: 'Long run, very fast', plan: randomPlan, ease: 1 }); Object.assign(bowlers[1], { style: SPINNER, name: 'Googly Chacha', about: 'Slow, and it turns. Wait for it', plan: spinPlan, ease: 1.5 });
  Object.assign(bowlers[2], { style: LEFT_QUICK, name: 'Toofani Tinku', about: 'Left-arm, fast, from the other side', plan: leftPlan, ease: 1 }); Object.assign(bowlers[3], { style: LEFT_SPIN, name: 'Chakri Pintu', about: 'Left-arm spin, turns the other way', plan: leftSpinPlan, ease: 1.5 }); // ease: how much of the level's slowing down is given back, as he is slow already
  const fielders = FIELD.map((f, i) => ({ p: add(gully ? { shirt: casual[i], trousers: ['#39445c', '#6b5a45', '#23262c'][i % 3], skin: skins[i % 4], beard: i % 4 === 1, moustache: i % 4 === 2 } : { ...kit, skin: skins[i % 4], cap: '#0c4f37', beard: i % 3 === 0, moustache: i % 3 === 1, number: String([7, 18, 45, 10, 33, 8, 21, 4, 63, 1][i]) }), home: f, x: f.x, z: f.z, phase: 0 }));
  const umpire = add(gully ? { shirt: '#f4efe0', trousers: '#e9e2cf', hair: '#cfcfca', beard: true, kurta: true } : { shirt: '#e8e4d8', trousers: '#23262c', cap: '#f4f4f0', hat: true, belt: '#5a3b22', moustache: true }); umpire.pose({ ra: -20, la: -20, re: 60, le: 60 });
  const partner = add(gully ? { shirt: '#58a7d8', trousers: '#6b5a45' } : { shirt: '#2a62b8', trousers: '#2a62b8', cap: '#173f80' }); const bat = buildBat(); bat.position.set(0, -0.045, 0.01); bat.rotation.set(-0.95, 0, 0); partner.hand.add(bat);
  return { group, bowlers, fielders, partner, umpire, batter: new Batter(group, gully ? { shirt: '#e8a21c', trousers: '#39445c', skin: '#a9714b' } : undefined) };
}
const casts = {}; let bowler, bowlers, partner, umpire, fielders, batter, gully = null, runIn = RUN_TIME, order = draw(4);
let seed = newSeed(), dice = Math.random, dare = null, tries = 0; // every game grows from one number, so a link can bowl the same balls again. dice: the luck on this ball. dare: the friend's game to beat
const WAITING = { ...READY, y: -0.05, lean: 18, rt: 22, lt: 22, rk: 35, lk: 35 };
const arm = () => bowler.style.arm ?? 1; // 1 right-arm, -1 left-arm: the umpire and the other batter stand clear of his run
function settle() { umpire.group.position.set(-0.75 * arm(), 0, -22.4); umpire.group.rotation.y = 0; partner.group.position.set(-1.9 * arm(), 0, -20.3); partner.group.rotation.y = 0; partner.pose(WAITING); for (const s of [...ground.stumps, ...ground.far]) s.rotation.set(0, 0, 0); } // back to where they were before the ball
let street = false, side = 1, places = FIELD; // side: 1 right-handed batter, -1 left-handed. places: where the fielders stand
const stand = () => { side = document.querySelector('[name=side]:checked').value === 'left' ? -1 : 1; batter.side = side; batter.reset(); };
function change(n) { bowlers.forEach((b, i) => { b.group.visible = i === order[n]; }); bowler = bowlers[order[n]]; runIn = street ? Math.min(2.9, bowler.style.runup) : bowler.style.runup; }
function setGround(kind, rnd = Math.random) {
  gully?.dispose(); gully = null; const g = kind === 'gully'; casts[kind] ??= makeCast(g); for (const k in casts) casts[k].group.visible = k === kind; ({ bowlers, fielders, partner, umpire, batter } = casts[kind]); street = g; change(0); settle();
  ground.stadium.visible = !g; sound.street = g; if (g) { const p = gullyPlan(rnd); gully = { ...buildGully(scene, p), plan: p }; gully.sharma(0, false); }
}
const face = (g, x, z) => { g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z); };

let held = null, errs = [], phase = 'menu', clock = 0, ballT = 0, plan, del, player = '', mode = LEVELS.easy, slow = mode.slow, over = [], level = mode.name, file = null, source = 'mouse', shot = null, wide = null, arriveAt = 0, bias = 0, note = '', shotT = 0, stepIx = 0, cue = 0, paused = false;
const eye = new THREE.Vector3(VIEW.x, VIEW.y, VIEW.z), look = new THREE.Vector3(VIEW.turn, VIEW.look, -9), wantEye = eye.clone(), wantLook = look.clone(), from = new THREE.Vector3(), hand = { x: 0.15, y: 0.1 };
// Easier levels forgive more: ease shrinks the timing error before it is judged.
const ease = () => mode.strict, reach = () => WINDOW / ease();
const show = (text, tip = '') => { $('msg').textContent = text; delete $('msg').dataset.sub; $('msg').classList.toggle('on', !!text); if (tip) { $('tip').textContent = tip; if (!$('shot').hidden) { const n = $('shotName').textContent; $('feel').textContent = tip.replace(`${n}. `, '').replace(n, '').replace('Missed it', $('feel').textContent || 'Missed it').trim(); } } };
const bestOf = () => { try { return +localStorage.getItem(`top-${level}`) || 0; } catch { return 0; } };
const now6 = () => over, friend = () => dare?.name || 'Your friend';
const board = () => { $('score').textContent = `${total(over)} run${total(over) === 1 ? '' : 's'}`; $('speed').textContent = over.length ? `Last ball ${Math.round(del.kmh * slow)} km/h` : bestOf() && !dare ? `${level}. Best: ${bestOf()}` : level; $('target').textContent = dare ? `${friend()} got ${total(dare.list)}` : ''; chips($('chips'), true); };

function chips(box, blanks, over = now6()) { box.replaceChildren(...Array.from({ length: blanks ? BALLS : over.length }, (_, i) => { const e = document.createElement('span'), b = over[i]; if (b) { e.textContent = symbol(b); e.dataset.n = i + 1; e.setAttribute('aria-label', `Ball ${i + 1}: ${b.out ? `${b.runs ? `${b.runs} and ` : ''}out` : b.runs}`); if (b.out && b.runs) e.style.fontSize = blanks ? '11px' : '15px'; e.style.background = chipColour(b); if (b.out) e.style.color = '#fff'; } else e.className = 'left'; return e; })); }

// ---- swings ----
const tracker = new SwingTracker((s) => onSwing(s));
const lanes = (r) => { r.lane = (r.n % 2 > 0) === r.far ? -1.05 * side : -1.9 * arm(); r.wing = r.lane < 0 ? 0.85 : -0.85; };
let choosing = false; // the player decides the runs
function runNow() { if (choosing && (phase === 'shot' || phase === 'field') && shot?.run && go(shot.run, Math.max(0, shotT))) { sound.step(1); navigator.vibrate?.(15); offer(); } }
function offer() { const r = shot?.run, on = choosing && r && (phase === 'shot' || phase === 'field') && shotT > 0.15 ? another(r, shotT) : '', b = $('go'); if (b.hidden === !!on) b.hidden = !on; if (on) { const t = `${on === 'risky' ? 'Risky run' : 'Run'}${r.n ? ` ${r.n + 1}` : ''}`; if (b.textContent !== t) b.textContent = t; b.classList.toggle('risky', on === 'risky'); } }
const tallBall = () => del?.at(del.arrive).y;
const strokeOf = (s) => strokeFor({ ...s, side: s.side * side }, tallBall());
// The shot card: which shot it was and why, until the next run-up.
function card(s) { $('shot').hidden = !s; if (!s) return; $('shotName').textContent = STROKES[strokeOf(s)]; $('why').textContent = reason(s, tallBall()); $('feel').textContent = ''; $('arrow').style.transform = `rotate(${Math.atan2(s.side, s.up)}rad)`; $('arrow').style.visibility = s.speed < SOFT ? 'hidden' : ''; }
function onSwing(s) { // s.t is when the picture was taken, on the performance.now clock
  if (source === 'camera') s = { ...s, up: Math.max(-0.34, s.up) }; // an arm swing often dips, so it never asks for the shots behind the wicket
  const err = s.t - arriveAt - (source === 'camera' ? bias : 0); if ((gone || phase === 'bowled') && wide === null && !shot && err < 700) { wide = err; meter(err); note = 'Too late'; card(s); $('feel').textContent = note; batter.play(strokeOf(s), del.at(del.arrive), true); return; }
  if (phase !== 'ball' || shot || gone) return;
  if (err < -reach() - 180) return; // the backlift
  const at = meet(), hold = batter.play(strokeOf(s), at, true); if (Math.abs(err) > reach()) { wide = err; meter(err); card(s); $('feel').textContent = 'Missed it'; return; }
  let v = strikeFor(side, { ...s, y: tallBall() }, judged(err, ease()), dice, mode.power, !!gully, mode.least); v &&= contact(v, mode.clean, !!gully, dice); if (source === 'camera') bias = Math.max(-120, Math.min(120, bias + err * 0.25)); // learns this camera's delay
  shot = { v, err, name: STROKES[strokeOf(s)] }; meter(err); card(s); begin(v, at, hold);
}
// Where bat and ball meet: at the bat, or where a late swing finds the ball, a little further back.
const meet = () => { let t = del.arrive; if (ballT > t) { const z = del.at(t).z + 0.4; while (t < ballT && path(t).z < z) t += 0.001; } const p = t > del.arrive ? path(t) : del.at(t); return { x: p.x, y: p.y, z: p.z }; };
const words = (err) => { const q = timing(judged(err, ease())); return q === 'perfect' ? 'Perfect timing' : `${q === 'good' ? 'A little' : 'Too'} ${err < 0 ? 'early' : 'late'}`; };
// The timing tracker: where each swing of this over fell, from early to late.
let gone = 0, path = null, hitAt = null, marks = []; // gone: the ball is past the bat and can no longer be played
const wait6 = () => lateBy(ease()) + (source === 'camera' ? cam.delay + Math.max(0, bias) + 60 : 0);
function meter(err) { // err: ms late (+) or early (-), null for no swing, undefined to clear
  if (err === undefined) marks = []; else marks[over.length] = err;
  $('dots').replaceChildren(...marks.map((m, i) => { if (m === null || m === undefined) return null; const e = document.createElement('i'); e.style.left = `${50 + Math.max(-1, Math.min(1, judged(m, ease()) / WINDOW)) * 47}%`; if (err !== null && i === over.length) e.className = 'now'; return e; }).filter(Boolean));
  const q = err === undefined || err === null ? '' : timing(judged(err, ease())); $('call').textContent = err === undefined ? '-' : err === null ? 'No swing' : q === 'perfect' ? 'Perfect' : words(err); $('call').className = q === 'perfect' ? 'great' : q === 'good' ? 'near' : err === undefined ? '' : 'off';
}
function begin(v, start, hold) { // the ball waits for the bat to come down, at most a seventh of a second
  start.y = Math.max(0.15, start.y); shot.fly = flight(start, v, gully?.plan); shot.res = outcome(shot.fly, places, v.soft, { run: mode.run, safe: lands(mode, v, dice), single: gully ? 2.7 : undefined }); shot.run = choosing ? ask(shot.res, mode.legs - (gully ? 0.15 : 0)) : chase(shot.res, mode.risk, dice); if (shot.run?.out) Object.assign(shot.res, { runs: shot.run.runs, out: true, text: 'RUN OUT!' }); if (shot.run) { lanes(shot.run); if (choosing) shot.run.wing = 0.85 * side; } shot.was = ball.position.clone(); shot.hold = Math.max(hold, 0.001); shotT = -shot.hold; phase = 'shot'; note = `${shot.name}${v.feel ? `. ${v.feel}` : ''}`; if (shot.res.drop && shot.res.runs) note = `Dropped! ${note}`;
}
const SPELL = BALLS / 2; let intro = false; // balls each
function next(delay = 0) {
  phase = 'wait'; clock = -delay; shot = null; wide = null; change(over.length < SPELL ? 0 : 1); plan = bowler.plan(seeded(seed, 10 + over.length)); dice = seeded(seed, 20 + over.length); plan.line *= side; slow = Math.min(1, mode.slow * bowler.ease); intro = over.length % SPELL === 0;
  if (intro) { held = null; settle(); clock = -2; bowl(bowler, -runIn); bowler.group.rotation.y = 0; const z = bowler.group.position.z; eye.copy(wantEye.set(1.75 * arm(), 1.6, z + 3.9)); look.copy(wantLook.set(0.72 * arm(), 1.25, z)); ball.visible = true; show(bowler.name); $('msg').dataset.sub = bowler.about; } // meet the new bowler at the end of his run
}
function setup() { card(null); held = null; intro = false; phase = 'run'; clock = -runIn; show(''); stepIx = 0; ball.visible = true; batter.reset(); settle(); fielders.forEach((f) => { f.x = f.home.x; f.z = f.home.z; }); wantEye.set(VIEW.x * side, VIEW.y, VIEW.z); wantLook.set(VIEW.turn * side, VIEW.look, -9); eye.copy(wantEye); look.copy(wantLook); tracker.reset(); }
const gather = () => shot && shot.res.who !== undefined ? { who: shot.res.who, x: shot.res.x, z: shot.res.z, caught: shot.res.caught, from: ball.position.clone(), t: 0 } : null;
function finish(text, r, out) { phase = 'over'; clock = 0; if (!shot?.run?.thrown) held = gather(); if (shot?.run?.thrown && shot.run.out) note = `${r ? `${r} run${r > 1 ? 's' : ''} completed. ` : ''}${shot.name}`; else if (shot?.run?.thrown && shot.run.tight) note += '. Just made it!'; over.push({ runs: r, out }); if (shot || wide !== null) errs.push(shot ? shot.err : wide); board(); if (gully) { const res = shot?.res, said = line(res?.hit ? (shot.smash ? 'smash' : res.hit) : res?.caught ? 'caught' : text === 'BOWLED!' ? 'bowled' : r === 0 && !out ? 'dot' : ''); if (said) note = `${said} ${note}`; if (out) sound.say('groan', 0.05); else if (r >= 4) { sound.say('cheer'); if (r >= 6) { sound.say('whistle', 0.35); sound.say('dhol', 0.5); } } } show(text, note); if (out || r >= 4) sound.roar(0.3); }

function drawFielders(dt) {
  fielders.forEach((f, i) => {
    let goal = held?.who === i ? held : null; if (phase === 'shot' && shot.res.who === i) goal = shot.res; else if (phase === 'shot' && shot.res.who === undefined && !shot.res.soft) { const e = shot.fly.path.at(-1); if (f.p.group.visible && Math.hypot(e.x - f.home.x, e.z - f.home.z) < 38) goal = e; }
    const g = f.p.group; let v = 0; if (goal && (held || shotT > 0.4)) { const dx = goal.x - f.x, dz = goal.z - f.z, d = Math.hypot(dx, dz); v = Math.min(mode.run, Math.max(0, d - 0.25) / Math.max(dt, 0.001)); f.x += dx / (d || 1) * v * dt; f.z += dz / (d || 1) * v * dt; if (v > 1) g.rotation.y = Math.atan2(dx, dz); }
    if (goal && goal === held) { // reach the ball, gather it, then stand up with it
      if (held.caught || v < 0.6 || held.t > 0) held.t += dt; if (held.t > 0) { const k = (a, b) => { const u = Math.min(1, Math.max(0, (held.t - a) / (b - a))); return u * u * (3 - 2 * u); }, down = held.from.y < 0.9, first = down ? PICK : held.from.y > 1.55 ? TAKE : HOLD; g.position.set(f.x, 0, f.z); f.p.pose(mix(mix(READY, first, k(0, 0.16)), held.caught ? SHOW : HOLD, k(down ? 0.34 : 0.45, down ? 0.75 : 0.8))); face(g, 0, 0); if (shot?.run?.thrown) { const r = shot.run.release, m = (a, b) => Math.min(1, Math.max(0, (shotT - a) / (b - a))); if (shotT > r - 0.3) f.p.pose(mix(mix(held.from.y < 0.9 ? PICK : HOLD, BACK, m(r - 0.3, r - 0.08)), FLING, m(r - 0.08, r + 0.1))); if (shotT > r - 0.35) face(g, 0, shot.run.far ? -PITCH : 0); } return; }
    }
    g.position.set(f.x, 0, f.z); f.phase += v * dt * 1.75; if (v > 1) f.p.pose(runPose(f.phase, 1)); else { const done = goal && phase !== 'run'; f.p.pose(done ? (shot?.res.caught ? { ra: -165, la: -165, re: 20, le: 20 } : READY) : i === 9 ? KEEP : mix(idle(i, performance.now() / 1000), READY, phase === 'ball' || phase === 'shot' ? 1 : phase === 'run' ? Math.max(0, 1 + clock / RUN_TIME) : 0)); face(g, phase === 'shot' ? ball.position.x : 0, phase === 'shot' ? ball.position.z : i === 9 ? -20 : 0); }
  });
}
function drawBatter(dt, now) {
  const c = tracker.cur, l = c && Math.hypot(c.dx, c.dy); if (phase === 'ball' && !shot && l > 0.06 && now > arriveAt - 260) batter.play(strokeOf({ speed: c.speed, side: c.dx / l, up: -c.dy / l }), del.at(del.arrive), false); else if (batter.shot && !c) batter.sure = true; // start the swing while the finger is still moving
  if (shot?.run && shotT > shot.run.start) { drawRunners(dt); return; } if (phase === 'wait' && batter.away) return; // stay where they are until the next ball
  batter.update(dt, phase === 'ball' || (phase === 'run' && clock > -0.35));
}
// Both batters run, and the bowler or keeper gets to the stumps to take the throw.
function drawRunners(dt) {
  const r = shot.run, u = progress(r, shotT), leg = Math.min(r.n - 1, Math.max(0, Math.ceil(u) - 1)), set = Math.min(1, (shotT - r.start) / 0.25), effort = u < r.n ? Math.min(1, (r.n - u) * r.per / 0.15) : 0;
  const at = (a, b) => { const [p, q] = leg % 2 ? [b, a] : [a, b]; return { z: p + (q - p) * (u - leg), yaw: q < p ? Math.PI : 0 }; }, body = (z) => mix(idle(3, 0), runPose(z * 1.5, 1), effort);
  const s = at(-1.12, -19.6), o = at(-20.3, -0.8); batter.run(-1.05 * side, s.z, s.yaw, body(s.z), set); partner.group.position.set(-1.9 * arm(), 0, o.z); partner.group.rotation.y = o.yaw; partner.pose(mix(WAITING, body(o.z), set));
  if (r.live && shotT > 0.7) { // the one who takes the throw
    const k = fielders[9], p = r.far ? bowler : k.p, g = p.group, spot = { x: r.wing, z: r.far ? -PITCH - 0.75 : 0.75 }; r.from ??= { x: g.position.x, z: g.position.z }; const w = Math.min(1, (shotT - 0.7) / Math.max(0.6, r.back - 1.1)), x = r.from.x + (spot.x - r.from.x) * w, z = r.from.z + (spot.z - r.from.z) * w;
    g.position.set(x, 0, z); if (!r.far) { k.x = x; k.z = z; } if (w < 1) { p.pose(runPose((x + z) * 1.75, 0.8)); face(g, spot.x, spot.z); } else { face(g, held?.x ?? 0, held?.z ?? 0); p.pose(shotT < r.back ? { ...HOLD, ra: -55, la: -55, re: 35, le: 35 } : r.out ? { ra: -165, la: -165, re: 20, le: 20 } : HOLD); }
  }
  if (r.out && shotT > r.back) { const k = Math.min(1, (shotT - r.back) * 7); if (!r.hit) { r.hit = true; sound.stumps(); } (r.far ? ground.far : ground.stumps).forEach((s, i) => { s.rotation.set((r.far ? -1 : 1) * k * (0.6 + i * 0.2), 0, (1 - i) * 0.4 * k); }); }
}
function drawBall() {
  const r = shot?.run; if (r?.thrown && held && shotT >= r.release) { // the throw at the stumps
    if (!r.out && shotT >= r.back) { const p = r.far ? bowler : fielders[9].p; p.group.updateMatrixWorld(true); p.hand.localToWorld(ball.position.set(0.042, -0.07, 0.012)); } else {
      r.left ??= ball.position.clone(); const z = r.far ? -PITCH : 0, u = Math.min(1, (shotT - r.release) / (r.back - r.release)), to = r.out ? new THREE.Vector3(0, 0.5, z) : new THREE.Vector3(r.wing * 0.85, 1.15, z + (r.far ? -0.6 : 0.6)); ball.position.lerpVectors(r.left, to, u); ball.position.y += 4 * u * (1 - u) * Math.min(2.2, shot.res.dist * 0.045);
      if (shotT > r.back) { const t = shotT - r.back; ball.position.x -= Math.min(0.7, t * 1.6); ball.position.y = Math.max(0.036, 0.5 - 4.9 * t * t); }
    }
    past.length = 0; trail.forEach((m) => { m.visible = false; }); halo.visible = false; ball.scale.setScalar(Math.max(1.1, ball.position.distanceTo(eye) * 0.1)); if (shotT < r.back) ball.rotation.x -= 0.35; return;
  }
  if (phase === 'run' || phase === 'wait') { bowler.hand.getWorldPosition(ball.position); past.length = 0; }
  if (held?.t > 0) { // in the fielder's right hand until the next ball
    const p = fielders[held.who].p; p.group.updateMatrixWorld(true); p.hand.localToWorld(ball.position.set(0.042, -0.07, 0.012)); const k = Math.min(1, held.t / 0.18); if (k < 1) ball.position.lerpVectors(held.from, ball.position.clone(), k); past.length = 0; trail.forEach((m) => { m.visible = false; }); halo.visible = false; ball.scale.setScalar(Math.max(1.1, ball.position.distanceTo(eye) * 0.09)); ball.rotation.set(0.4, 0.6, 0); return;
  }
  ball.scale.setScalar(phase === 'bowled' ? 1 : phase === 'run' || phase === 'wait' ? 1.2 : 1.2 + (Math.max(1.35, ball.position.distanceTo(eye) * (0.095 + (gully && phase !== 'ball' ? 0.06 * Math.min(1, Math.max(0, shotT - 0.2) / 0.4) : 0))) - 1.2) * (phase === 'ball' ? Math.min(1, ballT / 0.12) : 1)); // real size in the hand, a little larger once it is far away in the air
  ball.rotation.x -= 0.35; ball.rotation.z = 0.25;
  halo.visible = !!gully && ball.visible && phase === 'shot' && shotT > 0.15;
  past.unshift(ball.position.clone()); past.length = Math.min(past.length, 14); trail.forEach((m, i) => { m.material.opacity = (gully && phase === 'shot' ? 0.75 : 0.2) * (1 - i / 14); m.visible = i > 1 && (phase === 'ball' || phase === 'shot') && !!past[i]; if (past[i]) { m.position.copy(past[i]); m.scale.copy(ball.scale).multiplyScalar(0.6 - i * 0.03); } });
}
function update(dt, now) {
  clock += dt;
  if (phase === 'wait' && clock > 0) setup();
  sound.tick(dt);
  if (gully) { const o = (phase === 'shot' || phase === 'over') && shot?.res.hit, t = o ? (phase === 'over' ? 9 : shotT - shot.fly.live * STEP) : -1; if (t > 0 && !shot.thud) { shot.thud = true; shot.smash = o === 'house' && Math.random() < 0.5; sound.say(o === 'tower' || o === 'roof' ? o : 'wall'); if (shot.smash || o === 'balcony') sound.say('smash', 0.02); if (o === 'balcony') sound.say('sharma', 0.45); shot.spot = { ...shot.fly.path[shot.fly.live] }; } if (o && phase === 'over') shot.after = (shot.after ?? shotT - shot.fly.live * STEP) + dt; gully.live(now / 1000, phase === 'over' && shot?.res.runs >= 4 || t > 0); gully.sharma(now / 1000, t > 0 && o === 'balcony'); gully.splash(o === 'tower' ? shot.after ?? t : -1, shot?.spot ?? eye); }
  if (phase === 'tour') { // show what to aim for and what to avoid
    const second = clock > 1.5; wantEye.set(0, 2.4, 1); wantLook.copy(second ? gully.house : gully.tower); show(second ? "Sharma ji's house: OUT" : 'Water tower: 8 runs'); $('msg').dataset.sub = second ? 'Any part of it, on the full' : 'Anywhere else: on the full 6, after a bounce 4'; if (clock > 3) next(0.1);
  }
  if (phase === 'wait' && intro) bowler.pose({ ...idle(0, now / 1000), ra: -48, re: 62 + Math.sin(now / 260) * 14 }); // weighing the ball in his hand
  if (phase === 'run') {
    const v = bowl(bowler, Math.min(0, clock)), n = Math.floor(bowler.group.position.z * bowler.style.stride / Math.PI); if (n !== stepIx) { stepIx = n; if (v > 1.4) sound.step(1 + clock / RUN_TIME); } bowler.group.rotation.y = 0; sound.level(0.03 + 0.09 * Math.max(0, 1 + clock / RUN_TIME) ** 2, 0.2);
    if (clock >= 0) { scene.updateMatrixWorld(); bowler.hand.getWorldPosition(from); del = delivery(from, plan); path = plain(del); gone = 0; phase = 'ball'; ballT = 0; cue = 0; arriveAt = now + del.arrive / slow * 1000; }
  } else if (phase !== 'menu' && phase !== 'wait' && phase !== 'end' && phase !== 'tour') bowl(bowler, Math.min(3, phase === 'ball' ? clock : clock + (phase === 'over' ? 3 : 0)));
  if (phase === 'ball') {
    ballT = (now - arriveAt) / 1000 * slow + del.arrive; if (ballT > del.arrive) ballT = gone ? (gone += dt * slow * 1.3) : del.arrive + hang((now - arriveAt) / 1000, del.stumps - del.arrive, wait6() / 1000, slow);
    const p = path(ballT); ball.position.set(p.x, p.y, p.z); if (!cue && ballT > del.bounce) { cue = 1; sound.pitch(); }
    if (gone && p.z > 2.5) { sound.level(0.03); finish('Dot ball', 0, false); } // past the camera, through to the keeper
    if (phase === 'ball' && !gone && now >= arriveAt + wait6()) { tracker.finish(); if (phase === 'ball') { note = wide === null ? 'No swing' : 'Missed it'; if (wide === null) meter(null); if (del.hitsStumps) { phase = 'bowled'; clock = 0; sound.stumps(); navigator.vibrate?.(60); const s = path(del.stumps); ball.position.set(s.x, s.y, s.z); shot = null; hitAt = ball.position.clone(); } else gone = del.stumps; } }
  }
  if (phase === 'bowled') { // the stumps go as the ball gets there, seen from where you were standing
    wantEye.set(0.3 * side, 1.15, 2.5); wantLook.set(0, 0.45, -1); const t = clock, k = Math.min(1, t * 8);
    ball.position.set(hitAt.x + (hitAt.x < 0 ? -1 : 1) * 0.9 * t, Math.max(0.036, hitAt.y + 0.8 * t - 4.9 * t * t), hitAt.z + 0.5 * t);
    ground.stumps.forEach((s, i) => { s.rotation.set(k * (0.75 + i * 0.22), 0, (1 - i) * 0.4 * k); }); if (t > 0.7) finish('BOWLED!', 0, true);
  }
  if (phase === 'shot') {
    const before = shotT; shotT += before >= 0 && before < 0.014 ? dt * 0.2 : dt; if (before < 0 && shotT >= 0) { sound.bat(shot.v.power); navigator.vibrate?.(35); past.length = 0; if (shot.fly.rope || shot.res.out) sound.roar(0.16); }
    if (shotT < 0) ball.position.lerpVectors(shot.was, shot.fly.path[0], 1 + shotT / shot.hold); else {
    const { path } = shot.fly, f = Math.min(shot.res.end, shotT / STEP), i = Math.floor(f), a = path[Math.min(i, path.length - 1)], b = path[Math.min(i + 1, path.length - 1)], u = f - i; ball.position.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u);
    const d = Math.hypot(ball.position.x, ball.position.z), n = Math.min(1, Math.max(0, shotT - 0.3) / 1.4), w = Math.min(1, Math.max(0, shotT - (gully ? 0.06 : 0.12)) / (gully ? 0.24 : 0.5)); wantLook.set(VIEW.turn * side, VIEW.look, -9).lerp(ball.position, w); wantLook.y *= 1 - 0.28 * w; // see the stroke first, then follow the ball
    if (!shot.res.soft) wantEye.set(VIEW.x * side * (1 - n) + ball.position.x * 0.45 * n, VIEW.y + (0.45 + Math.min(7, d * 0.13)) * n, VIEW.z + (ball.position.z * 0.5 + 2) * n);
    if (gully) { if (!shot.res.soft) wantEye.set(VIEW.x * side * (1 - n) + ball.position.x * 0.5 * n, VIEW.y + 1.05 * n, VIEW.z + (ball.position.z * 0.6 + 1.5) * n); wantLook.y = VIEW.look + (ball.position.y * 0.45 + 2.85) * w; } // stay low in the street
    if (f >= shot.res.end) { if (shot.run?.live && shot.run.n) { phase = 'field'; shot.run.thrown = true; held = gather(); } else if (shot.run?.manual && shot.run.live) finish(shot.res.runs ? 'No run' : shot.res.text, 0, false); else finish(shot.res.text, shot.res.runs, shot.res.out); } }
  } else if (shot?.run && (phase === 'field' || phase === 'over')) { shotT += dt; const r = shot.run; if (r.manual && r.thrown && !r.set && shotT >= r.release) { r.set = true; settleRun(r); lanes(r); r.wing = 0.85 * side; Object.assign(shot.res, { runs: r.runs, out: r.out, text: r.out ? 'RUN OUT!' : `${r.runs} run${r.runs > 1 ? 's' : ''}` }); } if (phase === 'field' && shotT > shot.run.back + 0.1) finish(shot.res.text, shot.res.runs, shot.res.out); }
  const run = shot?.run, ended = run?.thrown && held && shotT > run.release + 0.15; if (ended) { const z = run.far ? -26.5 : 6.2, s = run.far ? 1 : -1, wide = run.lane > 1.5 ? -1 : 1; wantEye.set(run.far ? 2.3 * wide : -run.wing * 0.1, 2.2, z); wantLook.set(run.far ? (wide < 0 ? 0.75 : run.lane > 0 ? 0 : run.lane < -1.5 ? -0.75 : -0.45) : run.lane * 0.35, 0.75, (run.far ? -PITCH : 0) + s * 1.8); if (!run.cut) { run.cut = true; camera.fov = 52 + tall; camera.updateProjectionMatrix(); umpire.group.position.set(-4.4 * wide, 0, -21); umpire.group.rotation.y = wide * Math.PI / 2; eye.copy(wantEye); look.copy(wantLook); } } // cut to the stumps for the throw
  if ((phase === 'over' || phase === 'field') && held && !ended) { const d = Math.hypot(held.x, held.z + 1.4) || 1, near = Math.min(gully ? 5.5 : 4, d * 0.75); wantEye.set(held.x - held.x / d * near, 1.7, held.z - (held.z + 1.4) / d * near); wantLook.set(held.x, held.caught ? 1.45 : 1.05, held.z); if (run && Math.abs(wantEye.x) < 3.2) wantEye.x = held.x < 0 ? -3.2 : 3.2; } // go in close on the fielder
  if (phase === 'over' && clock > 2.4) { if (over.length >= BALLS) end(); else next(0.2); }
  offer();
  const c = 1 - Math.exp(-dt * 7); eye.lerp(wantEye, c); look.lerp(wantLook, phase === 'shot' ? 1 - Math.exp(-dt * (gully ? 40 : 14)) : c); const fov = phase === 'shot' || (phase === 'over' && shot) || phase === 'field' || phase === 'tour' ? (gully && !run?.cut ? 34 : 52) + tall : 40 + tall; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * c; camera.updateProjectionMatrix(); } camera.position.copy(eye); camera.lookAt(look);
  through.visible = (phase === 'shot' && shotT < 0.16) || (phase === 'ball' && ball.position.z > -2.4 && ball.position.z < -1.2); if (through.visible) { through.position.copy(ball.position); through.scale.copy(ball.scale); through.rotation.copy(ball.rotation); }
  flash.visible = phase === 'shot' && shotT >= 0 && !shot.res.soft && (shot.lit = (shot.lit ?? 0) + dt) < 0.2; if (flash.visible) { const k = shot.lit / 0.2, p = shot.fly.path[0]; flash.position.set(p.x, p.y, p.z); flash.quaternion.copy(camera.quaternion); flash.scale.setScalar(0.07 + 0.2 * Math.sqrt(k)); flash.material.opacity = 0.95 * (1 - k); }
  if (halo.visible) { halo.quaternion.copy(camera.quaternion); halo.scale.copy(ball.scale); halo.position.copy(ball.position).sub(eye).normalize().multiplyScalar(ball.scale.x * 0.04).add(ball.position); }
}

// ---- after six balls ----
const DONE = 0.6, local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname), address = local ? '' : location.host + location.pathname.replace(/\/$/, ''), link = local && !import.meta.env.DEV ? '' : location.origin + location.pathname;
// The message to share. Swinging at the camera is judged differently, so those games send a plain link.
const words6 = () => { const fair = source !== 'camera', beat = dare && judge(over, dare.list, friend()).won > 0 ? `I beat ${dare.name ? `${dare.name}'s` : 'your'} ${total(dare.list)}${tries > 1 ? ` on try ${tries}` : ''}!` : ''; return message(over, level, link && fair ? link + pack({ seed, ground: gully ? 'gully' : 'stadium', mode: Object.keys(LEVELS).find((k) => LEVELS[k] === mode), list: over, name: player }) : link, player, { dare: !!link && fair, beat }); };
function end() {
  phase = 'end'; card(null); show(''); $('tip').textContent = ''; $('timing').hidden = $('hud').hidden = $('again').hidden = $('cam').hidden = true; const r = total(over), o = outsIn(over); const best = bestOf();
  try { if (r > best && !(dare && tries > 1)) localStorage.setItem(`top-${level}`, r); } catch { /* storage blocked */ }
  $('total').textContent = r; $('sum').textContent = `run${r === 1 ? '' : 's'} off ${BALLS} balls${o ? `, out ${o === 1 ? 'once' : `${o} times`}` : ''}`; $('verdict').textContent = player ? `${player}: ${verdict(over)}` : verdict(over); $('best').textContent = goal(r, best, level); $('advice').textContent = advice(errs, 40 / ease()); $('same').hidden = !link || source === 'camera'; $('versus').hidden = !dare; $('replay').textContent = dare ? 'Try again' : 'Play again'; $('speeds').textContent = dare ? 'Play a new game' : 'Change level';
  if (dare) { const j = judge(over, dare.list, friend()); $('verdict').textContent = j.text; $('best').textContent = `${j.won > 0 ? 'Send it back and let them try again.' : j.won ? 'Same balls next time. You know what is coming!' : 'One more run wins it.'}${tries > 1 ? ` That was try ${tries}.` : ''}`; $('vsName').textContent = `${friend()}: ${total(dare.list)}`; chips($('vsBalls'), false, dare.list); }
  const keys = Object.keys(LEVELS), up = LEVELS[keys[keys.findIndex((k) => LEVELS[k] === mode) + 1]]; $('up').hidden = !up || r < 20 || !!dare; if (up) $('up').textContent = `Ready for ${up.name} mode?`; chips($('result'), false);
  // pose the batter for the picture
  settle(); held = null; ball.visible = through.visible = flash.visible = false; halo.visible = false; trail.forEach((m) => { m.visible = false; }); batter.reset(); batter.play('cover', { x: 0.15 * side, y: 0.5, z: BAT_Z }, true); batter.update(DONE, true);
  const c = new THREE.PerspectiveCamera(camera.aspect < 1 ? 30 / camera.aspect : 30, camera.aspect, 0.1, 600); c.position.set(1.7 * side, 1.15, -5.6); c.lookAt(-0.35 * side, 0.86, -1.1); renderer.render(scene, c);
  file = null; $('share').disabled = true; picture($('view'), over, level, address, player).then((f) => { file = f; $('share').disabled = false; });
  $('others').hidden = true; $('end').hidden = false; $('share').focus({ preventScroll: true });
}
$('share').onclick = async () => { if (await send(file, words6()) !== 'menu') return; $('others').hidden = false; const t = encodeURIComponent(words6()); $('wa').href = `https://wa.me/?text=${t}`; $('li').href = `https://www.linkedin.com/feed/?shareActive=true&text=${t}`; };
$('save').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(words6()); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Could not copy'; } setTimeout(() => { $('copy').textContent = 'Copy message'; }, 1800); };
$('replay').onclick = () => play(source); $('up').onclick = () => { const all = [...document.querySelectorAll('[name=level]')]; all[all.findIndex((e) => e.checked) + 1].checked = true; play(source); }; $('speeds').onclick = () => { drop(); menu(); };

// ---- controls ----
const cam = new CameraBat($('video'), $('overlay'), (x, y, t) => { hand.x = x; hand.y = y; tracker.update(x, y, t); }, () => { tracker.finish(); hand.x += (0.15 - hand.x) * 0.1; hand.y += (0.1 - hand.y) * 0.1; });
let lastMove = 0; // swipes are read from the touch events themselves, so a slow phone does not lose them
function point(e, fresh) {
  if (source !== 'mouse') return; const unit = Math.min(innerHeight, innerWidth * 1.4), x = (e.clientX - innerWidth / 2) / unit, y = (e.clientY - innerHeight / 2) / unit;
  tracker.on = e.pointerType === 'touch' ? 0.25 : 1.3; if (fresh) tracker.reset(); else if (e.timeStamp - lastMove < 10) return; lastMove = e.timeStamp; hand.x = x; hand.y = y; tracker.update(x, y, e.timeStamp);
}
$('view').addEventListener('pointerdown', (e) => { $('view').setPointerCapture(e.pointerId); if (phase === 'tour') { next(0.1); return; } if (e.isPrimary) point(e, true); });
$('view').addEventListener('pointermove', (e) => { if (e.isPrimary) point(e, false); });
$('view').addEventListener('pointerup', (e) => { if (e.isPrimary && source === 'mouse' && e.pointerType === 'touch') { lastMove = 0; point(e, false); tracker.finish(); } });
$('go').onpointerdown = (e) => { e.preventDefault(); runNow(); }; $('go').onclick = (e) => { if (!e.detail) runNow(); };
addEventListener('keydown', (e) => { if (e.key === ' ' && choosing && shot && (phase === 'shot' || phase === 'field')) { e.preventDefault(); if (!e.repeat) runNow(); return; } const way = { ArrowLeft: -0.85, ArrowRight: 0.6, ArrowUp: 0, ArrowDown: 0, ' ': 0, c: 0.95 * side, f: -0.5 * side }[e.key]; if (way === undefined || phase === 'menu' || phase === 'end' || e.repeat) return; e.preventDefault(); hand.x = way * 0.5; onSwing({ t: performance.now(), speed: e.key === 'ArrowDown' ? 0.5 : 4, side: way, up: e.shiftKey ? 0.8 : 0 }); });
function play(kind) { source = kind; seed = dare ? dare.seed : newSeed(); order = draw(4, 2, seeded(seed, 0)); if (dare) { try { const [s, n] = (localStorage.getItem('tries') ?? '').split(':'); tries = +s === seed ? +n + 1 : 1; localStorage.setItem('tries', `${seed}:${tries}`); } catch { tries++; } } $('name').blur(); player = cleanName($('name').value); const key = document.querySelector('[name=level]:checked').value; mode = LEVELS[key]; slow = mode.slow; const place = document.querySelector('[name=ground]:checked').value; setGround(place, seeded(seed, 1)); level = gully ? `${mode.name}, Gully` : mode.name; try { if (!dare) { localStorage.setItem('ground', place); localStorage.setItem('level', key); } localStorage.setItem('runs', document.querySelector('[name=runs]:checked').value); localStorage.setItem('side', side < 0 ? 'left' : 'right'); localStorage.setItem('name', player); } catch { /* storage blocked */ } stand(); choosing = kind !== 'camera' && document.querySelector('[name=runs]:checked').value === 'choose'; places = (gully ? mode.gully : mode.field).map((f) => ({ ...f, x: f.x * side })); fielders.forEach((f, i) => { f.home = places[i]; f.x = f.home.x; f.z = f.home.z; f.p.group.visible = !f.home.off; }); over = []; errs = []; meter(); $('timing').hidden = false; held = null; board(); $('menu').hidden = $('end').hidden = true; $('cam').hidden = kind !== 'camera'; $('hud').hidden = false; $('again').hidden = false; if (kind !== 'camera') cam.stop(); $('tip').textContent = kind === 'camera' ? 'Stay still, then swing your arm across as the ball arrives' : phone ? 'Swipe as the ball reaches you. Slow defends, up goes in the air, down and across plays it behind you.' : 'Flick the mouse, or press an arrow key. Hold Shift to hit in the air.'; if (gully) { $('tip').textContent = `On the full 6, after a bounce 4. Tower, 8: ${whereabouts(gully.plan, gully.plan.tower, side)}. Sharma ji, out: ${whereabouts(gully.plan, gully.plan.balcony, side)}.`; next(); phase = 'tour'; clock = 0; } else next(0.6); if (choosing) $('tip').textContent += phone ? ' After a hit, tap Run.' : ' After a hit, click Run or press Space.'; bowl(bowler, -runIn); }
$('byMouse').onclick = () => { sound.start(); play('mouse'); };
$('byCam').onclick = async () => { sound.start(); $('fault').textContent = ''; $('byCam').disabled = true; try { cam.stop(); await cam.start((m) => { source = 'mouse'; $('cam').hidden = true; $('tip').textContent = m; }); bias = 0; tracker.on = 1.3; play('camera'); } catch (e) { cam.stop(); $('fault').textContent = e.message; } $('byCam').disabled = false; };
function menu() { card(null); $('go').hidden = true; held = null; phase = 'menu'; show(''); $('tip').textContent = ''; $('menu').hidden = false; $('timing').hidden = $('again').hidden = $('hud').hidden = $('end').hidden = true; sound.level(0.03); }
$('again').onclick = menu;
const quiet = (on) => { sound.mute(on); $('mute').textContent = on ? 'Sound: off' : 'Sound: on'; $('mute').setAttribute('aria-pressed', on); }; try { quiet(localStorage.getItem('muted') === '1'); } catch { /* storage blocked */ }
$('mute').onclick = () => { quiet(!sound.muted); try { localStorage.setItem('muted', sound.muted ? '1' : '0'); } catch { /* storage blocked */ } };
document.addEventListener('visibilitychange', () => sound.sleep(document.hidden)); // no street noise from a phone in a pocket
for (const [key, l] of Object.entries(LEVELS)) { const e = document.createElement('label'), r = document.createElement('input'), b = document.createElement('b'), t = document.createElement('small'); r.type = 'radio'; r.name = 'level'; r.value = key; r.checked = key === 'easy'; b.textContent = l.name; t.textContent = l.about; e.append(r, b, t); $('levels').append(e); }
try { const r = document.querySelector(`[name=level][value="${localStorage.getItem('level')}"]`); if (r) r.checked = true; $('name').value = cleanName(localStorage.getItem('name')); } catch { /* storage blocked */ }
try { const r = document.querySelector(`[name=ground][value="${localStorage.getItem('ground')}"]`); if (r) r.checked = true; } catch { /* storage blocked */ }
try { const r = document.querySelector(`[name=side][value="${localStorage.getItem('side')}"]`); if (r) r.checked = true; } catch { /* storage blocked */ }
for (const r of document.querySelectorAll('[name=ground]')) r.onchange = () => { setGround(r.value); stand(); bowl(bowler, -1.05); };
try { const r = document.querySelector(`[name=runs][value="${localStorage.getItem('runs')}"]`); if (r) r.checked = true; } catch { /* storage blocked */ }
for (const r of document.querySelectorAll('[name=side]')) r.onchange = stand;
$('name').maxLength = NAME_MAX; $('name').onkeydown = (e) => { if (e.key === 'Enter') $('name').blur(); };
addEventListener('visibilitychange', () => { paused = document.hidden; if (!paused && !['menu', 'over', 'wait', 'end'].includes(phase)) next(0.8); }); // replay the ball after coming back
let tall = 0; function size() { tall = innerWidth < innerHeight ? 14 : 0; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } addEventListener('resize', size); size();

// ---- a friend's challenge, opened from a link ----
const pick = (name, v) => { const r = document.querySelector(`[name=${name}][value=${v}]`); if (r) r.checked = true; }, picked = (name) => document.querySelector(`[name=${name}]:checked`).value;
let own = null; // the player's own ground and level, put back afterwards
function dress() { const on = !!dare; $('dare').hidden = !on; $('grounds').hidden = $('levels').hidden = $('byCam').hidden = $('how').hidden = on; $('byMouse').textContent = on ? 'Take the challenge' : 'Play'; $('again').textContent = on ? 'Back to start' : 'Change level'; if (!on) return; $('dareWho').textContent = `${friend()} got ${total(dare.list)}. Can you beat it?`; chips($('dareBalls'), false, dare.list); $('dareWhat').textContent = `Same bowlers, same six balls. ${dare.ground === 'gully' ? 'Gully' : 'Stadium'}, ${LEVELS[dare.mode].name}.`; }
function drop() { if (!dare) return; dare = null; tries = 0; if (own) { pick('ground', own[0]); pick('level', own[1]); } own = null; history.replaceState(null, '', location.pathname + location.search); dress(); }
function open() { const c = unpack(location.hash); if (c === null) return; $('fault').textContent = ''; if (!c) { drop(); $('fault').textContent = 'That challenge link is incomplete or from another version, so here is a normal game.'; return; } own ??= [picked('ground'), picked('level')]; dare = c; tries = 0; pick('ground', c.ground); pick('level', c.mode); dress(); }
$('normal').onclick = () => { drop(); setGround(picked('ground')); stand(); bowl(bowler, -1.05); };
addEventListener('hashchange', () => { open(); if (dare) { cam.stop(); menu(); setGround(picked('ground')); stand(); bowl(bowler, -1.05); } });
open();
setGround(document.querySelector('[name=ground]:checked').value); stand(); bowl(bowler, -1.05); board(); let last = performance.now();
export function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; cam.pump(); tracker.poll(now);
  update(dt, now); drawFielders(dt); drawBatter(dt, now); drawBall();
  if (source === 'camera') $('track').textContent = cam.area > 0.012 ? 'Moving' : 'Still';
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(() => { if (!paused) frame(performance.now()); });
if (import.meta.env.DEV) window.dev = { get order() { return order; }, set order(o) { order = o; change(0); settle(); }, get bowlers() { return bowlers; }, get partner() { return partner; }, get umpire() { return umpire; }, get s() { return { phase, clock, over, note, file, err: shot?.err, arriveAt, res: shot?.res, run: shot?.run, shotT, calls: renderer.info.render.calls, tri: renderer.info.render.triangles, bias, delay: cam.delay, fps: cam.fps, area: cam.area, slow, del }; }, onSwing, frame, bowl: (t) => { bowl(bowler, t); }, camera, scene, renderer, hold: (v) => { paused = v; }, cam, get batter() { return batter; }, get bowler() { return bowler; }, sound, get gully() { return gully; } };
