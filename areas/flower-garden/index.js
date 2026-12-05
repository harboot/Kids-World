import { createRabbitHillScene } from './rabbit-hill-scene.js';
import { metadata } from './metadata.js';
import { music } from './music.js';

export const flowerGarden = {
  ...metadata,
  music,
  load({ THREE, scene, touch, signal, reducedMotion, playCue }) {
    const hill = createRabbitHillScene(THREE, { touch, signal, reducedMotion, playCue });
    scene.add(hill.scene);
    return {
      interactiveScenes: [hill.config],
      tapTargets: hill.tapTargets,
      dragTargets: hill.dragTargets,
      dropZones: hill.dropZones,
      updateInteractiveScene(dt) { hill.update(dt); },
      reset() { hill.reset(); },
    };
  },
};
export default flowerGarden;
