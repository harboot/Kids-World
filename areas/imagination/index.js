import { createBearsTreeHomeScene } from './bears-tree-home-scene.js';
import { metadata } from './metadata.js';

const sceneBuilders = {
  'bears-tree-home': createBearsTreeHomeScene,
};

export default {
  ...metadata,
  load() {
    return {
      sceneFactories: metadata.scenes.map(({ id }) => ({ id, build: sceneBuilders[id] })),
    };
  },
};
