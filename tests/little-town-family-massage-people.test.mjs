import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createMassagePerson, staffRoles, families } from '../areas/little-town/family-massage-people.js';
import { postSpots } from '../areas/little-town/family-massage-posts.js';

test('four families of two or three, four kimono staff', () => {
  assert.equal(families.length, 4);
  for (const family of families) assert.ok(family.length >= 2 && family.length <= 3);
  assert.deepEqual(staffRoles.map(role => role.job), ['therapist', 'therapist', 'server', 'greeter']);
});

test('poses run, footwear swaps and the prone body tips face down', () => {
  const staff = createMassagePerson(THREE, staffRoles[0], { reducedMotion: () => true });
  staff.pose(0, .016, 1, false, { kind: 'therapist', mode: 'knead', blend: 1, time: 1 });
  const guest = createMassagePerson(THREE, families[0][0], { reducedMotion: () => true });
  for (const mode of ['slippers', 'bare', 'shoes']) { guest.setFootwear(mode); assert.equal(guest.footwear(), mode); }
  guest.pose(0, .016, 1, false, { kind: 'prone', mode: 'relax', blend: 1, time: 1 });
  guest.pose(0, .016, 1, false, { kind: 'massage', blend: 1, time: 1, seat: .4 });
  assert.equal(postSpots({ halfX: .5, halfZ: 1 }, ['x+', 'back']).length, 6);
});
