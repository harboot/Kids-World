// Exponential follower for procedural pose channels. Feed it the target value of
// every channel each frame; it returns values that approach the target smoothly,
// so any instant switch of pose, outfit or action becomes a short blend.
export function createPoseSmoother({ rate = 12 } = {}) {
  const values = {};
  let primed = false;
  return {
    step(dt, target, still = false) {
      const k = !primed || still ? 1 : 1 - Math.exp(-Math.max(0, dt) * rate);
      for (const key of Object.keys(target)) {
        const next = target[key];
        values[key] = k >= 1 || !Number.isFinite(values[key]) ? next : values[key] + (next - values[key]) * k;
      }
      primed = true;
      return values;
    },
    reset() { primed = false; for (const key of Object.keys(values)) delete values[key]; },
  };
}
