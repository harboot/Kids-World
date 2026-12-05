import { benchmarkProfiles } from './engine.js';

function flatten(object, prefix = '', fields = {}) {
  for (const [key, value] of Object.entries(object)) {
    const name = prefix + key;
    if (value && typeof value === 'object' && !Array.isArray(value)) flatten(value, name + '.', fields);
    else fields[name] = Array.isArray(value) ? JSON.stringify(value) : value;
  }
  return fields;
}

export function toBenchmarkCsv({ overall, scenarios, ...metadata }) {
  const common = flatten(metadata);
  const rows = [
    { id: 'overall', title: 'Overall', ...overall },
    ...scenarios,
  ].map(row => ({ ...flatten(row), ...common }));
  const columns = [...new Set(rows.flatMap(row => Object.keys(row)))];
  const quote = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
  return [columns, ...rows.map(row => columns.map(column => row[column]))]
    .map(row => row.map(quote).join(',')).join('\r\n') + '\r\n';
}

function add(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

export function createBenchmarkReport(game, url, onStart) {
  const panel = add(game, 'section');
  panel.className = 'benchmark-panel';
  panel.setAttribute('aria-label', 'Benchmark');
  const heading = add(panel, 'h1', 'Scene benchmark');
  const status = add(panel, 'p', 'Set your window size, then start the benchmark.');
  status.setAttribute('role', 'status');
  const indicator = add(panel, 'div');
  indicator.className = 'benchmark-progress';
  indicator.hidden = true;
  const bar = add(indicator, 'progress');
  bar.setAttribute('aria-label', 'Benchmark progress');
  const countdown = add(indicator, 'span');
  countdown.setAttribute('role', 'timer');
  const links = add(panel, 'div');
  links.className = 'benchmark-actions';
  const profileLabel = add(links, 'label', 'Test ');
  const profile = add(profileLabel, 'select');
  for (const [id, { label, durationMs }] of Object.entries(benchmarkProfiles)) {
    const option = add(profile, 'option', `${label} · ${durationMs / 1000} s`);
    option.value = id;
  }
  const start = add(links, 'button', 'Start');
  start.type = 'button';
  start.addEventListener('click', () => {
    start.hidden = true;
    profileLabel.hidden = true;
    indicator.hidden = false;
    status.textContent = 'Preparing benchmark…';
    onStart(profile.value);
  }, { once: true });
  const back = new URL(url);
  for (const key of ['view', 'benchmarkDevice', 'scene']) back.searchParams.delete(key);
  add(links, 'a', 'Back to game').href = back.href;
  const rerun = add(links, 'a', 'Run again');
  rerun.href = url.href;
  rerun.hidden = true;

  function stop(message) {
    status.textContent = message;
    indicator.hidden = true;
  }

  return {
    title(scene) { heading.textContent = scene + ' benchmark'; },
    status(message) { status.textContent = message; },
    progress(remaining, total) {
      if (bar.max !== total) bar.max = total;
      bar.value = total - remaining;
      countdown.textContent = remaining + ' s remaining';
    },
    stop,
    show(result) {
      panel.dataset.results = 'true';
      const mode = benchmarkProfiles[result.mode].label;
      stop(result.status === 'complete' ? `${mode} test complete` : result.interruption);
      rerun.hidden = false;
      const urls = [];
      addEventListener('pagehide', event => {
        if (!event.persisted) urls.forEach(URL.revokeObjectURL);
      });
      for (const [extension, data, type] of [
        ['json', JSON.stringify(result, null, 2) + '\n', 'application/json'],
        ['csv', toBenchmarkCsv(result), 'text/csv;charset=utf-8'],
      ]) {
        const link = add(links, 'a', 'Export ' + extension.toUpperCase());
        link.href = URL.createObjectURL(new Blob([data], { type }));
        urls.push(link.href);
        link.download = `${result.sceneId ?? 'benchmark'}-${extension === 'json' ? 'report.json' : 'report.csv'}`;
      }

      const score = add(panel, 'p');
      score.className = 'benchmark-score';
      add(score, 'span', 'Final score');
      add(score, 'strong', result.score === null ? '—' : `${result.score.toFixed(1)} / 100`);
      if (result.status === 'complete' && result.score === null) add(panel, 'p', 'Some scenario checks did not pass.');

      const { overall, environment, scenarios } = result;
      if (overall?.fps) {
        const metrics = add(panel, 'dl');
        metrics.className = 'benchmark-metrics';
        for (const [label, value] of [
          ['Average FPS', overall.fps.average.toFixed(1)],
          ['1% low FPS', overall.fps.onePercentLow.toFixed(1)],
          ['P95 frame time', `${overall.frameTimeMs.p95.toFixed(1)} ms`],
        ]) {
          const metric = add(metrics, 'div');
          add(metric, 'dt', label);
          add(metric, 'dd', value);
        }
      }

      const details = add(panel, 'details');
      add(details, 'summary', 'Test details and score formula');
      add(details, 'p', `${mode} · ${(result.measuredMs / 1000).toFixed(2)} s measured · ${result.webglContextLosses} context losses`);
      add(details, 'p', 'The score weights average FPS (50%), 1% low FPS (30%), and P95 frame time (20%). Each part is capped at the 60 FPS target (16.67 ms per frame). Compare results from the same test and resolution.');
      if (environment) {
        const { gpu, deviceType, drawingBuffer } = environment;
        add(details, 'p', `${deviceType} · ${gpu.renderer ?? 'GPU unavailable'} · ${drawingBuffer.width} × ${drawingBuffer.height} buffer`);
      }
      const failed = scenarios.flatMap(scenario => scenario.actions
        .filter(action => action.accepted === false).map(action => `${scenario.title} · ${action.action}`));
      if (failed.length) add(details, 'p', 'Failed actions · ' + failed.join(', '));
    },
  };
}
