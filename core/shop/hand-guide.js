// Idle hint for the Little Town shops. After `delay` seconds without input it exposes the
// single next action from `source()` (usually shopVisit.nextAction); any input hides it
// again. The scene turns the action into a hand pointing at the right object.
export function createHandGuide({ source, delay = 4, enabled = () => true }) {
  if (typeof source !== 'function' || !(delay >= 0)) throw new TypeError('Invalid hand guide');
  let idle = 0, shown = null;
  return {
    get hint() { return shown; },
    // Call on every pointer press or drag step.
    notify() { idle = 0; shown = null; },
    // Call once per frame; returns the hint to show, or null.
    update(dt) {
      if (!enabled()) { idle = 0; return (shown = null); }
      idle += dt;
      shown = idle >= delay ? source() ?? null : null;
      return shown;
    },
    reset() { idle = 0; shown = null; },
    captureState() { return { idle }; },
    restoreState(state) { idle = Number.isFinite(state?.idle) && state.idle >= 0 ? state.idle : 0; shown = null; },
  };
}
