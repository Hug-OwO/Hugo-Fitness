// Small helpers shared by the screens.

export const $ = (id) => document.getElementById(id);

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const duration = (s) => (s < 60 ? `${s} sec` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} sec` : `${s / 60} min`);
export const clock = (s) => (s < 60 ? String(s) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

function targetText({ type, value }) {
  if (type === 'time') return duration(value);
  return type === 'failure' ? 'To failure' : plural(value, 'rep');
}
export const planText = ({ sets, target, rest }) =>
  [plural(sets, 'set'), targetText(target), rest > 0 ? `${duration(rest)} rest` : 'No rest'].join(' · ');

export function open(id) {
  for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== id;
  scrollTo(0, 0);
}

export async function ask({ title, text, yes, no }) {
  $('confirm-title').textContent = title;
  $('confirm-text').textContent = text;
  $('confirm-yes').textContent = yes;
  $('confirm-no').textContent = no;
  const dialog = $('confirm');
  dialog.returnValue = 'no';
  dialog.showModal();
  await new Promise((resolve) => dialog.addEventListener('close', resolve, { once: true }));
  return dialog.returnValue === 'yes';
}

// A tappable row with an icon, a title and smaller lines below.
export function row({ icon, title }, lines, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'row';
  const add = (tag, text, name) => {
    const part = document.createElement(tag);
    part.textContent = text;
    if (name) part.className = name;
    button.append(part);
  };
  add('span', icon, 'icon');
  add('strong', title);
  for (const line of lines) if (line) add('small', line);
  button.addEventListener('click', onClick);
  return button;
}
