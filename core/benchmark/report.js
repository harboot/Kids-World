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
  const start = add(links, 'button', 'Start');
  start.type = 'button';
  start.addEventListener('click', () => {
    start.hidden = true;
    indicator.hidden = false;
    status.textContent = 'Preparing benchmark…';
    onStart();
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
      stop(result.status === 'complete' ? 'Benchmark complete' : result.interruption);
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

      if (!result.overall) return;
      const tableWrapper = add(panel, 'div');
      tableWrapper.className = 'benchmark-table';
      tableWrapper.tabIndex = 0;
      tableWrapper.setAttribute('aria-label', 'Measurements by scenario');
      const table = add(tableWrapper, 'table');
      const headers = [
        'Scenario', 'Frames', 'Avg FPS', 'Min FPS', 'Max FPS', '1% low',
        'Avg ms', 'P95 ms', 'P99 ms', 'Drops (60 Hz)', 'Avg draw calls', 'Avg triangles',
        'Peak geometries', 'Peak textures', 'Peak JS heap (MiB)', 'Avg CPU render (ms)', 'Actions passed',
      ];
      const header = add(add(table, 'thead'), 'tr');
      headers.forEach(label => { add(header, 'th', label).scope = 'col'; });
      const body = add(table, 'tbody');
      for (const row of [{ title: 'Overall', ...result.overall }, ...result.scenarios]) {
        const tr = add(body, 'tr');
        add(tr, 'th', row.title).scope = 'row';
        const heap = row.jsHeapBytes?.peak;
        [
          row.frames, row.fps?.average, row.fps?.minimum, row.fps?.maximum, row.fps?.onePercentLow,
          row.frameTimeMs?.average, row.frameTimeMs?.p95, row.frameTimeMs?.p99, row.estimatedDroppedFrames60Hz,
          row.drawCalls?.average, row.renderedTriangles?.average, row.geometries?.peak, row.textures?.peak,
          heap == null ? null : (heap / 1024 ** 2).toFixed(2), row.cpuRenderMs?.average,
          row.actions?.length ? `${row.actions.filter(action => action.accepted).length}/${row.actions.length}` : null,
        ].forEach(value => add(tr, 'td', value ?? '—'));
      }

      const { environment, lifecycle } = result;
      const failed = result.scenarios.flatMap(scenario => scenario.actions
        .filter(action => !action.accepted).map(action => `${scenario.title} · ${action.action}`));
      if (failed.length) add(panel, 'p', 'Failed actions · ' + failed.join(', '));
      add(panel, 'p', `Warm-up ${result.warmupMs / 1000} s · measured ${(result.measuredMs / 1000).toFixed(2)} s · context losses ${result.webglContextLosses}`);
      if (environment) {
        const { gpu, viewport, drawingBuffer, devicePixelRatio, deviceType, userAgent } = environment;
        add(panel, 'p', `${deviceType} · ${gpu.backend} · ${gpu.renderer ?? 'GPU unavailable'}`);
        add(panel, 'p', `Viewport ${viewport.width} × ${viewport.height} · buffer ${drawingBuffer.width} × ${drawingBuffer.height} · DPR ${devicePixelRatio}`);
        add(panel, 'p', userAgent);
      }
      const resets = lifecycle.resetMs.map(ms => ms.toFixed(2)).join(', ');
      add(panel, 'p', `Scene load ${lifecycle.loadMs?.toFixed(2) ?? '—'} ms · first render ${lifecycle.firstRenderMs?.toFixed(2) ?? '—'} ms · dispose ${lifecycle.disposalMs?.toFixed(2) ?? '—'} ms · resets (ms) ${resets || '—'}`);
      add(panel, 'p', 'Frame times use requestAnimationFrame. Drops are estimates against a 60 Hz target. JS heap is browser-reported. GPU memory bytes are unavailable.');
    },
  };
}
