// Hand hints for the shops and free-play scenes. There is no idle wait: whenever `source()` (or `sources()`) names a valid
// target the hint is there at once, so the child always knows what to do. A hint goes away only when its target is tapped
// (`tapped(target)`: the interaction has started) or stops being a candidate; pointer moves, camera moves and timers never hide it.
// `sources()` gives a list of hints, of which at most `max` are shown at once, the most relevant first.
// `delay` (default 0) only exists for callers that want a wait before the first hint.
export function createHandGuide({ source, sources = null, max = 1, delay = 0, enabled = () => true }) {
  if ((typeof source !== 'function' && typeof sources !== 'function') || !(delay >= 0)) throw new TypeError('Invalid hand guide');
  let idle = 0, shown = [];
  const used = new Map(); // tapped target -> seconds left until it may get a hand again
  // A hint that is already shown stays on its hand while its target is still a candidate: hands never jump to another
  // target just because the priority order changed. Free hands take the best remaining candidates.
  const list = () => {
    const all = (sources ? sources() : [source()]).filter(Boolean);
    for (const target of [...used.keys()]) if (!all.some(c => c.target === target)) used.delete(target); // invalid: forget the tap
    const candidates = all.filter(c => !used.has(c.target));
    const next = Array.from({ length: max }, (_, i) => candidates.find(c => c.target === shown[i]?.target) ?? null);
    for (const candidate of candidates) {
      if (next.some(hint => hint?.target === candidate.target)) continue;
      const free = next.indexOf(null);
      if (free < 0) break;
      next[free] = candidate;
    }
    return next;
  };
  return {
    get hint() { return shown.find(Boolean) ?? null; },
    get hints() { return shown; },
    // Call when the player taps `target`: its hint goes away. `reshowAfter` (seconds) lets a target that stays valid
    // (free-play scenes) get a hand again later; by default it stays hidden until it has been invalid once.
    tapped(target, reshowAfter = Infinity) { used.set(target, reshowAfter); shown = shown.map(hint => (hint?.target === target ? null : hint)); },
    // Drops every hint at once (a scene reset).
    notify() { shown = []; },
    // Call once per frame; returns the hint to show, or null.
    update(dt) {
      if (!enabled()) { idle = 0; shown = []; return null; }
      idle += dt;
      for (const [target, left] of used) { if (left - dt <= 0) used.delete(target); else used.set(target, left - dt); }
      shown = idle >= delay ? list() : [];
      return shown.find(Boolean) ?? null;
    },
    reset() { idle = 0; shown = []; used.clear(); },
    captureState() { return { idle }; },
    restoreState(state) { idle = Number.isFinite(state?.idle) && state.idle >= 0 ? state.idle : 0; shown = []; used.clear(); },
  };
}

// Hooks a hand guide into a tap-only shop scene. `source()` returns the single next hint `{target}` (the same thing a
// picture bubble marks) or null; `targets` are the tap targets the guide may point at: each gets `guideRepeat`
// (the shared tap guide shows the hand only for the hinted target) and a tap on it hides the hint. Returns the
// guide. The hand is there at once and goes away only when its target is tapped or becomes invalid.
export function attachTapGuide(room, { source, sources, max = 1, delay = 0, pauseMs = 0, reshowAfter = Infinity, targets = [] }) {
  const guide = createHandGuide({ source, sources, max, delay });
  room.tapGuideHands = max;
  room.tapGuidePauseMs = pauseMs;
  for (const target of targets) {
    // `slot` is which pointing hand asks (0 is the first, most relevant hint).
    target.guideRepeat = (slot = 0) => guide.hints[slot]?.target === target;
    const original = target.onTap;
    target.onTap = (...args) => { guide.tapped(target, reshowAfter); return original?.apply(target, args); };
  }
  const update = room.update;
  room.update = (dt, viewer) => { update?.(dt, viewer); guide.update(dt); };
  const reset = room.reset;
  room.reset = (...args) => { guide.reset(); return reset?.(...args); };
  room.handGuide = guide;
  return guide;
}

// Generic hand guide for free-play scenes (any area): at once up to `max` hands point at things the
// child can tap, so the child always knows what to click. Floor stains (ids with "spill" or "stain") come first, then
// the usable targets tapped least recently, so the hand tours the scene. A hint nobody taps within `staleSeconds` is
// skipped (it may be hidden behind something). Targets that already bring their own `guideRepeat` (scene-specific
// guides, drag steps) and targets with `guide: false` are left alone. It only marks targets, never changes play.
export function attachIdleGuide(room, { delay = 0, max = 2, staleSeconds = 10, reshowAfter = 3 } = {}) {
  const targets = (room.tapTargets ?? []).filter(target => target.guide !== false && target.object && !target.guideRepeat && target.active !== false);
  if (!targets.length) return room;
  const lastTap = new Map(targets.map(target => [target, -1]));
  let clock = 0, stale = 0, watching = null;
  const shown = target => { for (let node = target.pickObject ?? target.object; node; node = node.parent) if (!node.visible) return false; return true; };
  const isStain = target => /spill|stain/.test(target.id ?? '');
  for (const target of targets) {
    const original = target.onTap;
    target.onTap = (...args) => { lastTap.set(target, ++clock); return original?.apply(target, args); };
  }
  const sources = () => targets.filter(target => target.enabled?.() !== false && target.active !== false && shown(target))
    .sort((a, b) => (isStain(b) - isStain(a)) || (lastTap.get(a) - lastTap.get(b)))
    .map(target => ({ target }));
  const guide = attachTapGuide(room, { sources, max, delay, reshowAfter, targets });
  room.tapGuide = true;
  const update = room.update;
  room.update = (dt, viewer) => {
    update?.(dt, viewer);
    const current = guide.hints.find(Boolean)?.target ?? null;
    if (!current || current !== watching) { watching = current; stale = 0; return; }
    stale += dt;
    if (stale >= staleSeconds) { lastTap.set(current, ++clock); stale = 0; watching = null; guide.tapped(current, reshowAfter); }
  };
  return room;
}
