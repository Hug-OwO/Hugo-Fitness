import { $, open, ask, plural } from './ui.js';
import { readSaved } from './storage.js';
import { createBackup, readBackup } from './backup.js';
import { dayOf } from './history.js';
import * as sound from './audio.js';
import * as fx from './fx.js';

const KEY = 'hugo-fitness.settings';
const DEFAULTS = { sound: 'on', volume: 100, animations: 'full', lastBackup: null };

const showDate = (time) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(time);

export function setupSettings(storage, store, history, onExit) {
  const settings = { ...DEFAULTS, ...readSaved(storage, KEY, (s) => !!s && typeof s === 'object') };

  function apply() {
    sound.setVolume(settings.sound === 'on' ? settings.volume / 100 : 0);
    fx.setReduced(settings.animations === 'reduced');
  }
  function change(name, value) {
    settings[name] = value;
    storage.setItem(KEY, JSON.stringify(settings));
    apply();
    render();
  }

  function render() {
    for (const group of document.querySelectorAll('[data-setting]')) {
      for (const b of group.children) b.setAttribute('aria-pressed', String(b.dataset.value === settings[group.dataset.setting]));
    }
    $('volume').value = settings.volume;
    $('volume-row').hidden = settings.sound !== 'on';
    $('motion-hint').textContent = fx.phoneReducesMotion() ? "Your phone's Reduce Motion setting is on, so animations stay reduced." : '';
    $('last-backup').textContent = settings.lastBackup ? `Last backup: ${showDate(settings.lastBackup)}` : 'No backup yet';
  }
  const say = (message) => { $('backup-message').textContent = message; };

  function demo() {
    sound.wake();
    sound.setDone(2);
    fx.burst(fx.centreOf($('settings-title')), { count: 50 });
  }
  for (const group of document.querySelectorAll('[data-setting]')) {
    group.addEventListener('click', (event) => {
      const value = event.target.closest('button')?.dataset.value;
      if (!value) return;
      change(group.dataset.setting, value);
      demo();
    });
  }
  $('volume').addEventListener('change', () => {
    change('volume', Number($('volume').value));
    demo();
  });

  // Backup
  function download(file) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  $('save-backup').addEventListener('click', async () => {
    const now = Date.now();
    const file = new File([createBackup(store.library(), history.entries(), now)], `hugo-fitness-${dayOf(now)}.json`, { type: 'application/json' });
    say('');
    try {
      // On iPhone this opens the share sheet, where "Save to Files" is.
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else download(file);
    } catch (error) {
      if (error.name === 'AbortError') return; // You closed the share sheet.
      download(file);
    }
    change('lastBackup', now);
    say('Check that the file is where you saved it.');
  });

  $('restore-backup').addEventListener('click', () => $('backup-file').click());
  $('backup-file').addEventListener('change', async () => {
    const [file] = $('backup-file').files;
    $('backup-file').value = ''; // So the same file can be chosen again.
    if (!file) return;
    say('');
    let backup;
    try {
      backup = readBackup(await file.text());
    } catch (error) {
      say(error.message);
      return;
    }
    const count = (sessions, workouts) => `${plural(sessions.length, 'session')} and ${plural(workouts.length, 'finished workout')}`;
    const contents = count(backup.library.sessions, backup.history);
    if (!await ask({
      title: 'Restore this backup?',
      text: `From ${showDate(backup.savedAt)}, with ${contents}. It replaces the ${count(store.sessions(), history.entries())} on this phone. This can't be undone.`,
      yes: 'Replace and restore',
      no: 'Keep what I have',
    })) return;
    store.replace(backup.library);
    history.replace(backup.history);
    say(`Restored ${contents}.`);
  });

  $('settings-back').addEventListener('click', onExit);
  apply();

  return {
    async open() {
      say('');
      render();
      open('settings');
      const [cache] = 'caches' in window ? (await caches.keys()).filter((key) => key.startsWith('hugo-fitness-')).slice(-1) : [];
      $('version').textContent = cache ? `Version ${cache.replace('hugo-fitness-', '').slice(0, 7)}` : '';
    },
  };
}
