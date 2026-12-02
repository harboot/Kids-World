// Opt-in static decorative batches only. No gameplay or collision state is changed.
// Scene-local registry avoids a full scene traversal on each frame.
const registries = new WeakMap();

export function spatialBuckets(entries, position, cellSize = 32) {
  const buckets = new Map();
  for (let i = 0; i < entries.length; i++) {
    const [x,z] = position(entries[i]);
    const key = Math.floor(x/cellSize) + ':' + Math.floor(z/cellSize);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(i);
  }
  return [...buckets.values()];
}

export function registerDistanceBatch(scene, mesh, distance) {
  // Never hide shadow casters (shadow maps may be cached).
  if (mesh.castShadow || !Number.isFinite(distance) || distance <= 0) return;
  mesh.computeBoundingSphere();
  const sphere = mesh.boundingSphere;
  if (!sphere || !Number.isFinite(sphere.radius)) return;
  mesh.updateWorldMatrix(true, false);
  const bounds = sphere.clone().applyMatrix4(mesh.matrixWorld);
  if (!registries.has(scene)) registries.set(scene, []);
  registries.get(scene).push({mesh, bounds, distance, culled:false});
}

export function withDistanceCulling(scene, viewer, render, stats) {
  const entries = registries.get(scene);
  if (!entries || !viewer) {
    if (stats) stats.total = stats.culled = 0;
    return render();
  }
  const hidden = [];
  let culled = 0;
  try {
    for (const entry of entries) {
      const {mesh,bounds,distance} = entry;
      if (!mesh.visible || mesh.castShadow) continue;
      // Nearest point of the bounding sphere, rather than its origin.
      // Hysteresis: restore slightly before the original cutoff.
      const limit = bounds.radius + Math.max(0, distance - (entry.culled ? 4 : 0));
      entry.culled = bounds.center.distanceToSquared(viewer) > limit*limit;
      if (entry.culled) {
        hidden.push(mesh);
        mesh.visible = false;
        culled++;
      }
    }
    if (stats) { stats.total = entries.length; stats.culled = culled; }
    return render();
  } finally {
    // Preserve visibility for exports, alternate cameras and gameplay.
    for (const mesh of hidden) mesh.visible = true;
  }
}
