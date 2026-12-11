import { clamp } from '../../core/math.js';

// Slides box items along a fixed rail. Every item keeps the rail's y/z and any x inside the
// range, as long as it stays `gap` away from the other installed items; a crowded drop moves to
// the closest free spot and returns null when the rail is full.
export function createRailSlider({ min, max, gap, y, z, peers }) {
  return self => point => {
    const others = peers().filter(entry => entry !== self && entry.object.visible).map(entry => entry.object.position.x);
    const free = x => others.every(other => Math.abs(x - other) >= gap - 1e-6);
    const wanted = clamp(point.x, min, max);
    let best = free(wanted) ? wanted : undefined;
    if (best === undefined) {
      for (const x of others.flatMap(other => [other - gap, other + gap]).map(x => clamp(x, min, max))) {
        if (free(x) && (best === undefined || Math.abs(x - wanted) < Math.abs(best - wanted))) best = x;
      }
    }
    return best === undefined ? null : point.set(best, y, z);
  };
}
