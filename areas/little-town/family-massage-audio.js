// Procedural sound of Family Massage (no audio files). Played through core/shop/shop-audio.js.
import { note, noise, bell } from '../../core/audio-cues.js';

export const familyMassageSounds = {
  // A family comes in: a soft low gong with a high chime.
  door: [note(50, 1.6, .06, 0, { attack: .01 }), ...bell([86, 91], .035, { step: .16, duration: .5 })],
  // Slippers and shoes change places.
  shoes: [note(70, .08, .05, 0, { wave: 'triangle', endPitch: 62 }), note(66, .08, .05, .14, { wave: 'triangle', endPitch: 58 })],
  // A warm towel lands on a back.
  towel: [noise(60, 50, .3, .05, 0, .6, .08), note(72, .4, .03, .1, { wave: 'triangle', attack: .05 })],
  // Steam from the foot bath or the hot stones.
  steam: [noise(86, 74, 1.2, .03, 0, 1.5, .25), note(79, .6, .02, 0, { wave: 'triangle', endPitch: 84, attack: .2 })],
  // The stones clink onto the back.
  stone: [note(76, .12, .06, 0, { attack: .002 }), note(81, .1, .04, .09, { attack: .002 })],
  // A soft kneading beat, played once per massage step.
  knead: [0, .5, 1, 1.5].map(offset => noise(58, 52, .22, .04, offset, .6, .05)),
  // Tea pours into the cups.
  pour: [noise(78, 70, 1.1, .035, 0, 1.4, .1), note(83, .8, .02, .3, { wave: 'triangle', endPitch: 88, attack: .2 })],
  // The tea is ready: a small bright bell.
  gong: bell([79, 84, 88, 91], .05, { step: .12, duration: .6 }),
};

// A calm koto-like loop on a pentatonic scale with a faint hum. Eight bars.
export const familyMassageMusic = {
  beat: .85,
  bars: [
    { chord: [45, 52, 57], melody: [[0, 76, 1.5], [2, 79, 1], [3, 81, 1]] },
    { chord: [43, 50, 55], melody: [[0, 79, 1], [1.5, 76, 1], [3, 72, 1]] },
    { chord: [41, 48, 53], melody: [[0, 74, 1.5], [2, 76, 1], [3, 79, 1]] },
    { chord: [43, 50, 55], melody: [[0, 76, 2], [3, 72, 1]] },
    { chord: [45, 52, 57], melody: [[0, 81, 1], [1.5, 79, 1], [3, 76, 1]] },
    { chord: [43, 50, 55], melody: [[0, 79, 1.5], [2, 76, 1], [3, 74, 1]] },
    { chord: [41, 48, 53], melody: [[0, 72, 1], [1.5, 74, 1], [3, 76, 1]] },
    { chord: [45, 52, 57], melody: [[0, 76, 2.5], [3, 69, 1]] },
  ],
  accompaniment: [
    { voices: [0], duration: 3.8, level: .035, attack: .2 },
    { voices: [0, 1, 2], offset: 0, spread: .6, duration: 1.4, level: .02, attack: .02, transpose: 12 },
    { voices: [2, 1, 2], offset: 2, spread: .6, duration: 1.4, level: .018, attack: .02, transpose: 12 },
  ],
  melody: [{ duration: .9, level: .05, attack: .005 }, { duration: .4, level: .014, wave: 'triangle', transpose: 12, attack: .005 }],
  rhythm: [{ notes: [[0, 45]], duration: 4, level: .006, wave: 'noise', attack: 1.4, q: .4 }],
};
