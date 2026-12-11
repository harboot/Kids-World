import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areas } from '../game.js';
import { renderAreaList } from '../core/area-picker.js';

class Element extends EventTarget {
  children = []; dataset = {}; attributes = new Map();
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name,value) { this.attributes.set(name,value); }
}
test('the picker shows public areas as text and displays scenes for the selected area', () => {
  const list = new Element();
  list.ownerDocument = { createElement: () => new Element() };
  const selected = [];
  const garden = areas['flower-garden'];
  renderAreaList(list, {
    areas: { ...areas, hidden: { ...garden, show: false } },
    currentArea: 'flower-garden', currentScene: 1,
    select: (...destination) => selected.push(destination),
  });
  const [sidebar, gallery] = list.children;
  const [title, scenes] = gallery.children;
  const [gardenButton, homeButton, wardrobeButton, townButton] = sidebar.children;
  const names = () => scenes.children.map(card => card.children.at(-1).textContent);
  const click = element => element.dispatchEvent(new Event('click'));

  assert.deepEqual(sidebar.children.map(button => button.textContent), [
    'Flower Garden', 'Home Decor', 'Wardrobe & Concert', 'Little Town',
  ]);
  assert.ok(sidebar.children.every(button => button.children.length === 0));
  assert.equal(gardenButton.attributes.get('aria-pressed'), 'true');
  assert.equal(title.textContent, 'Flower Garden');
  assert.deepEqual(names(), ['Rabbit Hill', 'Duck Pond', 'Windmill Meadow', 'Little Farm', 'Vegetable Garden']);
  assert.deepEqual(scenes.children.map(card => card.children[0].src), garden.scenes.map(scene => new URL('../' + scene.thumbnail, import.meta.url).href));
  assert.ok(scenes.children.every(card => card.children[0].src?.endsWith('.jpg')));
  assert.equal(scenes.children[1].attributes.get('aria-current'), 'location');
  click(scenes.children[1]);

  click(homeButton);
  assert.deepEqual(selected, [['flower-garden', 1]]);
  assert.equal(gardenButton.attributes.get('aria-pressed'), 'false');
  assert.equal(homeButton.attributes.get('aria-pressed'), 'true');
  assert.equal(title.textContent, 'Home Decor');
  assert.deepEqual(names(), ['Cozy Living Room', 'Cozy Bedroom', 'Cozy Kitchen', 'Storage & Bathroom']);
  assert.ok(scenes.children.every(card => card.children.length === 1 && !card.attributes.has('aria-current')));
  click(scenes.children[1]);

  click(wardrobeButton);
  assert.deepEqual(names(), ['Aria’s Wardrobe', 'Nova’s Wardrobe', 'Luma’s Wardrobe', 'Concert Stage']);
  click(scenes.children[3]);
  click(townButton);
  assert.deepEqual(names(), ['Burger Shop', 'Happy Teeth', 'Beauty Salon', 'Family Massage', 'Laundry']);
  assert.deepEqual(selected, [['flower-garden', 1], ['home-decor', 1], ['wardrobe-concert', 3]]);
});
