// The gully: a tight ring of tall houses and shops, full of people, wires, flags and washing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tex, speckle } from './ground.js';
import { Person } from './people.js';
import { WALL, FACE, FLOOR, HOUSES, TOWER, TOWER_OUT, spot } from './gullyplan.js';
const WALLS = ['#e39a7c', '#5fb5ac', '#f0c552', '#8db4e0', '#e2808f', '#a9cf7a', '#e9d3ae', '#c092cf'], TRIM = ['#8f3f2c', '#1f6b66', '#a5591a', '#2d5688', '#8a2f49', '#4c7a2b', '#7a5a35', '#6a3c80'], CLOTH = ['#d8432f', '#f2f2ee', '#2458a8', '#e8a21c', '#c2418c', '#2c8a50', '#ff7a3c', '#6b3fa0'], SKIN = ['#8d5a3a', '#a9714b', '#c08a61'];
const pick = (a) => a[Math.floor(Math.random() * a.length)], COLS = [0.19, 0.5, 0.81];
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); }; // pictures are reused from game to game

// Four floors of house front, drawn from the top down.
const facade = (colour, trim, sharma) => tex(768, 1024, (g, w, h) => {
  g.fillStyle = colour; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, 'rgba(255,255,255,.12)', 'rgba(80,50,30,.12)'); const F = h / 4;
  for (let i = 0; i < 5; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 45; g.fillStyle = '#b0603f'; g.beginPath(); for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k * 0.7) * r * (0.6 + Math.random() * 0.6), y + Math.sin(k * 0.7) * r * (0.5 + Math.random() * 0.5)); g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(235,215,190,.6)'; g.lineWidth = 2; for (let y2 = y - 70; y2 < y + 70; y2 += 11) { g.beginPath(); g.moveTo(x - 80, y2); g.lineTo(x + 80, y2); g.stroke(); } g.restore(); } // bare brick where plaster fell off
  for (let f = 0; f < 4; f++) {
    const top = f * F; for (let i = 0; i < 9; i++) { const x = Math.random() * w, l = g.createLinearGradient(0, top, 0, top + 170); l.addColorStop(0, 'rgba(60,42,34,.34)'); l.addColorStop(1, 'rgba(60,42,34,0)'); g.fillStyle = l; g.fillRect(x, top, 5 + Math.random() * 24, 170); }
    g.fillStyle = trim; g.fillRect(0, top, w, 16); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, top + 16, w, 9);
    COLS.forEach((c, k) => {
      const x = c * w, door = k === 1, ww = door ? 92 : 104, y = top + (door ? 62 : 72), hh = door ? F - 62 : 122, kind = Math.random();
      g.fillStyle = '#f3ead6'; g.fillRect(x - ww / 2 - 9, y - 9, ww + 18, hh + 18); g.fillStyle = kind < 0.2 ? '#ffd98a' : '#1d2833'; g.fillRect(x - ww / 2, y, ww, hh);
      if (door) { g.fillStyle = trim; g.fillRect(x - ww / 2, y, ww * 0.42, hh); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - ww / 2 + 7, y + 12, ww * 0.42 - 14, 46); g.fillRect(x - ww / 2 + 7, y + 76, ww * 0.42 - 14, 80); if (kind > 0.5) { g.fillStyle = pick(CLOTH); g.fillRect(x - 2, y, ww / 2, hh * 0.8); } } else {
        if (kind > 0.35) { g.fillStyle = pick(CLOTH); g.globalAlpha = 0.75; g.fillRect(x - ww / 2, y, ww * 0.34, hh); g.fillRect(x + ww * 0.24, y, ww * 0.26, hh); g.globalAlpha = 1; }
        for (const s of [-1, 1]) { g.fillStyle = trim; g.fillRect(x + s * (ww / 2 + 24) - 15, y, 30, hh); g.fillStyle = 'rgba(0,0,0,.25)'; for (let q = y + 8; q < y + hh; q += 13) g.fillRect(x + s * (ww / 2 + 24) - 12, q, 24, 4); }
        g.strokeStyle = '#a8b0b8'; g.lineWidth = 3; for (let q = 1; q < 7; q++) { g.beginPath(); g.moveTo(x - ww / 2 + q * ww / 7, y); g.lineTo(x - ww / 2 + q * ww / 7, y + hh); g.stroke(); } g.beginPath(); g.moveTo(x - ww / 2, y + hh / 2); g.lineTo(x + ww / 2, y + hh / 2); g.stroke();
      }
    });
  }
  if (sharma) { g.fillStyle = '#b02a1e'; g.fillRect(150, F + 26, 468, 66); g.fillStyle = '#fff'; g.font = 'bold 50px Arial'; g.textAlign = 'center'; g.fillText('SHARMA NIWAS', w / 2, F + 77); }
}, [1, 1]);
// The low wall of shops, shutters and painted walls the ball runs into.
const shops = () => tex(4096, 160, (g, w, h) => {
  const names = ['RAJU KIRANA', 'GUPTA TAILORS', 'CHAI 10 RS', 'BABLU CYCLE WORKS', 'PINTU MOBILE', 'LUCKY SWEETS'], N = 12, C = w / N;
  for (let i = 0; i < N; i++) {
    const x = i * C, kind = i % 4, col = pick(WALLS); g.fillStyle = col; g.fillRect(x, 0, C, h); g.save(); g.beginPath(); g.rect(x, 0, C, h); g.clip();
    if (kind === 0 || kind === 2) { // open shop
      g.fillStyle = '#2a1d16'; g.fillRect(x + 14, 40, C - 28, h - 40); const l = g.createRadialGradient(x + C / 2, 60, 5, x + C / 2, 80, 150); l.addColorStop(0, 'rgba(255,205,110,.75)'); l.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = l; g.fillRect(x + 14, 40, C - 28, h - 40);
      for (let y = 66; y < 118; y += 24) { for (let k = x + 22; k < x + C - 30; k += 13) { g.fillStyle = pick(CLOTH); const q = 11 + Math.random() * 8; g.fillRect(k, y - q, 10, q); } g.fillStyle = '#8a6138'; g.fillRect(x + 16, y, C - 32, 4); }
      g.fillStyle = '#7a4a2b'; g.fillRect(x + 14, 122, C - 28, h - 122); g.fillStyle = '#e8d6b0'; g.fillRect(x + 14, 120, C - 28, 6);
      g.fillStyle = pick(['#c0261c', '#1c4fa0', '#1f7a45']); g.fillRect(x + 6, 3, C - 12, 36); g.fillStyle = '#ffe9a8'; g.font = 'bold 27px Arial'; g.textAlign = 'center'; g.fillText(names[(i / 2) % 6], x + C / 2, 31, C - 26);
    } else if (kind === 1) { // shutter and a side door
      g.fillStyle = '#8f9aa4'; g.fillRect(x + 20, 22, C * 0.62, h - 22); for (let y = 26; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x + 20, y, C * 0.62, 3); } g.fillStyle = 'rgba(200,40,30,.85)'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText(i === 1 ? 'NO PARKING' : 'GULLY XI', x + 20 + C * 0.31, 100); g.fillStyle = pick(TRIM); g.fillRect(x + C * 0.74, 34, 62, h - 34);
    } else { // painted wall
      for (let k = 0; k < 3; k++) { g.fillStyle = pick(CLOTH); g.fillRect(x + 16 + k * 38, 26 + Math.random() * 12, 32, 44); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 20 + k * 38, 46, 24, 5); }
      g.strokeStyle = '#fff'; g.lineWidth = 4; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 200 + k * 20, 66); g.lineTo(x + 200 + k * 20, h - 8); g.stroke(); } g.strokeRect(x + 196, 60, 50, 4); g.fillStyle = '#7a2f20'; g.font = 'bold 21px Arial'; g.textAlign = 'left'; g.fillText('DO NOT HIT WINDOWS', x + 122, 30, C - 130);
    }
    g.restore(); g.fillStyle = 'rgba(50,30,20,.55)'; g.fillRect(x - 3, 0, 6, h);
  }
  speckle(g, w, h, 30000, 'rgba(255,255,255,.1)', 'rgba(60,40,25,.18)'); const l = g.createLinearGradient(0, h - 45, 0, h); l.addColorStop(0, 'rgba(90,60,35,0)'); l.addColorStop(1, 'rgba(90,60,35,.7)'); g.fillStyle = l; g.fillRect(0, h - 45, w, 45);
}, [-3, 1]);
const heaven = () => tex(1024, 512, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h * 0.52); l.addColorStop(0, '#3f86c9'); l.addColorStop(0.55, '#9dc7e4'); l.addColorStop(1, '#ffe3b8'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = h * (0.2 + Math.random() * 0.24), s = 12 + Math.random() * 26; for (let k = 0; k < 9; k++) { const a = x + (Math.random() - 0.5) * s * 4, b = y + (Math.random() - 0.5) * s * 0.5, r = s * (0.4 + Math.random() * 0.5), c = g.createRadialGradient(a, b, 0, a, b, r); c.addColorStop(0, 'rgba(255,250,240,.5)'); c.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = c; g.fillRect(a - r, b - r, 2 * r, 2 * r); } }
});

// Collects coloured shapes into one mesh, so a whole street costs a single draw.
class Heap {
  constructor() { this.list = []; }
  add(geo, colour, m) { const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, c = new THREE.Color(colour), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.applyMatrix4(m); this.list.push(g); }
  mesh(cast = true) { const o = new THREE.Mesh(mergeGeometries(this.list), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); o.castShadow = cast; o.receiveShadow = true; return o; }
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tube = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ROUND = new THREE.SphereGeometry(1, 8, 6);
const at = (base, x, y, z, ry = 0, rz = 0, rx = 0) => base.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
// Onlookers. Each is one of a few kinds of people in one of a few poses, built from tapered bones and shaped cloth.
const UPY = new THREE.Vector3(0, 1, 0), shape = (pts, n = 9) => new THREE.LatheGeometry(pts.map(([y, r]) => new THREE.Vector2(r, y)), n);
const TEE = shape([[0.8, 0.01], [0.8, 0.165], [0.95, 0.15], [1.12, 0.165], [1.27, 0.178], [1.36, 0.165], [1.42, 0.1], [1.45, 0.05]]), KURTA = shape([[0.5, 0.01], [0.5, 0.215], [0.75, 0.185], [0.95, 0.16], [1.25, 0.178], [1.36, 0.165], [1.42, 0.1], [1.45, 0.05]]), SARI = shape([[0.03, 0.01], [0.03, 0.25], [0.3, 0.215], [0.7, 0.19], [0.9, 0.185], [1, 0.14]]), BLOUSE = shape([[0.95, 0.13], [1.1, 0.14], [1.26, 0.155], [1.36, 0.14], [1.42, 0.085], [1.45, 0.045]]), HEAD = new THREE.SphereGeometry(1, 9, 7), CROWN = new THREE.SphereGeometry(1, 10, 5, 0, 7, 0, 1.75), DOT = new THREE.SphereGeometry(1, 5, 4);
for (const s of [TEE, KURTA, SARI, BLOUSE]) s.scale(1, 1, 0.68);
// elbow then hand, for the right arm (x is mirrored for the left)
const ARMS = { up: [[0.3, 1.6, 0.04], [0.24, 1.88, 0.08]], down: [[0.25, 1.1, -0.02], [0.24, 0.86, 0.07]], hip: [[0.38, 1.13, -0.05], [0.18, 0.98, 0.07]], fold: [[0.25, 1.12, 0.05], [-0.07, 1.15, 0.2]], film: [[0.22, 1.18, 0.17], [0.05, 1.45, 0.3]], clap: [[0.27, 1.13, 0.07], [0.03, 1.24, 0.29]], point: [[0.24, 1.36, 0.24], [0.22, 1.44, 0.5]] }, POSES = [['up', 'up'], ['up', 'up'], ['down', 'down'], ['down', 'hip'], ['hip', 'hip'], ['fold', 'fold'], ['film', 'film'], ['clap', 'clap'], ['up', 'down'], ['point', 'down']];
function human(heap, m, pose, far = false) { // far: up on a roof or balcony, where small details would not show
  const kind = pick(['tee', 'tee', 'tee', 'kurta', 'sari', 'sari', 'kid', 'kid']), kid = kind === 'kid', sari = kind === 'sari', size = kid ? 0.62 + Math.random() * 0.16 : sari ? 0.92 : 0.97 + Math.random() * 0.08, w = m.clone().multiply(new THREE.Matrix4().makeScale(size, size, size)), shirt = pick(CLOTH), skin = pick(SKIN), legs = kind === 'kurta' ? '#efe9da' : pick(['#33455f', '#3b3f4a', '#6b5a45', '#23262c', '#7d8794']), hair = !kid && Math.random() < 0.2 ? '#b9b5ae' : '#17120f', arms = pose ?? pick(POSES), put = (geo, c, x, y, z, sx, sy = sx, sz = sx) => (far && geo === DOT && Math.max(sx, sy, sz) < 0.045) || heap.add(geo.clone().scale(sx, sy, sz), c, at(w, x, y, z));
  const bone = (p, q, a, b, c, n = 6) => { const P = new THREE.Vector3(...p), d = new THREE.Vector3(...q).sub(P), l = d.length(); heap.add(new THREE.CylinderGeometry(b, a, l, far ? 5 : n, 1, true), c, w.clone().multiply(new THREE.Matrix4().compose(P.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UPY, d.normalize()), new THREE.Vector3(1, 1, 1)))); };
  if (sari) { const cloth = pick(['#d8432f', '#c2418c', '#e8a21c', '#2c8a50', '#6b3fa0', '#2a8fa8']), edge = pick(['#ffcf33', '#f6e7b0', '#ffffff']); heap.add(SARI, cloth, w); heap.add(tube(0.252, 0.255, 0.05, 9).scale(1, 1, 0.69), edge, at(w, 0, 0.06, 0)); heap.add(BLOUSE, shirt, w); for (const [z, y] of [[0.115, 0.92], [-0.115, 0.86]]) bone([-0.12, y, z], [0.12, 1.4, z * 0.45], 0.075, 0.05, cloth); bone([-0.13, 0.9, 0.15], [0.13, 1.4, 0.075], 0.014, 0.012, edge, 4); bone([0.15, 1.38, -0.07], [0.17, 0.72, -0.17], 0.05, 0.09, cloth); } else {
    const shoe = pick(['#2a2d33', '#7a4a2b', '#f0eee6']), gap = kind === 'kurta' ? 0.075 : 0.1; for (const s of [-1, 1]) { const knee = [s * gap, 0.47, 0.02]; bone([s * 0.075, 0.88, 0], knee, kind === 'kurta' ? 0.075 : 0.092, 0.066, legs); bone(knee, [s * 0.105, 0.09, 0], kid ? 0.045 : 0.064, kid ? 0.033 : 0.052, kid ? skin : legs); put(DOT, shoe, s * 0.11, 0.045, 0.055, 0.052, 0.045, 0.125); }
    heap.add(kind === 'kurta' ? KURTA : TEE, shirt, w); if (kind !== 'kurta' && Math.random() < 0.45) heap.add(tube(0.176, 0.17, 0.075, 9).scale(1, 1, 0.7), pick(['#ffffff', '#22262c', '#ffcf33']), at(w, 0, 1.17, 0)); if (kind === 'kurta') heap.add(box(0.03, 0.2, 0.01), '#fff6dd', at(w, 0, 1.29, 0.121));
  }
  bone([0, 1.4, 0], [0, 1.52, 0.008], 0.052, 0.048, skin); put(HEAD, skin, 0, 1.62, 0.01, 0.094, 0.122, 0.104); put(DOT, skin, 0, 1.602, 0.113, 0.016, 0.024, 0.016); for (const s of [-1, 1]) { put(DOT, '#fbf8f0', s * 0.034, 1.636, 0.098, 0.016, 0.011, 0.009); put(DOT, '#15100c', s * 0.034, 1.636, 0.106, 0.008); put(DOT, skin, s * 0.094, 1.615, 0, 0.014, 0.027, 0.018); }
  put(DOT, '#8a3f36', 0, 1.562, 0.098, 0.026, 0.007, 0.01); heap.add(CROWN.clone().scale(0.102, 0.118, 0.112), hair, at(w, 0, 1.642, -0.012, 0, 0, -0.32));
  if (sari) { put(DOT, hair, 0, 1.6, -0.12, 0.052); put(DOT, '#d81f2a', 0, 1.668, 0.108, 0.008); } else if (!kid) { if (Math.random() < 0.55) put(DOT, hair, 0, 1.58, 0.106, 0.036, 0.01, 0.014); if (Math.random() < 0.2) heap.add(tube(0.1, 0.108, 0.075, 10), '#f4f1e6', at(w, 0, 1.735, -0.01)); } else if (Math.random() < 0.4) { const c = pick(CLOTH); heap.add(CROWN.clone().scale(0.107, 0.12, 0.116), c, at(w, 0, 1.655, -0.004)); heap.add(box(0.13, 0.014, 0.1), c, at(w, 0, 1.66, 0.135)); }
  [1, -1].forEach((s, n) => { const [e, h] = ARMS[arms[n]].map(([x, y, z]) => [x * s, y + (arms[n] === 'fold' ? n * 0.045 : 0), z]), sh = [s * 0.172, 1.36, 0]; put(DOT, shirt, ...sh, 0.062); bone(sh, e, 0.056, 0.05, shirt); put(DOT, skin, ...e, 0.042); bone(e, h, 0.04, 0.028, skin); put(DOT, skin, ...h, 0.036, 0.046, 0.036); });
  if (arms[0] === 'film') heap.add(box(0.15, 0.08, 0.012), '#16181c', at(w, 0, 1.47, 0.32));
}
// Things standing in the street. Each faces +z, which is towards the pitch.
const THINGS = {
  auto(h, m) { h.add(box(1.35, 0.6, 2.4), '#1f7a45', at(m, 0, 0.65, 0)); h.add(box(1.3, 0.75, 1.7), '#22282e', at(m, 0, 1.25, -0.25)); h.add(box(1.4, 0.14, 2), '#f2c21c', at(m, 0, 1.75, -0.15)); h.add(box(1.36, 0.5, 0.1), '#f2c21c', at(m, 0, 1.15, 1.0, 0, 0, -0.4)); h.add(ROUND.clone().scale(0.13, 0.13, 0.08), '#fff6cf', at(m, 0, 0.8, 1.22)); for (const [x, z] of [[-0.6, -0.8], [0.6, -0.8], [0, 1]]) h.add(tube(0.27, 0.27, 0.16, 12), '#15171a', at(m, x, 0.27, z, 0, Math.PI / 2)); },
  scooter(h, m) { const c = pick(CLOTH); h.add(box(0.36, 0.34, 0.95), c, at(m, 0, 0.62, -0.25)); h.add(box(0.32, 0.12, 0.75), '#1b1b1d', at(m, 0, 0.86, -0.25)); h.add(box(0.42, 0.75, 0.09), c, at(m, 0, 0.7, 0.45, 0, 0, -0.25)); h.add(box(0.3, 0.08, 0.5), '#30343a', at(m, 0, 0.36, 0.2)); h.add(box(0.7, 0.05, 0.05), '#2a2d31', at(m, 0, 1.12, 0.36)); for (const z of [-0.55, 0.62]) h.add(tube(0.25, 0.25, 0.1, 12), '#15171a', at(m, 0, 0.25, z, 0, Math.PI / 2)); },
  chai(h, m) { h.add(box(2, 0.9, 0.8), '#8a5a34', at(m, 0, 0.45, 0)); h.add(box(2.1, 0.06, 0.9), '#d9c7a5', at(m, 0, 0.93, 0)); h.add(tube(0.18, 0.24, 0.36), '#b8bec4', at(m, -0.5, 1.13, 0)); for (let k = 0; k < 5; k++) h.add(tube(0.05, 0.04, 0.12, 7), '#c87a3a', at(m, 0.1 + k * 0.17, 1.02, 0.1)); h.add(tube(0.03, 0.03, 2.4, 6), '#5a4632', at(m, 0, 1.8, -0.2)); h.add(new THREE.ConeGeometry(1.6, 0.6, 10), '#d8382a', at(m, 0, 3, -0.2)); human(h, at(m, 0, 0, -0.8), POSES[4]); },
  charpai(h, m) { h.add(box(1.9, 0.08, 0.9), '#e3d2a8', at(m, 0, 0.46, 0)); for (const x of [-0.93, 0.93]) for (const z of [-0.43, 0.43]) h.add(tube(0.05, 0.05, 0.55, 6), '#7a4a2b', at(m, x, 0.28, z)); human(h, at(m, -1.35, 0, 0.1), POSES[5]); human(h, at(m, 1.35, 0, 0.1)); },
  drums(h, m) { [['#2458a8', 0], ['#2458a8', 0.75], ['#d8432f', -0.72]].forEach(([c, x]) => { h.add(tube(0.32, 0.32, 0.95, 12), c, at(m, x, 0.48, 0)); h.add(tube(0.34, 0.34, 0.06, 12), '#1a2430', at(m, x, 0.95, 0)); }); },
  cow(h, m) { const c = '#f3ede0'; h.add(box(0.6, 0.65, 1.45), c, at(m, 0, 1.05, 0)); h.add(box(0.62, 0.3, 0.5), '#a86f45', at(m, 0, 1.24, -0.2)); h.add(ROUND.clone().scale(0.22, 0.2, 0.26), c, at(m, 0, 1.42, 0.45)); h.add(box(0.27, 0.32, 0.5), c, at(m, 0, 1.4, 1)); h.add(box(0.2, 0.18, 0.14), '#d9a08c', at(m, 0, 1.32, 1.27)); for (const x of [-0.13, 0.13]) h.add(new THREE.ConeGeometry(0.045, 0.28, 6), '#5a4a3a', at(m, x, 1.68, 0.92)); for (const x of [-0.2, 0.2]) for (const z of [-0.55, 0.55]) h.add(box(0.13, 0.75, 0.13), c, at(m, x, 0.37, z)); },
  cycle(h, m) { for (const z of [-0.52, 0.52]) h.add(new THREE.TorusGeometry(0.33, 0.03, 5, 18).rotateY(Math.PI / 2), '#15171a', at(m, 0, 0.35, z)); const c = pick(CLOTH); h.add(box(0.04, 0.04, 0.8), c, at(m, 0, 0.8, 0)); h.add(box(0.04, 0.04, 0.75), c, at(m, 0, 0.56, 0.1, 0, 0, -0.7)); h.add(box(0.04, 0.6, 0.04), c, at(m, 0, 0.62, -0.25)); h.add(box(0.5, 0.04, 0.04), '#30343a', at(m, 0, 1.02, 0.42)); h.add(box(0.14, 0.06, 0.26), '#15171a', at(m, 0, 0.95, -0.28)); },
  pots(h, m) { for (let k = 0; k < 4; k++) { h.add(tube(0.2, 0.14, 0.34, 9), '#b5562f', at(m, k * 0.55 - 0.8, 0.17, 0)); h.add(ROUND.clone().scale(0.27, 0.33, 0.27), pick(['#3f7d34', '#5b9142', '#2f6b3f']), at(m, k * 0.55 - 0.8, 0.6, 0)); h.add(ROUND.clone().scale(0.07, 0.07, 0.07), pick(['#ff5a7a', '#ffcf33', '#fff']), at(m, k * 0.55 - 0.7, 0.8, 0.16)); } },
  bricks(h, m) { for (let y = 0; y < 5; y++) for (let k = 0; k < 6 - y; k++) h.add(box(0.36, 0.16, 0.24), pick(['#b0502f', '#9c4527', '#c0633f']), at(m, k * 0.38 + y * 0.19 - 1, 0.08 + y * 0.165, 0)); },
};
export function buildGully(scene, plan) {
  const group = new THREE.Group(), heap = new Heap(), still = new Heap(), fans = [new Heap(), new Heap(), new Heap()], own = [], put = (geo, mat, shade = true) => { const o = new THREE.Mesh(geo, mat); o.receiveShadow = shade; own.push(o); group.add(o); return o; }, std = (o) => new THREE.MeshLambertMaterial(o), I = new THREE.Matrix4(), facing = (a, d, y = 0) => { const p = spot(plan, a, d); return new THREE.Matrix4().makeRotationY(-a).setPosition(p.x, y, p.z); }; scene.add(group);
  put(new THREE.SphereGeometry(330, 32, 20), new THREE.MeshBasicMaterial({ map: once('sky', heaven), side: THREE.BackSide, fog: false }), false);

  // ---- the ground: fine grit, broad light and dark patches, puddles, stones and weeds ----
  const dust = once('dust', () => tex(1024, 1024, (g, w, h) => { g.fillStyle = '#c9a171'; g.fillRect(0, 0, w, h); speckle(g, w, h, 60000, 'rgba(255,232,190,.35)', 'rgba(90,60,32,.28)'); for (let i = 0; i < 130; i++) { const x = 20 + Math.random() * (w - 40), y = 20 + Math.random() * (h - 40), r = 2 + Math.random() * 6; g.fillStyle = 'rgba(70,45,25,.35)'; g.beginPath(); g.ellipse(x + 2, y + 2, r, r * 0.7, 0, 0, 7); g.fill(); g.fillStyle = pick(['#a58a68', '#d9bd92', '#8f7355']); g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, 7); g.fill(); } g.strokeStyle = 'rgba(95,62,35,.35)'; for (let i = 0; i < 26; i++) { g.lineWidth = 1 + Math.random() * 2; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += (Math.random() - 0.5) * 70, y += (Math.random() - 0.5) * 70); g.stroke(); } }, [9, 9]));
  const land = new THREE.PlaneGeometry(90, 90, 44, 44).rotateX(-Math.PI / 2), lp = land.attributes.position, lc = new Float32Array(lp.count * 3); for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), z = lp.getZ(i), n = Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.43 - x * 0.11 + 2) + Math.random() * 0.8, edge = Math.max(0, Math.hypot(x, z) - 22) / 12, v = 0.9 + n * 0.055 - edge * 0.22; lc[i * 3] = v; lc[i * 3 + 1] = v * (0.98 - n * 0.012); lc[i * 3 + 2] = v * (0.95 - n * 0.03); } land.setAttribute('color', new THREE.BufferAttribute(lc, 3)); put(land, std({ map: dust, vertexColors: true })).position.set(plan.x, 0, plan.z);
  for (let i = 0; i < 5; i++) { const p = spot(plan, 0.5 + i * 1.25 + Math.random() * 0.5, 14 + Math.random() * 12), o = put(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), std({ color: '#8fa9b8', transparent: true, opacity: 0.75, depthWrite: false })); o.scale.set(1.2 + Math.random() * 1.6, 1, 0.6 + Math.random()); o.position.set(p.x, 0.014, p.z); if (Math.abs(p.x) < 4) o.visible = false; }
  for (let i = 0; i < 150; i++) { const p = facing(Math.random() * 6.283, plan.r - 0.4 - Math.random() ** 2 * 7), s = 0.12 + Math.random() * 0.25; if (Math.random() < 0.65) for (let k = 0; k < 3; k++) still.add(new THREE.ConeGeometry(0.04, s * 2, 4), pick(['#6f8f3a', '#86a04a', '#557a35']), at(p, k * 0.09, s, 0, 0, (k - 1) * 0.35)); else still.add(new THREE.IcosahedronGeometry(s * 0.6, 0), pick(['#9a8468', '#b9a07c', '#7c6750']), at(p, 0, s * 0.3, 0)); }

  const wall = put(new THREE.CylinderGeometry(plan.r, plan.r, WALL, 90, 1, true), std({ map: once('shops', shops), side: THREE.BackSide })); wall.position.set(plan.x, WALL / 2, plan.z);
  for (let i = 0; i < 36; i++) if (i % 2 === 0 || Math.random() < 0.3) { const c = pick(CLOTH), m = facing((i + 0.5) * Math.PI / 18, plan.r - 0.75, WALL + 0.05); for (let k = 0; k < 6; k++) still.add(box(0.72, 0.05, 1.5), k % 2 ? '#f6f0e2' : c, at(m, -1.8 + k * 0.72, 0, 0, 0, 0, 0.32)); } // shop awnings

  // ---- houses ----
  const W = 2 * (plan.r + FACE) * Math.tan(Math.PI / HOUSES) + 0.06, D = 7, faces = new Map();
  for (const o of plan.houses) {
    const mine = o.a === plan.balcony, base = facing(o.a, plan.r + FACE), h = o.h, n = Math.round(h / FLOOR), key = mine ? 's' : o.look, col = mine ? '#f7dc5c' : WALLS[o.look], trim = mine ? '#b02a1e' : TRIM[o.look];
    if (!faces.has(key)) faces.set(key, { col, trim, list: [] }); const front = new THREE.PlaneGeometry(W, h), uv = front.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * n / 4); faces.get(key).list.push(front.applyMatrix4(at(base, 0, h / 2, 0.02)));
    heap.add(box(W, h, D), col, at(base, 0, h / 2, -D / 2)); heap.add(box(W + 0.1, 0.22, 0.7), '#e9e0cd', at(base, 0, h, 0.2));
    for (let x = -W / 2 + 0.3; x < W / 2; x += 0.55) heap.add(box(0.16, 0.6, 0.12), '#f3ead6', at(base, x, h + 0.4, 0.4)); heap.add(box(W, 0.12, 0.2), trim, at(base, 0, h + 0.75, 0.4));
    for (let f = 1; f < n; f++) {
      const y = f * FLOOR; heap.add(box(W, 0.2, 0.35), trim, at(base, 0, y, 0.15));
      for (const c of COLS) { const x = (c - 0.5) * W; heap.add(box(1.9, 0.1, 0.7), '#e2d8c4', at(base, x, y + 2.62, 0.35, 0, 0, 0.12)); if (c !== 0.5 && !mine && Math.random() < 0.3) { heap.add(box(0.95, 0.6, 0.5), '#e8ebee', at(base, x, y + 0.42, 0.3)); heap.add(tube(0.2, 0.2, 0.03, 12), '#59636d', at(base, x + 0.15, y + 0.42, 0.56, 0, 0, Math.PI / 2)); } }
      if (!mine && Math.random() < 0.62) { // balcony with railing, washing and somebody watching
        const wide = Math.random() < 0.4 ? W * 0.9 : 3.8; heap.add(box(wide, 0.16, 1.3), '#e2d8c4', at(base, 0, y + 0.1, 0.65)); for (let x = -wide / 2; x <= wide / 2 + 0.01; x += 0.3) still.add(box(0.05, 0.95, 0.05), trim, at(base, x, y + 0.65, 1.26)); heap.add(box(wide, 0.08, 0.1), trim, at(base, 0, y + 1.14, 1.26));
        for (let k = 0, m = 1 + Math.floor(Math.random() * wide / 2.2); k < m; k++) human(pick(fans), at(base, (Math.random() - 0.5) * (wide - 0.8), y + 0.18, 0.75), undefined, true); if (Math.random() < 0.6) for (let k = 0; k < 3; k++) still.add(box(0.7, 0.8 + Math.random() * 0.4, 0.04), pick(CLOTH), at(base, -wide / 2 + 0.5 + k * 0.78, y + 0.72, 1.34));
      }
    }
    if (Math.random() < 0.7) heap.add(tube(0.07, 0.07, h, 6), '#8b9197', at(base, W / 2 - 0.35, h / 2, 0.12));
    for (let k = 0, m = 4 + Math.floor(Math.random() * 4); k < m; k++) human(pick(fans), at(base, (Math.random() - 0.5) * (W - 1), h + 0.1, -0.2 - Math.random() * 0.7, (Math.random() - 0.5) * 0.6), undefined, true);
    const tx = pick([-3.4, 3.2]); if (Math.random() < 0.75) { heap.add(tube(0.85, 0.9, 1.7, 14), '#1d2126', at(base, tx, h + 1.2, -3.4)); heap.add(tube(0.3, 0.85, 0.35, 14), '#1d2126', at(base, tx, h + 2.2, -3.4)); } else { heap.add(box(3.4, 2.4, 3), pick(WALLS), at(base, tx, h + 1.2, -4)); }
    if (Math.random() < 0.6) { heap.add(tube(0.03, 0.03, 1.3, 5), '#777', at(base, -tx, h + 1.1, -1)); heap.add(new THREE.SphereGeometry(0.55, 10, 4, 0, 7, 0, 0.9), '#d5dade', at(base, -tx, h + 1.7, -1, 0, 0, 2.2)); }
    if (Math.random() < 0.55) for (let k = 0; k < 5; k++) still.add(box(0.8, 0.9 + Math.random() * 0.5, 0.04), pick(CLOTH), at(base, -2 + k, h + 1.7, -2.2));
  }
  for (const [key, f] of faces) put(mergeGeometries(f.list), std({ map: once(`f${key}`, () => facade(f.col, f.trim, key === 's')) }));

  // Sharma ji's house: a wide balcony, a red awning, marigolds and Sharma ji
  const sp = spot(plan, plan.balcony, plan.r + FACE), sb = facing(plan.balcony, plan.r + FACE), sy = FLOOR + 0.1;
  heap.add(box(9.8, 0.2, 1.7), '#c0392b', at(sb, 0, sy, 0.85)); for (let k = 0; k <= 24; k++) still.add(box(0.07, 0.95, 0.07), '#fff', at(sb, -4.8 + k * 0.4, sy + 0.6, 1.65)); heap.add(box(9.8, 0.1, 0.12), '#c0392b', at(sb, 0, sy + 1.1, 1.65)); for (let k = 0; k < 40; k++) still.add(ROUND.clone().scale(0.11, 0.11, 0.11), k % 2 ? '#ff9a1f' : '#ffcf33', at(sb, -4.8 + k * 0.246, sy + 0.95 - Math.abs(Math.sin(k * 0.52)) * 0.4, 1.74));
  for (let k = 0; k < 12; k++) heap.add(box(0.82, 0.07, 2), k % 2 ? '#ffffff' : '#d8382a', at(sb, -4.5 + k * 0.82, sy + 3, 0.95, 0, 0, 0.42));
  const sharma = new Person({ kurta: true, shirt: '#f4efe0', trousers: '#e9e2cf', skin: '#b98258', hair: '#d9d9d6', beard: true }), off = new THREE.Vector3(0, sy + 0.1, 1.1).applyMatrix4(sb); sharma.group.position.copy(off); sharma.group.rotation.y = -plan.balcony; sharma.group.scale.setScalar(1.3); group.add(sharma.group);

  // the water tower
  const tp = spot(plan, plan.tower, plan.r + TOWER_OUT), tb = facing(plan.tower, plan.r + TOWER_OUT), mid = (TOWER.low + TOWER.high) / 2 + 0.4, tall = TOWER.high - TOWER.low - 3.4, R = TOWER.half - 0.4;
  for (const [x, z] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) heap.add(tube(0.45, 0.55, TOWER.low + 1, 8), '#b9c1c9', at(tb, x, TOWER.low / 2 + 0.5, z));
  heap.add(tube(R, 2.6, 2, 28), '#2f7ab8', at(tb, 0, mid - tall / 2 - 1, 0)); heap.add(tube(R, R, tall, 28), '#3f9ade', at(tb, 0, mid, 0)); for (const y of [-0.5, 0.5]) heap.add(tube(R + 0.3, R + 0.3, 0.35, 28), '#fff', at(tb, 0, mid + y * tall, 0)); heap.add(tube(0.4, R, 1.8, 28), '#2f7ab8', at(tb, 0, mid + tall / 2 + 1, 0));
  put(new THREE.CylinderGeometry(R + 0.06, R + 0.06, tall * 0.86, 24, 1, true, -0.95, 1.9), new THREE.MeshBasicMaterial({ transparent: true, map: once('eight', () => tex(1024, 512, (g, w) => { g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = 'bold 440px Arial'; g.fillText('8', w / 2, 412); })) }), false).applyMatrix4(at(tb, 0, mid, 0));

  // ---- the city behind: hazy blocks, a temple and a phone mast ----
  for (let i = 0; i < 34; i++) { const a = i * 6.283 / 34 + Math.random() * 0.1, h = 13 + Math.random() * 10; if (Math.abs(Math.atan2(Math.sin(a - plan.tower), Math.cos(a - plan.tower))) < 0.3) continue; const m = facing(a, plan.r + 19 + Math.random() * 12); still.add(box(7 + Math.random() * 4, h, 6), pick(['#cdb59f', '#c4a79a', '#b9b7b4', '#d5c39f', '#aebdc4']), at(m, 0, h / 2, 0)); for (let y = h - 2; y > 9; y -= 3) for (const x of [-2.2, 0, 2.2]) still.add(box(1.1, 1.3, 0.1), '#7d7f86', at(m, x, y, 3.03)); }
  const tm = facing(plan.tower + (plan.balcony > plan.tower ? -0.75 : 0.75), plan.r + 15); [[4.2, 0], [3.6, 5], [2.9, 9], [2.1, 13], [1.3, 16.5]].forEach(([r, y]) => still.add(tube(r * 0.8, r, 5, 8), '#f2dfc0', at(tm, 0, y + 2.5, 0))); still.add(ROUND.clone().scale(0.9, 0.9, 0.9), '#f0b429', at(tm, 0, 22, 0)); still.add(tube(0.07, 0.07, 3.5, 5), '#8a5a34', at(tm, 0, 24, 0)); still.add(box(1.8, 0.9, 0.05), '#ff7a1c', at(tm, 0.95, 25.2, 0));

  // ---- poles, tangled wires, flags and bulbs overhead ----
  const line = (p, q, sag, colour = '#23201e', thick = 0.02) => { const c = new THREE.QuadraticBezierCurve3(p, p.clone().lerp(q, 0.5).setY((p.y + q.y) / 2 - sag * 2), q); still.add(new THREE.TubeGeometry(c, 14, thick, 3), colour, I); return c; }, V = (a, d, y) => { const p = spot(plan, a, d); return new THREE.Vector3(p.x, y, p.z); };
  const poles = [-2.4, -1.35, -0.42, 0.42, 1.35, 2.4]; poles.forEach((a, i) => { const m = facing(a, plan.r - 0.9); heap.add(tube(0.1, 0.15, 8.4, 7), '#8d8a84', at(m, 0, 4.2, 0)); for (const y of [7.4, 8]) heap.add(box(1.8, 0.1, 0.1), '#6e6a64', at(m, 0, y, 0)); if (i % 2) heap.add(box(0.7, 0.9, 0.55), '#7d8a86', at(m, 0, 6.2, 0.35)); const b = poles[(i + 1) % 6] + (i === 5 ? 6.283 : 0); for (let k = 0; k < 3; k++) line(V(a, plan.r - 0.9 + k * 0.3, 7.5 + k * 0.25), V(b, plan.r - 0.9 + k * 0.3, 7.5 + k * 0.25), 0.3 + k * 0.25); for (let k = 0; k < 3; k++) line(V(a, plan.r - 0.9, 7.8), V(a + (Math.random() - 0.5) * 0.5, plan.r + FACE, 6 + Math.random() * 3), 0.3); });
  const flag = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.24, 0, 0, 0.24, 0, 0, 0, -0.52, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); flag.computeVertexNormals();
  for (const [a, b, y, lamps] of [[-0.62, 0.62, 8.6], [-1.5, 0.3, 9.4], [1.5, -0.3, 9.4], [-1.05, 1.05, 8.2, true], [2.2, -2.2, 9]]) { const p = V(a, plan.r, y), q = V(b, plan.r, y), c = line(p, q, 1.1), turn = Math.atan2(-(q.z - p.z), q.x - p.x); c.getPoints(lamps ? 34 : Math.round(p.distanceTo(q) / 0.62)).forEach((v, i) => still.add(lamps ? ROUND.clone().scale(0.11, 0.13, 0.11) : flag, lamps ? pick(['#ffd23e', '#ff7a5c', '#fff3c4', '#7fd0ff']) : ['#ff6b2c', '#ffffff', '#2fa05a', '#ffcf33', '#e0457b', '#3b82d8'][i % 6], at(I, v.x, v.y - (lamps ? 0.13 : 0.02), v.z, turn))); }

  // ---- street life along the shops ----
  const things = Object.keys(THINGS); for (let i = 0; i < 26; i++) THINGS[things[(i * 4 + Math.floor(Math.random() * 2)) % things.length]](heap, at(facing((i + 0.5) * 6.283 / 26, plan.r - 1.9), 0, 0, 0, (Math.random() - 0.5) * 0.9 + (i % 3 === 1 ? 1.3 : 0)));
  for (let i = 0; i < 64; i++) human(fans[i % 3], at(facing(i * 6.283 / 64 + Math.random() * 0.08, plan.r - 0.8 - Math.random() * 1.1), 0, 0, 0, (Math.random() - 0.5) * 0.7));
  for (const [a, s] of [[2.5, 1], [-0.95, 0.85], [1.0, 0.8]]) { const t = facing(a, plan.r - 1.6); heap.add(tube(0.24 * s, 0.42 * s, 5 * s, 9), '#6b4a30', at(t, 0, 2.5 * s, 0)); for (let k = 0; k < 9; k++) heap.add(new THREE.IcosahedronGeometry((1 + Math.random() * 0.7) * s, 1), pick(['#4c7f38', '#5b9142', '#41702f', '#6da24c']), at(t, (Math.random() - 0.5) * 3.4 * s, (5.2 + Math.random() * 2) * s, (Math.random() - 0.5) * 2.2 * s)); }

  group.add(heap.mesh(), still.mesh(false)); own.push(group.children.at(-1), group.children.at(-2));
  const crowd = fans.map((f) => { const o = f.mesh(false); own.push(o); group.add(o); return o; });
  // kites and a flock of pigeons
  const kites = CLOTH.slice(0, 5).map((c, i) => { const s = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, 0.8, 0, 0, 0, -1, 0, 0, 1, 0, 0, -1, 0, -0.8, 0, 0, 0, -1, 0, 0.18, -1.9, 0, -0.18, -1.9, 0], 3)); const o = put(s, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), false), p = V(-0.9 + i * 0.45, plan.r + 8, 17 + (i % 3) * 4); o.userData.p = p; return o; });
  const birds = new Heap(); for (let k = 0; k < 16; k++) { const m = at(I, 17 + Math.random() * 4, Math.random() * 2, Math.random() * 7 - 3.5); for (const s of [-1, 1]) birds.add(box(0.42, 0.03, 0.18), '#5d6570', at(m, s * 0.2, 0.08, 0, 0, s * 0.45)); birds.add(box(0.12, 0.12, 0.4), '#4a515b', m); } const flock = birds.mesh(false); flock.position.set(plan.x, 14.5, plan.z); own.push(flock); group.add(flock);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 6, 5), new THREE.MeshBasicMaterial({ color: '#d5efff' }), 60), way = Array.from({ length: 60 }, () => [(Math.random() - 0.5) * 11, 3 + Math.random() * 8, (Math.random() - 0.5) * 11]), one = new THREE.Matrix4(); drops.visible = false; drops.frustumCulled = false; own.push(drops); group.add(drops);
  return { group, tower: new THREE.Vector3(tp.x, mid - 2, tp.z), house: new THREE.Vector3(sp.x, 4.6, sp.z),
    live(t, cheer) { crowd.forEach((o, i) => { o.position.y = cheer ? Math.abs(Math.sin(t * 7 + i * 1.1)) * 0.28 : 0; }); flock.rotation.y = -t * 0.35; kites.forEach((o, i) => { const p = o.userData.p; o.position.set(p.x + Math.sin(t * 0.6 + i * 2) * 1.6, p.y + Math.sin(t * 0.9 + i) * 0.9, p.z); o.rotation.z = Math.sin(t * 1.3 + i) * 0.35; }); },
    splash(t, from) { drops.visible = t > 0 && t < 2.2; if (drops.visible) { way.forEach(([x, y, z], i) => drops.setMatrixAt(i, one.makeTranslation(from.x + x * t, Math.max(0.1, from.y + y * t - 6 * t * t), from.z + z * t))); drops.instanceMatrix.needsUpdate = true; } },
    sharma(t, cross) { sharma.pose(cross ? { ra: -165 + Math.sin(t * 17) * 22, re: 25, la: -150 + Math.cos(t * 15) * 22, le: 30, lean: 12 } : { ra: -28, re: 80, la: -28, le: 80, lean: 4 + Math.sin(t * 1.5) * 2 }); },
    dispose() { scene.remove(group); own.forEach((o) => { o.geometry.dispose(); o.material.dispose(); }); sharma.group.traverse((o) => o.geometry?.dispose()); drops.dispose(); } };
}
