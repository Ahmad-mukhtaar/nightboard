export function dayKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

export function summary(days, now = new Date()) {
  const today = days[dayKey(now)] || { minutes: 0, count: 0 };
  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);
  if (!today.count) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days[dayKey(cursor)]?.count) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { ...today, streak };
}

export function recordFocus(days, minutes, date) {
  const key = dayKey(date);
  const previous = days[key] || { minutes: 0, count: 0 };
  days[key] = { minutes: previous.minutes + minutes, count: previous.count + 1 };
}

export function loadActivity() {
  try {
    const read = key => JSON.parse(localStorage.getItem('nightboard.' + key));
    const legacy = read('activity') || {};
    const tasks = read('tasks') ?? legacy.tasks;
    const days = read('days') ?? legacy.days;
    return {
      tasks: Array.isArray(tasks) ? tasks.filter(t => typeof t?.name === 'string').slice(0, 8) : [],
      days: days && typeof days === 'object' && !Array.isArray(days) ? days : {},
      theme: read('theme') || legacy.theme || 'paper'
    };
  } catch {
    return { tasks: [], days: {}, theme: 'paper' };
  }
}
