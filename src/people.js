// Jointed people built in code. They face +z, so their right side is -x.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const D = Math.PI / 180, mats = new Map();
const mat = (c, rough = 0.85) => { const k = c + rough; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough })); return mats.get(k); };
// A limb hanging down from its joint, from profile points [distance down, radius].
function limb(points, m, sx = 1) { const g = new THREE.LatheGeometry(points.map(([y, r]) => new THREE.Vector2(r, -y)).reverse(), 11); g.scale(sx, 1, 1); const o = new THREE.Mesh(g, m); o.castShadow = true; return o; }
const ball = (r, m, x = 0, y = 0, z = 0, s = [1, 1, 1]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, ...(r < 0.03 ? [6, 5] : r < 0.08 ? [10, 7] : [14, 10])), m); o.position.set(x, y, z); o.scale.set(...s); o.castShadow = true; return o; };
const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
// Joins the plain parts on each joint into one, so a full field of players stays cheap to draw.
function weld(root) {
  const groups = []; root.traverse((o) => { if (o.isGroup) groups.push(o); });
  for (const j of groups) {
    const parts = j.children.filter((o) => o.isMesh && !o.material.map); if (!parts.length) continue;
    const geos = parts.map((o) => { o.updateMatrix(); const g = o.geometry.applyMatrix4(o.matrix), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) o.material.color.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; });
    const m = new THREE.Mesh(mergeGeometries(geos), painted); m.castShadow = true; j.remove(...parts); j.add(m);
  }
}
const joint = (parent, x, y, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

export class Person {
  constructor({ lefty = false, shirt = '#1d6b45', trousers = shirt, skin = '#a9714b', hair = '#17120f', longHair = false, beard = false, cap = null, number = '', helmet = null, pads = false, gloved, trim, kurta = false, moustache = false, hat = false, belt = null } = {}) {
    const S = mat(shirt), T = mat(trousers), K = mat(skin, 0.6), H = mat(hair, 0.95), W = mat('#f2f2ee', 0.6);
    this.group = new THREE.Group(); this.hips = joint(this.group, 0, 0.94);
    const X = mat(trim ?? '#' + new THREE.Color(shirt).multiplyScalar(0.62).getHexString()), block = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; }, ring = (r, t, m, y, z = 1) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 4, 14).rotateX(Math.PI / 2), m); o.position.y = y; o.scale.z = z; return o; };
    const seat = limb([[-0.06, 0.14], [0, 0.156], [0.05, 0.155], [0.09, 0.12], [0.11, 0.02]], T); seat.scale.z = belt ? 0.7 : 0.6; this.hips.add(seat);
    if (belt) this.hips.add(ring(0.152, 0.013, mat(belt, 0.5), 0.045, 0.72));
    if (kurta) { const skirt = limb([[-0.05, 0.16], [0.08, 0.172], [0.25, 0.19], [0.43, 0.212], [0.435, 0.2]], S); skirt.scale.z = 0.78; this.hips.add(skirt); }
    this.torso = joint(this.hips, 0, 0.04);
    // chest, waist and an untucked hem in one shape, with sloping shoulders
    const chest = limb([[-0.535, 0.05], [-0.52, 0.082], [-0.495, 0.132], [-0.455, 0.17], [-0.38, 0.184], [-0.26, 0.176], [-0.12, 0.158], [-0.01, 0.159], [belt ? 0.01 : 0.085, belt ? 0.156 : 0.172], [belt ? 0.012 : 0.088, 0.14]], S); chest.scale.z = 0.66; this.torso.add(chest);
    for (const s of [-1, 1]) this.torso.add(ball(0.07, S, s * 0.105, 0.478, -0.004, [1.25, 0.55, 0.85])); // shoulder slope
    this.torso.add(ring(0.061, 0.0125, X, 0.528, 0.92), block(0.026, kurta ? 0.2 : 0.13, 0.008, X, 0, kurta ? 0.4 : 0.435, 0.117)); for (let i = 0; i < 3; i++) this.torso.add(ball(0.0055, W, 0, 0.475 - i * (kurta ? 0.06 : 0.042), 0.123));
    if (number) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); if (lefty) { g.translate(128, 0); g.scale(-1, 1); } g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 84px Arial'; g.fillText(number, 64, 96); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); p.position.set(0, 0.32, 0.127); this.torso.add(p); }
    this.head = joint(this.torso, 0, 0.518);
    this.head.add(limb([[-0.1, 0.053], [-0.03, 0.052], [0.05, 0.068]], K), ball(0.105, K, 0, 0.19, 0.004, [0.87, 1.1, 0.98]), ball(0.064, K, 0, 0.113, 0.026, [1.02, 0.78, 1.04]), ball(0.022, K, 0, 0.083, 0.066, [1.2, 0.8, 0.9]), ball(0.0125, K, 0, 0.18, 0.106, [0.85, 2, 1]), ball(0.0155, K, 0, 0.163, 0.109, [1.15, 0.75, 0.9]));
    for (const s of [-1, 1]) {
      this.head.add(ball(0.013, W, s * 0.034, 0.205, 0.094, [1.2, 0.8, 0.6]), ball(0.007, mat('#1a0f08', 0.3), s * 0.034, 0.205, 0.101), ball(0.016, H, s * 0.035, 0.228, 0.094, [1.4, 0.28, 0.5]), ball(0.022, K, s * 0.091, 0.18, 0, [0.4, 1.2, 0.8]));
    }
    this.head.add(ball(0.02, mat('#8a4a3c', 0.6), 0, 0.128, 0.09, [1.3, 0.35, 0.5]));
    this.head.add(ball(0.104, H, 0, 0.2, -0.026, [0.9, 0.98, 0.92])); // hair down the back and sides
    if (moustache) this.head.add(ball(0.024, H, 0, 0.144, 0.093, [1.35, 0.32, 0.6]));
    if (hat) { const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.182, 0.012, 20), mat(cap)); brim.position.set(0, 0.238, 0); this.head.add(brim); }
    if (beard) this.head.add(ball(0.073, H, 0, 0.108, 0.022, [1, 0.72, 0.98]));
    this.head.add(ball(0.112, cap ? mat(cap) : H, 0, 0.225, -0.018, [0.9, 0.95, 1.02]));
    if (cap && !hat) this.head.add(ball(0.08, mat(cap), 0, 0.245, 0.1, [0.95, 0.12, 1]));
    if (helmet) { const m = mat(helmet, 0.35), bar = mat('#c9ced6', 0.3); this.head.add(ball(0.132, m, 0, 0.215, -0.012, [0.94, 0.98, 1.05]), ball(0.09, m, 0, 0.245, 0.1, [1.05, 0.12, 0.9])); for (const y of [0.1, 0.135, 0.17]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.005, 6, 16, Math.PI).rotateX(Math.PI / 2), bar); b.position.set(0, y, 0.02); this.head.add(b); } }
    this.locks = [];
    if (longHair) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42, j = joint(this.head, Math.sin(a) * 0.085, 0.23, -Math.cos(a) * 0.075); j.add(limb([[0, 0.034], [0.1, 0.036], [0.2, 0.024], [0.26, 0.002]], H)); this.locks.push(j); }
    const arm = (s) => {
      const u = joint(this.torso, s * 0.18, 0.455); u.add(ball(0.063, S, 0, -0.004, 0, [1, 1.05, 1]), limb([[0, 0.06], [0.06, 0.063], [0.13, 0.061], [0.2, 0.064], [0.202, 0.05]], S), limb([[0.185, 0.0655], [0.2, 0.066]], X), limb([[0.15, 0.044], [0.22, 0.045], [0.3, 0.036]], K));
      const f = joint(u, 0, -0.29); f.add(ball(0.037, K), limb([[0, 0.036], [0.07, 0.041], [0.17, 0.034], [0.26, 0.025]], K)); const h = joint(f, 0, -0.27);
      if (!gloved) { h.add(ball(0.036, K, 0, -0.035, 0, [0.6, 1.15, 1.02])); for (let i = 0; i < 4; i++) { const n = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088, 0.045 - Math.abs(i - 1.4) * 0.006, 1, 5), K); n.position.set(-s * 0.006, -0.088, (i - 1.5) * 0.0185); n.rotation.z = -s * 0.22; h.add(n); } const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.034, 1, 5), K); t.position.set(-s * 0.004, -0.044, 0.044); t.rotation.x = -0.65; h.add(t); }
      return [u, f, h];
    };
    const leg = (s) => {
      const u = joint(this.hips, s * 0.09, -0.03); u.add(limb([[-0.05, 0.045], [-0.01, 0.086], [0.08, 0.096], [0.2, 0.088], [0.45, 0.064]], T)); const k = joint(u, 0, -0.44); k.add(ball(0.064, T), limb([[0, 0.063], [0.1, 0.066], [0.25, 0.058], [0.395, 0.06], [0.4, 0.045]], T));
      const a = joint(k, 0, -0.43); a.add(ball(0.043, W, 0, 0.004, 0.006, [0.95, 1, 1.15]), ball(0.048, W, 0, -0.016, 0.075, [0.95, 0.72, 1.75]), block(0.086, 0.02, 0.2, mat('#3a4048'), 0, -0.044, 0.05), ball(0.043, mat('#3a4048'), 0, -0.044, 0.148, [1, 0.24, 0.62]), block(0.09, 0.014, 0.05, X, 0, -0.006, 0.05));
      if (pads) { k.add(limb([[-0.13, 0.05], [-0.1, 0.082], [0, 0.092], [0.36, 0.078], [0.42, 0.07]], W)); for (const y of [0.08, 0.2, 0.32]) k.add(limb([[y, 0.0885], [y + 0.012, 0.0885]], mat('#b9bec6'))); } return [u, k, a];
    };
    [this.ru, this.rf, this.hand] = arm(-1); [this.lu, this.lf] = arm(1); [this.rt, this.rk, this.ra] = leg(-1); [this.lt, this.lk, this.la] = leg(1); weld(this.group);
  }
  // Angles in degrees. Arms: turn about the shoulder, 0 down, 180 up, -90 forward. Legs: positive swings forward.
  pose(p) {
    const g = (k) => p[k] ?? 0; this.hips.position.y = 0.94 + g('y'); this.hips.rotation.y = g('twist') * 0.45 * D; this.torso.rotation.set(g('lean') * D, g('twist') * 0.55 * D, g('tilt') * D, 'YXZ');
    this.head.rotation.set(-g('lean') * 0.75 * D, -g('twist') * 0.9 * D, -g('tilt') * 0.7 * D);
    this.ru.rotation.set(g('ra') * D, 0, -(p.rs ?? 8) * D); this.rf.rotation.x = -g('re') * D; this.lu.rotation.set(g('la') * D, 0, (p.ls ?? 8) * D); this.lf.rotation.x = -g('le') * D;
    this.rt.rotation.set(-g('rt') * D, 0, -(p.spread ?? 1) * D); this.rk.rotation.x = g('rk') * D; this.lt.rotation.set(-g('lt') * D, 0, (p.spread ?? 1) * D); this.lk.rotation.x = g('lk') * D;
    this.ra.rotation.x = (g('rt') - g('rk') * 0.9) * D * 0.75; this.la.rotation.x = (g('lt') - g('lk') * 0.9) * D * 0.75;
  }
  wind(speed, t) { this.locks.forEach((l, i) => { l.rotation.x = Math.min(1.5, speed * 0.15) + Math.sin(t * 13 + i * 1.7) * 0.03 * speed; l.rotation.z = Math.sin(t * 9 + i) * 0.015 * speed; }); }
}
export function runPose(phase, effort) { // effort 0 standing, 1 sprinting
  const s = Math.sin(phase), c = Math.cos(phase), e = effort, bend = (v) => 12 + Math.max(0, v) * 95 * e;
  return { y: -0.03 * e + Math.abs(c) * 0.055 * e, lean: 13 * e, twist: s * 14 * e, rt: 8 * e + s * 46 * e, lt: 8 * e - s * 46 * e, rk: bend(c) * e, lk: bend(-c) * e, ra: s * 52 * e, la: -s * 52 * e, re: 12 + 78 * e, le: 12 + 78 * e, rs: 10, ls: 10 };
}
export const READY = { y: -0.2, lean: 38, rt: 52, lt: 52, rk: 72, lk: 72, ra: -48, la: -48, re: 30, le: 30, spread: 10 };
// How a fielder stands while waiting: shifting weight, clapping, hands on knees, or loosening the shoulders.
export function idle(i, t) {
  const b = Math.sin(t * 1.3 + i * 1.9), clap = Math.max(0, Math.sin(t * 0.5 + i * 2.1)) > 0.55 ? Math.abs(Math.sin(t * 7)) : 0.6, kind = i % 4;
  if (kind === 1) return { lean: 5, ra: -42, la: -42, re: 58, le: 58, rs: -2 - 12 * (1 - clap), ls: -2 - 12 * (1 - clap), rt: 4, lt: -3, rk: 7, lk: 2, spread: 4, twist: b * 4 };
  if (kind === 2) return { y: -0.1, lean: 48, rt: 34, lt: 34, rk: 46, lk: 46, ra: -52, la: -52, re: 10, le: 10, spread: 9, tilt: b * 1.5 };
  if (kind === 3) return { lean: 2, tilt: 3, rt: 9, rk: 20, lt: -2, spread: 5, ra: 16, rs: 34, re: 78, la: 4, ls: 12, le: 14, twist: b * 7 };
  return { lean: 2 + b, tilt: b * 2.5, rt: 5, rk: 12, lt: -2, lk: 1, spread: 5, ra: -6 + b * 3, la: 5 - b * 3, re: 20, le: 16, rs: 11, ls: 11, twist: b * 5 };
}
export const PICK = { y: -0.36, lean: 62, rt: 78, lt: 46, rk: 104, lk: 88, ra: -62, la: -62, re: 6, le: 6, rs: -4, ls: -4, spread: 9 }; // bending to gather the ball
export const HOLD = { lean: 3, rt: 6, lt: -4, rk: 10, lk: 2, ra: -26, la: -18, re: 72, le: 76, rs: -6, ls: -8, spread: 6 }; // ball held at the chest
export const TAKE = { lean: -4, ra: -150, la: -150, re: 25, le: 25, rs: -4, ls: -4, rt: 12, rk: 22, spread: 7 }; // a high catch
export const SHOW = { lean: -3, ra: -172, re: 6, la: -30, le: 70, rs: 14, ls: 20, rt: 4, lt: -4, spread: 9 }; // holding it up
export const BACK = { lean: -6, twist: -50, ra: 118, re: 75, la: -88, le: 12, rt: -18, rk: 30, lt: 32, lk: 14, rs: 20 }; // arm drawn back to throw
export const FLING = { lean: 30, twist: 38, ra: 262, re: 8, la: 25, le: 60, rt: 14, rk: 46, lt: 22, lk: 22 };
export const KEEP = { y: -0.44, lean: 30, rt: 95, lt: 95, rk: 125, lk: 125, ra: -62, la: -62, re: 25, le: 25, spread: 16, rs: -6, ls: -6 };
export const mix = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = n === 'rs' || n === 'ls' ? 8 : n === 'spread' ? 1 : 0; o[n] = (a[n] ?? d) + ((b[n] ?? d) - (a[n] ?? d)) * k; } return o; };

// Bowling action in seconds from release.
const ACTION = [
  [-0.42, { y: 0.28, lean: -8, twist: -45, ra: -85, re: 105, la: -150, le: 25, rt: 35, rk: 65, lt: 50, lk: 80 }],
  [-0.24, { y: 0, lean: -14, twist: -62, ra: 15, re: 25, la: -172, le: 5, rt: -4, rk: 26, lt: 58, lk: 32 }],
  [-0.1, { y: -0.05, lean: 0, twist: -40, ra: 105, re: 5, la: -95, le: 10, rt: -28, rk: 32, lt: 40, lk: 4, tilt: -8 }],
  [0, { y: -0.04, lean: 20, twist: 8, ra: 186, re: 0, la: 15, le: 60, rt: -34, rk: 55, lt: 24, lk: 0, tilt: -12, rs: 4 }],
  [0.15, { y: -0.1, lean: 58, twist: 40, ra: 295, re: 5, la: 60, le: 50, rt: 25, rk: 85, lt: 2, lk: 14 }],
];
// A spinner's: a small hop, chest-on, the arm coming over slower and a little wider.
const SPIN = [
  [-0.5, { y: 0.09, lean: -3, twist: -28, ra: -60, re: 100, la: -120, le: 45, rt: 22, rk: 48, lt: 30, lk: 42 }],
  [-0.28, { y: 0, lean: -7, twist: -42, ra: 5, re: 40, la: -165, le: 10, rt: -4, rk: 20, lt: 34, lk: 18 }],
  [-0.12, { y: -0.03, lean: 2, twist: -24, ra: 100, re: 12, la: -85, le: 25, rt: -18, rk: 24, lt: 24, lk: 5, tilt: -5 }],
  [0, { y: -0.03, lean: 12, twist: 10, ra: 182, re: 4, la: 5, le: 70, rt: -22, rk: 42, lt: 14, lk: 2, tilt: -8, rs: 14 }],
  [0.22, { y: -0.05, lean: 32, twist: 42, ra: 290, re: 20, la: 45, le: 60, rt: 16, rk: 58, lt: 2, lk: 12 }],
];
// runup in seconds, speeds in m/s, stride: how quickly the legs turn over per metre
export const PACE = { runup: 5.2, top: 8.6, start: 2.6, full: 7.5, stride: 1.75, action: ACTION }, SPINNER = { runup: 2.6, top: 3.3, start: 1.3, full: 5.5, stride: 2.5, action: SPIN };
export const LEFT_QUICK = { runup: 4.3, top: 7.9, start: 2.4, full: 7.2, stride: 1.85, action: ACTION, arm: -1 }, LEFT_SPIN = { runup: 2.1, top: 2.9, start: 1.2, full: 5, stride: 2.6, action: SPIN, arm: -1 }; // arm -1: the whole body mirrored, bowling from the other side of the stumps
export const RUN_TIME = PACE.runup;
export function bowl(person, t) { // t seconds from release
  const { runup, top, start, full, stride, action } = person.style ?? PACE, gain = top - start;
  const s = -t, z = t < 0 ? -19.35 - (top * s - gain * s ** 3 / (3 * runup * runup)) : -19.35 + top * 0.8 * (1 - Math.exp(-1.7 * t)) / 1.7;
  const speed = t < 0 ? top - gain * (s / runup) ** 2 : top * 0.8 * Math.exp(-1.7 * t), run = runPose(z * stride, Math.min(1, speed / full)); let p;
  const first = action[0], last = action.at(-1), ease = (k) => k * k * (3 - 2 * k);
  if (t < first[0]) p = mix(run, first[1], ease(Math.max(0, 1 - (first[0] - t) / 0.22)));
  else if (t < last[0]) { const i = action.findIndex(([k]) => k > t); p = mix(action[i - 1][1], action[i][1], (t - action[i - 1][0]) / (action[i][0] - action[i - 1][0])); }
  else p = mix({ ...last[1], ra: last[1].ra - 360 }, run, ease(Math.min(1, (t - last[0]) / 0.45)));
  person.pose(p); person.wind(speed, t); const arm = person.style?.arm ?? 1; person.group.scale.x = arm; person.group.position.set(arm * (0.72 + Math.max(0, t) * 0.5), 0, z); return speed;
}
