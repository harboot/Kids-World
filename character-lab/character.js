import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';

export function createCharacter(spec) {
  return createHumanoidCharacter({}, { spec });
}
