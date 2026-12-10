import { createCozyLivingRoomScene } from './cozy-living-room-scene.js';
import { createCozyBedroomScene } from './cozy-bedroom-scene.js';
import { createCozyKitchenScene } from './cozy-kitchen-scene.js';
import { createStorageBathroomScene } from './storage-bathroom-scene.js';
import { attachHomeDecorGuide } from './home-guide.js';
import { metadata } from './metadata.js';

const sceneBuilders = {
  'cozy-living-room': createCozyLivingRoomScene,
  'cozy-bedroom': createCozyBedroomScene,
  'cozy-kitchen': createCozyKitchenScene,
  'storage-bathroom': createStorageBathroomScene,
};

export default {
  ...metadata,
  load() {
    return {
      sceneFactories: metadata.scenes.map(({ id }) => ({ id, build: (...args) => attachHomeDecorGuide(sceneBuilders[id](...args)) })),
    };
  },
};
