// A quiet, procedural pad: two detuned drones, a slow pulse and a soft chime on settling.
// Nothing is loaded; every sound is made by WebAudio oscillators when the player interacts.
const CHIME_STEPS = [0, 2, 5, 7, 9, 12, 14];

export function createNightAudio() {
  let context = null;
  let master = null;
  let voices = [];
  let pulse = null;
  let started = false;
  let muted = false;
  let breath = 0;

  function makeVoice(frequency, type, level, detune) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    filter.type = 'lowpass';
    filter.frequency.value = 740;
    gain.gain.value = level;
    oscillator.connect(filter).connect(gain).connect(master);
    oscillator.start();
    return { oscillator, gain, filter, level };
  }

  function ensureStarted() {
    if (started) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    voices = [
      makeVoice(110, 'sine', 0.17, -4),
      makeVoice(164.81, 'sine', 0.09, 5),
      makeVoice(220, 'triangle', 0.028, -7),
      makeVoice(329.63, 'sine', 0.018, 8),
    ];

    pulse = context.createOscillator();
    const pulseGain = context.createGain();
    const pulseFilter = context.createBiquadFilter();
    pulse.type = 'sine';
    pulse.frequency.value = 0.105;
    pulseFilter.type = 'lowpass';
    pulseFilter.frequency.value = 220;
    pulseGain.gain.value = 0.035;
    pulse.connect(pulseGain).connect(master);
    // An LFO on the master gain breathes very slightly with the sound's own pulse.
    pulse.start();
    started = true;
  }

  function setProgress(progress, phase, breathValue) {
    if (!started || !context) return;
    breath = phase === 'breath' ? breathValue : 0;
    const now = context.currentTime;
    const dim = Math.pow(1 - Math.min(1, progress), 1.25);
    const level = muted ? 0 : 0.09 + dim * 0.21 + breath * 0.015;
    master.gain.setTargetAtTime(level, now, 1.5);
    for (const voice of voices) {
      voice.filter.frequency.setTargetAtTime(420 + dim * 660, now, 2.2);
    }
  }

  function chime(index) {
    if (!started || !context || muted) return;
    const now = context.currentTime;
    const note = CHIME_STEPS[Math.min(index, CHIME_STEPS.length - 1)];
    const frequency = 261.63 * Math.pow(2, note / 12);
    for (const [ratio, level] of [[1, 0.055], [2.01, 0.012]]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency * ratio;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(level, now + 0.21);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
      oscillator.connect(gain).connect(master);
      oscillator.start(now);
      oscillator.stop(now + 3.6);
    }
  }

  function setMuted(value) {
    muted = value;
    if (master && context) master.gain.setTargetAtTime(0, context.currentTime, 0.6);
  }

  return {
    wake: ensureStarted,
    update: setProgress,
    chime,
    setMuted,
    get muted() { return muted; },
    get breath() { return breath; },
  };
}
