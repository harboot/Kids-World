import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createDroneCamera } from '../core/drone-view.js';
import { SURFACE_GAP } from '../core/geometry.js';
import { PLAYER_ONLY_LAYER } from '../core/render-layers.js';
import { createView } from '../core/renderer.js';

async function javascriptModules(directory) {
  const files = await readdir(directory, { recursive: true });
  return files.filter(file => file.endsWith('.js')).map(file => new URL(file, directory));
}

test('Core is independent of the area implementations and registration entry', async () => {
  for (const url of await javascriptModules(new URL('../core/', import.meta.url))) {
    const source = await readFile(url, 'utf8');
    assert.doesNotMatch(source, /\b(?:from|import)\s*(?:\(\s*)?['"](?:\.\.\/)+(?:areas\/|game\.js['"])/, url.pathname);
  }
});

test('area modules leave visibility, the shared HUD, and Drone View to their owners', async () => {
  for (const url of await javascriptModules(new URL('../areas/', import.meta.url))) {
    const source = await readFile(url, 'utf8');
    assert.doesNotMatch(source, /['"](?:\.\.\/)+core\/(?:game|renderer|hud|drone-view|coordinate-picker|interaction-clearance)\.js['"]/, url.pathname);
    assert.doesNotMatch(source, /['"`]#?(?:objective|mission-(?:hud|summary|panel|list|hint|inventory|toast)(?:-text)?|drone-(?:panel|marker|coordinates))['"`]/, url.pathname);
    for (const value of Object.values(await import(url))) {
      if (typeof value?.load !== 'function' || typeof value.title !== 'string') continue;
      assert.equal(Object.hasOwn(value, 'show'), false, url.pathname);
      assert.equal(Object.hasOwn(value, 'hidden'), false, url.pathname);
    }
  }
});

test('context loss fences renderer calls and renderer disposal is idempotent', t => {
  let observed = 0;
  let resized = 0;
  let rendered = 0;
  let closed = 0;
  let loss = 0;
  mockViewEnvironment(t, class {
    observe() {}
    disconnect() { observed++; }
  });
  class Renderer {
    shadowMap = {};
    renderLists = { dispose() {} };
    setSize() { resized++; }
    setPixelRatio() {}
    render() { rendered++; }
    dispose() { closed++; }
  }
  const canvas = Object.assign(new EventTarget(), { clientWidth: 800, clientHeight: 400 });
  const view = createView({ ...THREE, WebGLRenderer: Renderer }, { game: {}, canvas, contextLost() { loss++; } });
  assert.equal(view.render(new THREE.Scene(), true), true);
  canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  window.dispatchEvent(new Event('resize'));
  assert.equal(view.render(new THREE.Scene(), true), false);
  view.dispose();
  view.dispose();
  assert.deepEqual([rendered, resized, observed, closed, loss], [1, 1, 1, 1, 1]);
});
