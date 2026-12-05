const targetFrameMs = 1000 / 60;
export const benchmarkProfiles = {
  quick: { label: 'Quick', warmupMs: 3_000, durationMs: 20_000 },
  full: { label: 'Full', warmupMs: 5_000, durationMs: 60_000 },
};

const round = n => Math.round(n * 1000) / 1000;
const mean = values => values.reduce((total, value) => total + value, 0) / values.length;

function range(samples, key) {
  const values = samples.map(sample => sample[key]).filter(Number.isFinite);
  return values.length ? {
    average: round(mean(values)),
    peak: values.reduce((peak, value) => Math.max(peak, value)),
  } : null;
}

export function summarizeFrames(samples) {
  const durations = samples.map(sample => sample.ms).sort((a, b) => a - b);
  const average = mean(durations);
  const percentile = p => durations[Math.ceil(durations.length * p) - 1];
  const slowest = durations.slice(-Math.ceil(durations.length / 100));
  return {
    frames: samples.length,
    sampledMs: round(durations.reduce((total, ms) => total + ms, 0)),
    fps: samples.length ? {
      average: round(1000 / average),
      minimum: round(1000 / durations.at(-1)),
      maximum: round(1000 / durations[0]),
      onePercentLow: round(1000 / mean(slowest)),
    } : null,
    frameTimeMs: samples.length ? {
      average: round(average), p95: round(percentile(.95)), p99: round(percentile(.99)),
    } : null,
    estimatedDroppedFrames60Hz: durations.reduce((total, ms) =>
      total + Math.max(0, Math.round(ms / targetFrameMs) - 1), 0),
    drawCalls: range(samples, 'calls'),
    renderedTriangles: range(samples, 'triangles'),
    geometries: range(samples, 'geometries'),
    textures: range(samples, 'textures'),
    jsHeapBytes: range(samples, 'jsHeapBytes'),
    cpuRenderMs: range(samples, 'cpuRenderMs'),
  };
}

export function benchmarkScore({ status, webglContextLosses, overall, scenarios }) {
  if (status !== 'complete' || webglContextLosses || !scenarios.length ||
      scenarios.some(scenario => !scenario.frames || scenario.actions.some(action => action.accepted !== true))) return null;
  const ratios = [overall.fps.average / 60, overall.fps.onePercentLow / 60, targetFrameMs / overall.frameTimeMs.p95];
  const [average, slowest, frameTime] = ratios.map(ratio => Math.min(1, ratio));
  return Math.round((50 * average + 30 * slowest + 20 * frameTime) * 10) / 10;
}

export const quickScenarios = [
  { id: 'idle', title: 'Idle', durationMs: 5000, animate: false },
  { id: 'animation', title: 'Scene animation', durationMs: 15_000 },
];

export const defaultScenarios = [
  { id: 'idle', title: 'Idle', durationMs: 15_000, animate: false },
  { id: 'animation', title: 'Scene animation', durationMs: 35_000 },
  {
    id: 'reset', title: 'Repeated scene reset', durationMs: 10_000,
    steps: [0, 2000, 4000, 6000, 8000].map(at => ({
      at, action: 'Reset scene', run: api => api.reset(),
    })),
  },
];

// Each completed interval belongs to the workload rendered at its start. The
// first callback after the deadline closes the last interval without rendering.
export function runBenchmark({
  scenarios, api, render, onPhase, onProgress, signal, profile = benchmarkProfiles.full,
}) {
  const { durationMs, warmupMs } = profile;
  if (scenarios.reduce((total, scene) => total + scene.durationMs, 0) !== durationMs ||
      scenarios.some(scene => scene.durationMs <= 0)) {
    throw new RangeError('Benchmark scenarios must span the selected measurement duration');
  }
  const phases = scenarios.map(scenario => ({ scenario, samples: [], actions: [] }));

  return new Promise(resolve => {
    let request;
    let warmupStart;
    let measurementStart;
    let previous;
    let sample;
    let phase;
    let phaseStart;
    let phaseIndex = 0;
    let stepIndex = 0;
    let phaseOffset = 0;
    let lastRemaining;

    // Avoid repainting the indicator for every measured frame.
    function reportProgress(elapsed, total) {
      const remaining = Math.ceil((total - elapsed) / 1000);
      if (remaining === lastRemaining) return;
      lastRemaining = remaining;
      onProgress?.(remaining, total / 1000);
    }

    function finish(error) {
      cancelAnimationFrame(request);
      signal.removeEventListener('abort', abort);
      const result = {
        status: error ? 'interrupted' : 'complete',
        interruption: error?.message ?? null,
        measuredMs: measurementStart === undefined ? 0 : round(previous - measurementStart),
        overall: summarizeFrames(phases.flatMap(entry => entry.samples)),
        scenarios: phases.map(({ scenario, samples, actions }) => ({
          id: scenario.id, title: scenario.title, plannedMs: scenario.durationMs,
          actions: [
            ...actions,
            ...(scenario.steps ?? []).slice(actions.length).map(({ action }) => ({
              action, atMs: null, accepted: null,
            })),
          ],
          ...summarizeFrames(samples),
        })),
      };
      resolve(result);
    }

    function abort() {
      finish(signal.reason);
    }

    function frame(stamp) {
      try {
        const ms = previous === undefined ? 0 : stamp - previous;
        previous = stamp;
        if (sample && ms > 0) phase.samples.push({ ...sample, ms });
        warmupStart ??= stamp;
        if (stamp - warmupStart < warmupMs) {
          reportProgress(stamp - warmupStart, warmupMs);
          render(ms, true, false);
        } else {
          measurementStart ??= stamp;
          const elapsed = stamp - measurementStart;
          if (elapsed >= durationMs) {
            finish();
            return;
          }
          while (elapsed >= phaseOffset + phases[phaseIndex].scenario.durationMs) {
            phaseOffset += phases[phaseIndex++].scenario.durationMs;
          }
          const next = phases[phaseIndex];
          if (phase !== next) {
            phase = next;
            phaseStart = stamp;
            stepIndex = 0;
            onPhase(phase.scenario);
          }
          reportProgress(elapsed, durationMs);
          const { steps = [], tick, animate = true } = phase.scenario;
          const local = stamp - phaseStart;
          while (stepIndex < steps.length && local >= steps[stepIndex].at) {
            const { action, run } = steps[stepIndex++];
            const accepted = run(api) !== false;
            phase.actions.push({ action, atMs: round(local), accepted });
          }
          tick?.(api, local, ms);
          sample = render(ms, animate, true);
        }
        request = requestAnimationFrame(frame);
      } catch (error) {
        finish(error);
      }
    }

    if (signal.aborted) abort();
    else {
      signal.addEventListener('abort', abort, { once: true });
      request = requestAnimationFrame(frame);
    }
  });
}
