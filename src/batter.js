// A batter with real strokes, worked out as a right-hander; a left-hander is the mirror image of the finished pose. Each stroke has its own footwork, body turn and bat path.
// The bat is placed so its middle meets the ball, then both arms reach for the handle.
import * as THREE from 'three';
import { Person, mix } from './people.js';
import { buildBat } from './ground.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, UPPER = 0.29, FORE = 0.27, MIDDLE = 0.44;
const DOWN = 0.14, THROUGH = 0.12, FINISH = 0.32; // seconds: downswing, just after contact, follow-through
// yaw: how far the body turns from side-on towards the bowler. dx, dz: how far the hips move across and back (+) or forward (-).
const READY = { yaw: 0, dx: 0, dz: 0, lean: 30, rt: 28, lt: 28, rk: 44, lk: 44, spread: 13 };
const FRONT = { lean: 30, lt: 58, lk: 62, rt: -24, rk: 22, spread: 7 }; // a stride on to the front foot
const S = {
  defence: { hit: { ...FRONT, yaw: 38, dz: -0.1, twist: -14, lean: 36 }, thru: { ...FRONT, yaw: 38, dz: -0.1, twist: -14, lean: 36 }, end: { ...FRONT, yaw: 38, dz: -0.1, twist: -12, lean: 35 }, d: [0.04, -1, 0.3], move: { p: [0, 0.01, -0.03], d: [0.04, -1, 0.34] }, last: { p: [0, 0, -0.03], d: [0.04, -1, 0.34] } },
  straight: { hit: { ...FRONT, yaw: 48, dz: -0.12, twist: -26 }, thru: { ...FRONT, yaw: 54, dz: -0.2, twist: 2, lean: 26 }, end: { ...FRONT, yaw: 60, dz: -0.24, twist: 16, lean: 14, lt: 44, lk: 44 }, d: [0.05, -1, -0.02], move: { at: [-0.12, 1.2, -1.85], d: [0.02, -0.12, -1] }, last: { at: [-0.22, 1.62, -1.72], d: [-0.12, 0.96, -0.22] } },
  cover: { hit: { ...FRONT, yaw: 22, dx: 0.1, dz: -0.1, twist: -20, lean: 34 }, thru: { ...FRONT, yaw: 30, dx: 0.12, dz: -0.14, twist: 8, lean: 28 }, end: { ...FRONT, yaw: 38, dx: 0.12, dz: -0.16, twist: 30, lean: 14, lt: 46, lk: 46 }, d: [0.22, -1, -0.02], move: { at: [0.16, 1.18, -1.72], d: [0.74, -0.1, -0.66] }, last: { at: [-0.06, 1.62, -1.62], d: [-0.42, 0.84, 0.34] } },
  loft: { hit: { ...FRONT, yaw: 50, dz: -0.08, twist: -30, lean: 20 }, thru: { ...FRONT, yaw: 62, dz: -0.12, twist: 6, lean: 6 }, end: { yaw: 72, dz: -0.14, twist: 38, lean: -9, lt: 22, lk: 12, rt: -20, rk: 34, spread: 8 }, d: [0.05, -1, -0.12], move: { at: [-0.16, 1.4, -1.8], d: [-0.05, 0.45, -0.9] }, last: { at: [-0.46, 1.68, -1.35], d: [-0.6, 0.1, 0.8] } },
  cut: { flat: true, lift: { p: [-0.16, 1.34, -0.92], d: [0.2, 0.74, 0.64] }, hit: { yaw: -12, dx: -0.06, dz: 0.12, twist: -6, lean: 26, rt: 34, rk: 46, lt: 12, lk: 22, spread: 17 }, thru: { yaw: 0, dx: -0.06, dz: 0.12, twist: 18, lean: 24, rt: 32, rk: 42, lt: 10, lk: 18, spread: 18 }, end: { yaw: 10, dx: -0.04, dz: 0.08, twist: 40, lean: 16, rt: 26, rk: 34, lt: 8, lk: 12, spread: 18 }, d: [0.93, 0, -0.36], move: { at: [0.02, 1.1, -1.6], d: [0.3, 0.05, -0.95] }, last: { at: [-0.22, 1.42, -1.5], d: [-0.72, 0.45, -0.5] } },
  pull: { flat: true, lift: { p: [-0.14, 1.34, -0.9], d: [0.34, 0.7, 0.62] }, hit: { yaw: 52, dx: -0.1, dz: 0.1, twist: -4, lean: 14, rt: 26, rk: 36, lt: 16, lk: 14, spread: 19 }, thru: { yaw: 78, dx: -0.1, dz: 0.08, twist: 20, lean: 10, rt: 14, rk: 34, lt: 14, lk: 10, spread: 20 }, end: { yaw: 104, dx: -0.1, dz: 0.06, twist: 40, lean: 4, rt: 2, rk: 38, lt: 14, lk: 8, spread: 18 }, d: [0.82, 0, -0.57], move: { at: [-0.22, 1.16, -1.72], d: [-0.35, 0.12, -0.93] }, last: { at: [-0.62, 1.46, -1.3], d: [-0.62, 0.35, 0.7] } },
  flick: { hit: { ...FRONT, yaw: 44, dz: -0.1, twist: -12, lean: 30 }, thru: { ...FRONT, yaw: 60, dz: -0.12, twist: 10, lean: 24, lt: 50, lk: 54 }, end: { yaw: 78, dz: -0.12, twist: 24, lean: 14, lt: 34, lk: 34, rt: -14, rk: 34, spread: 9 }, d: [-0.04, -1, -0.06], move: { at: [-0.2, 0.98, -1.78], d: [-0.66, -0.36, -0.66] }, last: { at: [-0.44, 1.24, -1.55], d: [-0.86, 0.42, -0.28] } },
};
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
      if (s.flat) { const hands = clamp(ball.y + 0.12, 0.82, 1.3), y = clamp((ball.y - hands) / MIDDLE, -0.86, 0.25); d.y = 0; d.normalize().multiplyScalar(Math.sqrt(1 - y * y)); d.y = y; }
      d.normalize(); const p = V(ball.x, ball.y, ball.z).addScaledVector(d, -MIDDLE); p.y = clamp(p.y, 0.72, 1.36); const q = turn(vertical, d, facing(vertical));
      const key = (k, last, lq) => { const kd = dir(k.d); return { p: k.at ? V(...k.at) : p.clone().add(V(...k.p)), d: kd, q: turn(last, kd, lq) }; };
      const m = key(s.move, d, q), e = key(s.last, m.d, m.q); this.keys = { hit: { p, q }, m, e }; this.across = clamp(p.x - 0.02, -0.14, 0.26);
    }
    if (sure) this.sure = true; return Math.max(0, DOWN - this.t);
  }
  update(dt, raised) { this.root.scale.x = 1; this.root.updateMatrixWorld(true); this.work(dt, raised); this.root.scale.x = this.side; this.root.updateMatrixWorld(true); }
  work(dt, raised) {
    if (this.away) { this.away = null; const left = this.hands[0]; this.bat.add(left); left.position.set(0, HANDS[0].y, 0); left.rotation.set(0, 0, 0); }
    this.lift += ((raised ? 1 : 0) - this.lift) * (1 - Math.exp(-dt * 9)); let p, q, body;
    if (!this.shot) { p = WAIT.p.clone().lerp(LIFT.p, this.lift); q = WAIT.q.clone().slerp(LIFT.q, this.lift); body = READY; }
    else {
      this.t += dt; if (!this.sure) this.t = Math.min(this.t, Math.max(this.t0, DOWN * 0.5)); const s = S[this.shot], K = this.keys, t = this.t; let a, b, A, B, k;
      if (t < DOWN) { k = clamp((t - this.t0) / (DOWN - this.t0), 0, 1); k = k ** 1.5; [a, b, A, B] = [this.from, K.hit, this.from.body, { ...s.hit, dx: (s.hit.dx ?? 0) + this.across }]; }
      else if (t < DOWN + THROUGH) { k = (t - DOWN) / THROUGH; [a, b, A, B] = [K.hit, K.m, { ...s.hit, dx: (s.hit.dx ?? 0) + this.across }, { ...s.thru, dx: (s.thru.dx ?? 0) + this.across }]; }
      else { k = 1 - (1 - clamp((t - DOWN - THROUGH) / FINISH, 0, 1)) ** 2.2; [a, b, A, B] = [K.m, K.e, { ...s.thru, dx: (s.thru.dx ?? 0) + this.across }, { ...s.end, dx: (s.end.dx ?? 0) + this.across }]; }
      p = a.p.clone().lerp(b.p, k); q = a.q.clone().slerp(b.q, k); body = mix(A, B, k);
    }
    this.now = { p: p.clone(), q: q.clone(), body }; const g = this.person, yaw = body.yaw ?? 0; g.pose({ ...body, y: 0 });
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
