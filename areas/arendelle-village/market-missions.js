import { PLAYER_ONLY_LAYER } from '../../core/render-layers.js';
import { SHOPS } from './buildings.js';

const oak = 0x74503a;
const timber = 0xb68052;
const tapCue = [[65, { duration: 0.12, level: 0.14 }]];
const bakeDuration = 3;
const successCue = [[72, { duration: 0.17, level: 0.15 }], [79, { duration: 0.28, level: 0.13 }, 0.11]];

function shopInterior(shop, { width, depth, yaw }) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const contains = player => {
    const dx = player.x - shop.position.x;
    const dz = player.z - shop.position.z;
    return Math.abs(dx * cos - dz * sin) < width / 2 && Math.abs(dx * sin + dz * cos) < depth / 2;
  };
  return {
    contains,
    station(x, z, anchorY, radius = 1.55) {
      return { x: shop.position.x + x * cos + z * sin, z: shop.position.z - x * sin + z * cos,
        anchorY: shop.position.y + anchorY, radius, reachable: contains };
    },
  };
}

function workbench({ box, solid }, shop, x, z, width = 1.25) {
  box(shop, timber, x, 0.83, z, width, 0.15, 0.86);
  box(shop, oak, x, 0.45, z, width - 0.16, 0.70, 0.64);
  solid(shop, width, 0.86, 0.91, x, z);
}

function holdItem({ group, part, box }, name, viewmodel) {
  const model = group(name, 0.12, -0.30, -0.91, 0, viewmodel);
  model.layers.set(PLAYER_ONLY_LAYER);
  const grip = { batch: model, rotation: [0, 0, 0.52] };
  part(model, 'rock', 0xc8986d, 0.034, -0.13, 0.075, 0.093, 0.083, 0.071, grip);
  part(model, 'rock', 0xd3a178, -0.051, -0.076, 0.067, 0.034, 0.068, 0.037, grip);
  box(model, 0x537974, 0.091, -0.215, 0.147, 0.14, 0.18, 0.13, grip);
  model.visible = false;
  return model;
}

export function createBakery({ kit, shops, viewmodel, isActive, notify, playCue, onComplete }) {
  const { group, part, box, sign, solid } = kit;
  const shop = shops.bakery;
  const interior = shopInterior(shop, SHOPS.bakery);
  const shape = { x: -1.95, z: 2.65 };
  const decorate = { x: -1.95, z: -0.25 };
  const oven = { x: 0, z: -4.20 };
  const display = { x: 1.95, z: 2.65 };

  for (const [site, label] of [[shape, 'Dough'], [decorate, 'Decorate'], [display, 'Bread Display']]) {
    workbench(kit, shop, site.x, site.z);
    sign(shop, label, site.x, 1.04, site.z - 0.46, 1.03, 0.22);
  }
  part(shop, 'drum', oak, shape.x - 0.29, 0.96, shape.z, 0.11, 0.53, 0.11,
    { rotation: [0, 0, Math.PI / 2] });
  for (const x of [decorate.x - 0.37, decorate.x + 0.34]) {
    part(shop, 'bowl', 0xb35b3f, x, 0.98, decorate.z - 0.04, 0.16, 0.15, 0.17);
    part(shop, 'drum', 0xf1d59c, x, 1.065, decorate.z - 0.04, 0.15, 0.04, 0.16);
  }

  box(shop, 0x9d5e47, oven.x, 0.84, oven.z, 1.74, 1.68, 1.39);
  part(shop, 'barrel', 0xa66b4d, oven.x, 1.59, oven.z, 0.78, 0.94, 0.71,
    { rotation: [Math.PI / 2, 0, 0] });
  box(shop, 0x4a3733, oven.x, 1.23, oven.z + 0.72, 1.02, 0.61, 0.10);
  box(shop, 0xefa145, oven.x, 1.02, oven.z + 0.78, 0.83, 0.11, 0.04);
  box(shop, 0xc68d64, oven.x, 0.87, oven.z + 0.79, 1.38, 0.12, 0.30);
  sign(shop, 'Oven', oven.x, 1.87, oven.z + 0.72, 0.74, 0.25);
  solid(shop, 1.74, 1.50, 2.12, oven.x, oven.z);

  const door = group('Bakery oven door', oven.x, 0.99, oven.z + 0.826, 0, shop);
  const doorBatch = { batch: door };
  box(door, 0x553e34, 0, 0.255, 0, 1.035, 0.515, 0.075, doorBatch);
  box(door, 0xa2694c, 0, 0.35, 0.057, 0.47, 0.076, 0.054, doorBatch);
  for (const x of [-0.42, 0.42]) {
    part(door, 'drum', 0xb48c61, x, 0.16, 0.044, 0.042, 0.024, 0.042,
      { ...doorBatch, rotation: [Math.PI / 2, 0, 0] });
  }

  function loaf(model, color, decorated, scale) {
    part(model, 'rock', color, 0, 0, 0, 0.29 * scale, 0.135 * scale, 0.16 * scale, { batch: model });
    if (decorated) {
      for (const x of [-0.13, 0, 0.13]) {
        box(model, 0xf4d8a5, x * scale, 0.103 * scale, 0, 0.024 * scale, 0.026 * scale, 0.14 * scale,
          { batch: model, rotation: [0, -0.38, 0] });
      }
    }
  }

  const held = [
    ['Shaped dough', 0xe7c59a, false],
    ['Decorated dough', 0xe9b780, true],
    ['Freshly baked bread', 0xc98539, true],
  ].map(([name, color, decorated]) => {
    const model = holdItem(kit, name, viewmodel);
    loaf(model, color, decorated, 0.59);
    return model;
  });
  const shelf = Array.from({ length: 3 }, (_, i) => {
    const model = group('Display loaf ' + (i + 1), display.x + (i % 2 - 0.5) * 0.57, 1.02,
      display.z + (i < 2 ? -0.18 : 0.18), 0, shop);
    loaf(model, 0xc98539, true, 1);
    return model;
  });

  let stage = 'empty';
  let bakingTime = 0;
  let displayed = 0;
  const steps = [
    [shape, 'Shape Dough', 'empty', 'shaped', 'Take the dough to the decorating table.'],
    [decorate, 'Decorate Dough', 'shaped', 'decorated', 'Take the decorated dough to the oven.'],
    [oven, 'Bake Bread', 'decorated', 'baking', 'The bread is baking.'],
    [display, 'Put Bread on Display', 'baked', 'empty', 'One loaf is ready for the Bakery!'],
  ];
  const hints = {
    shaped: steps[0][4],
    decorated: steps[1][4],
    baking: 'Wait for the oven to finish baking.',
    baked: 'The bread is ready. Put it in the display.',
  };
  const progress = { empty: 0, shaped: 1, decorated: 2, baking: 2, baked: 3 };

  function pose(still = false) {
    ['shaped', 'decorated', 'baked'].forEach((item, i) => {
      held[i].visible = Boolean(viewmodel) && stage === item;
    });
    shelf.forEach((model, i) => { model.visible = i < displayed; });
    const closed = stage === 'baking' ? (still ? 1 : Math.min(1, bakingTime * 4, (bakeDuration - bakingTime) * 4)) : 0;
    door.rotation.x = Math.PI * 0.45 * (1 - closed);
  }

  return {
    interactions: steps.map(([site, label, before, after, message]) => ({
      ...interior.station(site.x, site.z, 1.21, site === oven ? 1.75 : 1.55), label, silent: true,
      get active() { return isActive() && stage === before; },
      act() {
        if (!this.active) return;
        stage = after;
        if (after === 'baking') bakingTime = 0;
        const firstLoaf = after === 'empty' && displayed === 0;
        if (after === 'empty') displayed = Math.min(displayed + 1, shelf.length);
        pose();
        playCue(after === 'empty' ? successCue : tapCue);
        if (firstLoaf) onComplete(message);
        else notify(message);
      },
    })),
    mission: {
      id: 'bakery', title: 'Bake the Morning Bread', total: 4,
      get current() { return displayed ? 4 : progress[stage]; },
      get complete() { return displayed > 0; },
    },
    get carrying() { return stage === 'shaped' || stage === 'decorated' || stage === 'baked'; },
    get hint() { return hints[stage] ?? ''; },
    reset() {
      displayed = bakingTime = 0;
      stage = 'empty';
      pose(true);
    },
    update(dt, player, elapsed, still, frameElapsed) {
      if (stage !== 'empty' && player && !interior.contains(player)) {
        stage = 'empty';
        bakingTime = 0;
        pose(still);
        return;
      }
      if (stage !== 'baking') return;
      bakingTime += frameElapsed;
      if (bakingTime >= bakeDuration - 1e-9) {
        stage = 'baked';
        playCue(successCue);
        notify(hints.baked);
      }
      pose(still);
    },
  };
}

const fruitTypes = [
  { name: 'Apple', color: 0xc9413e },
  { name: 'Pear', color: 0xa5ba54 },
  { name: 'Orange', color: 0xe79336 },
];

function fruitModel({ part, box }, node, index, x, y, z, scale, batch) {
  const { color } = fruitTypes[index];
  const options = batch ? { batch } : undefined;
  part(node, 'rock', color, x, y, z, scale * 0.84, scale * (index === 1 ? 1.08 : 0.88), scale * 0.84, options);
  if (index === 1) part(node, 'rock', color, x, y + scale * 0.55, z,
    scale * 0.53, scale * 0.74, scale * 0.53, options);
  box(node, oak, x, y + scale * (index === 1 ? 1.09 : 0.68), z,
    scale * 0.16, scale * 0.39, scale * 0.17, options);
  part(node, 'rock', 0x536937, x + scale * 0.22, y + scale * (index === 1 ? 1.16 : 0.77), z,
    scale * 0.30, scale * 0.095, scale * 0.15, options);
}

export function createFruitMarket({ kit, shops, viewmodel, isActive, notify, playCue, onComplete }) {
  const { box, part, sign, group, solid } = kit;
  const shop = shops.fruit;
  const interior = shopInterior(shop, SHOPS.fruit);
  const mix = { x: -1.90, z: 2.45 };
  workbench(kit, shop, mix.x, mix.z);
  box(shop, oak, mix.x, 0.94, mix.z, 1.12, 0.10, 0.70);
  for (const z of [-0.35, 0.35]) box(shop, timber, mix.x, 1.05, mix.z + z, 1.12, 0.24, 0.09);
  for (const x of [-0.55, 0.55]) box(shop, timber, mix.x + x, 1.05, mix.z, 0.09, 0.24, 0.62);
  sign(shop, 'Mixed Fruit', mix.x, 1.23, mix.z - 0.43, 0.98, 0.23);

  let carrying = null;
  let next = 0;
  const sorted = new Set();
  const held = fruitTypes.map(({ name }, i) => {
    fruitModel(kit, shop, i, mix.x - 0.32 + i * 0.32, 1.12, mix.z - 0.11, 0.16);
    fruitModel(kit, shop, i, mix.x + 0.32 - i * 0.32, 1.12, mix.z + 0.17, 0.16);
    const model = holdItem(kit, 'Held ' + name, viewmodel);
    fruitModel(kit, model, i, 0, 0, 0, 0.142, model);
    return model;
  });
  function releaseFruit() {
    if (carrying === null) return;
    held[carrying].visible = false;
    carrying = null;
  }

  const pick = {
    ...interior.station(mix.x, mix.z, 1.30), label: 'Pick Fruit from Mixed Crate', silent: true,
    get active() { return isActive() && carrying === null; },
    act() {
      if (!this.active) return;
      carrying = next;
      held[carrying].visible = Boolean(viewmodel);
      playCue(tapCue);
      notify('Find the ' + fruitTypes[carrying].name.toLowerCase() + ' basket.');
    },
  };
  const baskets = fruitTypes.map(({ name }, i) => {
    const x = (i - 1) * 1.68;
    const z = -3.58;
    part(shop, 'bowl', timber, x, 0.37, z, 0.59, 0.66, 0.52);
    part(shop, 'ring', oak, x, 0.70, z, 0.57, 0.51, 0.51, { rotation: [Math.PI / 2, 0, 0] });
    solid(shop, 1.20, 1.08, 0.70, x, z);
    sign(shop, name, x, 0.96, z - 0.29, 0.85, 0.23);
    fruitModel(kit, shop, i, x, 1.19, z - 0.23, 0.13);
    return {
      ...interior.station(x, z, 0.99, 1.43), label: 'Use ' + name + ' Basket', silent: true,
      get active() { return isActive() && carrying !== null; },
      act() {
        if (!this.active) return;
        if (carrying !== i) {
          notify('Try the ' + fruitTypes[carrying].name.toLowerCase() + ' basket.');
          return;
        }
        releaseFruit();
        next = (i + 1) % fruitTypes.length;
        const wasComplete = sorted.size === fruitTypes.length;
        sorted.add(i);
        playCue(successCue);
        if (!wasComplete && sorted.size === fruitTypes.length) onComplete('All three fruits sorted!');
        else notify(name + ' sorted!');
      },
    };
  });
  return {
    interactions: [pick, ...baskets],
    mission: {
      id: 'fruit', title: 'Sort the Market Fruit', total: fruitTypes.length,
      get current() { return sorted.size; },
      get complete() { return sorted.size === fruitTypes.length; },
    },
    get carrying() { return carrying !== null; },
    get hint() { return carrying === null ? '' : 'Take the ' + fruitTypes[carrying].name.toLowerCase() + ' to its basket.'; },
    reset() {
      releaseFruit();
      next = 0;
      sorted.clear();
    },
    update(dt, player) {
      if (player && !interior.contains(player)) releaseFruit();
    },
  };
}
