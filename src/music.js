// Quiet background music, made up note by note while it plays. It has a calm
// tune and a tiptoeing one, and moves between them with the tension. Both use
// the same notes and soft sounds, so the tense one is exciting but not scary.

import { fadeMusic, getAudioTime, playMusicNote, playMusicTick } from './audio.js';

const TICK_MS = 50;
// Notes are handed over this long before they are heard, so that a slow frame
// does not break the rhythm.
const LOOKAHEAD_SECONDS = 0.2;
const FADE_IN_SECONDS = 0.4;
const FADE_OUT_SECONDS = 0.06;

// Beats per minute, with two steps in each beat.
const CALM_TEMPO = 92;
const TENSE_TEMPO = 132;
// How fast the music follows the tension, per second. It calms down slowly.
const RISE_RATE = 6;
const FALL_RATE = 0.7;

const STEPS_PER_BAR = 8;
const MIDDLE_C = 261.63;

// Notes are semitones from middle C.
const C = [0, 4, 7];
const E_MINOR = [4, 7, 11];
const F = [5, 9, 12];
const G = [7, 11, 14];
const A_MINOR = [9, 12, 16];
const D_MINOR = [2, 5, 9];
// One chord for each bar.
const CALM_CHORDS = [C, A_MINOR, F, G, C, E_MINOR, F, G];
const TENSE_CHORDS = [A_MINOR, A_MINOR, D_MINOR, E_MINOR, A_MINOR, F, D_MINOR, E_MINOR];

const _ = null;
const MELODY = [
  [12, _, _, 16, _, _, 19, _],
  [_, _, 16, _, 12, _, _, _],
  [9, _, _, 12, _, _, 17, _],
  [_, _, 14, _, 11, _, _, _],
  [12, _, 16, _, 19, _, _, 24],
  [_, _, 23, _, 19, _, _, _],
  [21, _, _, 17, _, _, 12, _],
  [14, _, _, _, _, _, _, _],
];
// Tiptoeing up and down the chord. The numbers are places in the chord.
const TIPTOE = [0, _, 1, _, 2, _, 1, _];

const smoothstep = (value, from, to) => {
  const x = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return x * x * (3 - 2 * x);
};
const pitch = (note) => MIDDLE_C * 2 ** (note / 12);

let timer = null;
let step = 0;
let nextTime = null;
let goal = 0;
let tension = 0;

function playCalmStep(bar, beat, time, volume) {
  const chord = CALM_CHORDS[bar];
  if (beat === 0 || beat === 4) {
    const note = chord[beat === 0 ? 0 : 2] - 12;
    playMusicNote({ wave: 'triangle', from: pitch(note), time, duration: 0.7, volume: 0.13 * volume });
  }
  const note = MELODY[bar][beat];
  if (note === null) return;
  // Like a music box: a soft note with a little shine on top.
  playMusicNote({ from: pitch(note), time, duration: 0.9, volume: 0.1 * volume });
  playMusicNote({ from: pitch(note + 12), time, duration: 0.35, volume: 0.03 * volume });
}

function playTenseStep(bar, beat, time, volume) {
  const chord = TENSE_CHORDS[bar];
  if (beat % 2 === 0) {
    const note = chord[beat % 4 === 0 ? 0 : 2] - 12;
    playMusicNote({ wave: 'triangle', from: pitch(note), time, duration: 0.16, volume: 0.2 * volume });
  } else {
    playMusicTick({ time, volume: 0.09 * volume });
  }
  const place = TIPTOE[beat];
  if (place === null) return;
  playMusicNote({ wave: 'triangle', from: pitch(chord[place]), time, duration: 0.13, volume: 0.1 * volume });
}

function playStep(time) {
  const bar = Math.floor(step / STEPS_PER_BAR);
  const beat = step % STEPS_PER_BAR;
  const tense = smoothstep(tension, 0.2, 0.65);
  if (tense < 1) playCalmStep(bar, beat, time, 1 - tense);
  if (tense > 0) playTenseStep(bar, beat, time, tense);
  step = (step + 1) % (MELODY.length * STEPS_PER_BAR);
}

function tick() {
  const now = getAudioTime();
  // Not in a hidden tab, where the game stands still too.
  if (now === null || document.hidden) return;
  // At the start, or after a break.
  if (nextTime === null || nextTime < now) nextTime = now;
  while (nextTime < now + LOOKAHEAD_SECONDS) {
    playStep(nextTime);
    const seconds = 30 / (CALM_TEMPO + (TENSE_TEMPO - CALM_TEMPO) * tension);
    nextTime += seconds;
    tension += (goal - tension) * (1 - Math.exp(-(goal > tension ? RISE_RATE : FALL_RATE) * seconds));
  }
}

/** Play, starting calmly. It is heard once the browser allows sound. */
export function startMusic() {
  goal = 0;
  if (timer !== null) return;
  tension = 0;
  fadeMusic(1, FADE_IN_SECONDS);
  timer = setInterval(tick, TICK_MS);
}

export function stopMusic() {
  clearInterval(timer);
  timer = null;
  fadeMusic(0, FADE_OUT_SECONDS);
}

/** From 0, all is calm, to 1, about to be caught. */
export function setMusicTension(value) {
  goal = value;
}
