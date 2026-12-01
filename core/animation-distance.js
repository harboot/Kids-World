// Cosmetic pose scheduling only. Call after navigation and gameplay state updates.
// World-space positions must share a coordinate system. Missing viewer fails open.
// Near: native cadence; medium: 15 Hz; far: 5 Hz; beyond 115: hold pose.
// Hysteresis prevents repeated tier switching near distance boundaries.
const limits = [25, 60, 115];
const intervals = [0, 1/15, 1/5, Infinity];
const margin = 3;
export function createAnimationDistanceGate() {
  let tier = -1, elapsed = 0;
  return function shouldPose(dt, viewer, actor, force = false) {
    if (force || !viewer || !actor || !Number.isFinite(dt) || dt <= 0) {
      tier = -1; elapsed = 0; return true;
    }
    const x = viewer.x - actor.x, y = viewer.y - actor.y, z = viewer.z - actor.z;
    const squared = x*x + y*y + z*z;
    if (!Number.isFinite(squared)) { tier = -1; elapsed = 0; return true; }
    let next = tier;
    if (next < 0) {
      next = 0;
      while (next < limits.length && squared > limits[next] ** 2) next++;
    } else {
      while (next < limits.length && squared > (limits[next] + margin) ** 2) next++;
      while (next > 0 && squared < (limits[next-1] - margin) ** 2) next--;
    }
    if (next !== tier) { tier = next; elapsed = 0; return tier !== 3; }
    if (tier === 3) return false;
    elapsed += dt;
    if (elapsed + 1e-9 < intervals[tier]) return false;
    elapsed = 0;
    return true;
  };
}
