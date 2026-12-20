// Procedural sound of Happy Teeth (no audio files). Played through core/shop/shop-audio.js.
import { note, noise, bell } from '../../core/audio-cues.js';

export const happyTeethSounds = {
  play: bell([84, 91, 96], .045, { step: .12, duration: .35 }),
  // A patient comes in: a soft three-note door chime.
  door: bell([84, 88, 91], .05, { step: .14, duration: .5 }),
  // Exam chair: a quiet motor hum rising or falling, and a lamp click.
  'chair-up': [note(40, 1.4, .045, 0, { wave: 'triangle', endPitch: 47, attack: .1 }), noise(58, 66, 1.4, .022, 0, 2, .1)],
  'chair-down': [note(47, 1.4, .045, 0, { wave: 'triangle', endPitch: 40, attack: .1 }), noise(66, 58, 1.4, .022, 0, 2, .1)],
  lamp: [note(90, .03, .07, 0, { attack: .002 }), note(82, .1, .045, .04)],
  // One scrub stroke of the tooth brush (played again and again while brushing).
  scrub: [noise(84, 78, .12, .045, 0, 1, .01), noise(86, 80, .12, .035, .14, 1, .01)],
  // The tooth shines.
  sparkle: bell([88, 91, 95, 100, 103], .045, { step: .07, duration: .4 }),
  // The hand mirror arrives and glints.
  'mirror-shine': [...bell([96, 100], .035, { step: .1, duration: .35 }), noise(106, 104, .25, .02, .05, .6, .02)],
  // The sticker lands on the shirt.
  sticker: [note(80, .08, .08, 0, { endPitch: 96, attack: .004 }), note(91, .2, .05, .07, { attack: .004 })],
  // The plant grows up with a rustling whoosh, and shrinks back.
  'plant-up': [noise(60, 84, .9, .045, 0, .7, .2), note(60, .8, .03, 0, { wave: 'triangle', endPitch: 79, attack: .15 })],
  'plant-down': [noise(84, 60, .9, .04, 0, .7, .1), note(79, .8, .025, 0, { wave: 'triangle', endPitch: 60, attack: .05 })],
  // The big tooth statue lights up.
  glow: bell([84, 88, 93], .055, { step: .12, duration: .6 }),
};

// Calm and cheerful, a little like a music box, with a faint air-conditioned hum. A loop of eight bars.
export const happyTeethMusic = {
  beat: .72,
  bars: [
    { chord: [48, 55, 64], melody: [[0, 76, 1], [1.5, 79, 1], [3, 84, 1]] },
    { chord: [45, 52, 60], melody: [[0, 81, 1], [1.5, 76, 1], [3, 72, 1]] },
    { chord: [41, 57, 65], melody: [[0, 77, 1], [2, 81, 1], [3, 84, .8]] },
    { chord: [43, 55, 62], melody: [[0, 83, 1.5], [2.5, 79, 1], [3.5, 74, .5]] },
    { chord: [48, 55, 64], melody: [[0, 84, 1], [1.5, 79, 1], [3, 76, 1]] },
    { chord: [40, 55, 59], melody: [[0, 79, 1], [1.5, 83, 1], [3, 79, 1]] },
    { chord: [41, 57, 65], melody: [[0, 81, 1], [2, 77, 1], [3, 72, 1]] },
    { chord: [43, 55, 62], melody: [[0, 79, 1], [1.5, 74, 1], [2.5, 71, 1.5]] },
  ],
  accompaniment: [
    { voices: [0], duration: 3.5, level: .035, attack: .15 },
    { voices: [0, 1, 2], offset: 0, spread: .5, duration: 1.2, level: .026, attack: .02, transpose: 12 },
    { voices: [2, 1, 2], offset: 2, spread: .5, duration: 1.2, level: .022, attack: .02, transpose: 12 },
  ],
  melody: [{ duration: 1, level: .048, attack: .01 }, { duration: .4, level: .014, wave: 'triangle', transpose: 12, attack: .01 }],
  rhythm: [{ notes: [[0, 45]], duration: 4, level: .007, wave: 'noise', attack: 1.2, q: .4 }],
};
