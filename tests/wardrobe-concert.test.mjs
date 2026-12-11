import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
// Clothes now float between shelf and performer; the wrapped tap lets the flight land before returning.
const shelf = room => room.tapTargets.filter(target => target.item).map(target => {
  if (!target.landed) {
    const tap = target.onTap;
    target.onTap = () => { const done = tap(); room.update(.7); return done; };
    target.landed = true;
  }
  return target;
});
import { createDragDrop } from '../core/drag-drop.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createSceneStateManager } from '../core/scene-state.js';
import { createTapPicker } from '../core/tap-interactions.js';
import { sceneVerticalFov } from '../core/scene-framing.js';
import area from '../areas/wardrobe-concert/index.js';

test('wardrobe cameras and all performers fit within landscape scene margins', () => {
  const rooms = [['Aria'], ['Nova'], ['Luma']];
  const expectedCast = [...rooms, rooms.flat()];
  let wardrobeView;
  for (const [index, factory] of area.load().sceneFactories.entries()) {
    const scene = new THREE.Scene();
    const { config, unload } = factory.build({ THREE, scene });
    const view = [config.position, config.target, config.framing];
    if (index === 0) {
      assert.equal(config.framing.photoMagnification, 1.16);
      assert.ok(config.position[2] > 3.6);
      wardrobeView = view;
    } else if (index < rooms.length) {
      assert.deepEqual(view, wardrobeView);
    } else {
      assert.ok(config.position[2] > wardrobeView[0][2]);
    }

    for (const name of expectedCast.at(index)) {
      const performer = scene.getObjectByName(name);
      assert.ok(performer, name);
      const { min, max } = new THREE.Box3().setFromObject(performer);
      assert.ok(Math.abs(min.y) < 0.001, `${name} stands on the floor`);
      for (const aspect of [4 / 3, 16 / 9, 20 / 9]) {
        const camera = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, config.framing), aspect, .1, 30);
        camera.position.fromArray(config.position);
        camera.lookAt(...config.target);
        camera.updateMatrixWorld();
        for (const x of [min.x, max.x]) {
          for (const y of [min.y, max.y]) {
            for (const z of [min.z, max.z]) {
              const point = new THREE.Vector3(x, y, z).project(camera);
              assert.ok(Math.abs(point.x) < .88 && Math.abs(point.y) < .88, `${factory.id}: ${name} at ${aspect}`);
            }
          }
        }
      }
    }

    unload();
    for (const name of expectedCast.at(index)) assert.equal(scene.getObjectByName(name).children.length, 0);
  }
});

test('real wardrobe drags equip and return items, and the stage restores all three looks', () => {
  const camera = new THREE.PerspectiveCamera();
  const { sceneFactories } = area.load({ camera });
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) };
  function enter(factory) {
    const value = factory.build({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
    camera.position.fromArray(value.config.position);
    camera.fov = value.config.framing.verticalFov;
    camera.aspect = 16 / 9;
    camera.lookAt(...value.config.target);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    return value;
  }
  // Shelf items are tapped (through the real picker), never dragged.
  function gesture(entry, room) {
    const point = entry.pickObject.position.clone().project(camera);
    const hit = createTapPicker(THREE, camera)(room.tapTargets, canvas.getBoundingClientRect(), (point.x + 1) * 480, (1 - point.y) * 270, 8);
    assert.equal(hit?.target, entry);
    assert.ok(shelf(room).includes(hit.target) && hit.target.onTap(), entry.id);
  }

  const aria = enter(sceneFactories[0]);
  const [shirt, skirt, dress, bow, wand, shoes] = shelf(aria);
  const home = shirt.object.position.clone();
  assert.deepEqual(shirt.object.position, home);
  for (const entry of [shirt, skirt, bow, wand, shoes]) {
    gesture(entry, aria);
    assert.equal(entry.object.visible, false, entry.id);
  }
  gesture(dress, aria);
  assert.ok(aria.scene.getObjectByName('Aria').getObjectByName('fitted dress skirt'));
  assert.equal(shirt.object.visible, true);
  assert.equal(skirt.object.visible, true);
  gesture(shirt, aria);
  assert.equal(dress.object.visible, true);
  assert.equal(skirt.object.visible, false, 'the separates return after the dress');
  aria.unload();

  for (const index of [1, 2]) {
    const room = enter(sceneFactories[index]);
    for (const entry of shelf(room).slice(0, 6)) {
      gesture(entry, room);
      assert.equal(entry.object.visible, false, entry.id);
    }
    room.unload();
  }

  const stage = enter(area.load({ camera }).sceneFactories[3]);
  for (const [name, asset] of [['Aria', 'Magic wand'], ['Nova', 'Cherry handbag'], ['Luma', 'Sunshine umbrella']]) {
    assert.ok(stage.scene.getObjectByName(name).getObjectByName(asset));
  }
  assert.ok(stage.scene.getObjectByName('Aria').getObjectByName('Lavender skirt'));
  assert.ok(stage.scene.getObjectByName('Nova').getObjectByName('fitted dress skirt'));
  assert.ok(stage.scene.getObjectByName('Luma').getObjectByName('fitted dress skirt'));
  stage.unload();

  const revisited = enter(area.load({ camera }).sceneFactories[0]);
  assert.equal(shelf(revisited)[4].object.visible, false);
  assert.equal(shelf(revisited)[4].pickObject.visible, false);
  const wornWand = revisited.scene.getObjectByName('Aria').getObjectByName('Magic wand');
  const wandPoint = new THREE.Box3().setFromObject(wornWand).getCenter(new THREE.Vector3()).project(camera);
  const picked = createTapPicker(THREE, camera)(revisited.tapTargets, canvas.getBoundingClientRect(),
    (wandPoint.x + 1) * 480, (1 - wandPoint.y) * 270);
  assert.equal(picked?.target.id, 'color-hand');
  picked.target.onTap();
  assert.equal(shelf(revisited)[4].object.visible, false);
  revisited.tapTargets.find(target => target.id === 'return-aria-wand').onTap();revisited.update(1);
  assert.equal(shelf(revisited)[4].object.visible, true);
  assert.equal(revisited.scene.getObjectByName('Aria').getObjectByName('Magic wand'), undefined);
  revisited.unload();

  const changedStage = enter(sceneFactories[3]);
  assert.equal(changedStage.scene.getObjectByName('Aria').getObjectByName('Magic wand'), undefined);
  assert.ok(changedStage.scene.getObjectByName('Nova').getObjectByName('Cherry handbag'));
  changedStage.unload();

  const fresh = enter(area.load({ camera: new THREE.PerspectiveCamera() }).sceneFactories[3]);
  assert.equal(fresh.scene.getObjectByName('Nova').getObjectByName('Cherry handbag'), undefined);
  fresh.unload();
});

test('Aria reference room keeps all twenty-four rack targets reachable and poses after changes', () => {
  const [{ build }] = area.load().sceneFactories;
  let reduced = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const room = build({ THREE, scene, camera, reducedMotion: () => reduced });
  const { config } = room, dragTargets = shelf(room);
  assert.equal(dragTargets.length, 24);
  for (const slot of ['head', 'hand', 'footwear']) assert.equal(dragTargets.filter(entry => entry.item.slot === slot).length, 4);
  for (const [slot, count] of [['top', 6], ['bottom', 5]]) assert.equal(dragTargets.filter(entry => entry.item.slot === slot).length, count);
  const [shirt,, dress,,, shoes, jacket,,, boots] = dragTargets;
  const ariasRoot = scene.getObjectByName('Aria');
  const guide = scene.getObjectByName('Wardrobe placement guide');
  const width = 960;
  let height = 540;
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) };
  const pick = createTapPicker(THREE, camera);
  camera.position.fromArray(config.position);
  camera.lookAt(...config.target);
  camera.updateMatrixWorld();

  for (const aspect of [4 / 3, 16 / 9, 20 / 9]) {
    height = width / aspect;
    camera.aspect = aspect;
    camera.fov = sceneVerticalFov(aspect, config.framing);
    camera.updateProjectionMatrix();
    for (const item of dragTargets) {
      const screen = item.pickObject.position.clone().project(camera);
      assert.ok(Math.abs(screen.x) < .88 && Math.abs(screen.y) < .88, item.id);
      const hit = pick(room.tapTargets, canvas.getBoundingClientRect(), (screen.x + 1) * width / 2, (1 - screen.y) * height / 2, 8);
      assert.equal(hit?.target, item, item.id + ' is tappable on the shelf');
    }
  }

  shirt.onTap();
  const shoulder = ariasRoot.getObjectByName('leftShoulder');
  const rest = shoulder.rotation.z;
  room.update(.5);
  assert.ok(shoulder.rotation.z > rest + .2);
  room.update(.6);
  assert.ok(Math.abs(shoulder.rotation.z - rest) < .02, "pose eases back to rest");

  jacket.onTap();
  assert.equal(shirt.object.visible, true);
  assert.equal(jacket.object.visible, false);
  dress.onTap();
  assert.equal(jacket.object.visible, true);
  room.tapTargets.find(target => target.id === 'return-aria-dress').onTap();room.update(1);
  assert.equal(jacket.object.visible, false, 'removing a dress restores the newer jacket');

  shoes.onTap();
  boots.onTap();
  assert.equal(shoes.object.visible, true);
  assert.equal(boots.object.visible, false);
  reduced = true;
  shirt.onTap();
  const reducedShoulder = ariasRoot.getObjectByName('leftShoulder');
  room.update(.5);
  assert.equal(reducedShoulder.rotation.z, rest);
  room.unload();
});

test('Aria’s skirt covers its lining and the worn bow and wand face the camera', () => {
  const scene = new THREE.Scene();
  const room = area.load().sceneFactories[0].build({ THREE, scene });
  const aria = scene.getObjectByName('Aria');
  for (const style of ['skirt', 'bow', 'wand']) {
    shelf(room).find(target => target.item.style === style).onTap();
  }
  const skirt = new THREE.Box3().setFromObject(aria.getObjectByName('Lavender skirt'));
  assert.equal(aria.getObjectByName('shorts'), undefined);
  aria.traverse(object => {
    if (object.name === 'underwear leg') {
      const lining = new THREE.Box3().setFromObject(object);
      assert.ok(lining.min.y > skirt.min.y + .08);
    }
  });
  const bow = new THREE.Box3().setFromObject(aria.getObjectByName('Star bow'));
  assert.ok(bow.getCenter(new THREE.Vector3()).z > .11);
  const wand = aria.getObjectByName('Magic wand');
  const direction = new THREE.Vector3(0, 1, 0).transformDirection(wand.matrixWorld);
  assert.ok(direction.z > .35 && direction.y > .8);
  room.unload();
});

test('Aria cycles seven colors per item and the stage uses the selected color', () => {
  const viewport = new THREE.PerspectiveCamera();
  const { sceneFactories } = area.load({ camera: viewport });
  const room = sceneFactories[0].build({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
  const aria = room.scene.getObjectByName('Aria');
  const colorTarget = slot => room.tapTargets.find(target => target.id === `color-${slot}`);
  const wand = shelf(room).find(target => target.id === 'aria-wand');
  const wandColor = root => root.getObjectByName('Magic wand').children[0].material.color.getHex();
  assert.ok(colorTarget('top').object.visible, 'default tops can be recolored');
  assert.ok(colorTarget('top').onTap());
  wand.onTap();
  const first = wandColor(aria);
  const colors = new Set([first]);
  for (let i = 0; i < 6; i++) {
    assert.ok(colorTarget('hand').onTap());
    colors.add(wandColor(aria));
  }
  assert.equal(colors.size, 7);
  colorTarget('hand').onTap();
  assert.equal(wandColor(aria), first);

  for (const slot of ['top', 'bottom', 'head', 'footwear', 'dress']) {
    shelf(room).find(target => target.item.slot === slot).onTap();
    assert.ok(colorTarget(slot).object.visible);
    assert.ok(colorTarget(slot).onTap());
  }
  colorTarget('hand').onTap();
  assert.notEqual(wandColor(aria), first);
  const stage = sceneFactories[3].build({ THREE, scene: new THREE.Scene() });
  assert.equal(wandColor(stage.scene.getObjectByName('Aria')), wandColor(aria));
  stage.unload();
  room.unload();
});

test('Aria’s six controls are pickable and her poses, actions and idle animate the rig', () => {
  const camera = new THREE.PerspectiveCamera();
  let photo = false, reduced = false;
  const scene = new THREE.Scene();
  const room = area.load().sceneFactories[0].build({
    THREE, scene, camera, reducedMotion: () => reduced, isScenePhoto: () => photo,
  });
  const aria = scene.getObjectByName('Aria');
  const buttons = scene.getObjectByName('Aria pose and animation controls');
  const { config } = room;
  const tap = createTapPicker(THREE, camera);
  camera.position.fromArray(config.position);
  camera.lookAt(...config.target);
  camera.updateMatrixWorld();
  const targets = room.tapTargets.filter(target => target.id.startsWith('aria-action-'));
  assert.equal(targets.length, 6);
  for (const aspect of [4 / 3, 16 / 9, 20 / 9]) {
    camera.aspect = aspect;
    camera.fov = sceneVerticalFov(aspect, config.framing);
    camera.updateProjectionMatrix();
    room.update(0);
    const bounds = { width: 960, height: 960 / aspect, left: 0, top: 0 };
    for (const target of targets) {
      const point = target.object.position.clone().project(camera);
      assert.ok(Math.abs(point.x) < .91 && point.y > -.91, target.id);
      assert.equal(tap(room.tapTargets, bounds, (point.x + 1) * bounds.width / 2,
        (1 - point.y) * bounds.height / 2)?.target, target);
    }
  }

  const chest = aria.getObjectByName('chest');
  const head = aria.getObjectByName('head');
  room.update(.8);
  assert.notEqual(chest.scale.z, 1);
  room.update(8);
  assert.ok(Math.abs(head.rotation.y) > .15);
  const poses = targets.slice(0, 3).map(target => {
    target.onTap();
    room.update(.35);
    return chest.rotation.y;
  });
  assert.equal(new Set(poses).size, 3);
  const moves = targets.slice(3).map(target => {
    target.onTap();
    room.update(.65);
    return [chest.rotation.x, aria.getObjectByName('leftElbow').rotation.x];
  });
  assert.equal(new Set(moves.map(String)).size, 3);
  room.update(4);
  photo = true;
  reduced = true;
  room.update(.2);
  assert.equal(buttons.visible, false);
  assert.equal(chest.scale.z, 1);
  room.unload();
});

test('Aria’s Photo mode slides both cabinet assemblies one rug width and restores them', () => {
  let photo = false, reduced = false;
  const scene = new THREE.Scene();
  const room = area.load().sceneFactories[0].build({
    THREE, scene, isScenePhoto: () => photo, reducedMotion: () => reduced,
  });
  const left = scene.getObjectByName('Aria clothing cabinet');
  const right = scene.getObjectByName('Aria accessory cabinet');
  const shirt = shelf(room).find(target => target.id === 'aria-t_shirt');
  const shoes = shelf(room).find(target => target.id === 'aria-shoes');
  assert.equal(shirt.object.parent, left);
  assert.equal(shirt.pickObject.parent, left);
  assert.equal(scene.getObjectByName('Hanger for Gold T-shirt').parent, left);
  assert.equal(shoes.object.parent, right);
  assert.equal(room.tapTargets.find(target => target.id === 'return-aria-shoes').object.parent, right);
  const worldX = object => object.getWorldPosition(new THREE.Vector3()).x;
  const initial = [worldX(shirt.object), worldX(shoes.object)];

  photo = true;
  room.update(.26);
  assert.ok(left.position.x < 0 && left.position.x > -1.46);
  room.update(.26);
  assert.deepEqual([left.position.x, right.position.x], [-1.46, 1.46]);
  assert.ok(Math.abs(worldX(shirt.object) - initial[0] + 1.46) < 1e-8);
  assert.ok(Math.abs(worldX(shoes.object) - initial[1] - 1.46) < 1e-8);
  photo = false;
  room.update(.52);
  assert.deepEqual([worldX(shirt.object), worldX(shoes.object)], initial);

  reduced = true;
  photo = true;
  room.update(0);
  assert.deepEqual([left.position.x, right.position.x], [-1.46, 1.46]);
  room.unload();
});

test('Aria’s new accessories equip, recolor and sync to the stage', () => {
  const { sceneFactories } = area.load();
  const room = sceneFactories[0].build({ THREE, scene: new THREE.Scene() });
  const aria = room.scene.getObjectByName('Aria');
  const added = ['hair-tie', 'cap', 'tiara', 'umbrella', 'racket', 'mint-sneakers', 'sandals'];
  for (const id of added) {
    const entry = shelf(room).find(target => target.id === `aria-${id}`);
    assert.ok(entry.object.visible);
    entry.onTap();
    assert.equal(entry.object.visible, false);
    const slot = entry.item.slot;
    if (slot !== 'footwear') assert.ok(aria.getObjectByName(entry.item.name), entry.id);
    assert.ok(room.tapTargets.find(target => target.id === `color-${slot}`).onTap());
  }
  const stage = sceneFactories[3].build({ THREE, scene: new THREE.Scene() });
  const performer = stage.scene.getObjectByName('Aria');
  assert.ok(performer.getObjectByName('Gold tiara'));
  assert.ok(performer.getObjectByName('Mint tennis racket'));
  assert.ok(performer.getObjectByName('sandal sole'));
  stage.unload();
  room.unload();
});

test('Aria’s relaxed palms face inward and the held wand keeps its forward angle', () => {
  const scene = new THREE.Scene();
  const room = area.load().sceneFactories[0].build({ THREE, scene });
  const aria = scene.getObjectByName('Aria');
  aria.updateMatrixWorld(true);
  const palm = side => new THREE.Vector3(0, 0, 1)
    .transformDirection(aria.getObjectByName(`${side}Wrist`).matrixWorld);
  assert.ok(palm('left').x < -.9);
  assert.ok(palm('right').x > .9);
  const wand = shelf(room).find(target => target.id === 'aria-wand');
  wand.onTap();
  assert.ok(palm('left').x < -.9);
  const direction = new THREE.Vector3(0, 1, 0)
    .transformDirection(aria.getObjectByName('Magic wand').matrixWorld);
  assert.ok(direction.z > .35);
  room.unload();
});

test('Aria’s fitted headwear, grip and wardrobe audio stay connected to interactions', () => {
  const scene = new THREE.Scene();
  const played = [];
  const room = area.load().sceneFactories[0].build({
    THREE, scene, playCue: notes => played.push(notes),
  });
  const aria = scene.getObjectByName('Aria');
  const max = name => new THREE.Box3().setFromObject(aria.getObjectByName(name)).max;
  const equip = id => shelf(room).find(target => target.id === `aria-${id}`).onTap();
  const tap = id => room.tapTargets.find(target => target.id === id).onTap();

  assert.ok(room.music.bars.length > 0);
  const hairHeight = max('sculpted hair crown').y;
  equip('cap');
  assert.ok(max('sculpted hair crown').y < hairHeight);
  assert.ok(max('Lilac cap').z > max('sculpted hair crown').z);
  equip('tiara');
  assert.ok(max('Gold tiara').z > max('layered brushed hair').z);
  equip('wand');
  const wrist = aria.getObjectByName('rightWrist');
  const wand = aria.getObjectByName('Magic wand');
  const grip = wrist.worldToLocal(wand.getWorldPosition(new THREE.Vector3()));
  assert.ok(grip.distanceTo(new THREE.Vector3(.012, -.064, .038)) < .001);
  assert.ok(aria.getObjectByName('curled finger'));
  tap('color-hand');
  tap('aria-action-dance');
  tap('return-aria-wand');
  assert.equal(played.length, 6);
  assert.equal(new Set(played).size, 4);
  room.unload();
});

test('Nova and Luma have the full wardrobe controls, color, audio and Photo behavior', () => {
  const { sceneFactories } = area.load();
  for (const [index, id, name, itemId] of [[1, 'nova', 'Nova', 'nova-racket'], [2, 'luma', 'Luma', 'luma-umbrella']]) {
    const camera = new THREE.PerspectiveCamera();
    const scene = new THREE.Scene();
    const played = [];
    let photo = false;
    const room = sceneFactories[index].build({
      THREE, scene, camera, playCue: notes => played.push(notes), isScenePhoto: () => photo,
    });
    const actor = scene.getObjectByName(name);
    const controls = room.tapTargets.filter(entry => entry.id.startsWith(`${id}-action-`));
    assert.equal(controls.length, 6);
    assert.equal(shelf(room).length, 24);
    assert.equal(new Set(shelf(room).map(entry => entry.id)).size, 24);
    assert.ok(room.music.bars.length);
    for (const [slot, count] of [['top', 6], ['bottom', 5], ['dress', 1], ['head', 4], ['hand', 4], ['footwear', 4]]) {
      assert.equal(shelf(room).filter(entry => entry.item.slot === slot).length, count);
    }

    camera.position.fromArray(room.config.position);
    camera.lookAt(...room.config.target);
    camera.updateMatrixWorld();
    const bounds = { width: 960, height: 540, left: 0, top: 0 };
    const pickShelf = createTapPicker(THREE, camera);
    for (const aspect of [4 / 3, 16 / 9, 20 / 9]) {
      camera.aspect = aspect;
      camera.fov = sceneVerticalFov(aspect, room.config.framing);
      camera.updateProjectionMatrix();
      bounds.height = bounds.width / aspect;
      room.update(.1);
      for (const entry of shelf(room)) {
        const point = entry.pickObject.getWorldPosition(new THREE.Vector3()).project(camera);
        const hit = pickShelf(room.tapTargets, bounds, (point.x + 1) * bounds.width / 2, (1 - point.y) * bounds.height / 2, 8);
        assert.equal(hit?.target, entry, entry.id);
      }
    }

    const prop = shelf(room).find(entry => entry.id === itemId);
    prop.onTap();
    assert.equal(prop.object.visible, false);
    const color = root => root.getObjectByName(prop.item.name).children[0].material.color.getHex();
    const original = color(actor);
    room.tapTargets.find(entry => entry.id === 'color-hand').onTap();
    assert.notEqual(color(actor), original);
    const stage = sceneFactories[3].build({ THREE, scene: new THREE.Scene() });
    assert.equal(color(stage.scene.getObjectByName(name)), color(actor));
    stage.unload();

    controls.find(entry => entry.id.endsWith('-dance')).onTap();
    assert.equal(played.length, 3);
    photo = true;
    room.update(.52);
    assert.equal(scene.getObjectByName(`${name} clothing cabinet`).position.x, -1.46);
    assert.equal(scene.getObjectByName(`${name} accessory cabinet`).position.x, 1.46);
    assert.equal(scene.getObjectByName(`${name} pose and animation controls`).visible, false);
    room.unload();
  }
});

test('concert queues four speakers, snaps them apart below the stage and restores their layout', () => {
  const factory = area.load().sceneFactories[3];
  const build = () => factory.build({ THREE, scene: new THREE.Scene() });
  const stage = build();
  const queue = createObjectQueue(stage.objectQueue);
  assert.equal(queue.remaining, 18);
  assert.ok(stage.objectQueue.every(item => !item.object.visible));
  for (const aspect of [4 / 3, 16 / 9, 20 / 9]) {
    const view = stage.config;
    const camera = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, view.framing), aspect, .1, 40);
    camera.position.fromArray(view.position);
    camera.lookAt(...view.target);
    camera.updateMatrixWorld();
    stage.scene.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    for (const x of [-2.65, -1.05, 1.05, 2.65]) {
      const point = new THREE.Vector3(x, -.9, 2.14).project(camera);
      assert.ok(Math.abs(point.x) < .87 && point.y > -.84);
      ray.setFromCamera(point, camera);
      assert.ok(ray.intersectObject(queue.current.surface).length);
    }
  }
  const drop = { point: new THREE.Vector3(0, -.9, 2.14) };
  for (let count = 0; count < 4; count++) {
    assert.equal(queue.current.id, `concert-speaker-${count + 1}`);
    assert.ok(queue.place(queue.current, drop));
  }
  assert.equal(queue.current.id, 'concert-spotlight-1');
  const positions = stage.objectQueue.slice(0, 4).map(item => item.object.position.clone());
  for (const [index, position] of positions.entries()) {
    assert.equal(position.y, -.9);
    assert.ok(position.z > 1.98);
    for (const other of positions.slice(0, index)) {
      assert.ok(Math.abs(position.x - other.x) >= .60 - 1e-6 ||
        Math.abs(position.z - other.z) >= .46 - 1e-6);
    }
  }

  const state = createSceneStateManager();
  state.save('wardrobe-concert', factory.id, stage);
  queue.close();
  stage.unload();
  const revisit = build();
  state.restore('wardrobe-concert', factory.id, revisit);
  const restored = createObjectQueue(revisit.objectQueue);
  assert.equal(restored.remaining, 14);
  assert.ok(revisit.objectQueue.slice(0, 4).every(item => item.object.visible));
  assert.deepEqual(revisit.objectQueue.slice(0, 4).map(item => item.object.position), positions);
  restored.close();
  revisit.unload();
});

test('the concert trio holds distinct poses and waves one performer at a time', () => {
  let reduced = false;
  const scene = new THREE.Scene();
  const stage = area.load().sceneFactories[3].build({ THREE, scene, reducedMotion: () => reduced });
  const trio = ['Aria', 'Nova', 'Luma'].map(name => scene.getObjectByName(name));
  const elbow = () => trio.map(actor => actor.getObjectByName('leftElbow').rotation.x);
  const wrists = () => trio.map(actor => actor.getObjectByName('leftWrist').rotation.y);
  const rest = elbow();
  assert.equal(new Set(rest).size, 3);
  const inward = wrists();
  const chest = trio[0].getObjectByName('chest');
  const scale = chest.scale.z;
  stage.update(.7);
  assert.notEqual(chest.scale.z, scale);
  stage.update(4.1);
  assert.ok(wrists()[0] > inward[0] + .5);
  assert.deepEqual(wrists().slice(1), inward.slice(1));
  stage.update(3.8);
  assert.ok(wrists()[1] > inward[1] + .5);
  stage.update(3.8);
  assert.ok(wrists()[2] > inward[2] + .5);
  reduced = true;
  stage.update(.1);
  assert.deepEqual(elbow(), rest);
  assert.equal(chest.scale.z, 1);
  stage.unload();
});

test('placed concert speakers track a high grip and stay in their lane when dragged far away', () => {
  const stage = area.load().sceneFactories[3].build({ THREE, scene: new THREE.Scene() });
  const queue = createObjectQueue(stage.objectQueue);
  assert.ok(queue.place(queue.current, { point: new THREE.Vector3(-1, -.9, 2.15) }));
  const speaker = stage.dragTargets[0].object;
  const config = stage.config;
  const camera = new THREE.PerspectiveCamera(config.framing.verticalFov, 16 / 9, .1, 30);
  camera.position.fromArray(config.position);
  camera.lookAt(...config.target);
  camera.updateMatrixWorld();
  const bounds = { left: 0, top: 0, width: 960, height: 540 };
  const drag = createDragDrop(THREE, { camera, canvas: { getBoundingClientRect: () => bounds } });
  drag.setScene(config.id, stage.dragTargets, stage.dropZones);
  function pointer(x, y, z) {
    const point = new THREE.Vector3(x, y, z).project(camera);
    return { clientX: (point.x + 1) * 480, clientY: (1 - point.y) * 270, pointerType: 'touch' };
  }
  drag.prepare(pointer(-1, -.38, 2.35));
  assert.ok(drag.move(pointer(1.2, -.38, 2.35)));
  assert.ok(Math.abs(speaker.position.x - 1.2) < .05);
  const beyond = pointer(1.7, -.38, .55);
  assert.ok(drag.move(beyond));
  const preview = speaker.position.clone();
  assert.ok(preview.x > 1.5);
  assert.ok(preview.z >= 1.98);
  assert.equal(preview.y, -.9);
  assert.ok(drag.finish(beyond));
  assert.deepEqual(speaker.position, preview);
  queue.close();
  stage.unload();
});

test('curtains, backdrop and floor cycle through five independent motifs and restore the selection', () => {
  const factory = area.load().sceneFactories[3];
  const stage = factory.build({ THREE, scene: new THREE.Scene() });
  const { config } = stage;
  const camera = new THREE.PerspectiveCamera(config.framing.verticalFov, 16 / 9, .1, 30);
  camera.position.fromArray(config.position);
  camera.lookAt(...config.target);
  camera.updateMatrixWorld();
  const bounds = { left: 0, top: 0, width: 960, height: 540 };
  const pick = createTapPicker(THREE, camera);
  const clickable = [
    ['curtain', [4.25,1.65,-2.42]], ['backdrop', [0,1.92,-2.82]], ['floor', [.67,.001,1.10]],
  ];
  for (const [part, position] of clickable) {
    const id = `concert-motif-${part}`;
    const target = stage.tapTargets.find(entry => entry.id === id);
    const projected = new THREE.Vector3(...position).project(camera);
    assert.equal(pick(stage.tapTargets, bounds, (projected.x + 1) * 480, (1 - projected.y) * 270)?.target.id, id);
    const mesh = target.object.isMesh ? target.object : target.object.children[0];
    const signature = () => Buffer.from(mesh.material.map.image.data).toString('base64');
    const initial = signature();
    const motifSet = new Set([initial]);
    for (let index = 0; index < 4; index++) {
      target.onTap();
      motifSet.add(signature());
    }
    assert.equal(motifSet.size, 5);
    target.onTap();
    assert.equal(signature(), initial);
  }
  stage.tapTargets[0].onTap();
  stage.tapTargets[2].onTap();
  stage.tapTargets[2].onTap();
  assert.deepEqual(stage.captureState(), {
    curtain: 1, backdrop: 0, floor: 2, powered: false, decor: { logo: 0, panels: [0, 0], stars: [0, 0] }, extras: { message: 0 },
  });
  const queue = createObjectQueue(stage.objectQueue);
  const states = createSceneStateManager();
  states.save('wardrobe-concert', factory.id, stage);
  queue.close();
  const revisit = factory.build({ THREE, scene: new THREE.Scene() });
  states.restore('wardrobe-concert', factory.id, revisit);
  assert.deepEqual(revisit.captureState(), stage.captureState());
  revisit.unload();
  stage.unload();
});

test('concert mounts four working spotlights and places three non-rotating microphone stands', () => {
  const factory = area.load().sceneFactories[3];
  const scene = new THREE.Scene();
  const stage = factory.build({ THREE, scene });
  const queue = createObjectQueue(stage.objectQueue);
  assert.equal(stage.config.framing.photoMagnification, 1.16);
  const beams = scene.getObjectByName('Stage spotlight beams').children.filter(object => object.isSpotLight);
  assert.equal(beams.length, 4);
  assert.ok(beams.every(light => !light.visible && !light.castShadow));
  for (const x of [-2.4, -1, 1, 2.4]) {
    assert.ok(queue.place(queue.current, { point: new THREE.Vector3(x, -.9, 2.14) }));
  }
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  for (const aspect of [4 / 3, 16 / 9, 20 / 9]) {
    const { config } = stage;
    const camera = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, config.framing), aspect, .1, 40);
    camera.position.fromArray(config.position);
    camera.lookAt(...config.target);
    camera.updateMatrixWorld();
    const point = new THREE.Vector3(1.06, 2.98, -1.05).project(camera);
    assert.ok(Math.abs(point.x) < .88 && point.y < .90);
    ray.setFromCamera(point, camera);
    assert.ok(ray.intersectObject(queue.current.surface).length);
  }

  for (let i = 0; i < 4; i++) {
    assert.equal(queue.current.id, `concert-spotlight-${i + 1}`);
    assert.ok(queue.place(queue.current, { point: new THREE.Vector3(.9, 2.98, -1.05) }));
  }
  stage.update(.016);
  assert.ok(beams.every(light => !light.visible));
  stage.tapTargets.find(target => target.id === 'power-concert-spotlight-1').onTap();
  stage.update(.016);
  assert.ok(beams.every(light => light.visible && light.position.y > light.target.position.y));
  assert.equal(new Set(beams.map(light => light.position.x)).size, 4);
  for (let i = 0; i < 3; i++) {
    assert.equal(queue.current.id, `concert-microphone-${i + 1}`);
    assert.ok(queue.place(queue.current, { point: new THREE.Vector3(0, .004, .86) }));
  }
  assert.equal(queue.remaining, 7);
  const stands = stage.dragTargets.filter(entry => entry.id.startsWith('concert-microphone'));
  assert.ok(stands.every(entry => entry.object.visible && entry.object.rotation.y === 0 && !entry.onRotate));
  assert.equal(new Set(stands.map(entry => entry.object.position.toArray().join(','))).size, 3);
  queue.close();
  stage.unload();
});

test('any device switches the entire stage, changes music and restores power on revisit', () => {
  const factory = area.load().sceneFactories[3];
  const scene = new THREE.Scene();
  const cues = [], scores = [];
  const stage = factory.build({
    THREE, scene, playCue: notes => cues.push(notes), setSceneMusic: score => scores.push(score),
  });
  const standby = stage.music;
  const queue = createObjectQueue(stage.objectQueue);
  for (let i = 0; i < 4; i++) {
    assert.ok(queue.place(queue.current, { point: new THREE.Vector3(0, .02, 2.14) }));
  }
  assert.equal(cues.length, 4);
  assert.ok(cues.every(cue => cue === cues[0]));

  const speaker = stage.tapTargets.find(target => target.id === 'power-concert-speaker-1');
  speaker.onTap();
  const show = stage.music;
  assert.notEqual(show, standby);
  assert.ok(show.beat < standby.beat && show.rhythm.length);
  assert.equal(scores.at(-1), show);
  assert.notEqual(cues.at(-1), cues[0]);

  for (let i = 0; i < 4; i++) {
    assert.ok(queue.place(queue.current, { point: new THREE.Vector3(0, 2.98, -1.04) }));
  }
  const fixtures = stage.tapTargets.filter(target => target.id.startsWith('power-concert-spotlight'));
  const beams = scene.getObjectByName('Stage spotlight beams').children.filter(object => object.isSpotLight);
  const mounts = fixtures.map(target => target.object.position.clone());
  const woofer = speaker.object.getObjectByName('Speaker moving woofer');
  stage.update(.35);
  assert.ok(beams.every(light => light.visible));
  assert.equal(new Set(beams.map(light => light.target.position.toArray().join(','))).size, 4);
  assert.deepEqual(fixtures.map(target => target.object.position), mounts);
  assert.notEqual(woofer.scale.x, 1);

  fixtures[1].onTap();
  assert.ok(beams.every(light => !light.visible));
  assert.equal(woofer.scale.x, 1);
  assert.equal(stage.music, standby);
  assert.equal(scores.at(-1), standby);
  const offCue = cues.at(-1);

  fixtures[0].onTap();
  assert.ok(beams.every(light => light.visible));
  assert.notEqual(cues.at(-1), offCue);
  const backdrop = stage.tapTargets.find(target => target.id === 'concert-motif-backdrop');
  backdrop.onTap();
  assert.notEqual(cues.at(-1), cues.at(-2));

  const states = createSceneStateManager();
  states.save('wardrobe-concert', factory.id, stage);
  const rebuilt = factory.build({ THREE, scene: new THREE.Scene() });
  states.restore('wardrobe-concert', factory.id, rebuilt);
  assert.equal(rebuilt.captureState().powered, true);
  assert.equal(rebuilt.music, show);
  assert.equal(rebuilt.captureState().backdrop, 1);
  rebuilt.unload();
  queue.close();
  stage.unload();
});

test('performers dance with stage power and respond individually to actual character taps', () => {
  const scene = new THREE.Scene();
  const played = [];
  let reduced = false;
  const stage = area.load().sceneFactories[3].build({
    THREE, scene, playCue: notes => played.push(notes), reducedMotion: () => reduced,
  });
  const trio = ['Aria', 'Nova', 'Luma'].map(name => scene.getObjectByName(name));
  const queue = createObjectQueue(stage.objectQueue);
  assert.ok(queue.place(queue.current, { point: new THREE.Vector3(-2.65, -.9, 2.1) }));
  const switchPower = stage.tapTargets.find(target => target.id === 'power-concert-speaker-1').onTap;
  const legAngles = actor => ['leftKnee', 'rightKnee'].map(name => actor.getObjectByName(name).rotation.x);
  const sampledKnees = () => trio.map(legAngles);
  stage.update(.4);
  assert.deepEqual(sampledKnees(), [[0,0],[0,0],[0,0]]);
  switchPower();
  stage.update(.53);
  const dance = sampledKnees();
  assert.ok(dance.every(pair => pair.some(angle => angle > 0)));
  assert.ok(dance.every(pair => pair.some(angle => angle === 0)));
  assert.equal(new Set(dance.map(String)).size, 3);
  switchPower();
  stage.update(.4);
  assert.deepEqual(sampledKnees(), [[0,0],[0,0],[0,0]]);

  const { config } = stage;
  const camera = new THREE.PerspectiveCamera(config.framing.verticalFov, 16 / 9, .1, 30);
  camera.position.fromArray(config.position);
  camera.lookAt(...config.target);
  camera.updateMatrixWorld();
  const pick = createTapPicker(THREE, camera);
  const bounds = { left: 0, top: 0, width: 960, height: 540 };
  const tests = [
    ['aria', 'chest', 'x', value => value > .22],
    ['nova', 'leftShoulder', 'x', value => value < -.55],
    ['luma', 'leftWrist', 'y', value => value > -.95],
  ];
  const cues = new Set();
  for (const [index, [id, joint, axis, check]] of tests.entries()) {
    const performer = trio[index];
    const point = new THREE.Vector3(performer.position.x, 1.25, .03).project(camera);
    const target = pick(stage.tapTargets, bounds, (point.x + 1) * 480, (1 - point.y) * 270)?.target;
    assert.equal(target?.id, `concert-performer-${id}`);
    target.onTap();
    cues.add(played.at(-1));
    stage.update(.78);
    assert.ok(check(performer.getObjectByName(joint).rotation[axis]), id);
    stage.update(2);
  }
  assert.equal(cues.size, 3);

  switchPower();
  reduced = true;
  stage.update(.45);
  assert.deepEqual(sampledKnees(), [[0,0],[0,0],[0,0]]);
  queue.close();
  stage.unload();
});

test('the concert box adds five positionable props with independent, persistent interactions', () => {
  const factory = area.load().sceneFactories[3];
  const scene = new THREE.Scene();
  let reduced = false;
  const cues = [];
  const stage = factory.build({ THREE, scene, reducedMotion: () => reduced, playCue: notes => cues.push(notes) });
  const queue = createObjectQueue(stage.objectQueue);
  for (let i = 0; i < 11; i++) {
    const position = i < 4 ? [0, -.9, 2.14] : i < 8 ? [0, 2.98, -1.05] : [0, .004, .86];
    assert.ok(queue.place(queue.current, { point: new THREE.Vector3(...position) }));
  }
  const ids = ['logo-1', 'panel-1', 'panel-2', 'star-1', 'star-2'];
  const targets = ids.map(id => stage.tapTargets.find(target => target.id === `interact-concert-decor-${id}`));
  for (const [index, id] of ids.entries()) {
    assert.equal(queue.current.id, `concert-decor-${id}`);
    const position = [[0, .004, -2.2], [-3, .004, -2.2], [3, .004, -2.2], [-2, 3.1, -.78], [2, 3.1, -.78]][index];
    assert.ok(queue.place(queue.current, { point: new THREE.Vector3(...position) }));
  }
  assert.equal(queue.remaining, 2);
  assert.equal(targets[0].object.position.x, 0);
  assert.ok(targets[1].object.position.x < 0 && targets[2].object.position.x > 0);
  assert.ok(targets.slice(0, 3).every(target => target.object.position.y < .01), 'the logo and panels stand on the stage');
  assert.ok(targets.slice(3).every(target => target.object.position.z > -.9 && target.object.position.y > 3), 'stars hang on their own rail in front of the spotlights');
  assert.ok(targets[3].object.position.x < 0 && targets[4].object.position.x > 0);

  const { config } = stage;
  const camera = new THREE.PerspectiveCamera(config.framing.verticalFov, 16 / 9, .1, 30);
  camera.position.fromArray(config.position);
  camera.lookAt(...config.target);
  camera.updateMatrixWorld();
  const bounds = { left: 0, top: 0, width: 960, height: 540 };
  const pick = createTapPicker(THREE, camera);
  const focus = [
    [.20,1.17,-2.09], [-3,1.0,-2.1], [3,1.0,-2.1], [-2,2.57,-.78], [2,2.57,-.78],
  ];
  for (const [index, position] of focus.entries()) {
    const point = new THREE.Vector3(...position).project(camera);
    const target = pick(stage.tapTargets, bounds, (point.x + 1) * 480, (1 - point.y) * 270)?.target;
    assert.equal(target?.id, targets[index].id);
    target.onTap();
  }
  targets[2].onTap();
  const swivel = targets[3].object.getObjectByName('Star swivel');
  stage.update(.3);
  assert.ok(swivel.rotation.y > .6);
  stage.update(1);
  assert.equal(swivel.rotation.y, Math.PI / 3);
  assert.deepEqual(stage.captureState().decor, { logo: 1, panels: [1, 2], stars: [1, 1] });
  assert.ok(cues.length >= 5);

  reduced = true;
  targets[3].onTap();
  stage.update(0);
  assert.equal(swivel.rotation.y, 2 * Math.PI / 3);
  const states = createSceneStateManager();
  states.save('wardrobe-concert', factory.id, stage);
  const revisit = factory.build({ THREE, scene: new THREE.Scene() });
  states.restore('wardrobe-concert', factory.id, revisit);
  assert.deepEqual(revisit.captureState().decor, stage.captureState().decor);
  revisit.unload();
  queue.close();
  stage.unload();
});

test('the last two concert props pop bubbles and cycle a persistent Encore display', () => {
  const factory = area.load().sceneFactories[3];
  const scene = new THREE.Scene();
  const cues = [];
  const stage = factory.build({ THREE, scene, playCue: cue => cues.push(cue) });
  const queue = createObjectQueue(stage.objectQueue);
  for (let i = 0; i < 16; i++) {
    const zone = queue.current.surface;
    scene.updateMatrixWorld(true);
    const point = zone.getWorldPosition(new THREE.Vector3());
    assert.ok(queue.place(queue.current, { point }));
  }
  assert.equal(queue.current.id, 'concert-bubble-machine');
  assert.ok(queue.place(queue.current, { point: new THREE.Vector3(-3.1, .004, .8) }));
  assert.equal(queue.current.id, 'concert-encore-board');
  assert.ok(queue.place(queue.current, { point: new THREE.Vector3(3.1, .004, .8) }));
  assert.equal(queue.remaining, 0);

  const machine = stage.tapTargets.find(target => target.id === 'interact-concert-bubble-machine');
  const sign = stage.tapTargets.find(target => target.id === 'interact-concert-encore-board');
  assert.ok(machine.object.position.x < 0 && sign.object.position.x > 0);
  const camera = new THREE.PerspectiveCamera(stage.config.framing.verticalFov, 16 / 9, .1, 40);
  camera.position.fromArray(stage.config.position);
  camera.lookAt(...stage.config.target);
  camera.updateMatrixWorld();
  const pick = createTapPicker(THREE, camera);
  const bounds = { left: 0, top: 0, width: 960, height: 540 };
  function pointedAt(position) {
    const point = position.clone().project(camera);
    return pick(stage.tapTargets, bounds, (point.x + 1) * 480, (1 - point.y) * 270)?.target;
  }

  assert.equal(pointedAt(machine.object.position.clone().add(new THREE.Vector3(0, .25, .24))), machine);
  machine.onTap();
  const first = stage.tapTargets.find(target => target.id === 'pop-concert-bubble-1');
  const y = first.object.position.y;
  stage.update(.32);
  assert.ok(first.object.position.y > y);
  const bubble = pointedAt(first.object.position);
  assert.ok(bubble?.id.startsWith('pop-concert-bubble-'));
  bubble.onTap();
  assert.equal(bubble.object.visible, false);
  assert.equal(bubble.onTap(), false);
  assert.ok(cues.length >= 20);

  assert.equal(pointedAt(sign.object.position.clone().add(new THREE.Vector3(0, .74, .1))), sign);
  assert.ok(sign.object.getObjectByName('Encore Heart').visible);
  sign.onTap();
  assert.ok(sign.object.getObjectByName('Encore Star').visible);
  sign.onTap();
  assert.ok(sign.object.getObjectByName('Encore lettering').visible);
  const state = createSceneStateManager();
  state.save('wardrobe-concert', factory.id, stage);
  const revisit = factory.build({ THREE, scene: new THREE.Scene() });
  state.restore('wardrobe-concert', factory.id, revisit);
  assert.ok(revisit.scene.getObjectByName('Encore lettering').visible);
  assert.equal(revisit.captureState().extras.message, 2);
  assert.ok(revisit.tapTargets.filter(target => target.id.startsWith('pop-concert-bubble-'))
    .every(target => !target.object.visible));
  revisit.unload();
  queue.close();
  stage.unload();
});

test('the layered stage top fits all three performers and recolors only the jacket', () => {
  const { sceneFactories } = area.load();
  for (const [index, id, name] of [[0, 'aria', 'Aria'], [1, 'nova', 'Nova'], [2, 'luma', 'Luma']]) {
    const room = sceneFactories[index].build({ THREE, scene: new THREE.Scene() });
    const item = shelf(room).find(target => target.id === `${id}-stage-jacket`);
    assert.ok(item.onTap());
    const actor = room.scene.getObjectByName(name);
    const color = part => actor.getObjectByName(part).material.color.getHex();
    const jacket = color('Open jacket shell');
    const white = color('White crop tee');
    const tee = actor.getObjectByName('White crop tee');
    const bounds = new THREE.Box3().setFromObject(tee);
    for (const angle of [-.2, 0, .2]) {
      const direction = new THREE.Vector3(-angle, 0, -1).normalize();
      for (const x of [-.045, 0, .045]) {
        for (const height of [.25, .5, .68]) {
          const y = THREE.MathUtils.lerp(bounds.min.y, bounds.max.y, height);
          const ray = new THREE.Raycaster(new THREE.Vector3(x + 2 * angle, y, 2), direction);
          assert.equal(ray.intersectObject(actor, true)[0]?.object, tee, name);
        }
      }
    }
    room.tapTargets.find(target => target.id === 'color-top').onTap();
    assert.notEqual(color('Open jacket shell'), jacket);
    assert.equal(color('White crop tee'), white);
    room.unload();
  }
  const stage = sceneFactories[3].build({ THREE, scene: new THREE.Scene() });
  for (const name of ['Aria', 'Nova', 'Luma']) {
    assert.ok(stage.scene.getObjectByName(name).getObjectByName('Open jacket shell'));
  }
  stage.unload();
});

test('the concert audience is cheap instanced decoration that only moves while powered', () => {
  const scene = new THREE.Scene();
  const stage = area.load().sceneFactories[3].build({ THREE, scene });
  const crowd = scene.getObjectByName('Concert audience');
  assert.ok(crowd.children.length <= 6 && crowd.children.every(mesh => mesh.isInstancedMesh && mesh.count >= 30));
  assert.ok(!stage.tapTargets.some(target => crowd.getObjectById(target.object.id)));
  const head = crowd.getObjectByName('Audience head');
  const before = head.instanceMatrix.array.slice(0, 16).join();
  stage.update(.3);
  assert.equal(head.instanceMatrix.array.slice(0, 16).join(), before);
  stage.tapTargets.find(target => target.id.startsWith('power-')).onTap();
  stage.update(.3);
  assert.notEqual(head.instanceMatrix.array.slice(0, 16).join(), before);
  stage.unload();
});

test('spotlights slide along their rail and the four stage props can stand anywhere on the stage', () => {
  const stage = area.load().sceneFactories[3].build({ THREE, scene: new THREE.Scene() });
  const drop = (id, x, y, z) => {
    const target = stage.dragTargets.find(entry => entry.id === id);
    const zone = stage.dropZones.find(entry => entry.accepts(entry.object && target));
    target.object.visible = true;
    assert.ok(zone.onDrop(target, { point: new THREE.Vector3(x, y, z) }), id);
    return target.object.position;
  };
  assert.equal(drop('concert-spotlight-1', 1.37, 2.98, -1.05).x, 1.37);
  const next = drop('concert-spotlight-2', 1.4, 2.98, -1.05);
  assert.ok(Math.abs(next.x - 1.37) >= .44 - 1e-6 && next.y === 2.98 && next.z === -1.09);
  const star = drop('concert-decor-star-1', .5, 3.1, -.78);
  assert.deepEqual([star.x, star.z], [.5, -.78]);
  for (const id of ['concert-decor-logo-1', 'concert-decor-panel-1', 'concert-bubble-machine', 'concert-encore-board']) {
    const point = drop(id, 1.2, .004, -1.3);
    assert.ok(point.x < 4.45 && point.z <= 1.62 && point.z >= -2.62 && point.y === .004, id);
  }
  stage.unload();
});
