// Shared scene lifecycle helpers: a repeating ambient cue timer and a composer that
// merges reset/captureState/restoreState of several modules.

// Plays one cue every `interval` seconds (first after `first`), cycling through `cues`.
// A cue is either a key passed to play(key) or a function called as cue(index).
// captureState() keeps the {ambientWait, ambientIndex} keys that scenes already store.
export function createAmbientCue({ first = 8, interval = 9, cues, play }) {
  let wait = first, index = 0;
  return {
    update(dt) {
      wait -= dt;
      if (wait > 0) return false;
      const cue = cues[index++ % cues.length];
      if (typeof cue === 'function') cue(); else play?.(cue);
      wait = interval;
      return true;
    },
    reset() { wait = first; index = 0; },
    captureState() { return { ambientWait: wait, ambientIndex: index }; },
    restoreState(state) { wait = state?.ambientWait ?? first; index = state?.ambientIndex ?? 0; },
  };
}

// modules: { name: { reset?, captureState?, restoreState? } }, applied in key order.
// Captured state is { name: module.captureState() }; restore passes each module its own slice.
export function composeLifecycle(modules) {
  const entries = Object.entries(modules);
  return {
    reset() { for (const [, m] of entries) m.reset?.(); },
    captureState() {
      const state = {};
      for (const [name, m] of entries) if (m.captureState) state[name] = m.captureState();
      return state;
    },
    restoreState(state) { for (const [name, m] of entries) m.restoreState?.(state?.[name]); },
  };
}
