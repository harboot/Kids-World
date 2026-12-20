// Procedural sound of the Beauty Salon (no audio files). Played through core/shop/shop-audio.js.
import { note, noise, bell } from '../../core/audio-cues.js';

export const beautySalonSounds = {
  dryer: [noise(74, 96, 1.2, .04, 0, .8, .15), note(76, .9, .025, 0, { wave: 'triangle', endPitch: 87 })],
  // A customer comes in: a soft three-note door chime.
  door: bell([86, 90, 93], .05, { step: .14, duration: .5 }),
  // Hair wash: a splash as the tap opens, then bubbling while the hair is lathered.
  splash: [noise(84, 70, .7, .05, 0, .8, .03), noise(92, 80, .4, .03, .1, .6, .02), note(76, .1, .03, .35, { wave: 'triangle', endPitch: 84, attack: .004 })],
  foam: [0, .25, .5, .75].map((offset, i) => note(84 + (i % 3) * 3, .08, .028, offset, { wave: 'triangle', endPitch: 96 + (i % 2) * 4, attack: .003 })),
  // The water runs while the foam is rinsed off.
  rinse: [noise(88, 80, 1.1, .045, 0, .7, .06), noise(96, 90, 1.1, .02, .1, .5, .06), ...bell([91, 95, 98], .03, { step: .2, duration: .3 })],
  // One stroke of the comb through the hair (played again and again while combing).
  comb: [noise(104, 98, .14, .035, 0, 2, .01), noise(106, 100, .14, .03, .16, 2, .01)],
  // The accessory arrives at the hair: a pop and a sparkle.
  accessory: [note(82, .08, .08, 0, { endPitch: 96, attack: .004 }), ...bell([91, 96, 100, 103], .045, { step: .07, duration: .35 })],
  // The chair swivels: a soft motor hum gliding up (to the mirror) or down.
  'swivel-out': [note(43, 1.6, .04, 0, { wave: 'triangle', endPitch: 49, attack: .1 }), noise(60, 68, 1.6, .02, 0, 2, .1)],
  'swivel-back': [note(49, 1.6, .04, 0, { wave: 'triangle', endPitch: 43, attack: .1 }), noise(68, 60, 1.6, .02, 0, 2, .1)],
  // The customer looks in the mirror and smiles: a happy glint.
  glint: [...bell([95, 98, 103, 107], .045, { step: .09, duration: .4 }), noise(108, 106, .3, .02, .1, .6, .02)],
  // The plant grows up with a rustling whoosh, and shrinks back.
  'plant-up': [noise(60, 84, .9, .045, 0, .7, .2), note(60, .8, .03, 0, { wave: 'triangle', endPitch: 79, attack: .15 })],
  'plant-down': [noise(84, 60, .9, .04, 0, .7, .1), note(79, .8, .025, 0, { wave: 'triangle', endPitch: 60, attack: .05 })],
};

// A warm, relaxed salon tune: a little bossa nova with seventh chords, a walking bass and soft offbeat chords, with a light
// bell melody on top. A loop of eight bars.
export const beautySalonMusic = {
  beat: .62,
  bars: [
    { chord: [48, 59, 64], melody: [[0, 79, 1.5], [2, 76, 1], [3, 72, 1]] },
    { chord: [45, 55, 60], melody: [[0, 76, 1], [1.5, 72, 1], [3, 69, 1]] },
    { chord: [50, 60, 65], melody: [[0, 74, 1], [1.5, 77, 1], [3, 81, 1]] },
    { chord: [43, 59, 65], melody: [[0, 79, 2], [3, 77, 1]] },
    { chord: [48, 59, 64], melody: [[0, 76, 1], [1.5, 79, 1], [3, 83, 1]] },
    { chord: [41, 57, 64], melody: [[0, 81, 1.5], [2, 79, 1], [3, 76, 1]] },
    { chord: [50, 60, 65], melody: [[0, 77, 1], [1.5, 74, 1], [3, 72, 1]] },
    { chord: [43, 59, 65], melody: [[0, 71, 1.5], [2, 74, 1], [3, 67, 1]] },
  ],
  accompaniment: [
    { voices: [0], offset: 0, duration: 1.6, level: .045, attack: .02 },
    { voices: [0], offset: 2.5, duration: 1.2, level: .036, attack: .02, transpose: 7 },
    { voices: [1, 2], offset: 1.5, spread: .06, duration: .5, level: .02, attack: .01, transpose: 12 },
    { voices: [1, 2], offset: 3, spread: .06, duration: .5, level: .018, attack: .01, transpose: 12 },
  ],
  melody: [{ duration: 1, level: .04, attack: .01, wave: 'triangle' }, { duration: .4, level: .012, transpose: 12, attack: .01 }],
  rhythm: [{ notes: [[0, 45], [1, 45], [2, 45], [3, 45]], duration: .5, level: .004, wave: 'noise', attack: .02, q: .5 }],
};
