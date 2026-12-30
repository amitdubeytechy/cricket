// Where everything stands in the gully, and what the ball does when it gets there. No drawing here, so it is testable.
// Angles are from the middle of the ground: 0 is straight past the bowler, positive is the batter's right (off side).
export const FLOOR = 3.3, HOUSES = 18, WALL = 2.5, SPAN = (Math.PI * 2) / HOUSES, FACE = 1, TOWER_OUT = 10;
export const TOWER = { half: 7, low: 8, high: 20 }, BALCONY = { low: 2.5, high: 9.9 };
export const GULLY_FIELD = [
  { name: 'slip', x: 2.2, z: 10 }, { name: 'point', x: 16, z: 5 }, { name: 'cover', x: 16, z: -12 }, { name: 'mid-off', x: 8, z: -27 }, { name: 'mid-on', x: -9, z: -27 },
  { name: 'midwicket', x: -17, z: -11 }, { name: 'square leg', x: -15, z: 7 }, { name: 'fine leg', x: -10, z: 12 }, { name: 'third man', x: 10, z: 12 }, { name: 'keeper', x: 0.4, z: 9 },
];
const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
export function gullyPlan(rnd = Math.random) {
  const houses = Array.from({ length: HOUSES }, (_, i) => ({ a: i * SPAN, h: FLOOR * (rnd() < 0.55 ? 3 : 4), look: Math.floor(rnd() * 8) }));
  const front = houses.filter((h) => off(h.a, 0) < 1.75), tower = front[Math.floor(rnd() * front.length)], far = front.filter((h) => off(h.a, tower.a) > 0.7), balcony = far[Math.floor(rnd() * far.length)];
  balcony.h = FLOOR * 3; tower.h = FLOOR * 2; return { x: 0, z: -13, r: 31, houses, tower: tower.a, balcony: balcony.a };
}
export const spot = (g, a, d) => ({ x: g.x + Math.sin(a) * d, z: g.z - Math.cos(a) * d });
// Plain words for where something is, as the batter sees it.
export function whereabouts(g, a, side = 1) { const p = spot(g, a, g.r), b = Math.atan2(p.x, -(p.z + 1.4)), s = Math.abs(b); return s < 0.3 ? 'straight ahead' : s < 1.15 ? (b * side > 0 ? 'over cover' : 'over midwicket') : b > 0 ? 'square on the right' : 'square on the left'; }

// Called each step once the ball is past the front wall. Returns null, or what it has hit.
// The whole rule: bounced first is 4. On the full is 6, except the water tower, 8, and any part of Sharma ji's house, out.
export function meets(g, p, seen) {
  const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, -dz), wide = (t) => off(a, t) * d;
  const n = ((Math.round(a / SPAN) % HOUSES) + HOUSES) % HOUSES, his = n === ((Math.round(g.balcony / SPAN) % HOUSES) + HOUSES) % HOUSES;
  if (!seen.wall && d > g.r) { seen.wall = true; if (p.bounced) return { runs: 4, hit: 'wall', back: true }; if (p.y < WALL) return his ? { runs: 0, hit: 'balcony', back: true } : { runs: 6, hit: 'full', back: true }; }
  if (seen.wall && !seen.face && d > g.r + FACE) {
    seen.face = true; const h = g.houses[n].h; if (his && p.y < h + 5) return { runs: 0, hit: 'balcony', back: p.y < h, land: p.y >= h };
    return p.y < h ? { runs: 6, hit: 'house', back: true } : { runs: 6, hit: 'roof', back: false, land: p.y < h + 5 && wide(g.tower) > TOWER.half };
  }
  if (seen.face && !seen.tower && d > g.r + TOWER_OUT - 5) { seen.tower = true; if (wide(g.tower) < TOWER.half && p.y > TOWER.low && p.y < TOWER.high) return { runs: 8, hit: 'tower', back: true }; }
  return null;
}
