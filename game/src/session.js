// One session: turn the ring, settle seven threads, then five slow breaths.
import { createPuzzle, updatePuzzle, progressOf, releaseDrag, CRADLE_ANGLE, THREAD_COUNT } from './puzzle.js';
import { createDimmer } from './dimmer.js';
import { createNightAudio } from './audio.js';
import { createRenderer } from './render.js';
import { wireInput } from './input.js';
import { watchVisibility } from './visibility.js';

const canvas = document.getElementById('scene');
const spoken = document.getElementById('spoken');
const puzzle = createPuzzle();
const dimmer = createDimmer();
const audio = createNightAudio();
const renderer = createRenderer(canvas);
const url = new URL(window.location.href);
const preview = url.searchParams.get('shot');

// An optional still-frame preview lets the maker photograph a genuine render of the live app.
const wrap = (angle) => ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
const aim = (threadIndex, offset = 0) =>
  wrap(CRADLE_ANGLE - puzzle.threads[threadIndex].offset + offset);
if (preview === 'start' || preview === 'dimmed' || preview === 'mid') {
  const settled = preview === 'start' ? 0 : preview === 'mid' ? 3 : 5;
  puzzle.threads.slice(0, settled).forEach((thread) => { thread.settled = true; thread.glow = 0; });
  puzzle.settledCount = settled;
  puzzle.rotation = aim(settled, preview === 'start' ? -0.19 : 0.1);
  puzzle.hint = preview === 'start'
    ? 'Turn slowly. Nothing here is hurried.'
    : preview === 'mid' ? 'The loom is quieter.' : 'Still softer now.';
}
if (preview === 'breath' || preview === 'rest') {
  puzzle.threads.forEach((thread) => { thread.settled = true; thread.glow = 0; });
  puzzle.settledCount = THREAD_COUNT;
  puzzle.phase = 'breath';
  puzzle.breathStart = -7.4 * 1.2 - 1.5;
  puzzle.breathCount = 3;
  puzzle.breathPhase = 'in';
  puzzle.breathValue = 0.62;
  puzzle.hint = 'Breathe with the light.';
}
if (preview === 'rest') puzzle.phase = 'done';

const controls = wireInput(canvas, puzzle, (finished, action) => {
  audio.wake();
  if (action === 'mute') audio.setMuted(!audio.muted);
  if (finished) releaseDrag(puzzle);
});

let last = performance.now() / 1000;
let clock = 0;

function frame(timestamp) {
  const now = timestamp / 1000;
  const delta = Math.min(0.05, Math.max(0, now - last));
  last = now;
  if (preview === null) clock += delta;
  const appTime = preview === null ? now : 12 + clock;
  const settled = preview === null ? updatePuzzle(puzzle, delta, appTime) : null;
  if (settled !== null) {
    audio.chime(settled.index);
    spoken.textContent = puzzle.hint;
  }
  const progress = progressOf(puzzle);
  const light = dimmer.update(progress, puzzle.breathValue, delta, puzzle.phase);
  audio.update(progress, puzzle.phase, puzzle.breathValue);
  renderer.draw(puzzle, light, appTime);
  requestAnimationFrame(frame);
}

watchVisibility(
  () => { audio.setMuted(true); },
  () => { if (!audio.muted) audio.wake(); last = performance.now() / 1000; },
);

spoken.textContent = 'Night Loom. Turn the ring until each thread reaches the cradle.';
requestAnimationFrame(frame);
