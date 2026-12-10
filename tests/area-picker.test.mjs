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
test('the picker groups public scenes, keeps area thumbnails and marks the current scene', () => {
  const list = new Element();
  list.ownerDocument = { createElement: () => new Element() };
  const selected = [];
  renderAreaList(list, {
    areas: { ...areas, hidden: { ...areas['flower-garden'], show: false } },
    currentArea: 'flower-garden', currentScene: 1,
    select: (...destination) => selected.push(destination),
  });
  assert.equal(list.children.length, 4);
  const [garden, home, wardrobe, town] = list.children;
  const [gardenHeader, gardenScenes] = garden.children;
  const [homeHeader, homeScenes] = home.children;
  const [wardrobeHeader, wardrobeScenes] = wardrobe.children;
  assert.equal(wardrobeHeader.children[1].textContent, 'Wardrobe & Concert');
  assert.ok(wardrobeHeader.children[0].src.endsWith('/wardrobe-concert/wardrobe-concert.jpg'));
  assert.deepEqual(wardrobeScenes.children.map(card => card.textContent), [
    'Aria’s Wardrobe', 'Nova’s Wardrobe', 'Luma’s Wardrobe', 'Concert Stage',
  ]);
  const [townHeader, townScenes] = town.children;
  assert.equal(townHeader.children[1].textContent, 'Little Town');
  assert.ok(townHeader.children[0].src.endsWith('/little-town/little-town.jpg'));
  assert.deepEqual(townScenes.children.map(card => card.textContent), [
    'Burger Shop', 'Happy Teeth', 'Beauty Salon', 'Family Massage', 'Café & Cake',
  ]);
  assert.equal(gardenHeader.children[1].textContent, 'Flower Garden');
  assert.ok(gardenHeader.children[0].src.endsWith('/flower-garden/flower-garden.jpg'));
  assert.equal(homeHeader.children[1].textContent, 'Home Decor');
  assert.ok(homeHeader.children[0].src.endsWith('/home-decor/home-decor.jpg'));
  assert.deepEqual(gardenScenes.children.map(card => card.textContent), [
    'Rabbit Hill', 'Duck Pond', 'Windmill Meadow', 'Little Farm', 'Vegetable Garden',
  ]);
  assert.deepEqual(homeScenes.children.map(card => card.textContent), ['Cozy Living Room', 'Cozy Bedroom', 'Cozy Kitchen', 'Storage & Bathroom']);
  assert.deepEqual([...gardenScenes.children, ...homeScenes.children, ...wardrobeScenes.children, ...townScenes.children].filter(
    card => card.attributes.get('aria-current') === 'location'
  ).map(card => card.textContent), ['Duck Pond']);
  gardenScenes.children[1].dispatchEvent(new Event('click'));
  homeScenes.children[1].dispatchEvent(new Event('click'));
  wardrobeScenes.children[3].dispatchEvent(new Event('click'));
  assert.deepEqual(selected, [['flower-garden', 1], ['home-decor', 1], ['wardrobe-concert', 3]]);
});
