// Rules of the Laundry visit, independent of THREE and of any scene: which customer is inside, which machine they use
// and which step comes next. The scene drives people, props and bubbles from the events below (the same split as
// happy-teeth-flow.js and family-massage-flow.js).
//
// Made for ages 3-4: self service, no cashier, no money, no score, no penalty. The only clocks are the random gap
// between customers and the short machine animations; every request waits as long as needed.
//
// Each customer comes ALONE with one basket of dirty clothes and uses ONE washer, ONE dryer and the iron table in turn
// (machines and the table are shared: a customer who finds none free waits on a bench or beside the machine):
//   enter({guest}) 'entering' -> arrived(id): 'dirty' at the washer (or 'queue' on a bench when no washer is free; the
//   next free washer calls the longest-waiting customer: 'to-washer' -> arrived(id) -> 'dirty')
//   tapCustomer(id) 'loading' (the clothes fly into the washer) -> 'wash-ready' -> tapMachine(washer) 'washing' ->
//   'wash-done' -> (a free dryer: the clothes fly there, the customer walks over: 'to-dryer' -> arrived(id)) 'dry-ready'
//   -> tapMachine(dryer) 'drying' -> 'dry-done' -> (the iron table is free: 'to-iron' -> arrived(id)) 'iron-ready'
//   -> tapMachine('iron-table') 'ironing' -> 'show' (clean clothes held up, hearts) -> 'leaving' -> gone(id).
// Events (subscribe): {type: 'bubble' | 'enter' | 'call' | 'load' | 'start' | 'end' | 'move' | 'show' | 'leave' | 'gone', visit, step?, kind?}
const between = (random, [min, max]) => min + (max - min) * random();
export const ironTableId = 'iron-table';
// The running step that follows a tap state, with its length key in `seconds`.
const running = { 'wash-ready': 'washing', 'dry-ready': 'drying', 'iron-ready': 'ironing' };

export function createLaundryFlow({
  gap = [7, 15], firstGap = [3, 3], maxInside = 4, random = Math.random,
  seconds = { load: 1.4, washing: 4.5, drying: 4.5, ironing: 3.6, show: 2.8 },
} = {}) {
  const visits = new Map();
  const listeners = new Set();
  const emit = event => { for (const fn of listeners) fn(event); };
  let machines = { washers: [], dryers: [], iron: false, seats: 0 };
  let countdown = between(random, firstGap), serial = 0, completed = 0;
  const find = id => visits.get(id) ?? null;
  const list = () => [...visits.values()];
  const setState = (visit, state) => { visit.state = state; visit.busy = 0; emit({ type: 'bubble', visit }); };
  const freeIn = (ids, key) => ids.find(id => !list().some(visit => visit[key] === id));
  const ironFree = () => machines.iron && !list().some(visit => visit.iron);
  const freeWasher = () => freeIn(machines.washers, 'washer');
  function run(visit, step) {
    visit.state = step;
    visit.busy = visit.seconds = seconds[step];
    emit({ type: 'bubble', visit });
    emit({ type: 'start', visit, step });
  }

  const api = {
    get visits() { return list(); },
    get inside() { return visits.size; },
    get completedCount() { return completed; },
    get machines() { return machines; },
    get arrivalDue() { return countdown <= 0 && api.canArrive(); },
    find,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    restart() { countdown = between(random, firstGap); },
    // The scene tells which machines can be used right now (shown and not being moved) and how many bench seats are free.
    setMachines(next) { machines = { washers: [], dryers: [], iron: false, seats: 0, ...next }; },
    // Room inside, and a washer or a free bench seat to wait on.
    // A washer nobody holds or is heading to.
    get hasFreeWasher() { return !!freeWasher(); },
    canArrive: () => visits.size < maxInside && (!!freeWasher() || machines.seats > 0),

    // A customer is on the way in. They get a free washer at once, or a bench seat when none is free.
    arrive({ guest }) {
      if (!api.canArrive()) return null;
      const washer = freeWasher() ?? null;
      const visit = { id: ++serial, guest, state: 'entering', washer, dryer: null, iron: false, busy: 0, seconds: 0, aborted: false };
      visits.set(visit.id, visit);
      countdown = between(random, gap);
      emit({ type: 'enter', visit });
      return visit;
    },
    // The customer reached the place they were heading to (the washer, a bench, the dryer or the iron table).
    arrived(id) {
      const visit = find(id);
      if (!visit) return false;
      const next = { entering: visit.washer ? 'dirty' : 'queue', 'to-washer': 'dirty', 'to-dryer': 'dry-ready', 'to-iron': 'iron-ready' }[visit.state];
      if (!next) return false;
      setState(visit, next);
      return true;
    },
    // Tap on the customer: the dirty clothes fly into the washer.
    tapCustomer(id) {
      const visit = find(id);
      if (visit?.state !== 'dirty' || visit.busy > 0) return false;
      visit.state = 'loading';
      visit.busy = visit.seconds = seconds.load;
      emit({ type: 'bubble', visit });
      emit({ type: 'load', visit });
      return true;
    },
    // Tap on a washer, a dryer or the iron table: the customer waiting for exactly that starts it.
    tapMachine(machineId) {
      for (const visit of list()) {
        if (visit.busy > 0 || !running[visit.state]) continue;
        const own = visit.state === 'wash-ready' ? visit.washer : visit.state === 'dry-ready' ? visit.dryer : ironTableId;
        if (own !== machineId) continue;
        run(visit, running[visit.state]);
        return true;
      }
      return false;
    },
    // The visit has to end now (a machine or a seat was moved away).
    leave(id) {
      const visit = find(id);
      if (!visit || visit.state === 'leaving') return false;
      visit.iron = false;
      setState(visit, 'leaving');
      emit({ type: 'leave', visit });
      return true;
    },
    // The customer has vanished outside.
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
      for (const visit of list()) {
        if (visit.busy <= 0) continue;
        visit.busy -= dt;
        if (visit.busy > 0) continue;
        visit.busy = 0;
        const step = visit.state;
        if (step === 'loading') setState(visit, 'wash-ready');
        else if (step === 'washing') { emit({ type: 'end', visit, step }); setState(visit, 'wash-done'); }
        else if (step === 'drying') { emit({ type: 'end', visit, step }); setState(visit, 'dry-done'); }
        else if (step === 'ironing') { emit({ type: 'end', visit, step }); setState(visit, 'show'); visit.busy = visit.seconds = seconds.show; emit({ type: 'show', visit }); }
        else if (step === 'show') { visit.iron = false; setState(visit, 'leaving'); emit({ type: 'leave', visit }); }
      }
      // Machines are handed on in the order customers arrived: a waiting customer takes the first free one.
      for (const visit of list()) {
        if (visit.state === 'queue') {
          const washer = freeWasher();
          if (washer) { visit.washer = washer; setState(visit, 'to-washer'); emit({ type: 'call', visit }); }
        } else if (visit.state === 'wash-done') {
          const dryer = freeIn(machines.dryers, 'dryer');
          if (dryer) { visit.dryer = dryer; visit.from = visit.washer; visit.washer = null; setState(visit, 'to-dryer'); emit({ type: 'move', visit, kind: 'dryer' }); }
        } else if (visit.state === 'dry-done' && ironFree()) {
          visit.iron = true; visit.from = visit.dryer; visit.dryer = null; setState(visit, 'to-iron'); emit({ type: 'move', visit, kind: 'iron' });
        }
      }
    },
    reset() { visits.clear(); countdown = between(random, firstGap); },
  };
  return api;
}
