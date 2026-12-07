import { createGroundPlacement } from './object-placement.js';
import { createObjectQueueFromDragTargets } from './object-queue.js';
import { normalizeSceneIntro } from './cinematic.js';
import { normalizeTutorial } from './tutorial.js';

// Standard independent landscape playset. +Z is toward the camera.
// The playable footprint is intentionally smaller than the decorative world.
export const STANDARD_SCENE = Object.freeze({
  position: Object.freeze([0, 4.1, 9.5]),
  target: Object.freeze([0, .95, -1.7]),
  framing: Object.freeze({ referenceAspect: 16/9, verticalFov: 62, minVerticalFov: 48 }),
  arena: Object.freeze({ minZ: -4.5, maxZ: 4.5, maxHalfWidth: 8.5, perspectiveOriginZ: 9.5, taper: .99 }),
});

// Opt-in outdoor preset; the original standard remains available for compact scenes.
export const WIDE_OUTDOOR_SCENE = Object.freeze({
  framing: Object.freeze({verticalFov:68}),
  arena: Object.freeze({maxHalfWidth:9.5,taper:1.12}),
});

export function createSceneTemplate({ id, title, renderScene, ground, position = STANDARD_SCENE.position,
  target = STANDARD_SCENE.target, framing = {}, arena = {}, preset = 'standard' }) {
  if(!['standard','wide-outdoor'].includes(preset))throw new RangeError('Unknown scene preset');
  const defaults=preset==='wide-outdoor'?WIDE_OUTDOOR_SCENE:{};
  const frame = { ...STANDARD_SCENE.framing, ...defaults.framing, ...framing };
  const bounds = { ...STANDARD_SCENE.arena, ...defaults.arena, ...arena };
  const vector = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  if (typeof id !== 'string' || !id.trim() || typeof title !== 'string' || !title.trim() ||
      !renderScene?.isScene || typeof ground !== 'function' || !vector(position) || !vector(target) ||
      position.every((v,i) => v === target[i])) throw new TypeError('Invalid scene template');
  if (![frame.referenceAspect, frame.verticalFov, frame.minVerticalFov].every(Number.isFinite) ||
      frame.referenceAspect <= 0 || frame.minVerticalFov <= 0 ||
      frame.verticalFov >= 180 || frame.minVerticalFov > frame.verticalFov ||
      (frame.photoMagnification!==undefined&&(!Number.isFinite(frame.photoMagnification)||frame.photoMagnification<=1)))
    throw new RangeError('Invalid scene framing');
  const { minZ, maxZ, maxHalfWidth, perspectiveOriginZ, taper } = bounds;
  if (![minZ,maxZ,maxHalfWidth,perspectiveOriginZ,taper].every(Number.isFinite) ||
      minZ >= maxZ || maxHalfWidth <= 0 || perspectiveOriginZ <= maxZ || taper <= 0)
    throw new RangeError('Invalid play arena');
  const horizontalLimit = z => Math.min(maxHalfWidth, (perspectiveOriginZ-z)*taper);
  const config={id,title,position:[...position],target:[...target],framing:frame,renderScene};
  const constrainPosition=createGroundPlacement({ground,minZ,maxZ,horizontalLimit});
  function complete({tapTargets=[],dragTargets=[],dropZones=[],inventory=null,intro=null,tutorial,tapGuide=false,music,
    update,reset,captureState,restoreState,unload}={}){
    if((captureState===undefined)!==(restoreState===undefined)||
      [update,reset,captureState,restoreState,unload].some(fn=>fn!==undefined&&typeof fn!=='function'))
      throw new TypeError('Invalid scene lifecycle');
    const objectQueue=inventory?createObjectQueueFromDragTargets({
      ...inventory,dragTargets,dropZones,constrainPosition,
    }):[];
    const introduction=normalizeSceneIntro(intro);
    const hint=tutorial===false||!objectQueue.length?false:normalizeTutorial(tutorial??{});
    if(hint&&hint.gesture!=='drag')throw new TypeError('Inventory tutorial requires a drag gesture');
    return {scene:renderScene,config,tapTargets,dragTargets,dropZones,objectQueue,
      intro:introduction,tutorial:hint,tapGuide,music,update,reset,captureState,restoreState,unload};
  }
  return {config,arena:Object.freeze(bounds),horizontalLimit,constrainPosition,complete};
}
