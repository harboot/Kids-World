// Procedural sound of the Laundry (no audio files). Played through core/shop/shop-audio.js.
import { note, noise, bell } from '../../core/audio-cues.js';

export const laundrySounds = {
  // A customer comes in: a soft low gong with a high chime.
  door: [note(50, 1.6, .06, 0, { attack: .01 }), ...bell([86, 91], .035, { step: .16, duration: .5 })],
  // The clothes drop into a machine.
  load: [noise(60, 50, .3, .06, 0, .6, .08), note(70, .3, .04, .08, { wave: 'triangle', endPitch: 62, attack: .01 })],
  // A wash starts: water swishes.
  wash: [0, .5, 1, 1.5].map(offset => noise(80, 68, .5, .04, offset, 1.2, .12)),
  // The dryer starts: a warm low hum.
  dry: [noise(52, 56, 1.6, .035, 0, 1.2, .5), note(55, 1.2, .02, 0, { wave: 'triangle', attack: .3 })],
  // The iron hisses.
  iron: [noise(90, 84, .9, .05, 0, 1.6, .05), noise(88, 80, .6, .03, .5, 1.6, .05)],
  // A machine is done: a little bright ding.
  ding: bell([84, 91], .06, { step: .14, duration: .5 }),
  // Decoration taps: a wobble boing, clinking bottles, a leafy rustle, a fabric swish, rolling wheels, a soft bounce.
  'decor-soap-machine': [note(72, .25, .05, 0, { wave: 'triangle', endPitch: 80, attack: .01 }), ...bell([88, 93], .04, { step: .12, duration: .3 })],
  'decor-detergent-shelf': bell([84, 88, 91, 96], .04, { step: .09, duration: .25 }),
  'decor-plant': [noise(95, 88, .5, .04, 0, 1.4, .08), note(76, .3, .03, .05, { wave: 'triangle', endPitch: 72, attack: .02 })],
  'decor-drying-rack': [noise(88, 80, .6, .04, 0, 1.2, .1), noise(86, 78, .4, .03, .25, 1.2, .1)],
  'decor-laundry-cart': [0, .18, .36].map(offset => noise(55, 60, .25, .04, offset, 1.8, .06)),
  'decor-basket-stack': [note(60, .25, .05, 0, { wave: 'triangle', endPitch: 72, attack: .01 }), note(66, .2, .04, .22, { wave: 'triangle', endPitch: 74, attack: .01 })],
  // The clean clothes are shown: a happy rising chime.
  cheer: bell([79, 84, 88, 91, 96], .05, { step: .1, duration: .4 }),
};

// A bright, bubbly loop on a pentatonic scale with a soft hum. Eight bars.
export const laundryMusic = {
  beat: .62,
  bars: [
    { chord: [48, 55, 60], melody: [[0, 79, 1], [1, 76, 1], [2, 72, 1], [3, 76, 1]] },
    { chord: [45, 52, 57], melody: [[0, 76, 1.5], [2, 79, 1], [3, 81, 1]] },
    { chord: [41, 48, 53], melody: [[0, 77, 1], [1, 81, 1], [2, 84, 1.5]] },
    { chord: [43, 50, 55], melody: [[0, 83, 1.5], [2, 79, 1], [3, 74, 1]] },
    { chord: [48, 55, 60], melody: [[0, 72, 1], [1, 76, 1], [2, 79, 1], [3, 84, 1]] },
    { chord: [45, 52, 57], melody: [[0, 81, 1.5], [2, 76, 1], [3, 72, 1]] },
    { chord: [41, 48, 53], melody: [[0, 77, 1], [1, 74, 1], [2, 77, 1.5]] },
    { chord: [43, 50, 55], melody: [[0, 79, 2], [3, 74, 1]] },
  ],
  accompaniment: [
    { voices: [0], duration: 3.8, level: .03, attack: .2 },
    { voices: [0, 1, 2], offset: 0, spread: .6, duration: 1.2, level: .02, attack: .02, transpose: 12 },
    { voices: [2, 1, 2], offset: 2, spread: .6, duration: 1.2, level: .018, attack: .02, transpose: 12 },
  ],
  melody: [{ duration: .6, level: .05, attack: .005 }, { duration: .3, level: .014, wave: 'triangle', transpose: 12, attack: .005 }],
  rhythm: [{ notes: [[0, 45]], duration: 4, level: .006, wave: 'noise', attack: 1.4, q: .4 }],
};
