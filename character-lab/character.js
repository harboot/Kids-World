import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';
import { resolveCharacterConfig } from '../core/humanoid/character-config.js';

export const characterId = 'character-base';
const sections = ['body','skin','hair','face','clothing'];
const object = value => value && typeof value === 'object' && !Array.isArray(value);
export function defaultCharacter() {
  return { version:1, id:characterId, clothing:{
    top:{style:'bare'}, bottom:{style:'underwear',color:'#414650',trimColor:'#30343c'}, footwear:{style:'barefoot'},
  }};
}
// Keep sparse overrides so changing presets activates their actual defaults.
export function patchCharacter(current, patch) {
  if (!object(patch) || patch.version !== 1 || patch.id !== characterId ||
      Object.keys(patch).some(key=>!['version','id',...sections].includes(key))) throw new Error('Invalid base character patch.');
  const next=structuredClone(current);
  for(const section of sections) {
    if(!Object.hasOwn(patch,section)) continue;
    const change=patch[section];
    if(!object(change)) throw new Error('Invalid character '+section+'.');
    if(section==='clothing') {
      for(const [part,piece] of Object.entries(change)) {
        if(!['top','bottom','footwear'].includes(part)||!object(piece)) throw new Error('Invalid character clothing.');
        const previous=next.clothing?.[part]??{};
        next.clothing={...next.clothing,[part]:{...(piece.style && piece.style!==previous.style ? {} : previous),...piece}};
      }
    } else {
      let previous=next[section]??{};
      if(section==='body' && change.preset && change.preset!==previous.preset) {
        previous=Object.fromEntries(Object.entries(previous).filter(([key])=>!['shoulderWidth','hipWidth','chestScale','chestDepth','waistWidth','armThickness','legThickness','neckThickness'].includes(key)));
      }
      if(section==='skin' && change.color && change.color!==previous.color) {
        const {highlight,shadow,...rest}=previous; previous=rest;
      }
      if(section==='face' && change.expression && change.expression!==previous.expression) {
        const {eyebrowShape,mouthShape,...rest}=previous; previous=rest;
      }
      next[section]={...previous,...change};
    }
  }
  resolveCharacterConfig(next);
  return next;
}
export function createCharacter(spec, config=defaultCharacter()) {
  return createHumanoidCharacter(config,{spec});
}
