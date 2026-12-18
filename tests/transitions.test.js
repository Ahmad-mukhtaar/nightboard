import test from 'node:test';
import assert from 'node:assert/strict';
import { PomodoroController } from '../js/PomodoroController.js';
import { ClockBoardController } from '../js/ClockBoardController.js';
import { DEFAULTS } from '../js/sessionState.js';

test('a late callback crosses prelaunch and focus, excluding paused time', () => {
  let ms = 0;
  const timer = new PomodoroController({
    board: { displayRows() {} }, settings: DEFAULTS, now: () => new Date(ms)
  });
  timer._interval = 1;
  timer._lastTick = 0;
  ms = (5 + 1500 + 15) * 1000;
  timer.pauseToggle();
  assert.equal(timer.state.mode, 'shortBreak');
  assert.equal(timer.state.remainingSeconds, 285);
  ms += 90000;
  timer.pauseToggle();
  ms += 1000;
  timer.syncTime();
  assert.equal(timer.state.remainingSeconds, 284);
});

test('out-of-order and stopped weather requests cannot repaint the board', async () => {
  let paints = 0;
  const pending = [];
  const clock = new ClockBoardController({
    settings: { city: 'Oslo' }, board: { displayRows() { paints++; } },
    weatherService: { fetchCityWeather: () => new Promise(resolve => pending.push(resolve)) }
  });
  const slow = clock.refreshWeather(true);
  const fast = clock.refreshWeather(true);
  pending[1]({ city: 'Oslo', temperature: '4C' });
  await fast;
  pending[0]({ city: 'Oslo', temperature: '8C' });
  await slow;
  assert.equal(clock._weather.temperature, '4C');
  const late = clock.refreshWeather(true);
  clock.stop();
  const before = paints;
  pending[2]({ city: 'Oslo' });
  await late;
  assert.equal(paints, before);
});

test('fractional paused time is excluded and a delayed completion uses its own date', () => {
  let ms = 0;
  let completed;
  const timer = new PomodoroController({
    board: { displayRows() {} }, settings: DEFAULTS, now: () => new Date(ms),
    onFocus: (_, date) => { completed = date.getTime(); }
  });
  timer._interval = 1;
  timer._lastTick = 0;
  ms = 5010;
  timer.pauseToggle();
  ms = 5990;
  timer.pauseToggle();
  ms = 6000;
  timer.syncTime();
  assert.equal(timer.state.remainingSeconds, 1500);
  ms = 1506100;
  timer.syncTime();
  assert.equal(completed, 1505980);
});
