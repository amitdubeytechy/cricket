// Finds a bat swing in a stream of hand (or mouse) positions. No browser code, so it is testable.
// Positions are in units of picture height, x to the right and y down as the player sees them. Times in ms.
const GAP = 280, LONGEST = 170, SILENCE = 120;
export class SwingTracker {
  constructor(onSwing) { this.onSwing = onSwing; this.on = 1.3; // slowest movement that counts as a swing
    this.reset(); }
  reset() { this.prev = null; this.cur = null; }
  update(x, y, t) {
    const p = this.prev; this.prev = { x, y, t };
    if (!p || t <= p.t) return;
    if (t - p.t > GAP) { this.finish(); return; }
    const dt = (t - p.t) / 1000, vx = (x - p.x) / dt, vy = (y - p.y) / dt, speed = Math.hypot(vx, vy);
    if (!this.cur) { if (speed < this.on) return; this.cur = { start: p.t, speed: 0, dx: 0, dy: 0, t: 0 }; }
    const c = this.cur;
    if (speed < c.speed * 0.55) { this.finish(); return; }
    c.dx += x - p.x; c.dy += y - p.y;
    if (speed > c.speed) { c.speed = speed; c.t = (t + p.t) / 2; }
    if (t - c.start > LONGEST) this.finish();
  }
  // A fast hand blurs and drops out of tracking: finish the swing with what was seen.
  poll(now) { if (this.cur && now - this.prev.t > SILENCE) this.finish(); }
  finish() {
    const c = this.cur; this.cur = null; if (!c) return;
    const l = Math.hypot(c.dx, c.dy); if (l < 0.035) return;
    this.onSwing({ t: c.t, speed: c.speed, side: c.dx / l, up: -c.dy / l });
  }
}
