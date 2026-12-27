// Built-in sessions. See TRAINING.md for the reasoning and substitutes.

const reps = (value) => ({ type: 'reps', value });
const time = (value) => ({ type: 'time', value });
const failure = { type: 'failure' };

const exercises = {
  'warm-up-march-arms': { icon: '🔥', title: 'March + Arm Circles', description: 'March on the spot and circle your arms, building pace until you feel warm.' },
  'warm-up-march-squat': { icon: '🔥', title: 'March + Easy Squats', description: 'Alternate marching on the spot with slow, comfortable bodyweight squats.' },

  'light-dumbbell-press': { icon: '🪶', title: 'Light Bench Press', description: 'Use about half your working weight. Practise a slow, smooth path.' },
  'dumbbell-bench-press': { icon: '🏋️', title: 'DB Bench Press', description: 'Lower to mid-chest, feet flat. Pick a weight that leaves 2 reps spare.' },
  'incline-dumbbell-press': { icon: '📐', title: 'Incline DB Press', description: 'Set the bench to a low incline. Press up over your chest, 2 reps spare.' },
  'seated-shoulder-press': { icon: '🚀', title: 'Seated DB Press', description: 'Raise the backrest, brace, and press overhead without arching. 2 reps spare.' },
  'lateral-raise': { icon: '🦅', title: 'DB Lateral Raise', description: 'Go light. Lift out to shoulder height with soft elbows, no swinging.' },
  'overhead-triceps-extension': { icon: '🎯', title: 'Overhead Cable Ext.', description: 'Face away from the cable. Keep elbows still and straighten them, 2 reps spare.' },
  'triceps-pushdown': { icon: '⚡', title: 'Triceps Pushdown', description: 'Choose a 10-15 rep weight, elbows by your sides. Stop when form slips.' },

  'light-lat-pulldown': { icon: '🪶', title: 'Light Pulldown', description: 'Use about half your working weight. Feel your shoulder blades move down.' },
  'lat-pulldown': { icon: '🔽', title: 'Lat Pulldown', description: 'Pull elbows down and bring the bar to your upper chest. Leave 2 reps spare.' },
  'seated-cable-row': { icon: '🚣', title: 'Seated Cable Row', description: 'Sit tall and draw the handle to your stomach. No rocking, 2 reps spare.' },
  'cable-face-pull': { icon: '🎯', title: 'Cable Face Pull', description: 'Go light. Pull the rope towards your eyes, elbows high and wide.' },
  'one-arm-dumbbell-row': { icon: '🪚', title: 'One-Arm DB Row', description: '10 reps per side. Hand on bench, back flat, pull to your hip. 2 reps spare.' },
  'seated-dumbbell-curl': { icon: '💪', title: 'Seated DB Curl', description: 'Raise the backrest. Curl both arms, elbows still, and lower slowly. 2 reps spare.' },
  'hammer-curl': { icon: '🔨', title: 'DB Hammer Curl', description: 'Same seat, palms facing in. Curl without swinging and leave 2 reps spare.' },

  'light-leg-press': { icon: '🪶', title: 'Light Leg Press', description: 'Use about half your working weight. Set the seat and safety stops now.' },
  'leg-press': { icon: '🦵', title: 'Leg Press', description: "Heels flat, hips down. Don't lock your knees. Leave 2 reps spare." },
  'leg-press-calf-raise': { icon: '🩰', title: 'Leg Press Calf Raise', description: 'Safety stops on, balls of feet on the plate. Move only your ankles, 2 reps spare.' },
  'seated-leg-curl': { icon: '🪝', title: 'Seated Leg Curl', description: 'Line your knees up with the pivot. Curl, then return slowly. 2 reps spare.' },
  'dumbbell-romanian-deadlift': { icon: '🏋️', title: 'DB Romanian Deadlift', description: 'Start light. Push hips back, back flat, weights near your legs. 3 reps spare.' },
  'dumbbell-split-squat': { icon: '🔻', title: 'DB Split Squat', description: '10 reps per side, feet staggered. Drop straight down. Leave 2 reps spare.' },
  plank: { icon: '🧱', title: 'Plank', description: 'Forearms down, ribs tucked, glutes tight. Drop to your knees if your back sags.' },
};

const item = (exerciseId, sets, target, rest) => ({ exerciseId, sets, target, rest });

const sessions = [
  {
    id: 'push',
    icon: '💪',
    title: 'Push',
    description: 'Chest, shoulders and triceps: dumbbells, then cables',
    items: [
      item('warm-up-march-arms', 1, time(120), 0),
      item('light-dumbbell-press', 1, reps(10), 60),
      item('dumbbell-bench-press', 3, reps(10), 120),
      item('incline-dumbbell-press', 3, reps(10), 120),
      item('seated-shoulder-press', 2, reps(10), 120),
      item('lateral-raise', 3, reps(15), 60),
      item('overhead-triceps-extension', 3, reps(12), 75),
      item('triceps-pushdown', 2, failure, 60),
    ],
  },
  {
    id: 'pull',
    icon: '🧲',
    title: 'Pull',
    description: 'Back, rear delts and biceps: cables, then dumbbells',
    items: [
      item('warm-up-march-arms', 1, time(120), 0),
      item('light-lat-pulldown', 1, reps(10), 60),
      item('lat-pulldown', 3, reps(10), 120),
      item('seated-cable-row', 3, reps(10), 120),
      item('cable-face-pull', 3, reps(15), 75),
      item('one-arm-dumbbell-row', 2, reps(10), 90),
      item('seated-dumbbell-curl', 3, reps(10), 75),
      item('hammer-curl', 2, reps(12), 60),
    ],
  },
  {
    id: 'legs',
    icon: '🦵',
    title: 'Legs',
    description: 'Legs, glutes and core: machines, then dumbbells',
    items: [
      item('warm-up-march-squat', 1, time(120), 0),
      item('light-leg-press', 1, reps(10), 60),
      item('leg-press', 3, reps(10), 120),
      item('leg-press-calf-raise', 3, reps(12), 60),
      item('seated-leg-curl', 3, reps(12), 90),
      item('dumbbell-romanian-deadlift', 3, reps(10), 120),
      item('dumbbell-split-squat', 2, reps(10), 90),
      item('plank', 3, time(30), 45),
    ],
  },
  {
    id: 'quick-test',
    icon: '🧪',
    title: 'Quick test',
    description: 'Not a workout: tries the app in under a minute',
    items: [
      item('leg-press', 2, reps(5), 5),
      item('plank', 1, time(5), 5),
      item('triceps-pushdown', 2, failure, 0),
    ],
  },
];

// Copies the exercise details in, so a running workout never changes underneath you.
export const loadSessions = () => sessions.map((session) => ({
  ...session,
  items: session.items.map((entry) => ({ ...exercises[entry.exerciseId], ...entry })),
}));
