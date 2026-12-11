// Rules of the Family Massage visit, independent of THREE and of any scene: which family is inside, which member is
// served and which step comes next. The scene drives people, props and bubbles from the events below (the same split as
// happy-teeth-flow.js).
//
// Made for ages 3-4: no score, money, penalty or timer on the child. The only clocks are the random gap between
// families and the short animations; every request waits as long as needed. Nobody pays here: the tea is the reward.
//
// ONE family (2-3 people) is inside at a time and it is served ONE PERSON at a time:
//   arrive({family}) 'entering' -> atShelf(id) 'shoes' (tap the shoe shelf) -> 'unshoeing' for `shoeSeconds`
//   -> 'to-bench' -> seated(id) 'waiting' (tap a person on the bench) -> call(id, kind, prep) 'settling'
//   (kind 'mat': an adult lies on a mat; kind 'bath': a child sits at the foot bath) -> placed(id)
//   -> kind 'mat':  'towel' (tap the towel shelf; the towel flies to the mat) then 'shoulder' 'back' 'feet' on their own
//      kind 'bath': 'stones' (tap the hot stones; they fly into the foot bath) then 'steam' on their own
//      (`prep` false skips the towel / stones tap when that furniture is missing)
//   -> 'rising' (the person gets up and walks to the tea table) -> risen(id) -> 'tea' (stands there; sip(id) once a cup is
//   full, the scene refills empty cups when the table is tapped) -> the person leaves ('done') -> 'waiting' again for the
//   next person of the family, or 'finished' after the last one -> gone(id).
// Events (subscribe): {type: 'bubble' | 'shoes' | 'bench' | 'call' | 'start' | 'end' | 'rise' | 'done' | 'leave' | 'gone', visit, step?}
const between = (random, [min, max]) => min + (max - min) * random();
export const massageSteps = ['towel', 'shoulder', 'back', 'feet', 'stones', 'steam'];
// The step that runs on its own after the given one (a tap step is followed by the running steps).
const chain = { towel: 'shoulder', shoulder: 'back', back: 'feet', stones: 'steam' };
const tapSteps = ['towel', 'stones'];

export function createMassageFlow({
  gap = [8, 16], firstGap = [3, 3], shoeSeconds = 1.2,
  seconds = { towel: 2.6, shoulder: 3.4, back: 3.4, feet: 3.4, stones: 2.4, steam: 5, tea: 4 }, random = Math.random,
} = {}) {
  const visits = new Map();
  const listeners = new Set();
  const emit = event => { for (const fn of listeners) fn(event); };
  let countdown = between(random, firstGap), serial = 0, completed = 0;
  const find = id => visits.get(id) ?? null;
  const setState = (visit, state) => { visit.state = state; visit.busy = 0; emit({ type: 'bubble', visit }); };
  // A step that runs for its own seconds (a tap step after the tap, the others at once).
  function run(visit, step) {
    visit.state = step;
    visit.busy = visit.seconds = seconds[step];
    emit({ type: 'bubble', visit });
    emit({ type: 'start', visit, step });
  }
  function finishMember(visit) {
    visit.served++;
    emit({ type: 'done', visit, last: visit.served >= visit.count });
    setState(visit, visit.served >= visit.count ? 'finished' : 'waiting');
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
    arrive({ family, count = family?.length || 1 }) {
      if (visits.size) return null;
      const visit = { id: ++serial, family, count, served: 0, kind: null, prep: true, state: 'entering', busy: 0, seconds: 0 };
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
    // Tap on a person of the family: that person goes to a mat ('mat') or to the foot bath ('bath').
    call(id, kind, prep = true) {
      const visit = find(id);
      if (visit?.state !== 'waiting' || !['mat', 'bath'].includes(kind)) return false;
      visit.kind = kind;
      visit.prep = !!prep;
      setState(visit, 'settling');
      emit({ type: 'call', visit });
      return true;
    },
    // The person lies or sits at the place.
    placed(id) {
      const visit = find(id);
      if (visit?.state !== 'settling') return false;
      const first = visit.kind === 'mat' ? 'towel' : 'stones';
      if (visit.prep) setState(visit, first);
      else run(visit, chain[first]);
      return true;
    },
    // Tap on the towel shelf or the hot stones (whichever the bubble shows): it flies, then the massage or the soak runs.
    tap(id, step) {
      const visit = find(id);
      if (!visit || visit.state !== step || visit.busy > 0 || !tapSteps.includes(step)) return false;
      run(visit, step);
      return true;
    },
    // The person stands at the tea table.
    risen(id) {
      const visit = find(id);
      if (visit?.state !== 'rising') return false;
      setState(visit, 'tea');
      return true;
    },
    // A cup is full: the person drinks.
    sip(id) {
      const visit = find(id);
      if (visit?.state !== 'tea' || visit.busy > 0) return false;
      visit.busy = visit.seconds = seconds.tea;
      emit({ type: 'bubble', visit });
      emit({ type: 'start', visit, step: 'tea' });
      return true;
    },
    // There is no tea table: the person leaves without tea.
    skipTea(id) {
      const visit = find(id);
      if (visit?.state !== 'tea' || visit.busy > 0) return false;
      finishMember(visit);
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
        const step = visit.state;
        if (step === 'unshoeing') { setState(visit, 'to-bench'); emit({ type: 'bench', visit }); }
        else if (step === 'tea') { emit({ type: 'end', visit, step }); finishMember(visit); }
        else {
          emit({ type: 'end', visit, step });
          if (chain[step]) run(visit, chain[step]);
          else { setState(visit, 'rising'); emit({ type: 'rise', visit }); }
        }
      }
    },
    reset() { visits.clear(); countdown = between(random, firstGap); },
  };
  return api;
}
