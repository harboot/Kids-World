import { createCozyLivingRoomScene } from './cozy-living-room-scene.js';
import { createCozyBedroomScene } from './cozy-bedroom-scene.js';
import { metadata } from './metadata.js';

const sceneBuilders = {
  'cozy-living-room': createCozyLivingRoomScene,
  'cozy-bedroom': createCozyBedroomScene,
};

export default {
  ...metadata,
  load() {
    return {
      sceneFactories: metadata.scenes.map(({ id }) => ({ id, build: sceneBuilders[id] })),
    };
  },
};
