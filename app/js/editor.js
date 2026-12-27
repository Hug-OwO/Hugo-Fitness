// Edit sessions: every change is saved as you make it.
import { $, open, ask, row, plural, planText, duration } from './ui.js';

const ICONS = [...'💪🦵🧲🔥⚡🎯🚀🦅🚣🔨🧱🪶🏃🚴🏊🧘🥊🤸'];
const LIMITS = { sets: [1, 20], reps: [1, 999], time: [5, 3600], rest: [0, 900] };
const STEPS = { sets: 1, reps: 1, time: 5, rest: 15 };

export function setupEditor(store, onExit) {
  let session = null; // the session being edited
  let item = null; // its exercise being edited, or null when editing from the shared list
  let exerciseId = null;
  let adding = false; // choosing an exercise for a session, or managing the shared list
  let fresh = false; // just created, so leaving it blank throws it away
  let freshExercise = false;

  // List of sessions
  function openList() {
    session = null;
    $('edit-list').replaceChildren(...store.sessions().map((s) => {
      const shown = store.shownSession(s);
      return row(shown, [shown.description, plural(s.items.length, 'exercise')], () => openSession(s));
    }));
    open('edit-sessions-screen');
  }

  // One session
  function openSession(s, isFresh = false) {
    session = s;
    fresh = isFresh;
    fillFields('session', s);
    renderItems();
    open('edit-session-screen');
  }

  function renderItems(focus) {
    $('item-list').replaceChildren(...session.items.map((entry, i) => {
      const shown = store.shownExercise(entry.exerciseId);
      const line = document.createElement('div');
      line.className = 'item';
      const move = (label, by) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = by < 0 ? '↑' : '↓';
        button.setAttribute('aria-label', `Move ${shown.title} ${label}`);
        button.disabled = i + by < 0 || i + by >= session.items.length;
        button.addEventListener('click', () => {
          store.moveItem(session, i, i + by);
          renderItems([i + by, label]);
        });
        return button;
      };
      line.append(row(shown, [planText(entry)], () => openItem(entry)), move('up', -1), move('down', 1));
      return line;
    }));
    $('no-items').hidden = session.items.length > 0;
    if (focus) $('item-list').children[focus[0]].children[focus[1] === 'up' ? 1 : 2].focus();
  }

  function leaveSession() {
    const blank = !session.title.trim() && !session.description.trim() && !session.items.length;
    if (fresh && blank) store.deleteSession(session.id);
    openList();
  }

  // Shared exercise list
  function openExercises(forSession) {
    adding = forSession;
    $('exercises-title').textContent = adding ? 'Add exercise' : 'Exercises';
    $('exercise-list').replaceChildren(...store.exercises().map((e) => {
      const uses = store.usedIn(e.id).map((s) => store.shownSession(s).title).join(', ');
      return row(e, [e.description, adding ? '' : uses ? `Used in ${uses}` : 'Not used'], () => choose(e.id));
    }));
    open('exercises-screen');
  }

  function choose(id, isNew = false) {
    if (adding) openItem(store.addItem(session, id), isNew);
    else openExercise(id, null, isNew);
  }

  // One exercise, with its sets and rest when it belongs to a session
  const openItem = (entry, isNew) => openExercise(entry.exerciseId, entry, isNew);

  function openExercise(id, entry, isNew = false) {
    exerciseId = id;
    item = entry;
    freshExercise = isNew;
    fillFields('exercise', store.exercise(id));
    const others = store.usedIn(id).filter((s) => s !== session).map((s) => store.shownSession(s).title);
    $('shared-note').textContent = others.length ? `Changes here also show in ${others.join(', ')}.` : '';
    $('item-settings').hidden = !item;
    $('remove-item').hidden = !item;
    $('delete-exercise').hidden = !!item;
    if (item) renderSettings();
    open('edit-exercise-screen');
  }
  function leaveExercise() {
    const { title, description } = store.exercise(exerciseId);
    if (freshExercise && !title.trim() && !description.trim()) store.deleteExercise(exerciseId);
    returnFromExercise();
  }
  function returnFromExercise() {
    if (item) {
      renderItems();
      open('edit-session-screen');
    } else {
      openExercises(false);
    }
  }

  // Sets, target and rest
  const read = (name) => (name === 'sets' || name === 'rest' ? item[name] : item.target.value);
  function write(name, value) {
    const [min, max] = LIMITS[name];
    const safe = Math.min(max, Math.max(min, Math.round(value) || min));
    if (name === 'sets' || name === 'rest') item[name] = safe;
    else item.target.value = safe;
    store.save();
    renderSettings();
  }
  const settingOf = (element) => {
    const { name } = element.closest('.stepper').dataset;
    return name === 'target' ? item.target.type : name;
  };

  function renderSettings() {
    const { type, value } = item.target;
    $('sets').value = item.sets;
    $('rest').value = item.rest;
    $('target').value = value ?? '';
    $('target-label').textContent = type === 'time' ? 'Seconds per set' : 'Reps per set';
    $('target-row').hidden = type === 'failure';
    $('rest-hint').textContent = item.rest >= 60 ? duration(item.rest) : item.rest === 0 ? 'No rest' : '';
    for (const b of $('target-type').children) b.setAttribute('aria-pressed', String(b.dataset.type === type));
  }

  for (const stepper of document.querySelectorAll('.stepper')) {
    stepper.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const name = settingOf(button);
      write(name, read(name) + STEPS[name] * Number(button.dataset.by));
    });
    const input = stepper.querySelector('input');
    // Save while typing, in case the phone never reports that you left the field; tidy up afterwards.
    input.addEventListener('input', () => {
      const name = settingOf(input);
      const value = Number(input.value);
      const [min, max] = LIMITS[name];
      if (input.value === '' || !Number.isInteger(value) || value < min || value > max) return;
      if (name === 'sets' || name === 'rest') item[name] = value;
      else item.target.value = value;
      store.save();
    });
    input.addEventListener('change', () => {
      const name = settingOf(input);
      write(name, input.value === '' ? read(name) : Number(input.value));
    });
  }
  $('target-type').addEventListener('click', (event) => {
    const type = event.target.closest('button')?.dataset.type;
    if (!type || type === item.target.type) return;
    item.target = type === 'failure' ? { type } : { type, value: type === 'time' ? 30 : 10 };
    store.save();
    renderSettings();
  });

  // Icon, title and description, for both sessions and exercises
  const edited = { session: () => session, exercise: () => store.exercise(exerciseId) };
  const showHeading = (kind) => {
    $(`${kind}-heading`).textContent = edited[kind]().title.trim() || `New ${kind}`;
  };
  function fillFields(kind, thing) {
    showHeading(kind);
    for (const field of ['icon', 'title', 'description']) $(`${kind}-${field}`).value = thing[field];
  }
  for (const kind of ['session', 'exercise']) {
    for (const field of ['title', 'description']) {
      $(`${kind}-${field}`).addEventListener('input', (event) => {
        edited[kind]()[field] = event.target.value;
        showHeading(kind);
        store.save();
      });
    }
    const input = $(`${kind}-icon`);
    const setIcon = (text) => {
      // Keep only the newest symbol, so typing an emoji replaces the old one.
      const symbols = [...new Intl.Segmenter().segment(text.trim())];
      input.value = symbols.length ? symbols.at(-1).segment : '';
      edited[kind]().icon = input.value;
      store.save();
    };
    input.addEventListener('input', () => setIcon(input.value));
    $(`${kind}-icons`).append(...ICONS.map((icon) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = icon;
      button.setAttribute('aria-label', `Use ${icon} as icon`);
      button.addEventListener('click', () => setIcon(icon));
      return button;
    }));
  }

  // Buttons
  $('edit-back').addEventListener('click', onExit);
  $('create-session').addEventListener('click', () => {
    openSession(store.addSession(), true);
    $('session-title').focus();
  });
  $('all-exercises').addEventListener('click', () => openExercises(false));
  $('session-back').addEventListener('click', leaveSession);
  $('add-exercise').addEventListener('click', () => openExercises(true));
  $('duplicate-session').addEventListener('click', () => openSession(store.duplicateSession(session.id)));
  $('delete-session').addEventListener('click', async () => {
    const { title } = store.shownSession(session);
    if (!await ask({ title: `Delete ${title}?`, text: "This can't be undone. Its exercises stay in your exercise list.", yes: 'Delete session', no: 'Keep it' })) return;
    store.deleteSession(session.id);
    openList();
  });
  $('exercises-back').addEventListener('click', () => (adding ? openSession(session, fresh) : openList()));
  $('create-exercise').addEventListener('click', () => {
    choose(store.addExercise(), true);
    $('exercise-title').focus();
  });
  $('exercise-back').addEventListener('click', leaveExercise);
  $('remove-item').addEventListener('click', () => {
    store.removeItem(session, item);
    leaveExercise();
  });
  $('delete-exercise').addEventListener('click', async () => {
    const uses = store.usedIn(exerciseId).map((s) => store.shownSession(s).title);
    const text = uses.length ? `It will also be removed from ${uses.join(', ')}. This can't be undone.` : "This can't be undone.";
    if (!await ask({ title: `Delete ${store.shownExercise(exerciseId).title}?`, text, yes: 'Delete exercise', no: 'Keep it' })) return;
    store.deleteExercise(exerciseId);
    openExercises(false);
  });

  return { open: openList };
}
