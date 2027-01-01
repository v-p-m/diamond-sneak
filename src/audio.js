// Sound effects, made on the spot with the Web Audio API. No sound files. Also
// plays the notes of the music in src/music.js.
//
// Browsers only allow sound after a click, a tap or a key press, so nothing
// plays before unlockAudio() has been called from one of those.

const MASTER_VOLUME = 0.5;
// Exponential fades cannot reach zero.
const SILENCE = 0.0001;
const ATTACK_SECONDS = 0.008;

let context = null;
let output = null;
let effectsOutput = null;
let musicOutput = null;
// Fades the music, on top of the volume that the player has chosen.
let musicFade = null;
let musicVolume = 1;
// Chosen by the player, from 0 to 1.
const volumes = { effects: 1, music: 1 };
let noiseBuffer = null;
let muted = false;

function createContext() {
  context = new AudioContext();
  // The compressor keeps many sounds at once from crackling.
  const compressor = context.createDynamicsCompressor();
  output = context.createGain();
  output.gain.value = muted ? 0 : MASTER_VOLUME;
  output.connect(compressor).connect(context.destination);
  effectsOutput = context.createGain();
  effectsOutput.gain.value = volumes.effects;
  effectsOutput.connect(output);
  musicOutput = context.createGain();
  musicOutput.gain.value = volumes.music;
  musicOutput.connect(output);
  musicFade = context.createGain();
  musicFade.gain.value = musicVolume;
  musicFade.connect(musicOutput);

  noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
}

/** Start `source`, fade it out over `duration`, and send it to the speakers. */
function playSource(source, lastNode, { at = 0, duration, volume, destination = effectsOutput }) {
  const start = context.currentTime + at;
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(SILENCE, start);
  envelope.gain.linearRampToValueAtTime(Math.max(volume, SILENCE), start + ATTACK_SECONDS);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, start + duration);
  lastNode.connect(envelope).connect(destination);
  source.start(start);
  source.stop(start + duration);
}

/** Slide a frequency from one value to another during a sound. */
function slide(param, { at = 0, duration, from, to = from }) {
  const start = context.currentTime + at;
  param.setValueAtTime(from, start);
  param.exponentialRampToValueAtTime(to, start + duration);
}

/** A note. `from` and `to` are in hertz. */
function tone({ wave = 'sine', ...options }) {
  const oscillator = context.createOscillator();
  oscillator.type = wave;
  slide(oscillator.frequency, options);
  playSource(oscillator, oscillator, options);
}

/** A hiss or a thud: noise around the frequencies `from` and `to`. */
function noise({ filter = 'bandpass', q = 1, ...options }) {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const filterNode = context.createBiquadFilter();
  filterNode.type = filter;
  filterNode.Q.value = q;
  slide(filterNode.frequency, options);
  source.connect(filterNode);
  playSource(source, filterNode, options);
}

function melody(notes, { gap, delay = 0, ...options }) {
  notes.forEach((from, index) => tone({ ...options, from, at: delay + index * gap }));
}

const semitones = (count) => 2 ** (count / 12);
// A major scale, so that every diamond sounds higher than the one before.
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];

// Each sound gets the options of playSound(), with `volume` always filled in.
const SOUNDS = {
  click: ({ volume }) => tone({ wave: 'triangle', from: 520, to: 780, duration: 0.08, volume: 0.25 * volume }),

  step: ({ volume }) =>
    noise({ filter: 'lowpass', from: 420 + Math.random() * 160, to: 120, duration: 0.09, volume: 0.5 * volume }),
  // Lower than the player's steps, to tell who is walking.
  homeownerStep: ({ volume }) => {
    tone({ from: 115, to: 60, duration: 0.13, volume: 0.7 * volume });
    noise({ filter: 'lowpass', from: 260, to: 90, duration: 0.1, volume: 0.4 * volume });
  },
  jump: ({ volume }) => tone({ wave: 'triangle', from: 240, to: 620, duration: 0.2, volume: 0.35 * volume }),
  land: ({ volume }) => tone({ from: 170, to: 65, duration: 0.13, volume: 0.6 * volume }),

  // A floorboard that goes "eee-ip".
  squeak: ({ volume }) => {
    tone({ wave: 'triangle', from: 760, to: 1250, duration: 0.16, volume: 0.45 * volume });
    tone({ wave: 'triangle', from: 1500, to: 1050, at: 0.13, duration: 0.14, volume: 0.4 * volume });
    noise({ from: 1500, to: 2400, q: 6, duration: 0.24, volume: 0.3 * volume });
  },

  diamond: ({ volume, count = 1 }) => {
    const step = count - 1;
    const octave = Math.floor(step / SCALE.length);
    const base = 880 * semitones(SCALE[step % SCALE.length] + octave * 12);
    tone({ from: base, duration: 0.16, volume: 0.35 * volume });
    tone({ from: base * 1.5, at: 0.07, duration: 0.35, volume: 0.35 * volume });
    tone({ wave: 'triangle', from: base * 3, at: 0.07, duration: 0.25, volume: 0.08 * volume });
  },
  doorOpen: ({ volume, delay = 0 }) =>
    melody([523, 659, 784], { delay, gap: 0.11, duration: 0.3, wave: 'triangle', volume: 0.35 * volume }),

  key: ({ volume }) =>
    melody([1175, 1568, 2093], { gap: 0.07, duration: 0.22, wave: 'triangle', volume: 0.3 * volume }),
  // Two clicks of the lock, and a door that swings open.
  unlock: ({ volume }) => {
    for (const at of [0, 0.12]) {
      noise({ from: 2600, to: 900, q: 3, at, duration: 0.06, volume: 0.6 * volume });
    }
    tone({ wave: 'triangle', from: 220, to: 420, at: 0.22, duration: 0.35, volume: 0.3 * volume });
  },
  // A soft thump and a click.
  doorClose: ({ volume }) => {
    tone({ from: 150, to: 60, duration: 0.16, volume: 0.6 * volume });
    noise({ from: 2200, to: 900, q: 3, at: 0.1, duration: 0.05, volume: 0.45 * volume });
  },
  lightSwitch: ({ volume }) => {
    noise({ from: 3000, to: 1200, q: 2, duration: 0.05, volume: 0.6 * volume });
    tone({ from: 520, to: 180, at: 0.03, duration: 0.25, volume: 0.3 * volume });
  },
  // "Beep-boop-beep!"
  robotBeep: ({ volume }) =>
    melody([1319, 988, 1319], { gap: 0.13, duration: 0.12, wave: 'square', volume: 0.16 * volume }),

  // The motor of the car: soft, and higher when it goes faster.
  putt: ({ volume, speed }) =>
    tone({ wave: 'triangle', from: 95 + speed * 70, to: 60 + speed * 40, duration: 0.09, volume: 0.28 * volume }),
  // "Beep-beep!"
  horn: ({ volume }) => {
    for (const at of [0, 0.17]) {
      for (const from of [392, 494]) tone({ wave: 'square', from, at, duration: 0.14, volume: 0.13 * volume });
    }
  },
  carDoor: ({ volume }) => {
    noise({ filter: 'lowpass', from: 900, to: 200, duration: 0.09, volume: 0.6 * volume });
    tone({ from: 190, to: 80, at: 0.03, duration: 0.14, volume: 0.5 * volume });
  },
  // The gate of the next house swings open, with a little fanfare.
  gateOpen: ({ volume }) => {
    tone({ wave: 'triangle', from: 300, to: 520, duration: 0.4, volume: 0.25 * volume });
    melody([659, 784, 1047, 1319], { delay: 0.3, gap: 0.12, duration: 0.3, wave: 'triangle', volume: 0.35 * volume });
  },
  // The car bounces off the edge of the road, like off a cushion.
  bump: ({ volume }) => tone({ wave: 'triangle', from: 150, to: 290, duration: 0.18, volume: 0.45 * volume }),

  hide: ({ volume }) => {
    noise({ from: 1800, to: 400, duration: 0.25, volume: 0.45 * volume });
    tone({ from: 420, to: 200, duration: 0.2, volume: 0.3 * volume });
  },
  leaveHiding: ({ volume }) => {
    noise({ from: 400, to: 1800, duration: 0.22, volume: 0.45 * volume });
    tone({ from: 200, to: 420, duration: 0.2, volume: 0.3 * volume });
  },

  juice: ({ volume }) => {
    noise({ from: 2400, to: 350, duration: 0.45, volume: 0.7 * volume });
    // Drops.
    [620, 880, 740].forEach((from, index) =>
      tone({ from, to: from * 1.7, at: 0.2 + index * 0.11, duration: 0.08, volume: 0.3 * volume }),
    );
  },
  books: ({ volume }) => {
    [0, 0.09, 0.2, 0.27, 0.4].forEach((at, index) => {
      noise({ filter: 'lowpass', from: 900, to: 150, at, duration: 0.11, volume: 0.6 * volume });
      tone({ from: 190 - index * 14, to: 75, at, duration: 0.11, volume: 0.5 * volume });
    });
  },

  // A soft "poof".
  flour: ({ volume }) => {
    tone({ from: 160, to: 60, duration: 0.15, volume: 0.5 * volume });
    noise({ from: 900, to: 2600, at: 0.05, duration: 0.5, volume: 0.45 * volume });
  },

  // One syllable of cheerful gibberish: a buzz through a mouth that opens or closes.
  // `pitch` is the voice in hertz.
  babble: ({ volume, pitch }) => {
    const duration = 0.1 + Math.random() * 0.06;
    const from = pitch * semitones(Math.round(Math.random() * 7));
    const [closed, open] = [pitch * 2, pitch * 5];
    const opens = Math.random() < 0.6;
    const voice = context.createOscillator();
    voice.type = 'sawtooth';
    slide(voice.frequency, { duration, from, to: from * (0.9 + Math.random() * 0.3) });
    const mouth = context.createBiquadFilter();
    mouth.type = 'lowpass';
    mouth.Q.value = 4;
    slide(mouth.frequency, { duration, from: opens ? closed : open, to: opens ? open : closed });
    voice.connect(mouth);
    playSource(voice, mouth, { duration, volume: 0.3 * volume });
  },
  // The homeowner says "Hm?"
  alert: ({ volume }) => {
    tone({ wave: 'triangle', from: 330, duration: 0.12, volume: 0.4 * volume });
    tone({ wave: 'triangle', from: 400, to: 690, at: 0.14, duration: 0.28, volume: 0.45 * volume });
  },
  scrub: ({ volume }) => noise({ from: 1300, to: 2300, q: 2, duration: 0.2, volume: 0.35 * volume }),
  tidy: ({ volume }) => melody([988, 1319], { gap: 0.09, duration: 0.25, volume: 0.25 * volume }),
  // The homeowner starts to see the player.
  noticed: ({ volume }) => melody([740, 740], { gap: 0.11, duration: 0.09, wave: 'triangle', volume: 0.4 * volume }),

  // A silly trombone, not a scary alarm.
  caught: ({ volume }) => {
    [311, 294, 277].forEach((from, index) =>
      tone({ wave: 'triangle', from, to: from * 0.97, at: index * 0.24, duration: 0.24, volume: 0.5 * volume }),
    );
    tone({ wave: 'triangle', from: 262, to: 196, at: 0.72, duration: 0.6, volume: 0.5 * volume });
  },
  // A slide whistle: up, and down again.
  kickOut: ({ volume }) => {
    tone({ from: 480, to: 1250, duration: 0.42, volume: 0.35 * volume });
    tone({ from: 1250, to: 420, at: 0.4, duration: 0.45, volume: 0.35 * volume });
  },
  // A landing like on a trampoline.
  boing: ({ volume }) => {
    tone({ from: 130, to: 65, duration: 0.14, volume: 0.6 * volume });
    [200, 260, 220].forEach((from, index) =>
      tone({ wave: 'triangle', from, to: from * 1.7, at: index * 0.13, duration: 0.15, volume: (0.45 - index * 0.12) * volume }),
    );
  },
  levelComplete: ({ volume }) => {
    melody([523, 659, 784, 1047], { gap: 0.12, duration: 0.28, wave: 'triangle', volume: 0.4 * volume });
    [523, 659, 784, 1047].forEach((from) =>
      tone({ from, at: 0.52, duration: 0.9, volume: 0.18 * volume }),
    );
  },
};

/** Call from a click, tap or key press. Resolves when sound can be heard. */
export async function unlockAudio() {
  try {
    if (!context) createContext();
    // Phones also pause the sound, for example during a call.
    if (context.state !== 'running') await context.resume();
  } catch (error) {
    // The game works without sound too.
    console.warn('Could not start the sound:', error);
  }
}

/** Play one of SOUNDS. `volume` runs from 0 to 1. */
export function playSound(name, { volume = 1, ...options } = {}) {
  if (muted || volume <= 0 || context?.state !== 'running') return;
  SOUNDS[name]({ volume, ...options });
}

/** The clock of the sound in seconds, or null while no sound can be heard. */
export function getAudioTime() {
  return context?.state === 'running' ? context.currentTime : null;
}

// The next two need sound to be running, and get the `time` of that clock when
// they are heard.
const toMusicOptions = ({ time, ...options }) => ({
  ...options,
  at: Math.max(time - context.currentTime, 0),
  destination: musicFade,
});

export function playMusicNote(options) {
  if (!muted) tone(toMusicOptions(options));
}

/** A soft tick, like a shaker. */
export function playMusicTick(options) {
  if (!muted) noise(toMusicOptions({ from: 5200, to: 4200, q: 1.5, duration: 0.05, ...options }));
}

/** Fade the music in or out. `volume` runs from 0 to 1. */
export function fadeMusic(volume, seconds) {
  musicVolume = volume;
  // The time constant: after three of them the change is almost complete.
  if (context) musicFade.gain.setTargetAtTime(volume, context.currentTime, seconds / 3);
}

/** Set how loud the player wants the 'music' or the 'effects', from 0 to 1. */
export function setVolume(name, volume) {
  volumes[name] = volume;
  const node = name === 'music' ? musicOutput : effectsOutput;
  node?.gain.setTargetAtTime(volume, context.currentTime, 0.01);
}

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  // Also silences what is already playing.
  if (context) output.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, context.currentTime, 0.01);
}
