import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlayer } from '../core/player.js';
import { floorHeight, PLAYER_RADIUS, walkElevation } from '../core/movement.js';
import { createWorldManager, resolveArea } from '../core/world-manager.js';
import { areas } from '../game.js';
import * as THREE from '../vendor/three.module.min.js';
import { siteFootprint } from '../areas/career-city/buildings.js';
import { avenues, blocks, sites } from '../areas/career-city/layout.js';
import { curb } from '../areas/career-city/streets.js';

test('Career City routes as a public area and resets to its City Park spawn', async t => {
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(THREE, camera);
  const worlds = createWorldManager(THREE, {
    areas, camera, playerRadius: PLAYER_RADIUS,
    prepare({ definition, area }) {
      player.reset(definition.spawn, area);
    },
  });
  t.after(worlds.unload);

  const url = new URL('https://example.test/?area=career-city');
  const id = resolveArea(url, areas, 'garden');
  assert.equal(id, 'career-city');
  const visit = await worlds.load(id);
  const { area, definition } = visit;
  assert.equal(blocks[2][2], 'park');
  assert.deepEqual(area.missionStatus, { missions: [] });
  const start = camera.position.clone();
  assert.deepEqual([start.x, start.z], [definition.spawn.x, definition.spawn.z]);
  for (let frame = 0; frame < 30; frame++) player.move(0.02, { x: 0, y: -1 }, visit);
  assert.ok(camera.position.z < start.z - 1);
  worlds.reset();
  assert.deepEqual(camera.position.toArray(), start.toArray());
});

test('the city grid connects every garage to the street and keeps building walls and fences solid', async () => {
  const { default: city } = await areas['career-city'].loadModule();
  const world = city.load({ THREE, scene: new THREE.Scene() });
  const fullScan = { obstacles: world.obstacles };
  assert.equal(world.collisionGrid.staticIndexed, world.obstacles.length);
  const visited = [];

  function step(from, to, feet) {
    const height = walkElevation(world, from, to.x, to.z, feet, true);
    assert.equal(height, walkElevation(fullScan, from, to.x, to.z, feet, true));
    if (height !== null) assert.equal(floorHeight(world, to.x, to.z, height), floorHeight(fullScan, to.x, to.z, height));
    return height;
  }

  for (const [row, line] of blocks.entries()) {
    for (const [column, id] of line.entries()) {
      const site = sites[id];
      if (!site) continue;
      visited.push(id);
      const x = (avenues[column] + avenues[column + 1]) / 2;
      const z = (avenues[row] + avenues[row + 1]) / 2;
      const { front, back, left, openings } = siteFootprint(site, x, z);
      for (const entry of openings) {
        let from = { x: entry.x, z: avenues[row + 1] };
        let feet = 0;
        while (from.z > back + 0.9) {
          const to = { x: entry.x, z: from.z - 0.2 };
          feet = step(from, to, feet);
          assert.notEqual(feet, null, site.name + ' street approach at ' + to.z);
          from = to;
        }
        assert.equal(feet, curb);
        assert.equal(step(from, { x: from.x, z: back + 0.45 }, feet), null, site.name + ' back wall');
      }
      assert.equal(step({ x: left - 0.55, z }, { x: left + 0.1, z }, curb), null, site.name + ' side wall');
      const pier = openings[0].x - openings[0].width / 2 - 0.25;
      assert.equal(step({ x: pier, z: front + 0.55 }, { x: pier, z: front + 0.07 }, curb), null,
        site.name + ' front pier');
    }
  }
  assert.deepEqual(visited.sort(), Object.keys(sites).sort());

  for (const avenue of avenues) {
    for (let offset = avenues[0]; offset < avenues.at(-1); offset += 0.25) {
      assert.equal(step({ x: avenue, z: offset }, { x: avenue, z: offset + 0.25 }, 0), 0);
      assert.equal(step({ x: offset, z: avenue }, { x: offset + 0.25, z: avenue }, 0), 0);
    }
  }
  const limit = city.width / 2 - 2;
  for (const side of [-1, 1]) {
    assert.equal(step({ x: side * (limit - 0.6), z: 0 }, { x: side * limit, z: 0 }, 0), null);
    assert.equal(step({ x: 0, z: side * (limit - 0.6) }, { x: 0, z: side * limit }, 0), null);
  }
});
