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

export function createWardrobe({ THREE, scene, reducedMotion }, sceneId, performer, actor, outfits, design) {
  const items = wardrobeItems(performer);
  let outfit = outfits.get(performer.id) ?? {};
  const targetMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const target = new THREE.Mesh(new THREE.BoxGeometry(.83, 1.89, .41), targetMaterial);
  target.position.y = .95;
  scene.add(target);

  const outlineBox = new THREE.BoxGeometry(1, 1, 1);
  const highlight = new THREE.LineSegments(new THREE.EdgesGeometry(outlineBox),
    new THREE.LineBasicMaterial({ color: 0xffdb74, depthTest: false }));
  outlineBox.dispose();
  highlight.visible = false;
  highlight.renderOrder = 1;
  scene.add(highlight);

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
    scene.add(object, hit);
    return {
      id: item.id, sceneId, object, pickObject: hit, item,
      guideGesture: 'drag', guideDestination: target,
      onDragState(active) {
        const [width, height, y, x] = regions[item.slot];
        highlight.scale.set(width, height, .27);
        highlight.position.set(x, y, .13);
        highlight.visible = active;
      },
    };
  });

  // Tap the worn item to return it to its original shelf or hanger.
  const wornHit = new THREE.BoxGeometry(1, 1, .025);
  const accessoryBounds = new THREE.Box3();
  const tapTargets = Object.entries(regions).map(([slot, [width, height, y, x]]) => {
    const object = new THREE.Mesh(wornHit, targetMaterial);
    object.scale.set(width, height, 1);
    object.position.set(x, y, .19);
    scene.add(object);
    return {
      id: `return-${slot}`, sceneId, object, slot, guide: false,
      onTap: () => changeItem(outfit[slot]),
    };
  });

  function refreshShelf() {
    for (const { object, pickObject, item } of dragTargets) {
      object.visible = pickObject.visible = !isWorn(outfit, item);
    }
    for (const { object, slot } of tapTargets) {
      const item = outfit[slot];
      object.visible = Boolean(item && isWorn(outfit, item));
      if (object.visible && (slot === 'hand' || slot === 'head')) {
        const accessory = actor.character.root.getObjectByName(item.name);
        accessoryBounds.setFromObject(accessory).getCenter(object.position);
        // Keep the accessory pick ahead of the broader torso and dress targets.
        object.position.z = .25;
        object.scale.set(Math.max(.18, accessoryBounds.max.x - accessoryBounds.min.x + .045),
          Math.max(.18, accessoryBounds.max.y - accessoryBounds.min.y + .045), 1);
      }
    }
  }
  refreshShelf();

  const reactionDuration = design?.reactionDuration ?? .48;
  let reactionTime = 0;
  let pose;
  function nod(character) {
    const head = character.joints.get('head');
    const rest = head.rotation.x;
    return progress => { head.rotation.x = rest + .20 * Math.sin(Math.PI * progress); };
  }
  function changeItem(item) {
    if (!item) return false;
    const next = withWardrobeItem(outfit, item);
    actor.replace(next);
    outfit = next;
    outfits.set(performer.id, next);
    refreshShelf();
    reactionTime = 0;
    pose = reducedMotion?.() ? null : (design?.makeReaction ?? nod)(actor.character);
    return true;
  }
  const dropZone = {
    id: `${sceneId}-performer`, sceneId, object: target,
    accepts: entry => dragTargets.includes(entry) && entry.object.visible,
    onDrop: entry => changeItem(entry.item),
  };

  return {
    dragTargets,
    dropZones: [dropZone],
    tapTargets,
    tapGuide: true,
    update(dt) {
      if (!pose) return;
      reactionTime = reducedMotion?.() ? reactionDuration : Math.min(reactionDuration, reactionTime + dt);
      pose(reactionTime / reactionDuration);
      if (reactionTime === reactionDuration) pose = null;
    },
  };
}
