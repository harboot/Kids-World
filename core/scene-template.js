import { createGroundPlacement } from './object-placement.js';

// Standard independent landscape playset. +Z is toward the camera.
// The playable footprint is intentionally smaller than the decorative world.
export const STANDARD_SCENE = Object.freeze({
  position: Object.freeze([0, 4.1, 9.5]),
  target: Object.freeze([0, .95, -1.7]),
  framing: Object.freeze({ referenceAspect: 16/9, verticalFov: 62, minVerticalFov: 48 }),
  arena: Object.freeze({ minZ: -4.5, maxZ: 4.5, maxHalfWidth: 8.5, perspectiveOriginZ: 9.5, taper: .99 }),
});

export function createSceneTemplate({ id, title, renderScene, ground, position = STANDARD_SCENE.position,
  target = STANDARD_SCENE.target, framing = {}, arena = {} }) {
  const frame = { ...STANDARD_SCENE.framing, ...framing };
  const bounds = { ...STANDARD_SCENE.arena, ...arena };
  const vector = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  if (typeof id !== 'string' || !id.trim() || typeof title !== 'string' || !title.trim() ||
      !renderScene?.isScene || typeof ground !== 'function' || !vector(position) || !vector(target) ||
      position.every((v,i) => v === target[i])) throw new TypeError('Invalid scene template');
  if (![frame.referenceAspect, frame.verticalFov, frame.minVerticalFov].every(Number.isFinite) ||
      frame.referenceAspect <= 0 || frame.minVerticalFov <= 0 ||
      frame.verticalFov >= 180 || frame.minVerticalFov > frame.verticalFov)
    throw new RangeError('Invalid scene framing');
  const { minZ, maxZ, maxHalfWidth, perspectiveOriginZ, taper } = bounds;
  if (![minZ,maxZ,maxHalfWidth,perspectiveOriginZ,taper].every(Number.isFinite) ||
      minZ >= maxZ || maxHalfWidth <= 0 || perspectiveOriginZ <= maxZ || taper <= 0)
    throw new RangeError('Invalid play arena');
  const horizontalLimit = z => Math.min(maxHalfWidth, (perspectiveOriginZ-z)*taper);
  return {
    config: { id, title, position: [...position], target: [...target], framing: frame, renderScene },
    arena: Object.freeze(bounds),
    horizontalLimit,
    constrainPosition: createGroundPlacement({ ground, minZ, maxZ, horizontalLimit }),
  };
}
