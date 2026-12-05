import { createRabbitHillScene } from './rabbit-hill-scene.js';
import { metadata } from './metadata.js';
import { music } from './music.js';

export const flowerGarden = {
  ...metadata,
  music,
  load() {
    return {
      sceneFactories: [
        { id: 'rabbit-hill', build: context => createRabbitHillScene(context.THREE, context) },
      ],
    };
  },
};
export default flowerGarden;
