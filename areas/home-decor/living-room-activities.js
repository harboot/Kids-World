// Local furniture coordinates, with +Z toward the front of each model.
// Separate floor approach and visual use positions keep collision active at the entrance.
export const furnitureActivities = {
  sofa: { kind: 'sit', names: ['Mom', 'Child'], front: 0.53, lateral: [-0.9, 0.9], seat: 0.53, seconds: 18 },
  armchair: { kind: 'nap', access: 'around', names: ['Cat'], front: 0.53, lateral: [0.53, -0.53], seat: 0.54, seconds: 25 },
  'coffee-table': { kind: 'wipe', access: 'around', faceStation: true, names: ['Mom'], front: 0.47, lateral: [-0.35, 0.35], seconds: 12 },
  rug: { kind: 'play', access: 'around', preferApproach: true, names: ['Child'], front: 0.65, lateral: [-1.2, 1.2], seconds: 20 },
  'tv-console': { kind: 'watch', access: 'front', names: ['Child'], front: 0.55, lateral: [-0.64, 0.64], seconds: 25 },
  bookshelf: { kind: 'read', access: 'front', names: ['Mom'], front: 0.33, lateral: [-0.52, 0.52], seconds: 20 },
  houseplant: { kind: 'water', access: 'around', faceStation: true, names: ['Mom'], front: 0.43, seconds: 10 },
  'toy-basket': { kind: 'toys', access: 'around', faceStation: true, names: ['Child'], front: 0.35, seconds: 18 },
  'cat-house': { kind: 'hide', access: 'front', names: ['Cat'], front: 0.37, lateral: [-0.35, 0.35, -0.65, 0.65], seat: 0.15, seconds: 25 },
  'rocking-chair': { kind: 'rock', names: ['Child'], front: 0.62, seat: 0.55, seconds: 18 },
};

export { createResidentProps } from '../../core/room/activity-library.js';
