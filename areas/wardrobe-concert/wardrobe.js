import { dressingMusic, dressingSounds } from './dressing-audio.js';
import { createDressingPerformance } from './dressing-performance.js';
import { isWorn, withWardrobeItem } from './outfits.js';
import { createCarry } from '../../core/shop/carry.js';
import { itemModel } from './wardrobe-models.js';

const regions = {
  top: [.70, .40, 1.24, 0],
  bottom: [.62, .60, .66, 0],
  dress: [.71, .91, 1.03, 0],
  head: [.46, .39, 1.62, 0],
  hand: [.26, .33, .86, -.25],
  footwear: [.62, .23, .14, 0],
};

export function createWardrobe({ THREE, scene, camera, reducedMotion, isScenePhoto, playCue }, sceneId, performer, actor, outfits, design, items) {
  const cue = name => playCue?.(dressingSounds[name]);
  const performance = createDressingPerformance(
    { THREE, scene, camera, reducedMotion, isScenePhoto, cue }, actor, sceneId, performer,
  );
  const defaults = Object.fromEntries(Object.entries(performer.clothing).map(([slot, clothing]) =>
    [slot, { ...clothing, id: `default-${slot}`, slot }]));
  const itemById = new Map([...items, ...Object.values(defaults)].map(item => [item.id, item]));
  let outfit = outfits.get(performer.id) ?? {};
  const carry = createCarry(THREE, scene, { reducedMotion, seconds: .7 });
  const pending = new Set();
  const targetMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const hitGeometry = new THREE.BoxGeometry(.28, 1, .30);
  const dragTargets = items.map(item => {
    const object = itemModel(THREE, item);
    design.arrange(item, object);
    const hit = new THREE.Mesh(hitGeometry, targetMaterial);
    const bounds = new THREE.Box3().setFromObject(object);
    bounds.getCenter(hit.position);
    hit.scale.y = Math.max(.18, bounds.max.y - bounds.min.y + .025);
    const displayParent = design.displayParent(item);
    displayParent.add(object, hit);
    return {
      // Tapping a shelf item dresses the performer in it (no dragging).
      id: item.id, sceneId, object, pickObject: hit, item, silent: true,
      onTap: () => changeItem(item),
    };
  });

  // Tap worn items to recolor them. Their empty home slots return them to the cabinet.
  const wornHit = new THREE.BoxGeometry(1, 1, .025);
  const accessoryBounds = new THREE.Box3();
  const wornTargets = Object.entries(regions).map(([slot, [width, height, y, x]]) => {
    const object = new THREE.Mesh(wornHit, targetMaterial);
    object.scale.set(width, height, 1);
    object.position.set(x, y, .19);
    scene.add(object);
    return {
      id: `color-${slot}`, sceneId, object, slot, guide: false, silent: true,
      onTap: () => cycleColor(slot),
    };
  });

  const returnTargets = dragTargets.map(({ item, pickObject }) => {
    const object = pickObject.clone();
    pickObject.parent.add(object);
    return { id: `return-${item.id}`, sceneId, object, guide: false, silent: true, onTap: () => changeItem(item) };
  });

  function currentItem(slot) {
    if (outfit.dress && (slot === 'top' || slot === 'bottom')) return null;
    return outfit[slot] ?? defaults[slot];
  }

  function refreshShelf() {
    for (const [index, { object, pickObject, item }] of dragTargets.entries()) {
      const worn = isWorn(outfit, item);
      object.visible = pickObject.visible = !worn && !pending.has(item.id);
      returnTargets[index].object.visible = worn && !pending.has(item.id);
    }
    for (const { object, slot } of wornTargets) {
      const item = currentItem(slot);
      object.visible = Boolean(item);
      if (object.visible && (slot === 'hand' || slot === 'head')) locateAccessory(object, item);
    }
  }
  function locateAccessory(object, item) {
    const accessory = actor.character.root.getObjectByName(item.name);
    accessoryBounds.setFromObject(accessory).getCenter(object.position);
    // Keep the accessory pick ahead of the broader torso and dress targets.
    object.position.z = Math.max(.25, accessoryBounds.max.z + .025);
    object.scale.set(Math.max(.18, accessoryBounds.max.x - accessoryBounds.min.x + .045),
      Math.max(.18, accessoryBounds.max.y - accessoryBounds.min.y + .045), 1);
  }
  const accessoryTargets = wornTargets.filter(({ slot }) => slot === 'head' || slot === 'hand');
  refreshShelf();

  const { reactionDuration, makeReaction } = design;
  let reactionTime = 0;
  let pose;
  function applyOutfit(next, react) {
    actor.replace(next);
    outfit = next;
    outfits.set(performer.id, next);
    refreshShelf();
    reactionTime = 0;
    pose = react && !reducedMotion?.() ? makeReaction(actor.character) : null;
    return true;
  }
  // Clothes never jump: a copy floats between the shelf and the performer, and the change lands when it arrives.
  const wearPoint = new THREE.Vector3();
  function changeItem(item) {
    if (!item || pending.has(item.id)) return false;
    const entry = dragTargets.find(target => target.item === item);
    const worn = isWorn(outfit, item);
    const sound = worn ? 'remove' : 'equip';
    const [, , y, x] = regions[item.slot];
    const body = new THREE.Vector3(x, y, .3);
    const shelf = entry.object.getWorldPosition(new THREE.Vector3());
    const flying = entry.object.clone(true);
    entry.object.getWorldQuaternion(flying.quaternion);
    entry.object.getWorldScale(flying.scale);
    flying.visible = true;
    pending.add(item.id);
    const from = worn ? body : shelf, to = worn ? shelf : body;
    entry.object.visible = entry.pickObject.visible = false;
    cue(sound);
    carry.fly(flying, from, out => out.copy(to), () => {
      pending.delete(item.id);
      applyOutfit(withWardrobeItem(outfit, item), true);
    }, { arc: .35 });
    return true;
  }
  function cycleColor(slot) {
    const current = currentItem(slot);
    if (!current) return false;
    const base = itemById.get(current.id);
    const step = ((current.colorStep ?? 0) + 1) % 7;
    function tint(value) {
      if (!step || !value) return value;
      const color = new THREE.Color(value);
      const { h, s, l } = color.getHSL({}, THREE.SRGBColorSpace);
      return `#${color.setHSL((h + step / 7) % 1, Math.max(s, .48), l, THREE.SRGBColorSpace)
        .getHexString(THREE.SRGBColorSpace)}`;
    }
    const item = { ...base, colorStep: step, color: tint(base.color), trimColor: tint(base.trimColor) };
    const changed = applyOutfit({ ...outfit, [slot]: item }, false);
    cue('color');
    return changed;
  }
  return {
    music: dressingMusic,
    dragTargets: [],
    dropZones: [],
    tapTargets: [...dragTargets, ...wornTargets, ...returnTargets, ...performance.tapTargets],
    tapGuide: true,
    update(dt) {
      design.update(dt);
      let reaction = null;
      if (pose) {
        reactionTime = reducedMotion?.() ? reactionDuration : Math.min(reactionDuration, reactionTime + dt);
        reaction = pose(reactionTime / reactionDuration);
        if (reactionTime === reactionDuration) pose = null;
      }
      performance.update(dt, reaction);
      for (const { object, slot } of accessoryTargets) {
        if (object.visible) locateAccessory(object, outfit[slot]);
      }
      carry.update(dt);
    },
  };
}
