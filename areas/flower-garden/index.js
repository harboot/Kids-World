import { createRabbitHillScene } from './rabbit-hill-scene.js';
import { createDuckPondScene } from './duck-pond-scene.js';
import { createWindmillMeadowScene } from './windmill-meadow-scene.js';
import { createLittleFarmScene } from './little-farm-scene.js';
import { createVegetableGardenScene } from './vegetable-garden-scene.js';
import { metadata } from './metadata.js';
import { music } from './music.js';

export const flowerGarden = {
  ...metadata,
  music,
  load() {
    return {
      sceneFactories: [
        { id: 'rabbit-hill', build: context => createRabbitHillScene(context.THREE, context) },
        { id: 'duck-pond', build: context => createDuckPondScene(context.THREE, context) },
        { id: 'windmill-meadow', build: context => createWindmillMeadowScene(context.THREE, context) },
        { id: 'little-farm', build: context => createLittleFarmScene(context.THREE, context) },
        { id: 'vegetable-garden', build: context => createVegetableGardenScene(context.THREE, context) },
      ],
    };
  },
};
export default flowerGarden;
