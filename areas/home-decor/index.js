import { createCozyLivingRoomScene } from './cozy-living-room-scene.js';
import { metadata } from './metadata.js';

export default {
  ...metadata,
  load() {
    return {
      sceneFactories: [{ id: 'cozy-living-room', build: createCozyLivingRoomScene }],
    };
  },
};
