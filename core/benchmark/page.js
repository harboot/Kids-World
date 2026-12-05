import { hasArea } from '../area-registry.js';
import { benchmarkProfiles, benchmarkScore, defaultScenarios, quickScenarios, runBenchmark } from './engine.js';
import { createBenchmarkReport } from './report.js';
import { createBenchmarkScene } from './scene.js';

function waitForLandscape(portrait) {
  if (!portrait.matches) return Promise.resolve();
  return new Promise(resolve => {
    function change() {
      if (portrait.matches) return;
      portrait.removeEventListener('change', change);
      resolve();
    }
    portrait.addEventListener('change', change);
  });
}

export async function mountBenchmark({ game, url, areas, loadThree, loadScenarios }) {
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('./page.css', import.meta.url);
  document.head.append(stylesheet);
  game.dataset.state = 'playing';
  game.dataset.benchmark = 'ready';
  document.title = 'Kids World — Scene benchmark';
  const ui = createBenchmarkReport(game, url, start);
  const portrait = matchMedia('(orientation: portrait)');
  const areaId = url.searchParams.get('area');
  const sceneNumber = url.searchParams.get('scene') ?? '1';
  const device = url.searchParams.get('benchmarkDevice');

  async function execute(mode) {
    const profile = benchmarkProfiles[mode];
    const { warmupMs, durationMs } = profile;
    const lifetimes = new AbortController();
    const run = new AbortController();
    const { signal } = lifetimes;
    const interrupt = message => run.abort(new Error(message));
    const lifecycle = { loadMs: null, firstRenderMs: null, disposalMs: null, resetMs: [], afterDisposal: null };
    let scene, config, environment, result;
    let webglContextLosses = 0;
    let startedAt = null;
    try {
      if (!hasArea(areas, areaId)) throw new Error('Choose a valid area in the benchmark URL.');
      const index = Number(sceneNumber) - 1;
      if (!/^\d+$/.test(sceneNumber) || !Number.isSafeInteger(index) || index < 0 || index >= areas[areaId].sceneCount) {
        throw new Error('Choose a valid scene number in the benchmark URL.');
      }

      await waitForLandscape(portrait);
      startedAt = new Date().toISOString();
      const touchDevice = matchMedia('(pointer: coarse)').matches ||
        (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches);
      const THREE = await loadThree();
      scene = createBenchmarkScene(THREE, {
        game, areas, touchDevice,
        contextLost() {
          webglContextLosses++;
          interrupt('The WebGL context was lost.');
        },
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) interrupt('The benchmark tab was hidden. Keep it visible and run again.');
      }, { signal });
      portrait.addEventListener('change', () => {
        if (portrait.matches) interrupt('The benchmark requires landscape orientation.');
      }, { signal });
      window.addEventListener('pagehide', () => interrupt('The benchmark page was left.'), { signal });
      if (document.hidden || portrait.matches) interrupt('Open the benchmark in a visible landscape tab.');

      const loadStart = performance.now();
      config = await scene.load(areaId, index);
      lifecycle.loadMs = performance.now() - loadStart;
      ui.title(config.title);
      document.title = config.title + ' benchmark — Kids World';
      const scenarios = mode === 'quick' ? quickScenarios :
        await loadScenarios(areaId, config.id) ?? defaultScenarios;
      run.signal.throwIfAborted();
      const firstRenderStart = performance.now();
      scene.render(0, false, false);
      lifecycle.firstRenderMs = performance.now() - firstRenderStart;
      lifecycle.resetMs = scene.resetMs;
      environment = {
        deviceType: device === 'emulated' ? 'mobile emulation (declared)' :
          device === 'physical' ? 'physical mobile (declared)' : touchDevice ? 'touch device (unverified)' : 'desktop',
        ...scene.environment(),
      };
      const screenSize = () => `${innerWidth} × ${innerHeight} @ ${devicePixelRatio}`;
      const initialSize = screenSize();
      window.addEventListener('resize', () => {
        if (screenSize() !== initialSize) interrupt('The viewport changed during the benchmark. Run again at a fixed size.');
      }, { signal });
      game.dataset.benchmark = 'warming-up';
      ui.status('Warming up…');
      result = await runBenchmark({
        scenarios, api: scene.api, render: scene.render, signal: run.signal, profile,
        onProgress: ui.progress,
        onPhase(phase) {
          game.dataset.benchmark = 'running';
          ui.status('Measuring · ' + phase.title);
        },
      });
    } catch (error) {
      result = { status: 'interrupted', interruption: error.message, measuredMs: 0, overall: null, scenarios: [] };
    } finally {
      lifetimes.abort();
      if (scene) {
        const started = performance.now();
        lifecycle.afterDisposal = scene.dispose();
        lifecycle.disposalMs = performance.now() - started;
      }
    }

    const report = {
      schemaVersion: 2, scoreVersion: 1, mode, startedAt, areaId, sceneId: config?.id ?? null, sceneTitle: config?.title ?? null,
      warmupMs, durationMs, environment: environment ?? null, lifecycle, webglContextLosses, ...result,
    };
    report.score = benchmarkScore(report);
    ui.show(report);
    game.dataset.benchmark = result.status;
  }

  function start(mode) {
    game.dataset.benchmark = 'loading';
    execute(mode).catch(error => {
      ui.stop(error.message);
      game.dataset.benchmark = 'interrupted';
    });
  }
}
