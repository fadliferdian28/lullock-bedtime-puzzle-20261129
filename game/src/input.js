// Pointer drag and keyboard turns both feed the same gentle rotation control.
import { setKeyTurn, setPointerDown, turnBy, releaseDrag } from './puzzle.js';

export function wireInput(canvas, puzzle, onInteraction) {
  let dragging = false;
  let lastAngle = 0;
  let lastX = 0;
  const pressed = new Set();

  const center = () => {
    const bounds = canvas.getBoundingClientRect();
    return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height * 0.5, scale: Math.min(bounds.width, bounds.height) };
  };

  const angleAt = (event) => {
    const point = center();
    return Math.atan2(event.clientY - point.y, event.clientX - point.x);
  };

  const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  const applyKeys = () => {
    const left = pressed.has('ArrowLeft') || pressed.has('a') || pressed.has('A');
    const right = pressed.has('ArrowRight') || pressed.has('d') || pressed.has('D');
    setKeyTurn(puzzle, right && !left ? 1 : left && !right ? -1 : 0);
  };

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    lastAngle = angleAt(event);
    lastX = event.clientX;
    setPointerDown(puzzle, true);
    onInteraction();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = angleAt(event);
    const delta = wrapAngle(angle - lastAngle);
    // A drag around the middle turns the ring; a sideways drag also works at the edges.
    const point = center();
    const radial = Math.hypot(event.clientX - point.x, event.clientY - point.y);
    turnBy(puzzle, radial > point.scale * 0.07 ? delta * 1.1 : (event.clientX - lastX) / (point.scale * 0.9));
    lastAngle = angle;
    lastX = event.clientX;
    onInteraction();
  });

  const finish = () => {
    if (!dragging) return;
    dragging = false;
    setPointerDown(puzzle, false);
    onInteraction(true);
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    let handled = true;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A' || key === 'ArrowRight' || key === 'd' || key === 'D') {
      pressed.add(key);
      applyKeys();
    } else if (key === ' ' || key === 'Enter') releaseDrag(puzzle);
    else if (key === 'm' || key === 'M') handled = 'mute';
    else handled = false;
    if (handled) {
      event.preventDefault();
      onInteraction(false, handled);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (!pressed.delete(event.key)) return;
    applyKeys();
  });
  window.addEventListener('blur', () => {
    pressed.clear();
    applyKeys();
    if (dragging) { dragging = false; setPointerDown(puzzle, false); }
  });

  return { get dragging() { return dragging; } };
}
