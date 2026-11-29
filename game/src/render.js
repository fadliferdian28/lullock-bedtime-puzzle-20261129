// The scene: a night loom of threads on a turning ring, with a cradle at the top.
import { PALETTE, mixColor } from './tuning.js';
import { threadPositions, progressOf } from './puzzle.js';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let ratio = 1;

  function resize() {
    ratio = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.max(1, Math.floor(width * ratio));
    canvas.height = Math.max(1, Math.floor(height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function fillBackground(light, phase, breath) {
    const sky = ctx.createRadialGradient(width * 0.5, height * 0.46, 20, width * 0.5, height * 0.46, Math.max(width, height) * 0.76);
    sky.addColorStop(0, mixColor(PALETTE.deep, PALETTE.haze, 0.28 * light + breath * 0.08));
    sky.addColorStop(0.56, mixColor(PALETTE.deep, PALETTE.dusk, 0.44 * light));
    sky.addColorStop(1, PALETTE.deep);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // A low horizon and a scatter of quiet pinpricks, never flashing.
    ctx.save();
    ctx.globalAlpha = 0.24 * light;
    ctx.strokeStyle = PALETTE.haze;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.79);
    ctx.bezierCurveTo(width * 0.3, height * 0.75, width * 0.67, height * 0.82, width, height * 0.77);
    ctx.stroke();
    for (let index = 0; index < 34; index += 1) {
      const x = ((index * 197 + 53) % 1000) / 1000 * width;
      const y = ((index * 149 + 17) % 1000) / 1000 * height * 0.62;
      const size = index % 7 === 0 ? 1.4 : 0.8;
    ctx.globalAlpha = (0.12 + (index % 4) * 0.045) * light;
      ctx.fillStyle = index % 5 === 0 ? PALETTE.warm : PALETTE.thread;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    if (phase === 'breath') {
      ctx.save();
      ctx.globalAlpha = 0.05 * breath;
      ctx.fillStyle = PALETTE.rest;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  function drawCradle(cx, cy, radius, light, breath) {
    ctx.save();
    ctx.strokeStyle = mixColor(PALETTE.haze, PALETTE.rest, 0.35 + breath * 0.3);
    ctx.globalAlpha = 0.36 + light * 0.28;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - radius * 0.12, cy - radius - 24);
    ctx.lineTo(cx, cy - radius - 7);
    ctx.lineTo(cx + radius * 0.12, cy - radius - 24);
    ctx.stroke();
    ctx.globalAlpha = 0.24 + light * 0.2;
    ctx.beginPath();
    ctx.arc(cx, cy - radius, 11 + breath * 3, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 0.2 + light * 0.18;
    ctx.font = `300 ${Math.max(10, Math.min(width, height) * 0.014)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.rest;
    ctx.fillText('cradle', cx, cy - radius - 34);
    ctx.restore();
  }

  function drawRing(cx, cy, radius, light) {
    ctx.save();
    ctx.strokeStyle = mixColor(PALETTE.dusk, PALETTE.lilac, 0.4);
    ctx.globalAlpha = 0.32 + light * 0.3;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.haze;
    ctx.globalAlpha = 0.18 + light * 0.14;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.66, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawThread(cx, cy, radius, position, light, time, isNearest) {
    const { thread, angle, distance } = position;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    const settled = thread.settled;
    const alpha = settled ? 0.38 : 0.48 + light * 0.42;
    const color = settled ? PALETTE.rest : thread.index % 2 === 0 ? PALETTE.warm : PALETTE.lilac;
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.9 + thread.index * 1.7);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha * 0.7;
    ctx.lineWidth = settled ? 1.2 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * radius * 0.66, cy + Math.sin(angle) * radius * 0.66);
    ctx.lineTo(x, y);
    ctx.stroke();

    const size = settled ? 7 : 12 + pulse * 2 + (isNearest ? 3 : 0);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 3.8);
    glow.addColorStop(0, color);
    glow.addColorStop(0.28, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = (settled ? 0.16 : 0.3 + light * 0.2 + thread.glow * 0.12) + (isNearest ? 0.08 : 0);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, size * 3.8, 0, TAU);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.44, 0, TAU);
    ctx.fill();

    if (!settled && isNearest && distance < 0.32) {
      ctx.globalAlpha = Math.max(0, 0.4 - distance * 0.8) * light;
      ctx.strokeStyle = PALETTE.rest;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, size * 1.7, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHub(cx, cy, light, phase, breath, time) {
    const radius = 34 + (phase === 'breath' ? breath * 16 : 0);
    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 4.2);
    glow.addColorStop(0, mixColor(PALETTE.haze, PALETTE.warm, 0.45));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.13 * light + (phase === 'breath' ? breath * 0.12 : 0);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 4.2, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.44 + light * 0.3;
    ctx.strokeStyle = mixColor(PALETTE.haze, PALETTE.rest, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + Math.sin(time * 0.35) * 1.5, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = PALETTE.dusk;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 5, 0, TAU);
    ctx.fill();
    if (phase === 'breath') {
      ctx.globalAlpha = 0.3 + breath * 0.5;
      ctx.fillStyle = PALETTE.rest;
      ctx.beginPath();
      ctx.arc(cx, cy, 4 + breath * 5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawText(puzzle, light) {
    const small = Math.max(13, Math.min(width, height) * 0.020);
    const titleSize = Math.max(28, Math.min(width, height) * 0.052);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = mixColor(PALETTE.thread, PALETTE.deep, 0.24 - light * 0.12);
    ctx.globalAlpha = 0.66 + light * 0.28;
    ctx.font = `300 ${titleSize}px Georgia, 'Times New Roman', serif`;
    ctx.fillText(puzzle.phase === 'puzzle' ? 'Night Loom' : puzzle.phase === 'breath' ? 'Breathe with the light' : 'Rest now', width / 2, height * 0.115);

    ctx.font = `300 ${small}px Georgia, serif`;
    ctx.globalAlpha = 0.5 + light * 0.36;
    const subtitle = puzzle.phase === 'puzzle'
      ? 'Drag the ring, or press the arrow keys, until a thread reaches the cradle'
      : puzzle.phase === 'breath'
        ? `slow breath ${puzzle.breathCount} of 5  ·  ${puzzle.breathPhase}`
        : 'the loom is still  ·  refresh for another evening';
    ctx.fillText(subtitle, width / 2, height * 0.115 + titleSize * 1.1);
    ctx.restore();
  }

  function drawFooter(puzzle, light) {
    const y = height * 0.85;
    const small = Math.max(13, Math.min(width, height) * 0.019);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `300 ${small}px Georgia, serif`;
    ctx.fillStyle = PALETTE.rest;
    ctx.globalAlpha = 0.44 + light * 0.44;
    ctx.fillText(puzzle.hint || 'Turn slowly. Nothing here is hurried.', width / 2, y);

    const count = puzzle.threads.length;
    const spread = Math.min(230, width * 0.34);
    for (let index = 0; index < count; index += 1) {
      const x = width / 2 + (index - (count - 1) / 2) * (spread / count);
      const on = index < puzzle.settledCount;
      ctx.globalAlpha = on ? 0.36 + light * 0.3 : 0.18 + light * 0.3;
      ctx.strokeStyle = on ? PALETTE.rest : PALETTE.haze;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + small * 1.6);
      ctx.lineTo(x + 6, y + small * 1.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLoomCard(puzzle, light) {
    const cardWidth = Math.min(280, width * 0.24);
    const cardHeight = Math.min(218, height * 0.31);
    const left = Math.max(28, width * 0.055);
    const top = height * 0.24;
    const corner = 14;
    ctx.save();
    ctx.fillStyle = mixColor(PALETTE.deep, PALETTE.dusk, 0.45 + light * 0.35);
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.roundRect(left, top, cardWidth, cardHeight, corner);
    ctx.fill();
    ctx.strokeStyle = mixColor(PALETTE.haze, PALETTE.lilac, 0.4);
    ctx.globalAlpha = 0.3 + light * 0.35;
    ctx.lineWidth = 1;
    ctx.stroke();

    const heading = puzzle.phase === 'breath' ? 'the closing breath' : puzzle.phase === 'done' ? 'the loom rests' : 'tonight’s loom';
    ctx.globalAlpha = 0.6 + light * 0.32;
    ctx.fillStyle = PALETTE.warm;
    ctx.font = `300 ${Math.max(15, Math.min(width, height) * 0.024)}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.fillText(heading, left + 22, top + 38);

    ctx.fillStyle = PALETTE.thread;
    ctx.globalAlpha = 0.5 + light * 0.35;
    ctx.font = `300 ${Math.max(12, Math.min(width, height) * 0.017)}px Georgia, serif`;
    const lines = puzzle.phase === 'puzzle'
      ? ['seven threads on a turning ring', 'hold ← / → or drag to turn', 'release near the cradle to rest', 'M keeps the sound quiet']
      : puzzle.phase === 'breath'
        ? [`breath ${puzzle.breathCount} of 5 · ${puzzle.breathPhase}`, 'let the light rise and fall', 'nothing else to do']
        : ['every thread is resting', 'the pad has faded away', 'rest for a moment'];
    lines.forEach((line, index) => ctx.fillText(line, left + 22, top + 70 + index * 25));

    const barY = top + cardHeight - 34;
    const count = puzzle.threads.length;
    const barWidth = (cardWidth - 44) / count;
    for (let index = 0; index < count; index += 1) {
      const on = index < puzzle.settledCount;
      ctx.globalAlpha = on ? 0.5 + light * 0.3 : 0.18 + light * 0.22;
      ctx.fillStyle = on ? PALETTE.rest : PALETTE.haze;
      ctx.beginPath();
      ctx.roundRect(left + 22 + index * barWidth, barY, barWidth - 6, 5, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  function draw(puzzle, light, now) {
    if (width === 0 || height === 0) resize();
    const phase = puzzle.phase;
    const breath = phase === 'breath' ? puzzle.breathValue : 0;
    const cx = width / 2;
    const cy = height * 0.51;
    const radius = Math.min(width, height) * 0.282;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    fillBackground(light, phase, breath);
    drawRing(cx, cy, radius, light);
    drawCradle(cx, cy, radius, light, breath);
    const positions = threadPositions(puzzle);
    let nearest = null;
    for (const position of positions) {
      if (position.thread.settled) continue;
      if (nearest === null || position.distance < nearest.distance) nearest = position;
    }
    for (const position of positions) drawThread(cx, cy, radius, position, light, now, position === nearest);
    drawHub(cx, cy, light, phase, breath, now);
    drawText(puzzle, light);
    drawFooter(puzzle, light);
    drawLoomCard(puzzle, light);
    if (phase === 'breath' || phase === 'done') {
      ctx.save();
      ctx.globalAlpha = 0.16 + breath * 0.16;
      ctx.fillStyle = PALETTE.deep;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    void progressOf(puzzle);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
