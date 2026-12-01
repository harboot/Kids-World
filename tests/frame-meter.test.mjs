import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFrameMeter, isFpsView } from '../core/frame-meter.js';

test('the frame meter opts in with view=fps', () => {
  const url = new URL('https://example.test/?area=princess-gallery');
  assert.equal(isFpsView(url), false);
  url.searchParams.set('view', 'drone');
  assert.equal(isFpsView(url), false);
  url.searchParams.set('view', 'fps');
  assert.equal(isFpsView(url), true);
});

test('the frame meter reports P95 on a rolling five-second window', () => {
  const label = { hidden: true };
  const meter = createFrameMeter(label);
  meter.setActive(true);
  for (let stamp = 0; stamp < 1_000; stamp += 100) meter.sample(stamp);
  assert.equal(label.textContent, 'P95 …');
  for (let stamp = 1_000; stamp <= 5_000; stamp += 100) meter.sample(stamp);
  assert.equal(label.textContent, 'P95 100.0 ms · ~10.0 FPS');
  for (let stamp = 5_050; stamp <= 10_000; stamp += 50) meter.sample(stamp);
  assert.equal(label.textContent, 'P95 50.0 ms · ~20.0 FPS');
});

test('stopping the frame meter discards earlier frames and skips the pause interval', () => {
  const label = { hidden: true };
  const meter = createFrameMeter(label);
  meter.sample(0);
  assert.equal(label.hidden, true);
  meter.setActive(true);
  meter.sample(100);
  meter.setActive(false);
  meter.sample(12_000);
  assert.equal(label.hidden, true);
  meter.setActive(true);
  assert.equal(label.hidden, false);
  for (let stamp = 13_000; stamp <= 13_760; stamp += 40) meter.sample(stamp);
  meter.sample(14_010);
  assert.equal(label.textContent, 'P95 40.0 ms · ~25.0 FPS');
});

test('extended metrics are opt-in, throttled and scene totals cached', () => {
  const label = { hidden: true };
  const meter = createFrameMeter(label);
  let reads = 0, traversals = 0;
  const scene = { traverse(fn) { traversals++; fn({isMesh:true, geometry:{index:{count:30}}}); } };
  const read = () => { reads++; return { triangles: 120, calls: 4, geometries: 2, textures: 1, far: 115 }; };
  meter.sample(0, read, scene);
  assert.equal(reads, 0);
  meter.setActive(true);
  for (let stamp = 0; stamp <= 2000; stamp += 100) meter.sample(stamp, read, scene);
  assert.equal(reads, 2);
  assert.equal(traversals, 1);
  assert.match(label.textContent, /Triangles 120 · Calls 4/);
  assert.match(label.textContent, /Scene snapshot: 10 tris · 1 meshes/);
  meter.setActive(false);
  meter.sample(3000, read, scene);
  assert.equal(reads, 2);
});
