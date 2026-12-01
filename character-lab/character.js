import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';

export function createCharacter(spec) {
  return createHumanoidCharacter({
    clothing: {
      top: { style: 'bare' },
      bottom: { style: 'underwear', color: '#414650', trimColor: '#30343c' },
      footwear: { style: 'barefoot' },
    },
  }, { spec });
}
