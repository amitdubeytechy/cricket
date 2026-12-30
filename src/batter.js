// A batter with real strokes, worked out as a right-hander; a left-hander is the mirror image of the finished pose. Each stroke has its own footwork, body turn and bat path.
// The bat is placed so its middle meets the ball, then both arms reach for the handle.
import * as THREE from 'three';
import { Person, mix } from './people.js';
import { buildBat } from './ground.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, UPPER = 0.29, FORE = 0.27, MIDDLE = 0.44;
const DOWN = 0.14, THROUGH = 0.13, FINISH = 0.46; // seconds: downswing, just after contact, follow-through
// yaw: how far the body turns from side-on towards the bowler. dx, dz: how far the hips move across and back (+) or forward (-). nod: chin down over the ball.
const READY = { yaw: 0, dx: 0, dz: 0, lean: 30, rt: 28, lt: 28, rk: 44, lk: 44, spread: 13 };
const FRONT = { lean: 34, lt: 66, lk: 60, rt: -36, rk: 16, spread: 6, dz: -0.14, nod: 22 }; // a long stride, front knee bent over the toe, back leg stretched out
const BACK = { lean: 16, rt: 14, rk: 24, lt: 6, lk: 14, spread: 8, dz: -0.02, nod: 16 }; // back and across, standing tall
const KNEEL = { lt: 82, lk: 80, rt: -10, rk: 82, spread: 12, lean: 24, nod: 14, dz: -0.04 };
const pull = { hit: { yaw: 52, dx: -0.1, dz: 0.12, twist: -8, lean: 14, rt: 30, rk: 42, lt: 20, lk: 14, spread: 19, nod: 10 }, thru: { yaw: 80, dx: -0.1, dz: 0.1, twist: 20, lean: 9, rt: 16, rk: 36, lt: 16, lk: 10, spread: 20 }, end: { yaw: 108, dx: -0.1, dz: 0.06, twist: 40, lean: 3, rt: 0, rk: 40, lt: 14, lk: 6, spread: 17 } };
const S = {
  defence: { hit: { ...FRONT, yaw: 38, twist: -14, lean: 40 }, thru: { ...FRONT, yaw: 38, twist: -14, lean: 40 }, end: { ...FRONT, yaw: 38, twist: -12, lean: 38 }, d: [0.04, -1, 0.3], move: { p: [0, 0.01, -0.03], d: [0.04, -1, 0.34] }, last: { p: [0, 0, -0.03], d: [0.04, -1, 0.34] } },
  block: { hit: { ...BACK, yaw: 26, twist: -14 }, thru: { ...BACK, yaw: 26, twist: -14 }, end: { ...BACK, yaw: 28, twist: -12 }, d: [0.05, -1, 0.2], move: { p: [0, 0.02, -0.02], d: [0.05, -1, 0.26] }, last: { p: [0, 0.01, -0.01], d: [0.05, -1, 0.28] } },
  straight: { hit: { ...FRONT, yaw: 46, twist: -26 }, thru: { ...FRONT, yaw: 52, dz: -0.2, twist: 0, lean: 30, nod: 18 }, end: { ...FRONT, yaw: 58, dz: -0.24, twist: 14, lean: 18, lt: 60, lk: 54, nod: 0 }, d: [0.05, -1, -0.02], move: { at: [-0.1, 1.16, -1.92], d: [0.02, -0.16, -1] }, last: { at: [-0.18, 1.6, -1.8], d: [-0.1, 0.97, -0.12] } },
  ondrive: { hit: { ...FRONT, yaw: 54, dx: -0.06, twist: -26 }, thru: { ...FRONT, yaw: 64, dx: -0.06, dz: -0.18, twist: 2, lean: 28, nod: 16 }, end: { ...FRONT, yaw: 74, dx: -0.06, dz: -0.22, twist: 18, lean: 16, lt: 58, lk: 52, nod: 0 }, d: [0.02, -1, -0.04], move: { at: [-0.24, 1.14, -1.86], d: [-0.3, -0.14, -0.94] }, last: { at: [-0.34, 1.58, -1.7], d: [-0.36, 0.92, -0.06] } },
  cover: { hit: { ...FRONT, yaw: 20, dx: 0.12, twist: -20, lean: 38 }, thru: { ...FRONT, yaw: 28, dx: 0.14, dz: -0.18, twist: 6, lean: 32, nod: 18 }, end: { ...FRONT, yaw: 36, dx: 0.14, dz: -0.2, twist: 30, lean: 18, lt: 62, lk: 56, nod: 0 }, d: [0.22, -1, -0.02], move: { at: [0.2, 1.14, -1.8], d: [0.7, -0.16, -0.7] }, last: { at: [-0.02, 1.6, -1.72], d: [-0.36, 0.9, 0.22] } },
  square: { hit: { ...KNEEL, yaw: 2, dx: 0.1, twist: -16, lean: 34 }, thru: { ...KNEEL, yaw: 8, dx: 0.12, twist: 10, lean: 28 }, end: { ...KNEEL, yaw: 16, dx: 0.12, twist: 34, lean: 16, nod: 0 }, low: true, d: [0.42, -1, -0.02], move: { at: [0.22, 0.86, -1.62], d: [0.95, 0.02, -0.3] }, last: { at: [0, 1.3, -1.62], d: [-0.1, 0.94, -0.3] } },
  loft: { hit: { ...FRONT, yaw: 50, dz: -0.1, twist: -32, lean: 22, lt: 50, lk: 44, rt: -30, rk: 18 }, thru: { ...FRONT, yaw: 62, dz: -0.14, twist: 6, lean: 6, lt: 40, lk: 26, rt: -30, rk: 20, nod: 0 }, end: { yaw: 74, dz: -0.16, twist: 40, lean: -10, lt: 24, lk: 10, rt: -26, rk: 36, spread: 8, nod: -14 }, d: [0.05, -1, -0.12], move: { at: [-0.16, 1.4, -1.84], d: [-0.05, 0.4, -0.92] }, last: { at: [-0.46, 1.68, -1.38], d: [-0.6, 0.05, 0.8] } },
  punch: { hit: { ...BACK, yaw: 14, dx: 0.06, twist: -18, lean: 18 }, thru: { ...BACK, yaw: 24, dx: 0.06, dz: -0.05, twist: 6 }, end: { ...BACK, yaw: 30, dx: 0.06, dz: -0.06, twist: 18, lean: 10, nod: 4 }, d: [0.16, -1, -0.04], move: { at: [0.16, 1.24, -1.62], d: [0.55, -0.42, -0.72] }, last: { at: [0.1, 1.4, -1.68], d: [0.5, 0.42, -0.76] } },
  cut: { flat: true, hit: { yaw: -14, dx: 0, dz: 0.12, twist: -8, lean: 30, rt: 44, rk: 50, lt: 6, lk: 16, spread: 17, nod: 14 }, thru: { yaw: -2, dx: 0, dz: 0.12, twist: 18, lean: 26, rt: 40, rk: 46, lt: 4, lk: 12, spread: 18, nod: 6 }, end: { yaw: 10, dx: 0, dz: 0.08, twist: 42, lean: 18, rt: 32, rk: 38, lt: 4, lk: 8, spread: 18 }, d: [0.93, 0, -0.36], move: { at: [0.06, 1.08, -1.6], d: [0.34, 0, -0.94] }, last: { at: [-0.2, 1.44, -1.5], d: [-0.72, 0.5, -0.46] } },
  pull: { flat: true, ...pull, d: [0.82, 0, -0.57], move: { at: [-0.22, 1.16, -1.72], d: [-0.35, 0.1, -0.93] }, last: { at: [-0.6, 1.48, -1.3], d: [-0.62, 0.3, 0.72] } },
  hook: { flat: true, ...pull, hit: { ...pull.hit, lean: 4, rt: 12, rk: 24, nod: 0 }, thru: { ...pull.thru, yaw: 88, lean: -2, lt: 30, lk: 40 }, end: { ...pull.end, yaw: 122, lean: -6, lt: 40, lk: 62, rt: 0, rk: 12 }, d: [0.8, 0, -0.6], move: { at: [-0.24, 1.36, -1.66], d: [-0.4, 0.34, -0.85] }, last: { at: [-0.62, 1.66, -1.22], d: [-0.5, 0.42, 0.76] } },
  sweep: { flat: true, low: true, hit: { ...KNEEL, yaw: 40, twist: -14, lean: 34 }, thru: { ...KNEEL, yaw: 58, twist: 12, lean: 28 }, end: { ...KNEEL, yaw: 74, twist: 36, lean: 16, nod: 4 }, d: [0.78, 0, -0.62], move: { at: [-0.26, 0.76, -1.72], d: [-0.62, 0.02, -0.78] }, last: { at: [-0.52, 1.14, -1.36], d: [-0.6, 0.4, 0.68] } },
  latecut: { flat: true, hit: { ...BACK, yaw: -10, dz: -0.02, twist: -4, lean: 30, rt: 40, rk: 46, lt: 6, lk: 16, spread: 14, nod: 22 }, thru: { ...BACK, yaw: -20, dz: 0.04, twist: 2, lean: 32, rt: 40, rk: 46, lt: 6, lk: 16, spread: 14, nod: 22 }, end: { ...BACK, yaw: -24, dz: 0.06, twist: 4, lean: 28, rt: 34, rk: 40, lt: 6, lk: 14, spread: 14, nod: 14 }, d: [0.9, 0, -0.1], move: { at: [0.12, 0.98, -1.2], d: [0.74, -0.42, 0.5] }, last: { at: [0.14, 0.98, -1.12], d: [0.5, -0.34, 0.8] } },
  uppercut: { flat: true, hit: { ...BACK, yaw: -6, twist: -10, lean: 4, nod: -6 }, thru: { ...BACK, yaw: -6, twist: 4, lean: -8, nod: -14 }, end: { ...BACK, yaw: -4, twist: 12, lean: -14, nod: -18, lt: 14, lk: 10 }, d: [0.86, 0, -0.4], move: { at: [0.12, 1.4, -1.42], d: [0.72, 0.62, 0.05] }, last: { at: [0.04, 1.66, -1.3], d: [0.34, 0.8, 0.5] } },
  reverse: { flat: true, low: true, hit: { ...KNEEL, yaw: 34, twist: -20, lean: 36 }, thru: { ...KNEEL, yaw: 26, twist: -34, lean: 32 }, end: { ...KNEEL, yaw: 18, twist: -44, lean: 22, nod: 4 }, d: [0.62, 0, -0.78], move: { at: [0.16, 0.78, -1.5], d: [0.96, 0.06, 0.1] }, last: { at: [0.2, 1.06, -1.3], d: [0.52, 0.5, 0.7] } },
  glance: { hit: { ...FRONT, yaw: 38, twist: -14, lean: 32 }, thru: { ...FRONT, yaw: 48, twist: -4, lean: 30 }, end: { ...FRONT, yaw: 56, twist: 4, lean: 26, nod: 14 }, d: [-0.03, -1, 0.04], move: { at: [-0.12, 0.98, -1.6], d: [-0.6, -0.72, -0.3] }, last: { at: [-0.2, 1.02, -1.52], d: [-0.9, -0.38, 0.06] } },
  scoop: { low: true, hit: { ...KNEEL, yaw: 58, dz: 0.06, twist: -10, lean: 40, nod: 0 }, thru: { ...KNEEL, yaw: 60, twist: 0, lean: 24, nod: -6 }, end: { ...KNEEL, yaw: 62, twist: 8, lean: 12, nod: -22 }, d: [0.2, -0.5, -0.84], move: { at: [-0.12, 0.98, -1.62], d: [-0.02, 0.5, -0.86] }, last: { at: [-0.26, 1.36, -1.4], d: [-0.3, 0.92, 0.26] } },
  helicopter: { hit: { ...FRONT, yaw: 48, twist: -30, lean: 26, lt: 48, lk: 42, rt: -28, rk: 18 }, thru: { ...FRONT, yaw: 60, twist: 4, lean: 8, lt: 38, lk: 26, rt: -28, rk: 20, nod: 0 }, end: { yaw: 68, dz: -0.14, twist: 24, lean: -4, lt: 26, lk: 12, rt: -24, rk: 32, spread: 9, nod: -10 }, d: [0.05, -1, -0.1], move: { at: [-0.12, 1.36, -1.84], d: [-0.02, 0.5, -0.87] }, over: { at: [-0.12, 1.9, -1.42], d: [-0.7, 0.38, 0.6] }, last: { at: [-0.06, 1.72, -1.5], d: [0.82, 0.1, 0.56] } }, // the bat whirls right round over the head
  flick: { hit: { ...FRONT, yaw: 42, twist: -14 }, thru: { ...FRONT, yaw: 58, dz: -0.16, twist: 10, lean: 26, lt: 58, lk: 52, nod: 14 }, end: { ...FRONT, yaw: 76, dz: -0.16, twist: 26, lean: 15, lt: 46, lk: 38, rt: -26, rk: 20, nod: 2 }, d: [-0.04, -1, -0.06], move: { at: [-0.2, 1.0, -1.8], d: [-0.68, -0.3, -0.66] }, last: { at: [-0.44, 1.34, -1.56], d: [-0.8, 0.56, -0.2] } },
};
// A smooth curve through the four moments of a stroke (start, contact, just after, finish), so the bat never jerks between them. It starts and ends at rest.
const PARTS = Object.keys({ ...READY, twist: 0, nod: 0 }), list = (o, across = 0, late = 0) => PARTS.map((k) => (o[k] ?? 0) + (k === 'dx' ? across : k === 'dz' ? late : 0));
function curve(times, rows, t) {
  let i = 0; while (i < rows.length - 2 && t > times[i + 1]) i++; const w = times[i + 1] - times[i], u = clamp((t - times[i]) / w, 0, 1), u2 = u * u, u3 = u2 * u;
  const slope = (n, c) => (n === 0 || n === rows.length - 1 ? 0 : (rows[n + 1][c] - rows[n - 1][c]) / (times[n + 1] - times[n - 1]));
  return rows[i].map((v, c) => v * (2 * u3 - 3 * u2 + 1) + slope(i, c) * w * (u3 - 2 * u2 + u) + rows[i + 1][c] * (3 * u2 - 2 * u3) + slope(i + 1, c) * w * (u3 - u2));
}
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, dir = (a) => V(...a).normalize();
const turn = (from, to, q) => new THREE.Quaternion().setFromUnitVectors(from, to).multiply(q); // carries the bat round without twisting its face
function facing(d) { const y = d.clone().negate(), z = V(0, 0, 1).addScaledVector(y, -y.z).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(y, z), y, z)); }
const vertical = dir([0.05, -1, 0]), WAIT = { p: V(-0.02, 0.84, -1.2), d: dir([0.05, -1, 0.3]) }, LIFT = { p: V(-0.16, 1.14, -0.86), d: dir([0.12, 0.62, 0.78]) };
WAIT.q = turn(vertical, WAIT.d, facing(vertical)); LIFT.q = turn(vertical, LIFT.d, facing(vertical));

// One hand closed round the handle, which runs along y with the blade below. The wrist is towards +z.
// side: -1 left hand, 1 right hand: the side the back of the hand is on. A right-hander has the left hand on top.
const LEFT = V(0.75, -0.3, 0.35), RIGHT = V(-0.85, -0.6, 0.05); // top elbow out towards the bowler, bottom elbow tucked
const HANDS = [{ y: 0.112, side: -1 }, { y: -0.004, side: 1 }], WRIST = [0.055, 0.062]; // the wrist sits above the hand and towards the body
function buildHand(side, colour, padded) {
  const hand = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.8 }), trim = padded ? new THREE.MeshStandardMaterial({ color: '#2458a8', roughness: 0.8 }) : m, fat = padded ? 0.0155 : 0.0115, R = 0.019 + fat;
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; hand.add(o); return o; };
  for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(R, fat, 7, 16, Math.PI * 1.5).rotateX(Math.PI / 2).rotateY(side < 0 ? Math.PI * 0.75 : Math.PI * 0.25), m, 0, (i - 1.5) * 0.026, 0); // four fingers wrapped round
  const back = add(new THREE.SphereGeometry(1, 12, 9), m, side * (R + 0.004), 0.004, 0.022); back.scale.set(padded ? 0.024 : 0.017, 0.053, 0.044);
  const thumb = add(new THREE.CapsuleGeometry(fat * 1.05, 0.045, 4, 8), m, -side * 0.026, -0.036, 0.018); thumb.rotation.set(-0.9, 0, side * 0.5);
  const cuff = add(new THREE.CylinderGeometry(padded ? 0.042 : 0.027, padded ? 0.034 : 0.03, padded ? 0.085 : 0.06, 12), m, 0, WRIST[0] * 0.75, WRIST[1] * 0.8); cuff.rotation.x = Math.atan2(WRIST[1], WRIST[0]);
  if (padded) { const band = add(new THREE.CylinderGeometry(0.0435, 0.0425, 0.018, 12), trim, 0, WRIST[0] * 1.2, WRIST[1] * 1.28); band.rotation.x = cuff.rotation.x; }
  return hand;
}

export class Batter {
  constructor(scene, look = { shirt: '#2a62b8', trousers: '#2a62b8', skin: '#a9714b', helmet: '#173f80', pads: true }) {
    this.person = new Person({ ...look, gloved: true }); this.bat = buildBat(); this.hands = HANDS.map((h) => { const o = buildHand(h.side, look.pads ? '#f3f3f0' : look.skin, !!look.pads); o.position.y = h.y; this.bat.add(o); return o; }); this.side = 1; this.root = new THREE.Group(); this.root.add(this.person.group, this.bat); scene.add(this.root); // side: 1 right-handed, -1 left-handed
    this.lift = 0; this.now = { p: WAIT.p.clone(), q: WAIT.q.clone(), body: READY }; this.reset();
  }
  reset() { this.shot = null; this.t = 0; this.sure = false; }
  // name: which stroke. ball: where bat and ball meet. sure: false while the swipe is still going, so the bat waits part way down.
  // Returns the seconds left before the bat reaches the ball.
  play(name, ball, sure) {
    if (name !== this.shot) {
      ball = { ...ball, x: ball.x * this.side }; const s = S[name], d = V(...s.d); this.t0 = this.shot ? Math.min(this.t, DOWN * 0.5) : 0; this.t = this.t0; this.shot = name; this.from = { p: this.now.p.clone(), q: this.now.q.clone(), body: this.now.body };
      if (s.flat) { const hands = s.low ? clamp(ball.y + 0.14, 0.5, 0.72) : clamp(ball.y + 0.12, 0.82, 1.4), y = clamp((ball.y - hands) / MIDDLE, -0.86, 0.25); d.y = 0; d.normalize().multiplyScalar(Math.sqrt(1 - y * y)); d.y = y; }
      d.normalize(); const p = V(ball.x, ball.y, ball.z).addScaledVector(d, -MIDDLE); p.y = clamp(p.y, s.low ? 0.5 : 0.72, 1.4); const q = turn(vertical, d, facing(vertical));
      const key = (k, last, lq) => { const kd = dir(k.d); return { p: k.at ? V(...k.at) : p.clone().add(V(...k.p)), d: kd, q: turn(last, kd, lq) }; };
      const m = key(s.move, d, q), o = s.over && key(s.over, m.d, m.q), e = key(s.last, (o ?? m).d, (o ?? m).q); this.keys = { hit: { p, q }, m, o, e }; this.across = clamp(p.x - 0.02, -0.2, 0.32); this.late = clamp(ball.z + 1.4, 0, 0.4); // move across to the line of the ball, and back with a late one
    }
    if (sure) this.sure = true; return Math.max(0, DOWN - this.t);
  }
  update(dt, raised) { this.root.scale.x = 1; this.root.updateMatrixWorld(true); this.work(dt, raised); this.root.scale.x = this.side; this.root.updateMatrixWorld(true); }
  work(dt, raised) {
    if (this.away) { this.away = null; const left = this.hands[0]; this.bat.add(left); left.position.set(0, HANDS[0].y, 0); left.rotation.set(0, 0, 0); }
    this.lift += ((raised ? 1 : 0) - this.lift) * (1 - Math.exp(-dt * 9)); let p, q, body;
    if (!this.shot) { p = WAIT.p.clone().lerp(LIFT.p, this.lift); q = WAIT.q.clone().slerp(LIFT.q, this.lift); body = READY; }
    else {
      this.t += dt; if (!this.sure) this.t = Math.min(this.t, Math.max(this.t0, DOWN * 0.5)); const s = S[this.shot], K = this.keys, times = [this.t0, DOWN, DOWN + THROUGH, ...(K.o ? [DOWN + THROUGH + FINISH * 0.45] : []), DOWN + THROUGH + FINISH];
      const sets = [this.from, K.hit, K.m, K.o, K.e].filter(Boolean); let was = null; const spins = sets.map((o) => { const v = o.q.toArray(); if (was && v.reduce((n, x, i) => n + x * was[i], 0) < 0) v.forEach((x, i) => { v[i] = -x; }); return (was = v); });
      p = V(...curve(times, sets.map((o) => o.p.toArray()), this.t)); q = new THREE.Quaternion(...curve(times, spins, this.t)).normalize();
      const v = curve(times, [list(this.from.body), ...[s.hit, s.thru, ...(K.o ? [s.end] : []), s.end].map((o) => list(o, this.across, this.late))], this.t); body = Object.fromEntries(PARTS.map((k, i) => [k, v[i]]));
    }
    this.now = { p: p.clone(), q: q.clone(), body }; const g = this.person, yaw = body.yaw ?? 0; g.pose({ ...body, y: 0 });
    g.head.rotation.x += (body.nod ?? 0) * RAD; this.bat.userData.stickers.forEach((o) => { o.scale.x = this.side; });
    g.head.rotation.y = clamp(90 - yaw - (body.twist ?? 0), -75, 78) * RAD; g.group.rotation.y = (90 + yaw) * RAD; g.group.position.set(-0.5 + (body.dx ?? 0), 0, -1.12 + (body.dz ?? 0)); g.group.updateMatrixWorld(true);
    const foot = Math.min(...[g.la, g.ra].map((f) => f.getWorldPosition(V(0, 0, 0)).y)); g.group.position.y = 0.04 - foot; g.group.updateMatrixWorld(true); // the lower foot always stands on the pitch
    const up = V(0, 1, 0).applyQuaternion(q), sh = [g.lu, g.ru].map((u) => u.getWorldPosition(V(0, 0, 0))), most = UPPER + FORE - 0.02;
    // where each wrist goes: beside its hand, on the side its own shoulder is on
    const wrist = (n) => { const c = p.clone().addScaledVector(up, HANDS[n].y), to = sh[n].clone().sub(c); to.addScaledVector(up, -to.dot(up)).normalize(); return { to, at: c.addScaledVector(up, WRIST[0]).addScaledVector(to, WRIST[1]) }; };
    for (let i = 0; i < 6; i++) for (const n of [0, 1]) { const h = wrist(n).at, l = h.distanceTo(sh[n]); if (l > most) p.add(sh[n].clone().sub(h).multiplyScalar(1 - most / l)); }
    this.bat.quaternion.copy(q); this.bat.position.copy(p); const back = q.clone().invert(); [[g.lu, g.lf, LEFT], [g.ru, g.rf, RIGHT]].forEach(([u, f, elbow], n) => { const w = wrist(n), z = w.to.applyQuaternion(back); this.hands[n].rotation.y = Math.atan2(z.x, z.z); this.reach(u, f, w.at, elbow); });
  }
  // Running between the wickets with the bat in the right hand. k: 0 to 1, how far into the run he has got from the stroke.
  run(x, z, yaw, pose, k) {
    this.root.scale.x = 1; this.root.updateMatrixWorld(true); const g = this.person, was = this.now, e = smooth(k); this.away ??= { x: g.group.position.x, z: g.group.position.z, yaw: g.group.rotation.y };
    g.pose({ ...mix({ ...was.body, y: 0 }, pose, e) }); g.group.position.set(this.away.x + (x * this.side - this.away.x) * e, 0.02, z); g.group.rotation.y = this.away.yaw + (yaw - this.away.yaw) * e; g.group.updateMatrixWorld(true);
    const hold = (fore) => fore.localToWorld(V(0, -FORE - 0.035, 0)), ahead = V(Math.sin(g.group.rotation.y), 0, Math.cos(g.group.rotation.y)), d = ahead.multiplyScalar(0.75).add(V(0, -0.66, 0)).normalize(), q = turn(vertical, d, facing(vertical));
    this.bat.quaternion.copy(was.q).slerp(q, e); this.bat.position.copy(hold(g.rf)).addScaledVector(d, HANDS[1].y); const left = this.hands[0]; if (left.parent !== this.root) this.root.add(left); left.position.copy(hold(g.lf)); left.quaternion.copy(g.lf.getWorldQuaternion(new THREE.Quaternion()));
    this.root.scale.x = this.side; this.root.updateMatrixWorld(true);
  }
  // Two-bone reach. elbow: which way the elbow points, as the batter's own body sees it (x left, y up, z forward).
  reach(upper, fore, at, elbow) {
    const v = upper.parent.worldToLocal(at.clone()).sub(upper.position), l = clamp(v.length(), 0.12, UPPER + FORE - 0.002), n = v.normalize(), c = (UPPER ** 2 + l * l - FORE ** 2) / (2 * UPPER * l), h = Math.sqrt(Math.max(0, 1 - c * c));
    const out = elbow.clone().addScaledVector(n, -elbow.dot(n)).normalize(), bone = n.clone().multiplyScalar(c).addScaledVector(out, h), y = bone.clone().negate(), z = n.clone().multiplyScalar(l).addScaledVector(bone, -UPPER); z.addScaledVector(y, -z.dot(y)).normalize();
    upper.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(y, z), y, z)); fore.rotation.set(-(Math.PI - Math.acos(clamp((UPPER ** 2 + FORE ** 2 - l * l) / (2 * UPPER * FORE), -1, 1))), 0, 0);
  }
}
