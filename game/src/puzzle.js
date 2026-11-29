// The puzzle state: one slowly turning ring of threads, each with a resting cradle.
export const THREAD_COUNT = 7;
export const SNAP_RANGE = 0.28;

const TAU = Math.PI * 2;
export const CRADLE_ANGLE = -Math.PI / 2;
const wrap = (angle) => ((angle % TAU) + TAU) % TAU;
const shortWay = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
const ease = (t) => t * t * (3 - 2 * t);

export function createPuzzle() {
  return {
    rotation: -0.44,
    keyTurn: 0,
    pointerDown: false,
    snapTarget: null,
    threads: Array.from({ length: THREAD_COUNT }, (_, index) => ({
      index,
      offset: (index * TAU) / THREAD_COUNT + Math.sin(index * 2.1) * 0.09,
      settled: false,
      glow: 0,
      settleAt: 0,
    })),
    settledCount: 0,
    phase: 'puzzle',
    breathStart: 0,
    breathCount: 0,
    breathPhase: 0,
    breathValue: 0,
    atRest: false,
    hint: '',
  };
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Keyboard turns are held; pointer turns are direct. Letting go invites a snap.
export function setKeyTurn(puzzle, direction) {
  if (puzzle.phase !== 'puzzle') { puzzle.keyTurn = 0; return; }
  puzzle.keyTurn = clamp(direction, -1, 1);
  if (puzzle.keyTurn !== 0) puzzle.snapTarget = null;
  else queueSnap(puzzle);
}

export function setPointerDown(puzzle, down) {
  if (puzzle.phase !== 'puzzle') return;
  puzzle.pointerDown = down;
  if (down) puzzle.snapTarget = null;
  else queueSnap(puzzle);
}

export function turnBy(puzzle, delta) {
  if (puzzle.phase !== 'puzzle') return;
  puzzle.rotation = wrap(puzzle.rotation + delta);
  puzzle.snapTarget = null;
}

export function releaseDrag(puzzle) {
  setKeyTurn(puzzle, 0);
  setPointerDown(puzzle, false);
}

function queueSnap(puzzle) {
  if (puzzle.pointerDown || puzzle.keyTurn !== 0 || puzzle.phase !== 'puzzle') return;
  const nearest = nearestThread(puzzle);
  if (nearest !== null && nearest.distance <= SNAP_RANGE) {
    puzzle.snapTarget = wrap(CRADLE_ANGLE - nearest.thread.offset);
  }
}

export function threadPositions(puzzle) {
  return puzzle.threads.map((thread) => {
    const angle = wrap(puzzle.rotation + thread.offset);
    const cradleDelta = shortWay(angle - CRADLE_ANGLE);
    return {
      thread,
      angle,
      distance: Math.abs(cradleDelta),
      signedDistance: cradleDelta,
    };
  });
}

export function nearestThread(puzzle) {
  let nearest = null;
  for (const position of threadPositions(puzzle)) {
    if (position.thread.settled) continue;
    if (nearest === null || position.distance < nearest.distance) nearest = position;
  }
  return nearest;
}

// A thread settles when its own cradle reaches the top and the ring is nearly still.
export function trySettle(puzzle, now) {
  if (puzzle.phase !== 'puzzle') return null;
  const nearest = nearestThread(puzzle);
  if (nearest === null || nearest.distance > 0.025) return null;
  nearest.thread.settled = true;
  nearest.thread.glow = 1;
  nearest.thread.settleAt = now;
  puzzle.settledCount += 1;
  puzzle.hint = ['One thread rests.', 'Another thread rests.', 'The loom is quieter.', 'Still softer now.', 'Nearly dark.', 'Only one thread left.'][
    Math.min(puzzle.settledCount - 1, 5)
  ];
  if (puzzle.settledCount === puzzle.threads.length) {
    puzzle.phase = 'breath';
    puzzle.breathStart = now;
    puzzle.hint = 'Breathe with the light.';
  }
  return nearest.thread;
}

export function updatePuzzle(puzzle, deltaSeconds, now) {
  if (puzzle.phase === 'puzzle') {
    if (puzzle.keyTurn !== 0) {
      puzzle.rotation = wrap(puzzle.rotation + puzzle.keyTurn * deltaSeconds * 1.05);
    } else if (puzzle.snapTarget !== null) {
      const remaining = shortWay(puzzle.snapTarget - puzzle.rotation);
      puzzle.rotation = wrap(puzzle.rotation + remaining * Math.min(1, deltaSeconds * 2.6));
      if (Math.abs(remaining) < 0.008) {
        puzzle.rotation = puzzle.snapTarget;
        puzzle.snapTarget = null;
      }
    }
  }

  for (const thread of puzzle.threads) {
    if (thread.glow > 0) thread.glow = Math.max(0, thread.glow - deltaSeconds * 0.55);
  }

  if (puzzle.phase === 'puzzle') {
    const settled = trySettle(puzzle, now);
    if (settled !== null) return settled;
  }

  if (puzzle.phase === 'breath') {
    const elapsed = Math.max(0, now - puzzle.breathStart);
    const cycle = 7.4;
    const progress = elapsed / cycle;
    const within = progress % 1;
    puzzle.breathCount = Math.min(5, Math.floor(progress) + 1);
    // Half a cycle in, half a cycle out, with soft pauses at both ends.
    puzzle.breathValue = 0.5 - 0.5 * Math.cos(TAU * ease(within));
    puzzle.breathPhase = within < 0.5 ? 'in' : 'out';
    if (elapsed > cycle * 4.92) {
      puzzle.phase = 'done';
      puzzle.atRest = true;
      puzzle.breathValue = 0;
      puzzle.hint = 'Rest now.';
    }
  }
  return null;
}

export function progressOf(puzzle) {
  if (puzzle.phase === 'puzzle') return puzzle.settledCount / puzzle.threads.length;
  return 1;
}
