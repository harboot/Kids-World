import { ariaMusic, ariaSounds } from './aria-audio.js';
import { createAriaPerformance } from './aria-performance.js';
import { isWorn, wardrobeItems, withWardrobeItem } from './outfits.js';
import { itemModel } from './wardrobe-models.js';

const displayPositions = [
  [-1.63, 1.43, -.43], [-1.33, 1.43, -.43], [-1.03, 1.4, -.43],
  [1.33, 1.49, -.51], [1.33, .82, -.48], [1.33, .52, -.51],
];

const regions = {
  top: [.70, .40, 1.24, 0],
  bottom: [.62, .60, .66, 0],
  dress: [.71, .91, 1.03, 0],
  head: [.46, .39, 1.62, 0],
  hand: [.26, .33, .86, -.25],
  footwear: [.62, .23, .14, 0],
};

export function createWardrobe({ THREE, scene, camera, reducedMotion, isScenePhoto, playCue }, sceneId, performer, actor, outfits, design) {
  const items = wardrobeItems(performer);
  const colorEnabled = Boolean(design);
  const cue = name => { if (design) playCue?.(ariaSounds[name]); };
  const performance = design ? createAriaPerformance(
    { THREE, scene, camera, reducedMotion, isScenePhoto, cue }, actor, sceneId,
  ) : null;
  const defaults = Object.fromEntries(Object.entries(performer.clothing).map(([slot, clothing]) =>
    [slot, { ...clothing, id: `default-${slot}`, slot }]));
  const itemById = new Map([...items, ...Object.values(defaults)].map(item => [item.id, item]));
  let outfit = outfits.get(performer.id) ?? {};
  const targetMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const target = new THREE.Mesh(new THREE.BoxGeometry(.83, 1.89, .41), targetMaterial);
  target.position.y = .95;
  scene.add(target);

  const highlight = new THREE.Group();
  highlight.name = "Wardrobe placement guide";
  const guideMaterial = new THREE.MeshBasicMaterial({ color: 0xffd26a, depthTest: false, depthWrite: false });
  const guideGeometry = new THREE.PlaneGeometry(1, 1);
  const borders = Array.from({ length: 4 }, () => {
    const border = new THREE.Mesh(guideGeometry, guideMaterial);
    border.renderOrder = 3;
    highlight.add(border);
    return border;
  });
  highlight.visible = false;
  scene.add(highlight);

  function showGuide(width, height, y, x) {
    const thickness = .026;
    highlight.position.set(x, y, .15);
    if (camera) camera.getWorldQuaternion(highlight.quaternion);
    for (const [index, border] of borders.entries()) {
      const side = index % 2 ? 1 : -1;
      if (index < 2) {
        border.position.set(0, side * height / 2, 0);
        border.scale.set(width + thickness, thickness, 1);
      } else {
        border.position.set(side * width / 2, 0, 0);
        border.scale.set(thickness, height - thickness, 1);
      }
    }
  }

  const cameraPosition = new THREE.Vector3();
  const dragPosition = new THREE.Vector3();
  function bringToFront(object) {
    if (!camera) return;
    camera.getWorldPosition(cameraPosition);
    const depth = .54;
    // Move along the viewing ray so advancing the preview preserves its screen position.
    const position = object.getWorldPosition(dragPosition);
    const distance = cameraPosition.z - position.z;
    if (distance <= 0 || cameraPosition.z <= depth) return;
    position.lerp(cameraPosition, (depth - position.z) / distance);
    object.position.copy(object.parent.worldToLocal(position));
    object.updateMatrixWorld(true);
  }

  const hangerMaterial = design ? null : new THREE.MeshStandardMaterial({ color: 0xfad48b, flatShading: true });
  const hangerGeometry = design ? null : new THREE.CylinderGeometry(.011, .011, .20, 6);
  const hitGeometry = new THREE.BoxGeometry(.28, 1, .30);
  const dragTargets = items.map((item, index) => {
    const object = itemModel(THREE, item);
    if (design) {
      design.arrange(item, object);
    } else {
      object.position.fromArray(displayPositions[index]);
      if (index < 3) {
        const hanger = new THREE.Mesh(hangerGeometry, hangerMaterial);
        hanger.position.set(object.position.x, 1.65, -.57);
        scene.add(hanger);
        object.scale.setScalar(.8);
      }
    }
    const hit = new THREE.Mesh(hitGeometry, targetMaterial);
    const bounds = new THREE.Box3().setFromObject(object);
    bounds.getCenter(hit.position);
    hit.scale.y = Math.max(.18, bounds.max.y - bounds.min.y + .025);
    const displayParent = design?.displayParent(item) ?? scene;
    displayParent.add(object, hit);
    return {
      id: item.id, sceneId, object, pickObject: hit, item,
      guideGesture: 'drag', guideDestination: target,
      onDragMove: () => bringToFront(object),
      onDragState(active) {
        if (active) showGuide(...regions[item.slot]);
        highlight.visible = active;
      },
    };
  });

  // Aria recolors worn items. Their empty home slots return them to the cabinet.
  const wornHit = new THREE.BoxGeometry(1, 1, .025);
  const accessoryBounds = new THREE.Box3();
  const wornTargets = Object.entries(regions).map(([slot, [width, height, y, x]]) => {
    const object = new THREE.Mesh(wornHit, targetMaterial);
    object.scale.set(width, height, 1);
    object.position.set(x, y, .19);
    scene.add(object);
    return {
      id: `${colorEnabled ? 'color' : 'return'}-${slot}`, sceneId, object, slot, guide: false, silent: colorEnabled,
      onTap: () => colorEnabled ? cycleColor(slot) : changeItem(outfit[slot]),
    };
  });

  const returnTargets = colorEnabled ? dragTargets.map(({ item, pickObject }) => {
    const object = pickObject.clone();
    pickObject.parent.add(object);
    return { id: `return-${item.id}`, sceneId, object, guide: false, silent: true, onTap: () => changeItem(item) };
  }) : [];

  function currentItem(slot) {
    if (outfit.dress && (slot === 'top' || slot === 'bottom')) return null;
    return outfit[slot] ?? (colorEnabled ? defaults[slot] : null);
  }

  function refreshShelf() {
    for (const [index, { object, pickObject, item }] of dragTargets.entries()) {
      const worn = isWorn(outfit, item);
      object.visible = pickObject.visible = !worn;
      if (colorEnabled) returnTargets[index].object.visible = worn;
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

  const reactionDuration = design?.reactionDuration ?? .48;
  let reactionTime = 0;
  let pose;
  function nod(character) {
    const head = character.joints.get('head');
    const rest = head.rotation.x;
    return progress => { head.rotation.x = rest + .20 * Math.sin(Math.PI * progress); };
  }
  function applyOutfit(next, react) {
    actor.replace(next);
    outfit = next;
    outfits.set(performer.id, next);
    refreshShelf();
    reactionTime = 0;
    pose = react && !reducedMotion?.() ? (design?.makeReaction ?? nod)(actor.character) : null;
    return true;
  }
  function changeItem(item) {
    if (!item) return false;
    const sound = isWorn(outfit, item) ? 'remove' : 'equip';
    const changed = applyOutfit(withWardrobeItem(outfit, item), true);
    cue(sound);
    return changed;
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
  const dropZone = {
    id: `${sceneId}-performer`, sceneId, object: target,
    accepts: entry => dragTargets.includes(entry) && entry.object.visible,
    onDrop: entry => changeItem(entry.item),
  };

  return {
    music: design ? ariaMusic : undefined,
    dragTargets,
    dropZones: [dropZone],
    tapTargets: [...wornTargets, ...returnTargets, ...(performance?.tapTargets ?? [])],
    tapGuide: true,
    update(dt) {
      design?.update(dt);
      performance?.update(dt, Boolean(pose));
      if (pose) {
        reactionTime = reducedMotion?.() ? reactionDuration : Math.min(reactionDuration, reactionTime + dt);
        pose(reactionTime / reactionDuration);
        if (reactionTime === reactionDuration) pose = null;
      }
      if (performance) {
        for (const { object, slot } of accessoryTargets) {
          if (object.visible) locateAccessory(object, outfit[slot]);
        }
      }
    },
  };
}
