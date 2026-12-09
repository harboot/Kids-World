import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';

export const performers = [
  {
    id: 'aria', name: 'Aria', wall: 0xded0f2, accent: 0x8a60b6,
    body: { preset: 'female', height: 1.72, headSize: 1.08 },
    skin: { color: '#b97c58' },
    face: { preset: 'oval', expression: 'smile', eyeColor: '#70477d', eyebrowShape: 'arched' },
    hair: { style: 'long', color: '#402852' },
    clothing: {
      top: { style: 'jacket', color: '#8154ba', trimColor: '#f2c86e' },
      bottom: { style: 'trousers', color: '#4c3a74', trimColor: '#b8a0e0' },
      footwear: { style: 'boots', color: '#573e79', trimColor: '#f2c86e' },
    },
  },
  {
    id: 'nova', name: 'Nova', wall: 0xf3d0d0, accent: 0xb84d63,
    body: { preset: 'female', height: 1.77, shoulderWidth: .41, headSize: 1.06 },
    skin: { color: '#865039' },
    face: { preset: 'square', expression: 'smile', eyeColor: '#633923', eyebrowShape: 'straight' },
    hair: { style: 'ponytail', color: '#7d2840' },
    clothing: {
      top: { style: 't_shirt', color: '#d8546a', trimColor: '#ffe6cc' },
      bottom: { style: 'trousers', color: '#302a45', trimColor: '#c14c67' },
      footwear: { style: 'shoes', color: '#edc9bf', trimColor: '#a33651' },
    },
  },
  {
    id: 'luma', name: 'Luma', wall: 0xc8e6f3, accent: 0x418bad,
    body: { preset: 'female', height: 1.66, waistWidth: 1.08, headSize: 1.12 },
    skin: { color: '#e6a87e' },
    face: { preset: 'round', expression: 'smile', eyeColor: '#366575', noseShape: 'button' },
    hair: { style: 'bun', color: '#28536d' },
    clothing: {
      top: { style: 'long_sleeve_shirt', color: '#68bbd8', trimColor: '#ffe17b' },
      bottom: { style: 'shorts', color: '#356988', trimColor: '#ffe17b' },
      footwear: { style: 'sandals', color: '#f4bd4f', trimColor: '#4f8ca8' },
    },
  },
];

export function addPerformer(THREE, scene, { name, wall, accent, ...config }, x = 0) {
  const character = createHumanoidCharacter({ version: 1, ...config });
  const placement = new THREE.Group();
  placement.name = name;
  placement.position.x = x;
  // The shared rig faces +Z. Keep the world transform separate from the joints.
  placement.add(character.root);
  scene.add(placement);
  return character;
}
