// The rules of an arena fight: node --experimental-strip-types scripts/test-arena.mjs
import assert from 'node:assert/strict';
import { earns, judge } from '../lib/leaderboard/fight.ts';

const run = (n, from = 1) => Array.from({ length: n }, (_, i) => from + i);
assert.deepEqual(judge([run(3), run(1)], 5, 100, 50), { solved: [3, 1] }, 'still running');
assert.deepEqual(judge([run(3), run(1)], 5, 100, 100), { solved: [3, 1], over: { at: 100, winner: 0 } }, 'more hearts left wins');
assert.deepEqual(judge([run(2), run(2)], 5, 100, 100).over?.winner, null, 'level is a draw');
assert.deepEqual(judge([[1, 99, 100], [1, 2, 3]], 5, 100, 200), { solved: [2, 3], over: { at: 100, winner: 1 } }, 'a solve at the end is too late');
assert.deepEqual(judge([run(5, 10), run(7)], 5, 100, 50), { solved: [0, 5], over: { at: 5, winner: 1 } }, 'the last heart ends it at once, and later solves do not count');
assert.deepEqual(judge([run(5, 200), []], 5, 100, 300), { solved: [0, 0], over: { at: 100, winner: null } }, 'after the end is too late');
assert.deepEqual([[2, 5], [3, 5], [5, 10], [12, 25], [13, 25]].map(([n, of]) => earns(n, of)), [false, true, true, false, true], 'a prize needs half the hearts');
console.log('Arena rules passed.');
