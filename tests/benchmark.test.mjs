import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { benchmarkProfiles, benchmarkScore, quickScenarios, runBenchmark, summarizeFrames } from '../core/benchmark/engine.js';
import { toBenchmarkCsv } from '../core/benchmark/report.js';

test('benchmark FPS, percentiles and dropped intervals use rendered frame cadence', () => {
  const summary = summarizeFrames([
    ...Array.from({ length: 99 }, () => ({ ms: 1000 / 60, calls: 100, triangles: 5000 })),
    { ms: 50, calls: 120, triangles: 6000 },
  ]);
  assert.equal(summary.frames, 100);
  assert.deepEqual(summary.fps, { average: 58.824, minimum: 20, maximum: 60, onePercentLow: 20 });
  assert.deepEqual(summary.frameTimeMs, { average: 17, p95: 16.667, p99: 16.667 });
  assert.equal(summary.estimatedDroppedFrames60Hz, 2);
  assert.deepEqual(summary.drawCalls, { average: 100.2, peak: 120 });
  assert.equal(summary.jsHeapBytes, null);
  assert.equal(summarizeFrames([]).fps, null);
});

function fakeFrames(t) {
  let frame;
  const oldRequest = globalThis.requestAnimationFrame;
  const oldCancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = callback => { frame = callback; return 1; };
  globalThis.cancelAnimationFrame = () => { frame = null; };
  t.after(() => {
    if (oldRequest) globalThis.requestAnimationFrame = oldRequest;
    else delete globalThis.requestAnimationFrame;
    if (oldCancel) globalThis.cancelAnimationFrame = oldCancel;
    else delete globalThis.cancelAnimationFrame;
  });
  return stamp => {
    assert.ok(frame);
    frame(stamp);
  };
}

test('benchmark excludes warm-up, closes each frame at the next timestamp and tracks skipped workload', async t => {
  const frame = fakeFrames(t);
  const phases = [], renders = [], progress = [];
  const result = runBenchmark({
    scenarios: [
      { id: 'idle', durationMs: 30_000, animate: false, steps: [{ at: 100, action: 'test', run: () => true }] },
      { id: 'active', durationMs: 30_000 },
    ],
    onPhase: phase => phases.push(phase.id),
    onProgress: (remaining, total) => progress.push([remaining, total]),
    signal: new AbortController().signal,
    render: (ms, animate, measure) => { renders.push({ animate, measure }); return {}; },
  });
  for (const stamp of [0, 2000, 5000, 35000, 65020]) frame(stamp);
  const report = await result;
  assert.equal(report.measuredMs, 60_020);
  assert.deepEqual(progress, [[5, 5], [3, 5], [60, 60], [30, 60]]);
  assert.deepEqual(phases, ['idle', 'active']);
  assert.deepEqual(renders, [
    { animate: true, measure: false }, { animate: true, measure: false },
    { animate: false, measure: true }, { animate: true, measure: true },
  ]);
  assert.deepEqual(report.scenarios.map(scenario => scenario.sampledMs), [30000, 30020]);
  assert.deepEqual(report.scenarios[0].actions, [{ action: 'test', atMs: null, accepted: null }]);
});

test('benchmark stops on interruption and reports only completed intervals', async t => {
  const frame = fakeFrames(t);
  const controller = new AbortController();
  const result = runBenchmark({
    scenarios: [{ id: 'all', durationMs: 60_000 }], render: () => ({}),
    onPhase() {}, signal: controller.signal,
  });
  for (const stamp of [0, 5000, 5020]) frame(stamp);
  controller.abort(new Error('Context lost'));
  const report = await result;
  assert.equal(report.status, 'interrupted');
  assert.equal(report.interruption, 'Context lost');
  assert.equal(report.measuredMs, 20);
  assert.equal(report.overall.frames, 1);
});

test('Quick runs only idle and animation for 20 seconds after a 3-second warm-up', async t => {
  const frame = fakeFrames(t);
  const phases = [];
  const result = runBenchmark({
    profile: benchmarkProfiles.quick,
    scenarios: quickScenarios,
    onPhase: phase => phases.push(phase.id),
    render: () => ({}),
    signal: new AbortController().signal,
  });
  for (const stamp of [0, 2999, 3000, 7999, 8000, 23000]) frame(stamp);
  const report = await result;
  assert.equal(report.status, 'complete');
  assert.equal(report.measuredMs, 20_000);
  assert.deepEqual(phases, ['idle', 'animation']);
});

test('the score caps each component at 60 FPS and requires a valid workload', () => {
  const report = {
    status: 'complete', webglContextLosses: 0,
    overall: { fps: { average: 100, onePercentLow: 30 }, frameTimeMs: { p95: 1000 / 30 } },
    scenarios: [{ frames: 120, actions: [{ accepted: true }] }],
  };
  assert.equal(benchmarkScore(report), 75);
  assert.equal(benchmarkScore({
    ...report, overall: { fps: { average: 120, onePercentLow: 100 }, frameTimeMs: { p95: 10 } },
  }), 100);
  assert.equal(benchmarkScore({ ...report, status: 'interrupted' }), null);
  assert.equal(benchmarkScore({ ...report, webglContextLosses: 1 }), null);
  for (const accepted of [false, null]) {
    assert.equal(benchmarkScore({ ...report, scenarios: [{ frames: 120, actions: [{ accepted }] }] }), null);
  }
  assert.equal(benchmarkScore({ ...report, scenarios: [{ frames: 0, actions: [] }] }), null);
});

test('benchmark assets remain on demand and CSV exports quote values', async () => {
  const manifest = JSON.parse(await readFile(new URL('../version.json', import.meta.url), 'utf8'));
  assert.ok(!manifest.files.some(({ path }) => path.includes('/benchmark')));
  for (const path of ['./core/benchmark/page.js', './core/benchmark/page.css', './areas/flower-garden/benchmark.js']) {
    assert.ok(manifest.onDemandFiles.some(entry => entry.path === path), path);
  }
  const csv = toBenchmarkCsv({
    overall: { fps: { average: 60 } }, scenarios: [{ id: 'idle', title: 'Idle, "fixed"' }],
    environment: { touch: false },
  });
  assert.match(csv, /"fps.average","environment.touch"/);
  assert.match(csv, /"idle","Idle, ""fixed""","","false"/);
});
