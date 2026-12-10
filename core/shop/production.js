// Slot bookkeeping for a shop that makes things in advance (burgers on a serving table, cups
// on a rack). THREE-free: scenes draw the items and the staff animation from its events.
//
// Made for ages 3-4: no timers beyond a short "being made" animation, no penalty and no score.
// A request on a full line is simply refused ({ok: false, reason: 'full'}).
//
// Config: {kinds: {burger: {slots: 3, seconds: 1.4}, drink: {slots: 3, seconds: 1.1}}}
//   slots    how many items the line holds (a slot stays taken from `request` until `consume`)
//   seconds  how long an item is "being made" before it is ready; 0 is instant
// Slot states: 'empty' | 'making' | 'ready'. New items take the lowest empty slot.
// Events: {type: 'start' | 'ready' | 'consume', kind, slot}
export function createProductionLine(config) {
  const kinds = new Map();
  for (const [kind, { slots, seconds = 0 } = {}] of Object.entries(config?.kinds ?? {})) {
    if (!Number.isInteger(slots) || slots < 1 || !(seconds >= 0)) throw new TypeError(`Invalid production kind ${kind}`);
    kinds.set(kind, { seconds, slots: Array.from({ length: slots }, () => ({ state: 'empty', left: 0 })) });
  }
  if (!kinds.size) throw new TypeError('A production line needs at least one kind');
  const listeners = new Set();
  const emit = event => { for (const fn of listeners) fn(event); };
  const lineOf = kind => kinds.get(kind);
  const count = (kind, state) => lineOf(kind)?.slots.filter(slot => !state || slot.state === state).length ?? 0;

  return {
    get kinds() { return [...kinds.keys()]; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    slotCount: kind => lineOf(kind)?.slots.length ?? 0,
    // Items that are making or ready (the number that counts toward the maximum).
    count: kind => count(kind, null) - count(kind, 'empty'),
    readyCount: kind => count(kind, 'ready'),
    states: kind => lineOf(kind)?.slots.map(slot => slot.state) ?? [],
    isFull: kind => !!lineOf(kind) && count(kind, 'empty') === 0,
    isReady: (kind, slot) => lineOf(kind)?.slots[slot]?.state === 'ready',

    request(kind) {
      const line = lineOf(kind);
      if (!line) return { ok: false, reason: 'unknown-kind' };
      const slot = line.slots.findIndex(entry => entry.state === 'empty');
      if (slot < 0) return { ok: false, reason: 'full' };
      line.slots[slot] = { state: 'making', left: line.seconds };
      emit({ type: 'start', kind, slot });
      if (line.seconds === 0) { line.slots[slot].state = 'ready'; emit({ type: 'ready', kind, slot }); }
      return { ok: true, slot };
    },
    update(dt) {
      for (const [kind, line] of kinds) line.slots.forEach((entry, slot) => {
        if (entry.state !== 'making') return;
        entry.left -= dt;
        if (entry.left <= 0) { entry.state = 'ready'; emit({ type: 'ready', kind, slot }); }
      });
    },
    // Takes a READY item out of its slot (served, or thrown away). Items still being made stay.
    consume(kind, slot) {
      const entry = lineOf(kind)?.slots[slot];
      if (entry?.state !== 'ready') return false;
      entry.state = 'empty';
      emit({ type: 'consume', kind, slot });
      return true;
    },

    reset() { for (const line of kinds.values()) line.slots.forEach(entry => { entry.state = 'empty'; entry.left = 0; }); },
    // Only the ready slots are saved: an item that was still being made is dropped.
    captureState() {
      return Object.fromEntries([...kinds].map(([kind, line]) =>
        [kind, line.slots.flatMap((entry, slot) => entry.state === 'ready' ? [slot] : [])]));
    },
    restoreState(state) {
      this.reset();
      for (const [kind, line] of kinds) {
        for (const slot of Array.isArray(state?.[kind]) ? state[kind] : []) {
          if (Number.isInteger(slot) && line.slots[slot]) line.slots[slot].state = 'ready';
        }
      }
    },
  };
}
