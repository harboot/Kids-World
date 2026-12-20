// Procedural sound of the Burger Shop (no audio files). Played through core/shop/shop-audio.js.
import { note, noise, bell } from '../../core/audio-cues.js';

// A frying sound: a steady hiss with crackles.
const crackle = (count, step, pitch, level) => Array.from({ length: count }, (_, i) =>
  noise(pitch + (i % 3) * 2, pitch - 4, .07, level, i * step + (i % 2) * .02, 1.4, .004));

export const burgerShopSounds = {
  // A customer comes in: a shop bell, two soft tones.
  door: [note(88, .5, .06, 0, { attack: .004 }), note(100, .3, .02, 0, { attack: .004 }), note(84, .6, .06, .2, { attack: .004 }), note(96, .3, .02, .2, { attack: .004 })],
  // A customer leaves: only the second, lower tone.
  'door-out': [note(84, .5, .04, 0, { attack: .004 })],
  // Grill: a hiss with crackles while a burger is made.
  sizzle: [noise(96, 92, .9, .03, 0, .8, .05), ...crackle(9, .09, 98, .045)],
  // Drink machine: a glug of pouring and a bit of fizz.
  pour: [noise(78, 62, .8, .05, 0, .9, .1), note(72, .08, .045, .12, { endPitch: 79 }), note(70, .08, .04, .3, { endPitch: 77 }),
    note(74, .08, .04, .5, { endPitch: 81 }), noise(106, 102, .6, .025, .35, .5, .05)],
  // Fryer: bubbling oil, a bit lower and rougher than the grill.
  fryer: [noise(88, 84, 1, .035, 0, 1.4, .06), ...crackle(7, .13, 88, .035)],
  // A bin lid lifts and drops back; trash falls in.
  'lid-open': [noise(52, 62, .14, .06, 0, 1, .01), note(55, .14, .04, 0, { wave: 'triangle', endPitch: 64 })],
  'lid-close': [noise(60, 45, .1, .07, 0, 1, .004), note(48, .12, .05, 0, { wave: 'triangle', endPitch: 40 })],
  'trash-drop': [noise(54, 42, .16, .08, 0, .7, .005), noise(66, 52, .1, .04, .05, 1, .005), note(46, .14, .06, 0, { wave: 'triangle', endPitch: 36 })],
  'food-play': [note(76, .1, .055, 0, { wave: 'triangle', endPitch: 88 }), note(88, .14, .045, .12, { endPitch: 96 })],
  'burger-reveal': [note(72, .22, .06, 0, { wave: 'triangle', endPitch: 84 }), note(88, .35, .055, .22), note(95, .4, .04, .45)],
  // Ready item appears: the shared pop plus a tiny bell.
  ready: [note(84, .09, .08, 0, { wave: 'triangle', endPitch: 96, attack: .004 }), ...bell([96], .03, { duration: .3 }).map(([p, o]) => [p, o, .05])],
};

// Bright, light and bouncy, with a faint restaurant murmur and a soft shaker. A loop of eight bars.
export const burgerShopMusic = {
  beat: .46,
  bars: [
    { chord: [48, 55, 64], melody: [[0, 72, .5], [1, 76, .5], [1.5, 79, .5], [2.5, 76, .5], [3, 72, .5]] },
    { chord: [43, 55, 62], melody: [[0, 74, .5], [1, 71, .5], [1.5, 74, .5], [2.5, 79, 1]] },
    { chord: [45, 57, 64], melody: [[0, 72, .5], [1, 76, .5], [1.5, 81, .5], [2.5, 79, .5], [3, 76, .5]] },
    { chord: [41, 57, 60], melody: [[0, 77, .5], [1, 76, .5], [1.5, 72, .5], [2.5, 69, 1]] },
    { chord: [48, 55, 64], melody: [[0, 76, .5], [1, 79, .5], [1.5, 84, .5], [2.5, 79, .5], [3, 76, .5]] },
    { chord: [43, 55, 62], melody: [[0, 74, .5], [1, 79, .5], [1.5, 83, .5], [2.5, 79, .5], [3, 74, .5]] },
    { chord: [41, 57, 60], melody: [[0, 72, .5], [1, 77, .5], [1.5, 81, .5], [2.5, 77, .5], [3, 72, .5]] },
    { chord: [43, 55, 62], melody: [[0, 71, .5], [1, 74, .5], [1.5, 79, .5], [2.5, 74, 1.5]] },
  ],
  accompaniment: [
    { voices: [0], offset: 0, duration: .9, level: .05, wave: 'triangle', attack: .01 },
    { voices: [0], offset: 2, duration: .9, level: .042, wave: 'triangle', attack: .01 },
    { voices: [1, 2], offset: 1, duration: .4, level: .02, wave: 'triangle', attack: .01 },
    { voices: [1, 2], offset: 3, duration: .4, level: .02, wave: 'triangle', attack: .01 },
  ],
  melody: [{ duration: .5, level: .048, wave: 'triangle', attack: .01 }, { duration: .35, level: .012, transpose: 12, attack: .01 }],
  rhythm: [
    { notes: [[.5, 100], [1.5, 100], [2.5, 100], [3.5, 100]], duration: .15, level: .006, wave: 'noise', attack: .004, q: 1.2 },
    { notes: [[0, 58]], duration: 4, level: .009, wave: 'noise', attack: .6, q: .5 },
  ],
};
