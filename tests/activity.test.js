import test from 'node:test';
import assert from 'node:assert/strict';
import { summary, recordFocus } from '../js/activity.js';

test('daily minutes and streaks use calendar days and allow today to be unfinished', () => {
  const days = {};
  recordFocus(days, 25, new Date(2026, 11, 31));
  recordFocus(days, 30, new Date(2027, 0, 1));
  recordFocus(days, 15, new Date(2027, 0, 1));
  assert.deepEqual(summary(days, new Date(2027, 0, 1)), { count: 2, minutes: 45, streak: 2 });
  assert.deepEqual(summary(days, new Date(2027, 0, 2)), { count: 0, minutes: 0, streak: 2 });
  assert.equal(summary(days, new Date(2027, 0, 3)).streak, 0);
});
