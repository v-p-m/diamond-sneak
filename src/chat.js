// What a homeowner says in a chat: cheerful gibberish that means nothing, and a
// picture in a speech bubble, so that it works without sound and in any language.

import { playSound } from './audio.js';
import { SPEECH_PICTURES } from './speech-pictures.js';

// They take turns to speak.
const TURN_SECONDS = 1.3;
const TURNS = 4;
export const CHAT_SECONDS = TURNS * TURN_SECONDS;
// A little pause at the end of every turn.
const TALKING_SECONDS = 1;
const SYLLABLE_SECONDS = 0.15;

/** `pitch` is the height of the voice, in hertz. */
export function createSpeech({ pitch }) {
  let speaksFirst = true;
  let lastSyllable = -1;
  // Counts the turns, for another picture every time.
  let spoken = 0;
  let lastTurn = -1;

  return {
    start(isFirst) {
      speaksFirst = isFirst;
      lastSyllable = -1;
      lastTurn = -1;
    },

    /**
     * Talk or listen. `time` is the time since the start of the chat. Returns the
     * picture for the speech bubble, or null while the other one speaks.
     */
    update(time, volume) {
      const turn = Math.floor(time / TURN_SECONDS);
      if ((turn % 2 === 0) !== speaksFirst) return null;
      if (turn !== lastTurn) {
        lastTurn = turn;
        spoken += 1;
      }
      const syllable = Math.floor(time / SYLLABLE_SECONDS);
      if (time % TURN_SECONDS < TALKING_SECONDS && syllable !== lastSyllable) {
        lastSyllable = syllable;
        playSound('babble', { volume, pitch });
      }
      // The two are always half of the list apart.
      const index = spoken + (speaksFirst ? 0 : SPEECH_PICTURES.length / 2);
      return SPEECH_PICTURES[index % SPEECH_PICTURES.length];
    },
  };
}
