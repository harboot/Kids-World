// Gentle, procedural bedroom music and short positional cues; no audio downloads.
const note = (pitch, duration, level, offset = 0, extra = {}) => [pitch, { duration, level, ...extra }, offset];
const bell = (pitches, level = .085) => pitches.map((pitch, i) => note(pitch, .24, level, i * .11));
const rustle = (pitch, endPitch, duration = .22, level = .09) => note(pitch, duration, level, 0, { wave: 'noise', endPitch, attack: .025 });

export const bedroomSounds = {
  door: [rustle(48, 37), note(49, .1, .09, .17)],
  curtains: [rustle(69, 52, .35)],
  'wall-photo': bell([76, 79]),
  bed: [rustle(63, 48, .4), ...bell([67, 64], .06)],
  nightstand: [rustle(55, 42), note(60, .12, .09, .18)],
  'bedside-lamp': [note(82, .055, .08), note(76, .16, .08, .06)],
  'star-rug': bell([69, 72, 76]),
  bookshelf: [rustle(75, 56, .3), note(72, .18, .07, .15)],
  'cat-basket': [note(67, .2, .09, 0, { endPitch: 76 }), note(76, .27, .07, .18, { endPitch: 62 })],
  wardrobe: [rustle(63, 46, .3), ...bell([72, 76], .05)],
  'toy-train': [note(72, .26, .08, 0, { wave: 'triangle', endPitch: 69 }), note(76, .18, .07, .25, { endPitch: 72 })],
  'music-box': [72, 76, 79, 84, 81, 76, 79, 72].map((pitch, i) => note(pitch, .35, .11, i * .19)),
  'wobble-penguin': [note(64, .18, .09, 0, { endPitch: 78 }), note(76, .21, .08, .18, { endPitch: 60 })],
  'space-rocket': [rustle(60, 83, .55, .1), note(60, .55, .07, 0, { endPitch: 88 }), note(84, .2, .075, .6)],
  bubbles: [rustle(79, 68, .32, .07), note(85, .12, .08, .12, { endPitch: 94 }), note(91, .11, .06, .32, { endPitch: 98 })],
  'side-wall-color': bell([72, 79], .06),
  'rear-wall-color': bell([72, 79], .06),
};

export function playBedroomSound(playCue, id, object) {
  const notes = bedroomSounds[id];
  if (!notes || !object) return false;
  const { x, y, z } = object.position;
  // Wide enough to remain audible from the elevated dollhouse camera.
  return playCue?.(notes, { x, z, eyeY: y + .4, range: 30, near: 5, floorTolerance: 14 }) ?? false;
}

export const bedroomMusic = {
  beat: .62,
  bars: [
    { chord: [48, 55, 64], melody: [[0, 72], [1.5, 76], [2.5, 79]] },
    { chord: [45, 52, 60], melody: [[0, 81], [1.5, 76], [3, 72]] },
    { chord: [53, 57, 65], melody: [[0, 69], [2, 72], [3, 77]] },
    { chord: [55, 59, 62], melody: [[0, 74], [2, 71]] },
    { chord: [48, 55, 64], melody: [[0, 67], [1, 72], [2.5, 76]] },
    { chord: [50, 53, 69], melody: [[0, 77], [1.5, 74], [3, 69]] },
    { chord: [55, 59, 62], melody: [[0, 71], [1.5, 74], [2.5, 79]] },
    { chord: [48, 55, 64], melody: [[0, 76], [1.5, 72]] },
  ],
  accompaniment: [{ voices: [0], duration: 2.5, level: .04, attack: .09 }, { voices: [1, 2], offset: 1, spread: 1, duration: 1.2, level: .025, attack: .07 }],
  melody: [{ duration: .6, level: .055, attack: .035 }, { duration: .3, level: .012, wave: 'triangle', attack: .025 }],
};
