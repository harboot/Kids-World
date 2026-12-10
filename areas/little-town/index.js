import { createBurgerShopScene } from './burger-shop-scene.js';
import { createHappyTeethScene } from './happy-teeth-scene.js';
import { createBeautySalonScene } from './beauty-salon-scene.js';
import { createPlaceholderShopScene } from './placeholder-shop-scene.js';
import { metadata } from './metadata.js';

// Scenes 4-4 and 4-5 are empty shop rooms until their phases are built.
const sceneBuilders = {
  'burger-shop': createBurgerShopScene,
  'happy-teeth': createHappyTeethScene,
  'beauty-salon': createBeautySalonScene,
  'family-massage': context => createPlaceholderShopScene(context, 'family-massage'),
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
