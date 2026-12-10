// Idle hint for the Little Town shops. After `delay` seconds without input it exposes the
// single next action from `source()` (usually shopVisit.nextAction); any input hides it
// again. The scene turns the action into a hand pointing at the right object.
// `source()` gives the one next hint; `sources()` (instead) gives a list of hints, of which at most `max` are shown at once
// (the Little Town shops show up to two pointing hands, the most relevant first).
export function createHandGuide({ source, sources = null, max = 1, delay = 4, enabled = () => true }) {
  if ((typeof source !== 'function' && typeof sources !== 'function') || !(delay >= 0)) throw new TypeError('Invalid hand guide');
  let idle = 0, shown = [];
  const list = () => (sources ? sources() : [source()]).filter(Boolean).slice(0, max);
  return {
    get hint() { return shown[0] ?? null; },
    get hints() { return shown; },
    // Call on every pointer press or drag step.
    notify() { idle = 0; shown = []; },
    // Call once per frame; returns the hint to show, or null.
    update(dt) {
      if (!enabled()) { idle = 0; shown = []; return null; }
      idle += dt;
      shown = idle >= delay ? list() : [];
      return shown[0] ?? null;
    },
    reset() { idle = 0; shown = []; },
    captureState() { return { idle }; },
    restoreState(state) { idle = Number.isFinite(state?.idle) && state.idle >= 0 ? state.idle : 0; shown = []; },
  };
}

// Hooks a hand guide into a tap-only shop scene. `source()` returns the single next hint `{target}` (the same thing a
// picture bubble marks) or null; `targets` are the tap targets the guide may point at: each gets `guideRepeat`
// (the shared tap guide shows the hand only for the hinted target) and any tap on it hides the hint. Returns the
// guide: call `guide.notify()` when something fresh appears (a new request) to wait a few seconds before pointing.
export function attachTapGuide(room, { source, sources, max = 1, delay = 4, pauseMs = 1500, targets = [] }) {
  const guide = createHandGuide({ source, sources, max, delay });
  room.tapGuideHands = max;
  room.tapGuidePauseMs = pauseMs;
  for (const target of targets) {
    // `slot` is which pointing hand asks (0 is the first, most relevant hint).
    target.guideRepeat = (slot = 0) => guide.hints[slot]?.target === target;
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
