import test from 'node:test'; import assert from 'node:assert/strict';
import { message, total, symbol, verdict } from '../src/share.js';
const o = [{ runs: 4 }, { runs: 0 }, { runs: 6 }, { runs: 0, out: true }, { runs: 1 }, { runs: 2 }];
test('the shared message has the total, each ball and the link', () => { assert.equal(total(o), 13); assert.equal(o.map(symbol).join(''), '406W12'); const m = message(o, 'Slow', 'https://x.test/'); assert.match(m, /13 off 6 balls/); assert.match(m, /4, 0, 6, W, 1, 2/); assert.match(m, /out once/); assert.match(m, /https:\/\/x\.test\/$/); });
test('six sixes gets its own words', () => assert.equal(verdict(Array(6).fill({ runs: 6 })), 'Six sixes!'));
test('the name is tidied, kept short and used in the message; without one it says I', async () => {
  const { cleanName } = await import('../src/share.js'); assert.equal(cleanName('  Amit \n  D '), 'Amit D'); assert.equal(cleanName('   '), ''); assert.equal(cleanName(null), ''); assert.equal([...cleanName('अमित'.repeat(9))].length, 16); assert.equal(cleanName('a\u202eb'), 'a b');
  assert.match(message(o, 'Easy', '', 'Amit'), /^Amit scored 13/); assert.match(message(o, 'Easy', ''), /^I scored 13/);
});
test('the end card always gives something to go for', async () => {
  const { goal, advice } = await import('../src/share.js');
  assert.match(goal(12, 0, 'Easy'), /score to beat/); assert.match(goal(20, 14, 'Easy'), /New best.*14/); assert.match(goal(14, 14, 'Easy'), /One more run/); assert.match(goal(10, 14, 'Easy'), /5 more runs beats your best of 14/); assert.match(goal(2, 30, 'Easy'), /Go again/);
  assert.match(advice([-300, -200, 10], 100), /early/); assert.match(advice([300, 200, 10], 100), /late/); assert.equal(advice([300, -200, 10], 100), '');
});
test('the balls shown always add up to the total, in the order they were bowled, also after a run out with runs completed', async () => {
  const { symbol, total, message } = await import('../src/share.js'), list = [{ runs: 1, out: true }, { runs: 4 }, { runs: 0, out: true }, { runs: 0 }, { runs: 2, out: true }, { runs: 6 }];
  assert.deepEqual(list.map(symbol), ['1W', '4', 'W', '0', '2W', '6']); assert.equal(list.map(symbol).reduce((n, s) => n + (parseInt(s, 10) || 0), 0), total(list)); assert.ok(message(list, 'Easy', '').includes('1W, 4, W, 0, 2W, 6'));
});
