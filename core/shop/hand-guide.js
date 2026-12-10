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

// Hooks a hand guide into a tap-only shop scene. `source()` returns the single next hint `{target}` (the same thing a
// picture bubble marks) or null; `targets` are the tap targets the guide may point at: each gets `guideRepeat`
// (the shared tap guide shows the hand only for the hinted target) and any tap on it hides the hint. Returns the
// guide: call `guide.notify()` when something fresh appears (a new request) to wait a few seconds before pointing.
export function attachTapGuide(room, { source, delay = 4, targets = [] }) {
  const guide = createHandGuide({ source, delay });
  for (const target of targets) {
    target.guideRepeat = () => guide.hint?.target === target;
    const original = target.onTap;
    target.onTap = (...args) => { guide.notify(); return original?.apply(target, args); };
  }
  const update = room.update;
  room.update = (dt, viewer) => { update?.(dt, viewer); guide.update(dt); };
  const reset = room.reset;
  room.reset = (...args) => { guide.reset(); return reset?.(...args); };
  room.handGuide = guide;
  return guide;
}
