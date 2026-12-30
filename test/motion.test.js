import test from 'node:test'; import assert from 'node:assert/strict';
import { MotionFinder, W, H } from '../src/motion.js'; import { SwingTracker } from '../src/swing.js';
// A room with a body and an arm. The arm is smeared along the distance it moved, as a real camera does.
function picture(x, y, dx, dy, noise = 4, light = 0) {
  const g = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let v = 90 + 30 * Math.sin(i * 0.4) + light + (Math.random() - 0.5) * 2 * noise; if (Math.abs(i - 32) < 8 && j > 16) v = 60 + light;
    let hit = 0; for (let k = 0; k < 6; k++) { const cx = x - dx * k / 6, cy = y - dy * k / 6; if (Math.hypot(i - cx, j - cy) < 5) hit++; } g[j * W + i] = v + (190 - v) * hit / 6;
  } return g;
}
function run(dir, fps, ms, opt = {}) {
  const f = new MotionFinder(), out = [], s = new SwingTracker((w) => out.push(w)), dt = 1000 / fps, phase = Math.random() * dt; let px, py;
  for (let t = phase; t < 1500; t += dt) { const u = Math.max(0, Math.min(1, (t - 600) / ms)), e = u * u * (3 - 2 * u) - 0.5, x = 32 + dir[0] * e * 36, y = 24 + dir[1] * e * 28; const p = f.update(picture(x, y, x - (px ?? x), y - (py ?? y), opt.noise, opt.light?.(t) ?? 0)); px = x; py = y; if (p) s.update(p.x * 1.7, p.y * 1.7, t); else s.finish(); s.poll(t); }
  s.finish(); return out;
}
for (const fps of [30, 20]) test(`blurred arm swings are found and read the right way at ${fps} pictures a second`, () => {
  let found = 0, right = 0, off = 0, n = 0;
  for (const d of [[1, 0], [-1, 0], [0, -1], [0.7, -0.7], [-0.7, -0.7]]) for (let i = 0; i < 40; i++) { n++; const w = run(d, fps, 220); if (w.length) { found++; const b = w.reduce((a, c) => (c.speed > a.speed ? c : a)); if (b.side * d[0] + b.up * -d[1] > 0.8) right++; off += Math.abs(b.t - 710); } }
  console.log({ fps, found: found / n, right: right / n, offMs: Math.round(off / found) }); assert.ok(found / n > 0.95); assert.ok(right / n > 0.9); assert.ok(off / found < 60);
});
test('standing still, picture noise and brightness changes are not swings', () => { for (let i = 0; i < 30; i++) assert.equal(run([0, 0], 30, 220, { noise: 7, light: (t) => 25 * Math.sin(t / 200) }).length, 0); });
