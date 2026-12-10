// Shared builders for the procedural cue format consumed by core/audio.js:
// a cue is a list of [pitch, options, offsetSeconds] notes.

export const note = (pitch, duration, level, offset = 0, extra = {}) =>
  [pitch, { duration, level, ...extra }, offset];

// Filtered noise that glides from pitch to endPitch (rustles, splashes, steps).
export const noise = (pitch, endPitch, duration, level, offset = 0, q = 1, attack = .025) =>
  note(pitch, duration, level, offset, { wave: 'noise', endPitch, q, attack });

export const tone = (pitch, endPitch, duration, level, offset = 0, attack = .035) =>
  note(pitch, duration, level, offset, { wave: 'triangle', endPitch, attack });

// Rising chime: one soft sine note per pitch.
export const bell = (pitches, level = .05, { duration = .23, step = .12, attack = .025, wave = 'sine' } = {}) =>
  pitches.map((pitch, i) => note(pitch, duration, level, i * step, { wave, attack }));

// Positional playback through the scene's playCue. `source` is any object with a
// position (or a plain point). Without one the cue is non-positional unless
// requireSource is set, in which case nothing plays.
export function playSpatialCue(playCue, notes, source, { range = 28, near = 4, floorTolerance = 9, eyeOffset = .5, requireSource = false } = {}) {
  if (!notes) return false;
  const p = source?.position ?? source;
  if (!p && requireSource) return false;
  return playCue?.(notes, p ? { x: p.x, z: p.z, eyeY: p.y + eyeOffset, range, near, floorTolerance } : undefined) ?? false;
}

// Binds a cue table and spatial settings: play(playCue, key, source).
export function createCuePlayer(sounds, options) {
  return (playCue, key, source) => playSpatialCue(playCue, sounds[key], source, options);
}
