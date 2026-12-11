import { createBearsTreeHomeScene } from './bears-tree-home-scene.js';
import { attachIdleGuide } from '../../core/hand-guide.js';
import { metadata } from './metadata.js';

const sceneBuilders = {
  'bears-tree-home': createBearsTreeHomeScene,
};

export default {
  ...metadata,
  load() {
    return {
      sceneFactories: metadata.scenes.map(({ id }) => ({ id, build: context => attachIdleGuide(sceneBuilders[id](context)) })),
    };
  },
};
