import { Box3, Group, Vector3 } from '../vendor/three.module.min.js';
import { createAccessory as createSocketAccessory } from '../core/humanoid/accessory.js';
import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';
import { createHeadwear } from './headwear.js';
import { validateGeometry } from '../core/humanoid/asset-validation.js';

const hiddenCounts = new WeakMap();
const topJoint = /^(spine|chest|leftShoulder|rightShoulder|leftElbow|rightElbow)$/;
const topPart = mesh => topJoint.test(mesh.parent?.name ?? '') ||
  (mesh.parent?.name === 'hips' && /hem/.test(mesh.name));

function hide(mesh) {
  const existing = hiddenCounts.get(mesh);
  if (existing) existing.count++;
  else hiddenCounts.set(mesh, { count: 1, visible: mesh.visible });
  mesh.visible = false;
}
function reveal(mesh) {
  const entry = hiddenCounts.get(mesh);
  if (entry && --entry.count === 0) {
    mesh.visible = entry.visible;
    hiddenCounts.delete(mesh);
  }
}

function createGarment(asset, character, attach, warnings) {
  if (!character.config || !character.meshes) throw new Error('A fitted garment requires a built humanoid character.');
  const { bottom, footwear, ...top } = asset.garment;
  const original = character.meshes.filter(mesh => topPart(mesh) ||
    (bottom && (/^(leftHip|rightHip|leftKnee|rightKnee)$/.test(mesh.parent?.name) ||
      (mesh.parent?.name === 'hips' && !topPart(mesh)))) ||
    (footwear && /^(leftAnkle|rightAnkle)$/.test(mesh.parent?.name)));
  // Reuse the articulated body generator, not a static box on the front socket.
  const skip = () => {};
  const donor = createHumanoidCharacter({
    ...character.config, accessories: [],
    clothing: { ...character.config.clothing, top, ...(bottom ? { bottom } : {}), ...(footwear ? { footwear } : {}) },
  }, { spec: character.spec, hooks: { parts: {
    ...(!bottom ? { hips: skip, leg: skip } : {}),
    ...(!footwear ? { foot: skip } : {}),
    neck: skip, head: skip, hair: skip, hand: skip,
  } } });
  const parts = donor.meshes.map(mesh => [mesh, character.joints.get(mesh.parent.name)]);
  const donorContacts = [...donor.contacts];
  function removeContacts() {
    const contacts = character.contacts;
    if (!contacts) return;
    const owned = new Set(donorContacts);
    for (let i = contacts.length-1; i >= 0; i--) {
      if (owned.has(contacts[i])) contacts.splice(i,1);
    }
  }
  let details;
  let attached = false;
  let disposed = false;
  try {
    if (asset.nodes.length) {
      const { garment, ...definition } = asset;
      details = createSocketAccessory(definition, character, { attach: false, onWarning: message => warnings.push(message) });
      const bounds = new Box3().setFromObject(details.root);
      const allowed = new Box3(new Vector3(-.29,-.30,-.27), new Vector3(.29,.18,.13));
      if (!allowed.containsBox(bounds)) warnings.push('Garment details extend beyond the recommended chest region.');
      if (asset.nodes.some(node => node.type === 'box' && node.dimensions.width > .25 &&
          node.dimensions.height > .22 && node.dimensions.depth > .12)) {
        warnings.push('A large box may obscure the fitted garment.');
      }
    }
    const root = details?.root ?? new Group();
    root.name = asset.id;
    const handle = {
      root, warnings,
      attach() {
        if (disposed || attached) return;
        for (const mesh of original) hide(mesh);
        attached = true;
        for (const [mesh, joint] of parts) joint.add(mesh);
        character.contacts?.push(...donorContacts);
        if (details) details.attach();
        else character.sockets.get('chest').add(root);
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        if (attached) for (const mesh of original) reveal(mesh);
        removeContacts();
        details?.dispose();
        root.removeFromParent();
        donor.dispose();
      },
    };
    if (attach) handle.attach();
    return handle;
  } catch (error) {
    if (attached) for (const mesh of original) reveal(mesh);
    removeContacts();
    details?.dispose();
    donor.dispose();
    throw error;
  }
}

export function createAccessory(asset, character, { attach = true } = {}) {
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
