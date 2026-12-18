import { Board, cells, paint, columns } from './Board.js';
import { SoundEngine } from './SoundEngine.js';
import { bindShortcuts } from './KeyboardController.js';
import { loadStoredSettings, saveStoredSettings } from './storage.js';
import { PomodoroController } from './PomodoroController.js';
import { ClockBoardController } from './ClockBoardController.js';
import { WeatherService } from './weatherService.js';
import { formatCountdown } from './sessionState.js';
import { loadActivity, recordFocus, summary } from './activity.js';

const el = id => document.getElementById(id);
const settings = loadStoredSettings();
let activity = loadActivity();
const sound = new SoundEngine();
const board = new Board(el('board'), sound);
const timers = ['focus', 'shortBreak', 'longBreak'];
let active = null;
const isClock = () => settings.mode === 'clock';
const gate = i => 'A' + String(i + 1).padStart(2, '0');
const selected = () => activity.tasks.findIndex(t => !t.done && t.name === settings.goal);

function save() {
  saveStoredSettings(settings);
}

// Preference edits must never write an old copy of another tab's progress.
function persist(field) {
  try {
    localStorage.setItem('nightboard.' + field, JSON.stringify(activity[field]));
  } catch {
    el('notice').textContent = 'Storage unavailable · changes may be lost';
  }
}

function completeFocus(minutes, date) {
  const update = () => {
    const days = el('notice').textContent ? activity.days : loadActivity().days;
    recordFocus(days, minutes, date);
    activity.days = days;
    persist('days');
    updateStats();
  };
  if (navigator.locks) navigator.locks.request('nightboard.focus', update);
  else update();
}

window.addEventListener('storage', event => {
  if (event.key === 'nightboard.days') {
    activity.days = loadActivity().days;
    updateStats();
  }
  if (event.key === 'nightboard.tasks') {
    activity.tasks = loadActivity().tasks;
    if (!active) renderSetup();
  }
});

function updateStats() {
  const { minutes, count, streak } = summary(activity.days);
  el('stats').textContent = 'Today · ' + minutes + ' min · ' + count +
    (count === 1 ? ' session' : ' sessions') + ' · ' + streak + ' day streak';
}

function renderTasks() {
  const index = selected();
  el('queue').replaceChildren();
  activity.tasks.forEach((task, i) => {
    const row = document.createElement('li');
    const done = document.createElement('input');
    done.type = 'checkbox';
    done.checked = task.done;
    done.setAttribute('aria-label', 'Complete ' + task.name);
    done.onchange = () => {
      task.done = done.checked;
      if (i === index || index < 0) settings.goal = activity.tasks.find(t => !t.done)?.name || '';
      persist('tasks');
      renderSetup();
      el('queue').children[i].querySelector('input').focus();
    };
    const choose = document.createElement('button');
    choose.type = 'button';
    choose.disabled = task.done;
    choose.setAttribute('aria-pressed', i === index);
    const status = task.done ? 'Done' : i === index ? 'Ready' : 'Queued';
    choose.title = task.name;
    choose.setAttribute('aria-label', [gate(i), task.name, status].join(', '));
    const letters = Array.from(task.name.toUpperCase());
    for (let start = 0; start < letters.length; start += 14) {
      const rail = document.createElement('span');
      rail.className = 'task-rail';
      choose.append(rail);
      paint(rail, departure(start ? '' : gate(i), letters.slice(start, start + 14).join(''), start ? '' : status));
    }
    choose.onclick = () => {
      settings.goal = task.name;
      renderSetup();
      el('start').focus();
    };
    const remove = document.createElement('button');
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Remove ' + task.name);
    remove.onclick = () => {
      activity.tasks.splice(i, 1);
      if (i === index) settings.goal = activity.tasks.find(t => !t.done)?.name || '';
      persist('tasks');
      renderSetup();
      const next = el('queue').children[Math.min(i, activity.tasks.length - 1)];
      (next?.lastElementChild || el('task')).focus();
    };
    row.append(done, choose, remove);
    el('queue').append(row);
  });
  const full = activity.tasks.length >= 8;
  el('task').placeholder = full ? 'Remove a task to add another' : 'Add a task to the board';
  for (const field of el('add').elements) field.disabled = full;
  updateStats();
}

el('add').onsubmit = event => {
  event.preventDefault();
  const name = el('task').value.trim();
  if (!name || activity.tasks.length >= 8) return;
  const existing = activity.tasks.find(t => t.name === name);
  if (existing) existing.done = false;
  else activity.tasks.push({ name, done: false });
  if (selected() < 0) settings.goal = name;
  persist('tasks');
  el('task').value = '';
  renderSetup();
};

function departure(gateCode, name, status) {
  return [...cells(gateCode, 4), ...cells(name, 14), ' ', ...cells(status, 7)];
}

function showRows(name, status, left, right) {
  const code = isClock() ? 'C01' : gate(Math.max(0, selected()));
  const short = { Starting: 'Standby', 'Device time': 'Local', 'City time': 'City', 'SHORT BREAK': 'Short', 'LONG BREAK': 'Long' };
  if (isClock() && name === 'Local time') name = 'Clock';
  const title = Array.from(name.toUpperCase());
  board.line('manifest', departure(code, name, short[status] || status), [code, name, status].join(', '));
  const tail = title.slice(14).join('');
  board.line('upper', cells(tail ? '    ' + tail : '', columns), tail);
  const end = title.slice(36).join('');
  board.line('lower', cells(end ? '    ' + end : '', columns), end);
  const line = left.length + right.length < columns
    ? [...cells(left, columns - right.length), ...cells(right, right.length)]
    : cells(right || left, columns, 'center');
  board.line('ticker', line, [left, right].join(' '));
}

function preview() {
  if (active) return;
  const now = new Date();
  const time = now.toTimeString().slice(0, 8);
  if (isClock()) {
    board.show(time);
    showRows('Local time', 'Device time', now.toDateString().slice(0, 10), settings.city);
  } else {
    board.show(formatCountdown(settings.focusMinutes * 60));
    showRows(settings.goal || 'Focus', 'Ready', 'Round 1/4', time.slice(0, 5));
  }
}

el('options').onclick = () => el('drawer').showModal();
el('close').onclick = () => {
  const invalid = el('drawer').querySelector(':invalid');
  if (invalid) invalid.reportValidity();
  else el('drawer').close();
};
el('drawer').oncancel = event => {
  if (el('drawer').querySelector(':invalid')) event.preventDefault();
};
el('task-toggle').onclick = () => {
  el('tasks').hidden = !el('tasks').hidden;
  el('task-toggle').setAttribute('aria-expanded', !el('tasks').hidden);
  if (!el('tasks').hidden) el('task').focus();
};

function renderSetup() {
  if (selected() < 0) settings.goal = activity.tasks.find(t => !t.done)?.name || '';
  const clock = isClock();
  el('clock').setAttribute('aria-pressed', clock);
  el('pomodoro').setAttribute('aria-pressed', !clock);
  el('location').hidden = el('privacy').hidden = !clock;
  el('city').disabled = !clock;
  el('task-toggle').hidden = el('timers').hidden = clock;
  el('tasks').hidden = clock || el('task-toggle').getAttribute('aria-expanded') !== 'true';
  el('task-toggle').textContent = 'Tasks' + (activity.tasks.length ? ' (' + activity.tasks.length + ')' : '');
  el('start').textContent = clock ? 'Open clock' : 'Start focus';
  el('destination').textContent = clock ? 'Station' : 'Destination';
  el('pause').hidden = clock;
  el('reset').textContent = clock ? 'Refresh' : 'Reset';
  for (const id of timers) {
    const select = el(id);
    const input = select.nextElementSibling;
    select.disabled = clock;
    input.hidden = select.value !== 'custom';
    input.disabled = clock || input.hidden;
  }
  renderTasks();
  preview();
  save();
}

for (const id of timers) {
  const select = el(id);
  const input = select.nextElementSibling;
  const key = id + 'Minutes';
  select.value = settings[key];
  if (!select.value) select.value = 'custom';
  input.value = settings[key];
  select.onchange = () => {
    if (select.value !== 'custom') input.value = select.value;
    if (input.validity.valid && input.value) settings[key] = Number(input.value);
    renderSetup();
    if (!input.hidden) input.select();
  };
  input.oninput = () => {
    if (!input.validity.valid) return;
    settings[key] = input.valueAsNumber;
    preview();
    save();
  };
}

for (const mode of ['pomodoro', 'clock']) {
  el(mode).onclick = () => {
    settings.mode = mode;
    renderSetup();
  };
}
el('city').value = settings.city;
el('city').oninput = () => {
  settings.city = el('city').value.trim();
  preview();
  save();
};
el('theme').value = activity.theme === 'ice' || activity.theme === 'amber' ? activity.theme : 'paper';
el('theme').onchange = () => {
  document.body.dataset.theme = activity.theme = el('theme').value || 'paper';
  persist('theme');
};
document.body.dataset.theme = el('theme').value;

function setSound(enabled) {
  settings.soundEnabled = enabled;
  sound.setMuted(!enabled);
  el('sound').title = enabled ? 'Mute (M)' : 'Enable sound (M)';
  el('sound').setAttribute('aria-pressed', enabled);
}
setSound(settings.soundEnabled);
el('sound').onclick = () => {
  setSound(!settings.soundEnabled);
  save();
};

function back() {
  active?.stop();
  active = null;
  document.body.classList.remove('board-active');
  el('controls').hidden = true;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.title = 'Nightboard';
  renderSetup();
  el('start').focus();
}

function displayRows(data) {
  board.show(data.value, true);
  document.title = data.value + ' · Nightboard';
  if (isClock()) {
    showRows(data.city, data.status, data.date, data.weather);
  } else {
    showRows(settings.goal || 'Focus', data.status, data.completed + '/4 done',
      data.prestart ? 'Get ready' : new Date().toTimeString().slice(0, 5));
    el('pause').disabled = data.prestart;
    el('pause').textContent = data.paused ? 'Resume' : 'Pause';
  }
}

el('settings').onsubmit = event => {
  event.preventDefault();
  if (el('drawer').open) {
    el('drawer').close();
    return;
  }
  if (active) return;
  sound.init().then(() => sound.resume()).catch(() => setSound(false));
  el('controls').hidden = false;
  document.body.classList.add('board-active');
  const options = { board: { displayRows }, settings };
  active = isClock()
    ? new ClockBoardController({ ...options, weatherService: new WeatherService() })
    : new PomodoroController({
      ...options, onCycleComplete: back,
      onFocus: completeFocus
    });
  active.startPrelaunch();
  document.activeElement?.blur();
  if (document.fullscreenEnabled && !document.fullscreenElement) el('full').click();
};
el('back').onclick = () => {
  active?.syncTime?.();
  if (active) back();
};
el('pause').onclick = () => active?.pauseToggle();
el('reset').onclick = () => {
  active?.syncTime?.();
  active?.reset();
};
el('full').hidden = !document.fullscreenEnabled;
el('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    el('full').textContent = 'Retry fullscreen';
  }
};
document.onfullscreenchange = () => {
  el('full').textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
};
bindShortcuts({ b: el('back'), f: el('full'), m: el('sound'), r: el('reset'), ' ': el('pause') });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) active?.syncTime?.();
});
if (settings.goal && !activity.tasks.length) {
  activity.tasks.push({ name: settings.goal, done: false });
  persist('tasks');
}
renderSetup();
setInterval(() => {
  if (!active) {
    preview();
    updateStats();
  }
}, 1000);
