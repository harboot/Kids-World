import test from 'node:test';
import assert from 'node:assert/strict';
import { createInteractiveSceneManager, validateInteractiveScenes } from '../core/interactive-scenes.js';
import { createFadeTransition } from '../core/cinematic.js';
const scenesFixture = () => Array.from({length: 3}, (_, i) => ({id: 'scene-'+i, position:[0,3,8],target:[0,0,i]}));

test('independent scene fixtures, unique IDs and finite fixed camera poses', () => {
  const scenes = scenesFixture();
  assert.equal(scenes.length, 3);
  assert.equal(scenes[0].id, 'scene-0');
  assert.equal(validateInteractiveScenes(scenes), scenes);
  assert.throws(() => validateInteractiveScenes([scenes[0], scenes[0]]), TypeError);
  assert.throws(() => validateInteractiveScenes([{ id: 'x', position: [0,0,0], target: [0,0,0] }]), TypeError);
});

test('scene switching is deferred until black, wraps, and ignores repeated inputs', () => {
  let opacity = 0;
  const applied = [];
  const fade = createFadeTransition({ setOpacity: value => { opacity = value; } });
  const manager = createInteractiveSceneManager({ fade, applyCamera: scene => applied.push([scene.id, opacity]) });
  manager.mount(scenesFixture());
  assert.equal(manager.index, 0);
  assert.equal(manager.navigate(-1), true);
  assert.equal(manager.navigate(1), false);
  assert.equal(manager.index, 0);
  fade.update(.25);
  assert.equal(manager.index, 2);
  assert.deepEqual(applied[1], ['scene-2', 1]);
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
  manager.mount(scenesFixture());
  assert.equal(manager.index, 0);
});

test('lazy navigation resolves only at black and preserves the current scene on failure', () => {
  let opacity=0;
  const attempted=[], errors=[];
  const fade=createFadeTransition({setOpacity:v=>{opacity=v;}});
  const entries=scenesFixture().map(config=>({id:config.id,build:()=>config}));
  const manager=createInteractiveSceneManager({fade,applyCamera(){},
    resolveScene(entry){attempted.push([entry.id,opacity]);if(entry.id==='scene-1')throw Error('failed');return entry.build();},
    onError:error=>errors.push(error.message)});
  manager.mount(entries);
  manager.navigate(1);
  assert.equal(attempted.length,1);
  fade.update(.25);
  assert.deepEqual(attempted,[['scene-0',0],['scene-1',1]]);
  assert.equal(manager.current.id,'scene-0');
  assert.deepEqual(errors,['failed']);
  fade.update(.35);
  manager.navigate(-1);
  fade.update(.25);
  assert.equal(manager.current.id,'scene-2');
});
