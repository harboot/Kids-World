// Rules of the Family Massage visit, independent of THREE and of any scene: which family is inside and which step comes
// next. The scene drives people, props and bubbles from the events below (the same split as happy-teeth-flow.js).
//
// Made for ages 3-4: no score, money, penalty or timer on the child. The only clocks are the random gap between
// families and the short animations; every request waits as long as needed. Nobody pays here: the tea is the reward.
//
// One visit is a whole family (2-3 people) and only ONE family is inside at a time:
//   arrive({family, needs}) 'entering' -> atShelf(id) 'shoes' (tap the shoe shelf) -> 'unshoeing' for `shoeSeconds`
//   -> 'to-bench' -> seated(id) 'waiting' (tap a family member or a therapist) -> call(id, needs) 'settling'
//   (adults lie on the mats, a child sits at the foot bath or in the massage chair) -> placed(id)
//   -> the steps below, each one asked with a bubble and started by tap(id), then it runs for its own seconds:
//        'towel' (only with a mat guest)  'steam' (only with a foot bath child)  'shoulder'  'back'  'feet'
//        'stones' (only with an adult on a mat)
//   -> 'rising' (everybody gets up and goes to the tea table) -> risen(id) -> 'tea' (tap; the cups arrive and all drink)
//   -> 'leaving' (shoes back on, wave, out of the door) -> gone(id).
// `needs` = {towel, steam, stones} says which optional steps this family takes (the scene knows the furniture).
// Events (subscribe): {type: 'bubble' | 'shoes' | 'bench' | 'call' | 'start' | 'end' | 'rise' | 'leave' | 'gone', visit, step?}
const between = (random, [min, max]) => min + (max - min) * random();
export const massageSteps = ['towel', 'steam', 'shoulder', 'back', 'feet', 'stones'];

export function createMassageFlow({
  gap = [8, 16], firstGap = [3, 3], shoeSeconds = 1.2,
  seconds = { towel: 2.6, steam: 4, shoulder: 3.4, back: 3.4, feet: 3.4, stones: 4, tea: 6 }, random = Math.random,
} = {}) {
  const visits = new Map();
  const listeners = new Set();
  const emit = event => { for (const fn of listeners) fn(event); };
  let countdown = between(random, firstGap), serial = 0, completed = 0;
  const find = id => visits.get(id) ?? null;
  const setState = (visit, state) => { visit.state = state; visit.busy = 0; emit({ type: 'bubble', visit }); };
  const stepsOf = visit => massageSteps.filter(step => !['towel', 'steam', 'stones'].includes(step) || visit.needs[step]);
  function nextStep(visit, from = null) {
    const list = stepsOf(visit);
    const next = from === null ? list[0] : list[list.indexOf(from) + 1];
    if (next) setState(visit, next);
    else { setState(visit, 'rising'); emit({ type: 'rise', visit }); }
  }

  const api = {
    get visits() { return [...visits.values()]; },
    get inside() { return visits.size; },
    get completedCount() { return completed; },
    get arrivalDue() { return countdown <= 0 && visits.size === 0; },
    find,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    restart() { countdown = between(random, firstGap); },

    // A family is on the way in.
    arrive({ family }) {
      if (visits.size) return null;
      const visit = { id: ++serial, family, needs: { towel: false, steam: false, stones: false }, state: 'entering', busy: 0, seconds: 0 };
      visits.set(visit.id, visit);
      countdown = between(random, gap);
      return visit;
    },
    // Everybody stands at the shoe shelf.
    atShelf(id) {
      const visit = find(id);
      if (visit?.state !== 'entering') return false;
      setState(visit, 'shoes');
      return true;
    },
    // Tap on the shoe shelf: the shoes fly onto it and slippers go on.
    shoes(id) {
      const visit = find(id);
      if (visit?.state !== 'shoes') return false;
      visit.state = 'unshoeing';
      visit.busy = shoeSeconds;
      emit({ type: 'bubble', visit });
      emit({ type: 'shoes', visit });
      return true;
    },
    seated(id) {
      const visit = find(id);
      if (visit?.state !== 'to-bench') return false;
      setState(visit, 'waiting');
      return true;
    },
    // Tap on a family member or a therapist: the family goes to the mats (needs = the optional steps to take).
    call(id, needs = {}) {
      const visit = find(id);
      if (visit?.state !== 'waiting') return false;
      visit.needs = { towel: !!needs.towel, steam: !!needs.steam, stones: !!needs.stones };
      setState(visit, 'settling');
      emit({ type: 'call', visit });
      return true;
    },
    // Everybody lies, sits or soaks at their place.
    placed(id) {
      const visit = find(id);
      if (visit?.state !== 'settling') return false;
      nextStep(visit);
      return true;
    },
    // Tap on what the bubble shows (shelf, foot bath, therapist, tray): the step runs for its own seconds.
    tap(id, step) {
      const visit = find(id);
      if (!visit || visit.state !== step || visit.busy > 0 || !seconds[step]) return false;
      visit.busy = visit.seconds = seconds[step];
      emit({ type: 'bubble', visit });
      emit({ type: 'start', visit, step });
      return true;
    },
    // Everybody sits at the tea table.
    risen(id) {
      const visit = find(id);
      if (visit?.state !== 'rising') return false;
      setState(visit, 'tea');
      return true;
    },
    // The visit has to end now (a place was moved away).
    leave(id) {
      const visit = find(id);
      if (!visit || visit.state === 'leaving') return false;
      setState(visit, 'leaving');
      emit({ type: 'leave', visit });
      return true;
    },
    // The family has vanished outside.
    gone(id) {
      const visit = find(id);
      if (!visit) return false;
      visits.delete(id);
      completed++;
      emit({ type: 'gone', visit });
      return true;
    },
    update(dt) {
      countdown -= dt;
      for (const visit of visits.values()) {
        if (visit.busy <= 0) continue;
        visit.busy -= dt;
        if (visit.busy > 0) continue;
        visit.busy = 0;
        if (visit.state === 'unshoeing') { setState(visit, 'to-bench'); emit({ type: 'bench', visit }); }
        else if (visit.state === 'tea') { emit({ type: 'end', visit, step: 'tea' }); setState(visit, 'leaving'); emit({ type: 'leave', visit }); }
        else { const step = visit.state; emit({ type: 'end', visit, step }); nextStep(visit, step); }
      }
    },
    reset() { visits.clear(); countdown = between(random, firstGap); },
  };
  return api;
}
