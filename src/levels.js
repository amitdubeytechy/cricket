// least: power of the gentlest shot. lucky: how often a shot that is not perfect falls safely.
// clean: how often a well-timed shot comes off the middle of the bat.
// risk: how often a tight run ends in a run out.
// legs: seconds for one run when the player decides.
// slow: ball speed against real pace. strict: how harshly timing is judged (lower forgives more).
// power: extra on clean hits. run: fielders' speed. rest: fielders left out. safe: perfectly timed shots are never caught.
import { FIELD } from './game.js';
import { GULLY_FIELD } from './gullyplan.js';
const level = (name, about, slow, strict, power, run, rest, safe, least, lucky, clean, risk, legs) => ({ name, about, slow, strict, power, run, safe, least, lucky, clean, risk, legs, field: FIELD.map((f) => ({ ...f, off: rest.includes(f.name) })), gully: GULLY_FIELD.map((f) => ({ ...f, off: rest.includes(f.name) || f.name === 'slip' })) });
export const LEVELS = {
  easy: level('Easy', 'Very slow, big gaps', 0.26, 0.25, 1.1, 3.8, ['point', 'mid-on', 'square leg', 'third man'], true, 0.42, 0.85, 0.5, 0.06, 1.9),
  medium: level('Medium', 'Slow, some gaps', 0.31, 0.31, 1.08, 4.4, ['mid-on', 'square leg', 'third man'], true, 0.36, 0.75, 0.4, 0.1, 2),
  hard: level('Hard', 'Quicker, a few gaps', 0.42, 0.41, 1.06, 5, ['mid-on', 'third man'], true, 0.3, 0.6, 0.33, 0.15, 2.1),
  legend: level('Legend', 'Fast, few gaps', 0.62, 0.58, 1.04, 5.6, ['third man'], true, 0.24, 0.4, 0.27, 0.2, 2.2),
};
// Whether this shot can be caught at all.
export const lands = (l, v, rnd = Math.random) => (l.safe && v.q === 'perfect') || (v.q !== 'perfect' && rnd() < l.lucky);
