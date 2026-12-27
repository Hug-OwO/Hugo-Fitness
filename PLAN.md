# Hugo-Fitness: project plan

A simple personal workout app for iPhone. Pick a session, get one exercise card at a time, and get a big audiovisual reward for doing the work.

## Decisions

| Topic | Decision |
|---|---|
| App type | Web app added to the iPhone Home Screen. Free, works offline, no reinstalling |
| Main button | One tap = one set done, which starts the rest timer |
| History | Only the date and which session was done |
| Counts for the streak | At least one exercise finished, even if the session ends early |
| Exercises | One shared list. Sets, target and rest are set per session |
| After an exercise | Celebration, rest, then the next card opens by itself |
| Audio | Mixes with music or podcasts already playing ("Mix" mode, chosen after the iPhone test) |
| Hosting | GitHub Pages from a public repository. Workout data stays on the phone |
| Style | Sleek and punchy: dark, neon, deep impacts, glowing progress rings |

## Screens

### Start menu
- New session
- Edit sessions
- Calendar
- Settings
- Current streak

### New session
1. Choose a session from the list.
2. See one exercise card at a time: icon, title, description, sets, target and rest.
3. Finish the last exercise to reach the big finish screen, then the start menu.

**Targets**

| Type | On the card | How a set ends |
|---|---|---|
| Reps | "10 reps" | Tap **Set done** |
| Time | "45 sec" | Tap **Start**; the set ends when the countdown does |
| Failure | "To failure" | Tap **Set done** |

Failure is its own choice in the editor instead of the number 99, so 99 can still be a real rep count.

**Buttons**
- **Set done / Start:** completes or starts a set, then starts the rest timer. Rest of 0 goes straight on.
- **Skip rest:** shown while resting.
- **Complete exercise:** goes to the next exercise. Pressing it before all sets are done skips the exercise.
- **End session:** asks for confirmation, then returns to the start menu.

**Rules**
- An exercise is finished when all its sets are done. A skipped exercise does not count.
- There is no rest after the final set of the final exercise.
- A session belongs to the day it started, even if it passes midnight.
- If the app closes mid-session, it offers to resume.

### Edit sessions
- List of sessions, plus a button to create one.
- A session has an icon, title, description and ordered list of exercises.
- Add from the shared exercise list or create a new exercise.
- Reorder, edit, duplicate and delete. Deleting asks first.
- Starts with the push, pull and legs sessions from [TRAINING.md](TRAINING.md).
- Deleting a session keeps its past days in the calendar.
- Icons are emoji.

### Calendar
- Month view, Monday first, with a mark on each day a session was done.
- Tap a day to see which sessions were done.
- Current streak and longest streak.
- Remove a session that was recorded by mistake.

### Settings
- Sound on/off and volume
- Animation level: full or reduced
- Save a backup file and restore from it. Restoring replaces what is on the phone, after checking the file and asking first.

## Streak rule

A week runs Monday to Sunday and counts if it has at least one session. The current week never breaks the streak while it is still in progress.

The rule lives in one place (`app/js/history.js`), so changing how often you need to train is a one-line change. It applies to past weeks too:

```js
export const STREAK_RULE = { sessionsPerWeek: 1 };
```

## Rewards

They build up, so the finish feels biggest.

| Moment | Reward |
|---|---|
| Set done | Deep hit, button pulse, ring fills with a glow |
| Last 3 seconds of rest | Rising ticks |
| Rest over | Sharp "go" sound and flash |
| Exercise finished | Bigger impact, particle burst, card flies out |
| Session finished | Full-screen finish with layered sound, particles and streak count |
| Streak extended | Extra animation on the streak number |

Sounds rise in pitch as the session progresses. Skipping gets a neutral sound and no celebration.

## Data

Stored only on the phone. No account and no server.

- **Exercise:** id, icon, title, description
- **Session:** id, icon, title, description, items
- **Session item:** exercise id, sets, target type, target value, rest seconds
- **History entry:** id, date, session id, session title and icon at the time

## Technology

- Plain HTML, CSS and JavaScript, with no framework or build step
- Web Audio for sound, generated in code
- CSS and canvas for animation
- The browser's local storage for data, since it is only a few kilobytes
- Service worker for offline use

## Risks

| Risk | Plan |
|---|---|
| App sounds pause your music | Test on the iPhone in step 1, before building the rest |
| The iPhone's silent switch may mute app sounds | Test in step 1; every sound also has a visual |
| Rest alerts can't be relied on while the phone is locked | Keep the screen awake during a session; timers use the clock, so they stay correct after returning |
| Deleting the Home Screen icon deletes the data | Backup export in Settings |
| No reliable vibration | Put the punch into sound and animation |

## Build order

1. **iPhone test:** a page with one button, a few sounds and one animation. Put it online, add it to the Home Screen, and test it with music playing, the silent switch on and no network.
2. **Workout flow:** exercise cards, sets, all three target types, rest timer, skip, end and resume, using a sample session.
3. **Edit sessions:** shared exercise list and session editor, saved on the phone.
4. **Calendar and streak:** history, month view and automated checks of the streak rule, including year changes.
5. **Full rewards:** complete sound and animation pass.
6. **Settings and finishing:** volume, reduced animation, backup, app icon and a real workout as the final test.

The app is usable for real workouts after step 3.

## Not in version 1

Widgets, Apple Health, Apple Watch, weight logging, progress charts, accounts and syncing between devices.

## Still open

- **Language:** the plan assumes English menus. Your own sessions and exercises can be in Norwegian.
