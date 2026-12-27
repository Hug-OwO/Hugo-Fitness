# Hugo-Fitness

A simple personal workout app for iPhone. Pick a session, follow one exercise card at a time, and get a satisfying hit of sound and animation for every set.

**[Open the app](https://hug-owo.github.io/Hugo-Fitness/)**

## What it does

- **Workouts:** sets of reps, time or to failure, with rest timers that start by themselves. Resume if the app closes midway.
- **Sessions:** comes with push, pull and legs, about 45 minutes each. Edit them or make your own from a shared exercise list.
- **Calendar:** marks the days you trained and counts your weekly streak.
- **Settings:** volume, reduced animations, and backup to a file.

It works offline and plays its sounds alongside your music.

## Install on iPhone

1. Open the link above in Safari.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the new icon once while online, so it can save itself for offline use.

Updates arrive by themselves: open the app while online and wait a few seconds on the start menu.

## Your data

Sessions and workout history are stored only on your phone. There is no account, and nothing you enter is uploaded. Deleting the app from the Home Screen deletes its data, so save a backup from Settings now and then.

## Development

Plain HTML, CSS and JavaScript, with no framework, build step or dependencies.

Start a local preview on Windows from this folder:

```powershell
powershell -ExecutionPolicy Bypass -File tools/serve.ps1
```

Then open:

- the app at `http://localhost:8321/`
- the automatic checks at `http://localhost:8321/tests/`

Pushing changes in `app` to `main` publishes them with GitHub Pages. New files in `app` must also be added to the list in `app/sw.js`, or they won't work offline.

| Where | What |
|---|---|
| `app/js/workout.js` | Workout rules |
| `app/js/history.js` | Workout history and the streak rule |
| `app/js/store.js` | Saved sessions and exercises |
| `app/js/sessions.js` | Built-in sessions |
| `app/js/audio.js`, `app/js/fx.js` | Sounds and animations |
| `app/css/style.css` | Look and colours |

## More

- [TRAINING.md](TRAINING.md): the push, pull and legs plan, with substitutes and sources
- [PLAN.md](PLAN.md): the original project plan and decisions
