import * as THREE from 'three';
import { ROPE } from './game.js';
const tex = (w, h, draw, repeat) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; };
const speckle = (g, w, h, n, light, dark) => { for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < 0.5 ? light : dark; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 3); } };
export { tex, speckle };
export function buildGround(scene) {
  const stadium = new THREE.Group(); scene.add(stadium); let into = stadium;
  const add = (g, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = shadow; into.add(o); return o; };
  const flat = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const grass = tex(1024, 1024, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#4f8a34' : '#5f9c3f'; g.fillRect(0, i * h / 8, w, h / 8); } speckle(g, w, h, 60000, 'rgba(160,200,90,.16)', 'rgba(20,50,10,.18)'); }, [6, 4]);
  add(new THREE.CircleGeometry(84, 72).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }), ROPE.x, 0, ROPE.z);
  into = scene; const pitch = tex(512, 2048, (g, w, h) => { g.fillStyle = '#c4a873'; g.fillRect(0, 0, w, h); speckle(g, w, h, 40000, 'rgba(235,215,165,.3)', 'rgba(110,80,40,.22)'); g.strokeStyle = 'rgba(90,65,35,.35)'; for (let i = 0; i < 60; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += (Math.random() - 0.5) * 50, y += (Math.random() - 0.5) * 60); g.stroke(); } });
  add(flat(3.05, 23.5), new THREE.MeshStandardMaterial({ map: pitch, roughness: 1 }), 0, 0.006, -10.06);
  const white = new THREE.MeshStandardMaterial({ color: '#f6f6f2', roughness: 0.9 }), wood = new THREE.MeshStandardMaterial({ color: '#e8c98c', roughness: 0.55 });
  const ends = [[0, -1], [-20.12, 1]].map(([z, d]) => { add(flat(3.66, 0.05), white, 0, 0.012, z + d * 1.22); add(flat(2.64, 0.05), white, 0, 0.012, z); for (const x of [-1.32, 1.32]) add(flat(0.05, 2.4), white, x, 0.012, z);
    return [-0.095, 0, 0.095].map((x) => { const s = add(new THREE.CylinderGeometry(0.019, 0.019, 0.72, 10).translate(0, 0.36, 0), wood, x, 0, z); s.castShadow = true; return s; }); });
  into = stadium; const rope = add(new THREE.TorusGeometry(ROPE.r, 0.11, 8, 140).rotateX(Math.PI / 2), white, ROPE.x, 0.1, ROPE.z); rope.castShadow = true;
  const boards = tex(4096, 64, (g, w, h) => { const c = ['#123a7a', '#a51d2d', '#0e5c46', '#e08a13'], words = ['CHAI POINT', 'GULLY XI', 'SWING HARD', 'KANPUR']; for (let i = 0; i < 16; i++) { g.fillStyle = c[i % 4]; g.fillRect(i * 256, 0, 256, h); g.fillStyle = '#fff'; g.font = 'bold 36px Arial'; g.textAlign = 'center'; g.fillText(words[i % 4], i * 256 + 128, 45); } }, [-1, 1]);
  add(new THREE.CylinderGeometry(73, 73, 1.1, 96, 1, true), new THREE.MeshBasicMaterial({ map: boards, side: THREE.BackSide }), ROPE.x, 0.55, ROPE.z, false);
  const crowd = tex(2048, 512, (g, w, h) => { g.fillStyle = '#343840'; g.fillRect(0, 0, w, h); const shirts = ['#e9e9e9', '#2458a8', '#d8432f', '#e8a21c', '#2c8a50', '#7b3f93', '#22252b', '#c9b48f', '#58a7d8'], skin = ['#8d5a3a', '#a9714b', '#6e452c', '#c08a61'];
    for (let r = 0; r < 26; r++) { const y = 6 + r * 19.4; g.fillStyle = '#4b515c'; g.fillRect(0, y + 15, w, 4); for (let x = 2; x < w; x += 9) { if (x % 256 < 14 || Math.random() < 0.09) continue; const j = Math.random() * 3; g.fillStyle = shirts[Math.random() * shirts.length | 0]; g.fillRect(x, y + 6 + j, 7, 10); g.fillStyle = skin[Math.random() * 4 | 0]; g.beginPath(); g.arc(x + 3.5, y + 3 + j, 2.7, 0, 7); g.fill(); } } }, [5, 1]);
  const crowdMat = new THREE.MeshStandardMaterial({ map: crowd, side: THREE.BackSide, roughness: 1 });
  add(new THREE.CylinderGeometry(94, 77, 10, 96, 1, true), crowdMat, ROPE.x, 6.4, ROPE.z, false); add(new THREE.CylinderGeometry(112, 97, 11, 96, 1, true), crowdMat, ROPE.x, 20, ROPE.z, false);
  add(new THREE.CylinderGeometry(97, 97, 3.4, 96, 1, true), new THREE.MeshStandardMaterial({ color: '#c9ced6', side: THREE.BackSide }), ROPE.x, 13, ROPE.z, false);
  add(new THREE.RingGeometry(98, 118, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b9c4cf', side: THREE.DoubleSide }), ROPE.x, 29, ROPE.z, false);
  add(new THREE.PlaneGeometry(13, 7), new THREE.MeshStandardMaterial({ color: '#f1f3f1', roughness: 1 }), 0, 3.5, ROPE.z - 71.5, false); // sight screen
  const steel = new THREE.MeshStandardMaterial({ color: '#9aa3ad' }), lamp = new THREE.MeshBasicMaterial({ color: '#fffbe8' });
  for (const a of [0.7, 2.44, 3.84, 5.58]) { const x = Math.sin(a) * 119, z = ROPE.z + Math.cos(a) * 119; add(new THREE.CylinderGeometry(0.7, 1.1, 50, 8), steel, x, 25, z, false); add(new THREE.BoxGeometry(13, 7, 0.8), lamp, x, 52, z, false).lookAt(0, 0, ROPE.z); }
  into = scene; const sky = tex(16, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#2f6fb8'); l.addColorStop(0.4, '#8fbde2'); l.addColorStop(0.52, '#dce9ef'); l.addColorStop(1, '#dce9ef'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  add(new THREE.SphereGeometry(400, 24, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false }), 0, 0, 0, false);
  return { stumps: ends[0], far: ends[1], stadium };
}
let made; const sticker = () => made ??= tex(256, 1075, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.save(); g.beginPath(); g.moveTo(0, 210); g.lineTo(w, 130); g.lineTo(w, h - 60); g.lineTo(0, h); g.closePath(); g.clip(); g.fillStyle = '#d8241f'; g.fillRect(0, 0, w, h); g.fillStyle = '#10233c'; g.beginPath(); g.moveTo(0, h - 190); g.lineTo(w, h - 270); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.strokeStyle = '#ffd23e'; g.lineWidth = 16; g.beginPath(); g.moveTo(0, h - 190); g.lineTo(w, h - 270); g.stroke(); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2 + 6, 500); g.rotate(-Math.PI / 2); g.fillStyle = '#fff'; g.font = 'italic 900 178px Arial, sans-serif'; g.fillText('GULLY', 0, 0, 590); g.restore();
  g.fillStyle = '#ffd23e'; g.beginPath(); g.moveTo(150, 838); g.lineTo(84, 935); g.lineTo(124, 935); g.lineTo(100, 1015); g.lineTo(176, 905); g.lineTo(134, 905); g.closePath(); g.fill();
  g.fillStyle = '#10233c'; g.font = '900 64px Arial, sans-serif'; g.fillText('6 BALL', w / 2, 60, 230);
});
export function buildBat() {
  const bat = new THREE.Group(), willow = new THREE.MeshStandardMaterial({ map: tex(128, 512, (g, w, h) => { g.fillStyle = '#e3c48d'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(130,90,40,.35)'; for (let x = 6; x < w; x += 13) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, h); g.stroke(); } }), roughness: 0.5 });
  const s = new THREE.Shape(); s.moveTo(-0.054, 0); s.lineTo(0.054, 0); s.lineTo(0.054, -0.52); s.quadraticCurveTo(0.05, -0.56, 0, -0.565); s.quadraticCurveTo(-0.05, -0.56, -0.054, -0.52); s.lineTo(-0.054, 0);
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.006, bevelThickness: 0.01, bevelSegments: 2 }), willow); blade.position.set(0, -0.12, -0.02);
  willow.map.wrapS = willow.map.wrapT = THREE.RepeatWrapping; willow.map.repeat.set(8, 1.7);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.32, 10), new THREE.MeshStandardMaterial({ color: '#1f4fa8', roughness: 0.9 })); grip.position.y = 0.02;
  for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.0205, 0.012, 12), new THREE.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.8 })); ring.position.y = 0.155 - i * 0.022; bat.add(ring); }
  // Stickers of a made-up maker, on the face and on the back. They are turned over for a left-hander so the name still reads.
  bat.userData.stickers = [1, -1].map((face) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.42), new THREE.MeshStandardMaterial({ map: sticker(), transparent: true, roughness: 0.45 })), turned = new THREE.Group(); turned.add(s); turned.position.set(0, -0.345, face > 0 ? 0.0212 : -0.0312); turned.rotation.y = face > 0 ? 0 : Math.PI; bat.add(turned); return s; });
  bat.add(blade, grip);
  bat.traverse((o) => { o.castShadow = true; }); return bat;
}
