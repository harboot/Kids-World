import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';
import { validateTapTargets } from '../core/tap-interactions.js';
import { validateDragTargets } from '../core/drag-drop.js';
test('Rabbit Hill exposes three rabbits and three planted carrots in an independent scene', () => {
  const controller = new AbortController();
  const hill = createRabbitHillScene(THREE,{touch:false,signal:controller.signal,reducedMotion:()=>false,playCue:()=>{}});
  validateTapTargets(hill.tapTargets,[hill.config]);
  validateDragTargets(hill.dragTargets,hill.dropZones,[hill.config]);
  assert.equal(hill.tapTargets.filter(t=>/^rabbit-\d+$/.test(t.id)).length,3);
  assert.equal(hill.dragTargets.filter(t=>/^rabbit-carrot-\d+$/.test(t.id)).length,3);
  hill.update(.016);
  hill.reset();
  controller.abort();
});
