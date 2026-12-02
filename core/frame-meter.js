const windowMs = 5_000;
const refreshMs = 1_000;

export function isFpsView(url) {
  return url.searchParams.get('view') === 'fps';
}

export function createFrameMeter(label) {
  let sceneStats = null;
  let lastScene = null;
  const samples = [];
  let active = false;
  let previous = null;
  let refreshAt = 0;

  return {
    setActive(enabled) {
      if (enabled === active) return;
      active = enabled;
      label.hidden = !active;
      samples.length = 0;
      previous = null;
      sceneStats = null;
      lastScene = null;
      if (active) label.textContent = 'P95 …';
    },
    sample(stamp, readMetrics, scene) {
      if (!active) return;
      if (scene !== lastScene) {
        lastScene = scene;
        sceneStats = null;
        samples.length = 0;
        previous = null;
        label.textContent = 'P95 …';
      }
      if (previous === null) {
        previous = stamp;
        refreshAt = stamp + refreshMs;
        return;
      }
      if (stamp <= previous) return;
      samples.push({ stamp, duration: stamp - previous });
      previous = stamp;
      if (stamp < refreshAt) return;

      const first = samples.findIndex(sample => sample.stamp > stamp - windowMs);
      samples.splice(0, first);
      const durations = samples.map(sample => sample.duration).sort((a, b) => a - b);
      const p95 = durations[Math.ceil(.95 * durations.length) - 1];
      label.textContent = `P95 ${p95.toFixed(1)} ms · ~${(1_000 / p95).toFixed(1)} FPS`;
      if (readMetrics) {
        const metrics = readMetrics();
        if (!sceneStats && scene) {
          let meshes = 0, triangles = 0;
          scene.traverse(object => {
            if (!object.isMesh) return;
            meshes++;
            const geometry = object.geometry;
            const count = geometry?.index?.count ?? geometry?.attributes?.position?.count ?? 0;
            triangles += Math.floor(count / 3) * (object.isInstancedMesh ? object.count : 1);
          });
          sceneStats = { meshes, triangles };
        }
        const average = durations.reduce((sum, duration) => sum + duration, 0) / durations.length;
        const fmt = value => Number.isFinite(value) ? value.toLocaleString('en-US') : '—';
        label.textContent += [
          `Avg ${(1000 / average).toFixed(1)} FPS`,
          `Triangles ${fmt(metrics.triangles)} · Calls ${fmt(metrics.calls)}`,
          `Scene snapshot: ${fmt(sceneStats?.triangles)} tris · ${fmt(sceneStats?.meshes)} meshes`,
          `Geo ${fmt(metrics.geometries)} · Tex ${fmt(metrics.textures)}`,
          `Camera far ${fmt(metrics.far)}`,
          `Distance batches ${fmt(metrics.distanceCulled)} / ${fmt(metrics.distanceTotal)} culled`,
          ...(metrics.roomTotal ? [`Rooms ${fmt(metrics.roomCulled)} / ${fmt(metrics.roomTotal)} culled · Meshes ${fmt(metrics.roomMeshes)}`] : []),
          ...(metrics.collisionTotal !== undefined ? [
            `Colliders ${fmt(metrics.collisionTotal)} · Indexed ${fmt(metrics.collisionIndexed)} (S ${fmt(metrics.collisionStatic)} / D ${fmt(metrics.collisionDynamic)})`,
            `Collision candidates ${fmt(metrics.collisionCandidates)} / ${fmt(metrics.collisionBaseline)}`,
            `Collision tests ${fmt(metrics.collisionChecks)} · Queries ${fmt(metrics.collisionQueries)}`
          ] : [])
        ].map(line => '\n' + line).join('');
      }
      refreshAt = stamp + refreshMs;
    },
  };
}
