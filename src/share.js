// Score picture and sharing. The picture is made before Share is pressed, because phones only open the share menu straight after a tap.
export const BALLS = 6;
export const NAME_MAX = 16;
export const cleanName = (v) => [...String(v ?? '').replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\u200d' || c === '\u200c' ? c : ' ')).replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
// A run out can still score: one run and then out is 1W, so the balls always add up to the total.
export const symbol = (b) => (b.out ? `${b.runs || ''}W` : b.runs ? String(b.runs) : '0');
export const total = (list) => list.reduce((n, b) => n + b.runs, 0);
export const outsIn = (list) => list.filter((b) => b.out).length;
export function verdict(list) { const r = total(list); return list.length === BALLS && list.every((b) => b.runs >= 6) ? 'Six sixes!' : r >= 24 ? 'What an over!' : r >= 14 ? 'Good hitting' : r >= 6 ? 'Solid over' : 'Getting your eye in'; }
// What to say about the best score, always with something to go for next.
export function goal(r, best, level) {
  const runs = (n) => `${n} more run${n === 1 ? '' : 's'}`;
  if (!best) return r ? `That's your score to beat on ${level}` : 'Swipe as the ball reaches the bat. Have another go!';
  if (r > best) return `New best on ${level}! Up from ${best}`;
  return r === best ? `Level with your best on ${level}. One more run beats it!` : best - r <= 8 ? `So close! ${runs(best - r + 1)} beats your best of ${best}` : `Your best on ${level} is ${best}. Go again!`;
}
// The one timing habit worth fixing, if there is one. errs: ms late (+) or early (-) for each ball played.
export function advice(errs, near) {
  const early = errs.filter((e) => e < -near).length, late = errs.filter((e) => e > near).length;
  return early >= 2 && early > late ? 'Tip: you were often early. Wait a moment longer.' : late >= 2 && late > early ? 'Tip: you were often late. Swipe a moment sooner.' : '';
}
// dare: the link carries the same balls. beat: what to say first after beating somebody.
export function message(list, level, url, name = '', { dare = false, beat = '' } = {}) { const o = outsIn(list); return `${beat ? `${beat}\n` : ''}${name || 'I'} scored ${total(list)} off ${BALLS} balls in Six Ball Cricket (${level})${o ? `, out ${o === 1 ? 'once' : `${o} times`}` : ''}.\nBall by ball: ${list.map(symbol).join(', ')}\n${dare ? 'You get the same bowlers and the same six balls. ' : ''}Can you beat it?${url ? ` ${url}` : ''}`; }
export const chipColour = (b) => (b.out ? '#d8432f' : b.runs >= 6 ? '#ffd23e' : b.runs === 4 ? '#7fd0ff' : '#ffffff');

export function picture(view, list, level, address, name = '') { // view: the game canvas, just drawn
  const c = document.createElement('canvas'), S = c.width = c.height = 1080, g = c.getContext('2d'), side = Math.min(view.width, view.height);
  g.drawImage(view, (view.width - side) / 2, (view.height - side) / 2, side, side, 0, 0, S, S);
  const l = g.createLinearGradient(0, 380, 0, S); l.addColorStop(0, 'rgba(10,26,46,0)'); l.addColorStop(0.42, 'rgba(10,26,46,.86)'); l.addColorStop(1, 'rgba(10,26,46,.97)'); g.fillStyle = l; g.fillRect(0, 380, S, 700);
  g.textAlign = 'center'; g.fillStyle = '#fff'; if (name) { g.font = '800 68px "Segoe UI",system-ui,sans-serif'; g.fillStyle = '#ffd23e'; g.fillText(name, S / 2, 612, S - 120); g.fillStyle = '#fff'; } g.font = '800 210px "Segoe UI",system-ui,sans-serif'; g.fillText(String(total(list)), S / 2, 790);
  g.font = '600 44px "Segoe UI",system-ui,sans-serif'; g.fillText(`runs off ${BALLS} balls, ${level}`, S / 2, 850);
  list.forEach((b, i) => { const x = S / 2 + (i - (list.length - 1) / 2) * 112; g.fillStyle = chipColour(b); g.beginPath(); g.arc(x, 925, 44, 0, 7); g.fill(); g.fillStyle = b.out ? '#fff' : '#10233c'; g.font = '800 46px "Segoe UI",system-ui,sans-serif'; g.fillText(symbol(b), x, 941, 76); g.fillStyle = '#c4d2e4'; g.font = '600 26px "Segoe UI",system-ui,sans-serif'; g.fillText(String(i + 1), x, 996); });
  g.fillStyle = '#fff'; g.font = '600 38px "Segoe UI",system-ui,sans-serif'; g.fillText(`Six Ball Cricket${address ? `  |  ${address}` : ''}`, S / 2, 1050, S - 80);
  return new Promise((ok) => c.toBlob((b) => ok(new File([b], 'six-ball-cricket.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.9));
}
// Returns 'shared', 'closed' or 'menu' (this browser has no share menu, so show our own buttons).
export async function send(file, text) {
  const tries = [{ files: [file], text }, { text }];
  for (const d of tries) if (navigator.share && (!d.files || navigator.canShare?.(d))) { try { await navigator.share(d); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'closed'; } }
  return 'menu';
}
