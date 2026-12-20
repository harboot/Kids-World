import { createSceneTemplate } from '../../core/scene-template.js';
import { createCityNightStreet } from './city-night-street.js';

// Phase 1: the street environment is independently reachable. Stage, shared
// performers, music, crowd and interactive lights follow in subsequent phases.
export function createCityNightConcert(context, descriptor) {
  createCityNightStreet(context);
  return createSceneTemplate({
    ...descriptor, renderScene: context.scene, ground: () => 0,
    position: [0, 3.35, 12.5], target: [0, 2.15, -3.3],
    framing: { verticalFov: 47, minVerticalFov: 40, fitNarrow: true, photoMagnification: 1.16 },
  }).complete({ tutorial: false, tapGuide: false });
}
