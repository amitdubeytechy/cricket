// Camera batting: shrinks each picture and reports where the movement is.
import { MotionFinder, W, H } from './motion.js';
export const GAIN = 1.7; // the centre of movement travels less than the hand does
export class CameraBat {
  constructor(video, overlay, onMove, onStill) { Object.assign(this, { video, overlay, onMove, onStill, on: false, fps: 0, area: 0, delay: 40 }); this.small = document.createElement('canvas'); this.small.width = W; this.small.height = H; this.g = this.small.getContext('2d', { willReadFrequently: true }); }
  async start(onFail) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera only works on a secure (https) page. Swipe to bat instead.');
    try { this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480, frameRate: { ideal: 60 } }, audio: false }); } catch (e) {
      throw new Error(e.name === 'NotAllowedError' ? 'Camera access is blocked. Allow it in the browser, or swipe to bat.' : e.name === 'NotFoundError' ? 'No camera was found. Swipe to bat instead.' : 'The camera could not start. Another app may be using it.');
    }
    this.video.srcObject = this.stream; await this.video.play(); this.finder = new MotionFinder(); this.on = true; this.last = 0;
    this.stream.getVideoTracks()[0].onended = () => { this.stop(); onFail('The camera was disconnected. Swipe to bat instead.'); };
    if (this.video.requestVideoFrameCallback) { const loop = (now, m) => { if (!this.on) return; this.look(m.captureTime ?? now); this.video.requestVideoFrameCallback(loop); }; this.video.requestVideoFrameCallback(loop); this.pump = () => {}; }
  }
  stop() { this.on = false; this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.video.srcObject = null; }
  pump() { if (this.on && this.video.currentTime !== this.at) { this.at = this.video.currentTime; this.look(performance.now()); } }
  look(t) {
    const v = this.video, g = this.g; if (v.readyState < 2) return; const a = v.videoWidth / v.videoHeight, sw = a > W / H ? v.videoHeight * W / H : v.videoWidth, sh = sw * H / W; // same middle crop as the preview
    g.setTransform(-1, 0, 0, 1, W, 0); g.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, grey = new Float32Array(W * H); for (let i = 0; i < grey.length; i++) grey[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    this.delay += (Math.max(0, Math.min(250, performance.now() - t)) - this.delay) * 0.1; if (this.last) this.fps += (1000 / Math.max(1, t - this.last) - this.fps) * 0.1; this.last = t;
    const p = this.finder.update(grey), c = this.overlay, o = c.getContext('2d'); this.area = this.finder.area; o.clearRect(0, 0, c.width, c.height);
    if (!p) { this.onStill(); return; } o.strokeStyle = '#ffd23e'; o.lineWidth = 5; o.beginPath(); o.arc((p.x * H / W + 0.5) * c.width, (p.y + 0.5) * c.height, 16 + this.area * 90, 0, 7); o.stroke(); this.onMove(p.x * GAIN, p.y * GAIN, t);
  }
}
