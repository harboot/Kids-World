// Local furniture coordinates, with +Z toward the front of each model.
// Separate floor approach and visual use positions keep collision active at the entrance.
export const furnitureActivities = {
  sofa: { kind: 'sit', names: ['Mom', 'Child'], front: 0.53, lateral: [-0.9, 0.9], seat: 0.53, seconds: 4.4 },
  armchair: { kind: 'nap', names: ['Cat'], front: 0.53, lateral: [0.53, -0.53], seat: 0.54, seconds: 5 },
  'coffee-table': { kind: 'wipe', names: ['Mom'], front: 0.47, lateral: [-0.35, 0.35], seconds: 5 },
  rug: { kind: 'play', names: ['Child'], front: 0.65, lateral: [-1.2, 1.2], seconds: 4.2 },
  'tv-console': { kind: 'watch', names: ['Child'], front: 0.55, lateral: [-0.64, 0.64], seconds: 5 },
  bookshelf: { kind: 'read', names: ['Mom'], front: 0.33, lateral: [-0.52, 0.52], seconds: 4.5 },
  houseplant: { kind: 'water', names: ['Mom'], front: 0.43, seconds: 3.8 },
  'toy-basket': { kind: 'toys', names: ['Child'], front: 0.35, seconds: 4 },
  'cat-house': { kind: 'hide', names: ['Cat'], front: 0.37, seat: 0.15, seconds: 5 },
  'rocking-chair': { kind: 'rock', names: ['Child'], front: 0.62, seat: 0.55, seconds: 5 },
};

export { createResidentProps } from '../../core/room/activity-library.js';
