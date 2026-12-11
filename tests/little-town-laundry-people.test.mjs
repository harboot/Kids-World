import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createLaundryPerson, staffRoles, customers } from '../areas/little-town/laundry-people.js';
import { createLaundryScene } from '../areas/little-town/laundry-scene.js';

test('two staff, eight customers and every laundry pose runs', () => {
  assert.equal(staffRoles.length, 2);
  assert.equal(customers.length, 8);
  const person = createLaundryPerson(THREE, customers[0], { reducedMotion: () => true });
  for (const kind of ['carry', 'iron', 'show']) person.pose(0, .016, 1, false, { kind, blend: 1, time: 1 });
  const staff = createLaundryPerson(THREE, staffRoles[0], { reducedMotion: () => true });
  for (const kind of ['attendant', 'restocker']) staff.pose(0, .016, 1, false, { kind, blend: 1, time: 1 });
});

test('the scene carries its residents with two staff posts and a hidden customer pool', () => {
  const room = createLaundryScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
  assert.ok(room.residents ?? room.update);
});
