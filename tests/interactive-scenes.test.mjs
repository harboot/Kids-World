import test from 'node:test';
import assert from 'node:assert/strict';
import { createInteractiveSceneManager, validateInteractiveScenes } from '../core/interactive-scenes.js';
import { createFadeTransition } from '../core/cinematic.js';
import { createGardenScenes } from '../areas/flower-garden/garden-scenes.js';

test('ten garden scenes, unique IDs and finite fixed camera poses', () => {
  const scenes = createGardenScenes(() => 0);
  assert.equal(scenes.length, 10);
  assert.equal(scenes[0].id, 'rabbit-hill');
  assert.equal(validateInteractiveScenes(scenes), scenes);
  assert.throws(() => validateInteractiveScenes([scenes[0], scenes[0]]), TypeError);
  assert.throws(() => validateInteractiveScenes([{ id: 'x', position: [0,0,0], target: [0,0,0] }]), TypeError);
});

test('scene switching is deferred until black, wraps, and ignores repeated inputs', () => {
  let opacity = 0;
  const applied = [];
  const fade = createFadeTransition({ setOpacity: value => { opacity = value; } });
  const manager = createInteractiveSceneManager({ fade, applyCamera: scene => applied.push([scene.id, opacity]) });
  manager.mount(createGardenScenes(() => 0));
  assert.equal(manager.index, 0);
  assert.equal(manager.navigate(-1), true);
  assert.equal(manager.navigate(1), false);
  assert.equal(manager.index, 0);
  fade.update(.25);
  assert.equal(manager.index, 9);
  assert.deepEqual(applied[1], ['balloon-park', 1]);
  fade.update(.35);
  assert.equal(manager.navigate(1), true);
  fade.update(.25);
  assert.equal(manager.index, 0);
  fade.update(.35);
  manager.navigate(1);
  manager.clear();
  fade.update(1);
  assert.equal(manager.active, false);
  assert.equal(manager.current, null);
  assert.equal(manager.navigate(1), false);
  assert.equal(opacity, 0);
  manager.mount(createGardenScenes(() => 0));
  assert.equal(manager.index, 0);
});
