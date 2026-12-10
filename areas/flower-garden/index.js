import { createRabbitHillScene } from './rabbit-hill-scene.js';
import { createDuckPondScene } from './duck-pond-scene.js';
import { createWindmillMeadowScene } from './windmill-meadow-scene.js';
import { createLittleFarmScene } from './little-farm-scene.js';
import { createVegetableGardenScene } from './vegetable-garden-scene.js';
import { attachIdleGuide } from '../../core/hand-guide.js';
import { metadata } from './metadata.js';
import { music } from './music.js';

const sceneBuilders = {
  'rabbit-hill': context => createRabbitHillScene(context.THREE, context),
  'duck-pond': context => createDuckPondScene(context.THREE, context),
  'windmill-meadow': context => createWindmillMeadowScene(context.THREE, context),
  'little-farm': context => createLittleFarmScene(context.THREE, context),
  'vegetable-garden': context => createVegetableGardenScene(context.THREE, context),
};

export const flowerGarden = {
  ...metadata,
  music,
  load() {
    return {
      sceneFactories: metadata.scenes.map(({ id }) => ({ id, build: context => attachIdleGuide(sceneBuilders[id](context)) })),
    };
  },
};
export default flowerGarden;
