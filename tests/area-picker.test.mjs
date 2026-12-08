import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { areas } from '../game.js';
import { renderAreaList } from '../core/area-picker.js';
import { createWorldManager } from '../core/world-manager.js';

class Element extends EventTarget {
  children = []; dataset = {}; attributes = new Map();
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name,value) { this.attributes.set(name,value); }
}
test('the picker lists both public areas with thumbnail and no mission badges', async () => {
  const list = new Element();
  list.ownerDocument = { createElement: () => new Element() };
  const selected = [];
  renderAreaList(list, { areas, current: 'flower-garden', select: id => selected.push(id) });
  assert.equal(list.children.length, 2);
  const card = list.children[0];
  assert.equal(card.dataset.area, 'flower-garden');
  assert.equal(card.attributes.get('aria-current'), 'location');
  assert.equal(card.children.length, 2);
  assert.equal(card.children[1].textContent, 'Flower Garden');
  assert.ok(card.children[0].src.endsWith('/flower-garden/flower-garden.jpg'));
  card.dispatchEvent(new Event('click'));
  const homeDecor = list.children[1];
  assert.equal(homeDecor.dataset.area, 'home-decor');
  assert.equal(homeDecor.children[1].textContent, 'Home Decor');
  assert.ok(homeDecor.children[0].src.endsWith('/home-decor/home-decor.jpg'));
  homeDecor.dispatchEvent(new Event('click'));
  assert.deepEqual(selected, ['flower-garden', 'home-decor']);
});
