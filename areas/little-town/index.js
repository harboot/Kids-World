import { createBurgerShopScene } from './burger-shop-scene.js';
import { createHappyTeethScene } from './happy-teeth-scene.js';
import { createBeautySalonScene } from './beauty-salon-scene.js';
import { createFamilyMassageScene } from './family-massage-scene.js';
import { createLaundryScene } from './laundry-scene.js';
import { metadata } from './metadata.js';

const sceneBuilders = {
  'burger-shop': createBurgerShopScene,
  'happy-teeth': createHappyTeethScene,
  'beauty-salon': createBeautySalonScene,
  'family-massage': createFamilyMassageScene,
  laundry: createLaundryScene,
};

export default {
  ...metadata,
  load() {
    return {
      sceneFactories: metadata.scenes.map(({ id }) => ({ id, build: sceneBuilders[id] })),
    };
  },
};
