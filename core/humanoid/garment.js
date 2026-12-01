import { Box3, Group, Vector3 } from '../../vendor/three.module.min.js';
import { createAccessory as createSocketAccessory } from './accessory.js';
import { createHumanoidCharacter } from './character-builder.js';
import { hide, reveal } from './equipment-visibility.js';

const topJoint = /^(spine|chest|leftShoulder|rightShoulder|leftElbow|rightElbow)$/;
export function createGarment(asset, character, attach, warnings) {
  if (!character.config || !character.meshes) throw new Error('A fitted garment requires a built humanoid character.');
  const { bottom, footwear, ...top } = asset.garment;
  // NPC adapters may rename scene objects. Use canonical map IDs, not names.
  const jointIds = new Map([...character.joints].map(([id, joint]) => [joint, id]));
  const parentId = mesh => jointIds.get(mesh.parent) ?? '';
  const topPart = mesh => topJoint.test(parentId(mesh)) ||
    (parentId(mesh) === 'hips' && /hem/.test(mesh.name));
  const original = character.meshes.filter(mesh => topPart(mesh) ||
    (bottom && (/^(leftHip|rightHip|leftKnee|rightKnee)$/.test(parentId(mesh)) ||
      (parentId(mesh) === 'hips' && !topPart(mesh)))) ||
    (footwear && /^(leftAnkle|rightAnkle)$/.test(parentId(mesh))));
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
