import { createAccessory as createSocketAccessory } from './accessory.js';
import { validateGeometry } from './asset-validation.js';
import { createGarment } from './garment.js';
import { createHeadwear } from './headwear.js';
import { hide, reveal } from './equipment-visibility.js';

// Opt-in equipment for a live humanoid. The caller owns the returned handle.
// This does not change the character builder's existing socket-only path.
export function createEquipment(asset, character, { attach = true } = {}) {
  validateGeometry(asset, character.spec);
  const warnings = [];
  if (asset.garment) return createGarment(asset, character, attach, warnings);
  if (asset.headwear) return createHeadwear(asset,character,attach,warnings,hide,reveal);
  const label = asset.name + ' ' + asset.id;
  if (['head','face'].includes(asset.socket) && /\b(topeng|mask|helmet|helm|ironman|iron-man)\b/i.test(label)) warnings.push('Use fitted headwear for face or head coverage.');
  if (asset.socket === 'chest' && /\b(jacket|jaket|hoodie|shirt|kaos|kemeja|baju|vest|rompi|coat|mantel)\b/i.test(label)) {
    warnings.push('Chest-mounted clothing may fit poorly; a fitted garment is recommended.');
  }
  if (['leftHand','rightHand'].includes(asset.socket) && /\b(sword|pedang)\b/i.test(label) &&
      asset.nodes.filter(node => node.type !== 'group').length < 3) {
    warnings.push('Sword has a simple shape; a blade, grip and guard are recommended.');
  }
  const handle = createSocketAccessory(asset, character, { attach, onWarning: message => warnings.push(message) });
  return { ...handle, warnings };
}

// Compatibility name for the original Character Lab geometry API.
export { createEquipment as createAccessory };
