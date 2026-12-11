import { createBurgerShopScene } from './burger-shop-scene.js';
import { createHappyTeethScene } from './happy-teeth-scene.js';
import { createBeautySalonScene } from './beauty-salon-scene.js';
import { createFamilyMassageScene } from './family-massage-scene.js';
import { createPlaceholderShopScene } from './placeholder-shop-scene.js';
import { metadata } from './metadata.js';

// Scene 4-5 is an empty shop room until its phase is built.
const sceneBuilders = {
  'burger-shop': createBurgerShopScene,
  'happy-teeth': createHappyTeethScene,
  'beauty-salon': createBeautySalonScene,
  'family-massage': createFamilyMassageScene,
  'cafe-cake': context => createPlaceholderShopScene(context, 'cafe-cake'),
};

export default {
  ...metadata,
  load() {
    return {
      sceneFactories: metadata.scenes.map(({ id }) => ({ id, build: sceneBuilders[id] })),
    };
  },
};
