import { $, open, ask, plural } from './ui.js';
import { dayOf, weekOf, streaks } from './history.js';

const format = (date, options) => new Intl.DateTimeFormat('en-GB', options).format(date);
const LONG = { weekday: 'long', day: 'numeric', month: 'long' };

export function streakAdvice({ current, thisWeekDone, leftThisWeek }) {
  if (thisWeekDone) return 'This week is done.';
  const need = `${plural(leftThisWeek, 'session')} by Sunday`;
  return current ? `${need} keeps your streak alive.` : `${need} starts a streak.`;
}

export function setupCalendar(history, onExit) {
  let year;
  let month;
  let selected;

  function render() {
    const today = dayOf(Date.now());
    const streak = streaks(history.entries(), today);
    $('streak-current').textContent = streak.current;
    $('streak-unit').textContent = streak.current === 1 ? 'week in a row' : 'weeks in a row';
    $('streak-longest').textContent = streak.longest;
    $('streak-advice').textContent = streakAdvice(streak);

    // Noon avoids any day shifting around clock changes.
    const dateAt = (day) => new Date(year, month, day, 12);
    $('month-title').textContent = format(dateAt(1), { month: 'long', year: 'numeric' });
    const now = new Date();
    $('month-next').disabled = year === now.getFullYear() && month === now.getMonth();

    const blanks = (dateAt(1).getDay() + 6) % 7; // Monday first
    const days = new Date(year, month + 1, 0).getDate();
    const weeks = [];
    for (let first = 1 - blanks; first <= days; first += 7) {
      const week = document.createElement('div');
      week.className = 'week';
      week.classList.toggle('done', streak.isDone(weekOf(dayOf(dateAt(first)))));
      for (let d = first; d < first + 7; d += 1) {
        week.append(d < 1 || d > days ? document.createElement('span') : dayButton(dateAt(d), d, today));
      }
      weeks.push(week);
    }
    $('month').replaceChildren(...weeks);
    renderDay();
  }

  function dayButton(date, number, today) {
    const day = dayOf(date);
    const count = history.on(day).length;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = number;
    button.disabled = day > today;
    button.classList.toggle('trained', count > 0);
    button.classList.toggle('today', day === today);
    button.setAttribute('aria-label', `${format(date, LONG)}, ${count ? plural(count, 'session') : 'no session'}`);
    button.setAttribute('aria-pressed', String(day === selected));
    button.addEventListener('click', () => {
      selected = day;
      render();
    });
    return button;
  }

  function renderDay() {
    const [y, m, d] = selected.split('-').map(Number);
    $('day-title').textContent = format(new Date(y, m - 1, d, 12), LONG);
    const done = history.on(selected);
    $('day-empty').hidden = done.length > 0;
    $('day-list').replaceChildren(...done.map((entry) => {
      const line = document.createElement('div');
      line.className = 'entry';
      const icon = document.createElement('span');
      icon.textContent = entry.icon;
      const title = document.createElement('strong');
      title.textContent = entry.title;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'text-button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', `Remove ${entry.title}`);
      remove.addEventListener('click', async () => {
        if (!await ask({
          title: `Remove ${entry.title}?`,
          text: "It will no longer count towards your streak. This can't be undone.",
          yes: 'Remove from calendar',
          no: 'Keep it',
        })) return;
        history.remove(entry.id);
        render();
      });
      line.append(icon, title, remove);
      return line;
    }));
  }

  function turn(by) {
    const date = new Date(year, month + by, 1);
    year = date.getFullYear();
    month = date.getMonth();
    render();
  }
  $('month-previous').addEventListener('click', () => turn(-1));
  $('month-next').addEventListener('click', () => turn(1));
  $('calendar-back').addEventListener('click', onExit);

  return {
    open() {
      const now = new Date();
      year = now.getFullYear();
      month = now.getMonth();
      selected = dayOf(now);
      render();
      open('calendar');
    },
  };
}
