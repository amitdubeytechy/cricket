// Finds where the movement is in a camera picture by comparing it with the one before.
// It never looks for fingers, so a blurred, fast arm is easy to see rather than hard. No browser code here.
export const W = 64, H = 48;
const LIMIT = 16, LEAST = 0.012;
export class MotionFinder {
  constructor() { this.prev = null; this.area = 0; }
  // grey: W*H brightness values, already mirrored. Returns the centre of movement in picture heights, or null when still.
  update(grey) {
    const p = this.prev; this.prev = Float32Array.from(grey); if (!p) return null;
    let mean = 0; for (let i = 0; i < grey.length; i++) mean += grey[i] - p[i]; mean /= grey.length; // the camera changing its own brightness is not movement
    let n = 0, sum = 0, sx = 0, sy = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, d = Math.abs(grey[i] - p[i] - mean) - LIMIT; if (d > 0) { n++; sum += d; sx += d * x; sy += d * y; } }
    this.area = n / grey.length; if (this.area < LEAST) return null;
    return { x: (sx / sum + 0.5 - W / 2) / H, y: (sy / sum + 0.5) / H - 0.5 };
  }
}
