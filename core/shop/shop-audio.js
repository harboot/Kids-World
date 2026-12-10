// Sound for the Little Town shops: one small player per scene on top of the scene's `playCue`
// (core/audio-cues.js notes, core/audio.js playback), plus a few cues every shop shares.
//
//   const audio = createShopAudio({ THREE, playCue, isPhoto, isRide, sounds: {...sceneCues} });
//   audio.play('cash', object3dOrPoint);      // positional when a source is given, centered otherwise
//   audio.update(dt)                          // optional: keeps looping sounds (see `loop`) going
//
// Gentle by design (ages 3-4): the same cue is never repeated faster than its `gap`, and at most `maxVoices`
// cues sound at once (the ones that mark an achievement, `priority`, always play), so a busy shop never
// turns into noise. The cues only start from playCue, so the global mute button, the first-tap unlock and
// leaving the scene already apply; background music is the scene's own score (`scene.music`), which the
// game fades out when the scene is left. Photo mode plays no effects; the CCTV views keep the music and the
// effects but leave out the picture-bubble pops.
import { note, noise, bell, playSpatialCue } from '../audio-cues.js';

// Cues every Little Town shop uses.
export const shopSounds = {
  // A prop is picked up and flies to its place.
  carry: [noise(62, 82, .32, .045, 0, .6, .09), note(67, .28, .025, 0, { wave: 'triangle', endPitch: 79, attack: .08 })],
  // A picture bubble appears.
  bubble: [note(79, .08, .05, 0, { wave: 'triangle', endPitch: 91, attack: .004 })],
  // Something appears or lands: a soft pop.
  pop: [note(84, .09, .08, 0, { wave: 'triangle', endPitch: 96, attack: .004 }), note(91, .1, .035, .04, { attack: .004 })],
  // A request is fulfilled.
  success: bell([79, 83, 86, 91], .055, { step: .09, duration: .3 }),
  // Cash register: drawer clunk, then two bright dings.
  cash: [noise(70, 52, .12, .07, 0, .8, .004), note(95, .6, .06, .1, { attack: .003 }), note(100, .6, .04, .1, { attack: .003 })],
  // Mop: three soft swishes and a splash.
  mop: [0, .4, .8].map(offset => noise(66, 54, .34, .06, offset, .6, .08)).concat([noise(80, 62, .2, .04, .1, .8, .01)]),
};

// Per-cue spacing in seconds (default .08) and the cues that always sound.
const gaps = { bubble: .15, carry: .2, pop: .12 };
const priority = new Set(['success', 'cash', 'door']);
const quietInRide = new Set(['bubble']);

const lengthOf = notes => notes.reduce((end, [, { duration = 0 } = {}, offset = 0]) => Math.max(end, offset + duration), 0);

export function createShopAudio({ THREE, playCue, isPhoto = () => false, isRide = () => false, sounds = {}, maxVoices = 6, now = () => performance.now() / 1000 } = {}) {
  const table = { ...shopSounds, ...sounds };
  const lengths = new Map(Object.entries(table).map(([key, notes]) => [key, lengthOf(notes)]));
  const last = new Map();
  let voices = [];
  const point = THREE ? new THREE.Vector3() : { x: 0, y: 0, z: 0 };
  const spatial = { range: 44, near: 9, floorTolerance: 14, eyeOffset: .4 };

  function play(key, source) {
    const notes = table[key];
    if (!notes || !playCue) return false;
    if (isPhoto() || (isRide() && quietInRide.has(key))) return false;
    const t = now();
    if (t - (last.get(key) ?? -Infinity) < (gaps[key] ?? .08)) return false;
    voices = voices.filter(end => end > t);
    if (voices.length >= maxVoices && !priority.has(key)) return false;
    // Objects inside a moving or turned parent sound where they are now, not where their local position says.
    const origin = source?.getWorldPosition ? source.getWorldPosition(point) : source;
    const played = playSpatialCue(playCue, notes, origin, spatial);
    if (played) { last.set(key, t); voices.push(t + lengths.get(key)); }
    return played;
  }
  return {
    play,
    // The 'voices' still sounding (for tests and diagnostics).
    get voices() { const t = now(); return voices.filter(end => end > t).length; },
    has: key => key in table,
    reset() { last.clear(); voices = []; },
  };
}
