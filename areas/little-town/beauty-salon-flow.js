// Rules of the Beauty Salon, independent of THREE and of any scene: who is inside, which swivel chair each customer
// uses and which step of the hair care comes next. The scene drives people, props and bubbles from the events below
// (the same split as happy-teeth-flow.js).
//
// Made for ages 3-4: no score, money or penalty. The only clocks are the random gap between arrivals and the short
// animations; every request waits as long as needed.
//
// One visit (a customer and, for a child, sometimes a parent who just sits next to them):
//   arrive() 'entering' -> seated() 'waiting' on a waiting seat (bubble: the wished hairstyle)
//   -> call(id, chair)   'to-chair' (the customer walks to a swivel chair)
//   -> inChair(id)       'chair-wait' (bubble over the hairdresser)
//   -> startWash(chair)  'to-wash' (the customer walks to the wash chair) -> atWash(id) 'foam' -> 'rinse'
//   -> event 'washed' 'returning' (back to the swivel chair) -> backInChair(id) 'comb' (bubble over the comb trolley)
//   -> startComb(chair)  'combing' for `combSeconds` -> 'choose' (bubbles over the three accessory rows)
//   -> pick(id, style)   'styling' for `styleSeconds` (the accessory flies to the hair, the hair changes)
//   -> 'turn' (bubble over the chair) -> startMirror(chair) 'mirroring' for `mirrorSeconds`
//   -> 'to-mirror' (walks to the mirror) 'mirroring' (pose) 'back' (walks back and sits) -> 'finish' for `finishSeconds` -> event 'lower' -> leave(id) 'leaving' -> gone(id).
// Events (subscribe): {type: 'bubble' | 'call' | 'wash' | 'foam' | 'rinse' | 'washed' | 'comb' | 'comb-end' | 'choose' | 'style' |
//   'style-end' | 'mirror' | 'mirror-end' | 'lower' | 'gone', visit, ...}
const between = (random, [min, max]) => min + (max - min) * random();

export function createSalonFlow({
  chairs, maxInside = 3, gap = [8, 16], firstGap = [3, 3], foamSeconds = 3.4, rinseSeconds = 2.8, combSeconds = 3.6, styleSeconds = 3.4,
  mirrorSeconds = 4.4, finishSeconds = 2.6, random = Math.random,
} = {}) {
  if (!Array.isArray(chairs) || !chairs.length) throw new TypeError('A salon needs swivel chairs');
  const visits = new Map();
  const listeners = new Set();
  const emit = event => { for (const fn of listeners) fn(event); };
  let countdown = between(random, firstGap), serial = 0, completed = 0;
  const find = id => visits.get(id) ?? null;
  const onChair = chair => [...visits.values()].find(v => v.chair === chair) ?? null;
  const setState = (visit, state) => { visit.state = state; emit({ type: 'bubble', visit }); };
  const washing = new Set(['to-wash', 'foam', 'rinse']);
  const timed = new Set(['foam', 'rinse', 'combing', 'styling', 'mirroring', 'finish']);

  const api = {
    get visits() { return [...visits.values()]; },
    get inside() { let n = 0; for (const v of visits.values()) n += v.escort ? 2 : 1; return n; },
    get freeSlots() { return maxInside - api.inside; },
    get completedCount() { return completed; },
    get arrivalDue() { return countdown <= 0 && api.freeSlots >= 1; },
    // The single wash chair is free when nobody is on the way to it, on it or leaving it.
    get washFree() { return ![...visits.values()].some(v => washing.has(v.state)); },
    find, onChair,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    restart() { countdown = between(random, firstGap); },

    // A visit is on the way in. `escort` is true when a second person comes with the customer; `wish` is the hairstyle asked for.
    arrive({ patient, escort = null, wish }) {
      const need = escort ? 2 : 1;
      if (api.freeSlots < need) return null;
      const visit = { id: ++serial, patient, escort, wish, state: 'entering', chair: null, timer: 0, style: null };
      visits.set(visit.id, visit);
      countdown = between(random, gap);
      return visit;
    },
    seated(id) {
      const visit = find(id);
      if (visit?.state !== 'entering') return false;
      setState(visit, 'waiting');
      return true;
    },
    freeChairs: ok => chairs.filter(chair => !onChair(chair) && ok(chair)),
    // Tap on a waiting customer: they walk to this swivel chair.
    call(id, chair) {
      const visit = find(id);
      if (visit?.state !== 'waiting' || !chairs.includes(chair) || onChair(chair)) return false;
      visit.chair = chair;
      visit.state = 'to-chair';
      emit({ type: 'bubble', visit });
      emit({ type: 'call', visit });
      return true;
    },
    inChair(id) {
      const visit = find(id);
      if (visit?.state !== 'to-chair') return false;
      setState(visit, 'chair-wait');
      return true;
    },
    // Tap on the hairdresser of a chair whose customer is waiting: the customer goes to wash their hair.
    startWash(chair) {
      const visit = onChair(chair);
      if (visit?.state !== 'chair-wait' || !api.washFree) return false;
      visit.state = 'to-wash';
      emit({ type: 'bubble', visit });
      emit({ type: 'wash', visit });
      return true;
    },
    atWash(id) {
      const visit = find(id);
      if (visit?.state !== 'to-wash') return false;
      visit.state = 'foam';
      visit.timer = foamSeconds;
      emit({ type: 'bubble', visit });
      emit({ type: 'foam', visit });
      return true;
    },
    backInChair(id) {
      const visit = find(id);
      if (visit?.state !== 'returning') return false;
      setState(visit, 'comb');
      return true;
    },
    // Tap on the comb trolley: the hairdresser of the first waiting customer combs the hair tidy.
    startComb(chair) {
      const visit = onChair(chair);
      if (visit?.state !== 'comb') return false;
      visit.state = 'combing';
      visit.timer = combSeconds;
      emit({ type: 'bubble', visit });
      emit({ type: 'comb', visit });
      return true;
    },
    // Tap on one of the accessory rows: that accessory flies to the hair and the hairstyle changes.
    pick(id, style) {
      const visit = find(id);
      if (visit?.state !== 'choose') return false;
      visit.state = 'styling';
      visit.style = style;
      visit.timer = styleSeconds;
      emit({ type: 'bubble', visit });
      emit({ type: 'style', visit, style });
      return true;
    },
    // Tap on the swivel chair: it turns to the mirror and the customer looks and smiles.
    startMirror(chair) {
      const visit = onChair(chair);
      if (visit?.state !== 'turn') return false;
      visit.state = 'to-mirror';
      emit({ type: 'bubble', visit });
      emit({ type: 'mirror', visit });
      return true;
    },
    // The customer has walked up to the mirror and strikes a pose.
    atMirror(id) {
      const visit = find(id);
      if (visit?.state !== 'to-mirror') return false;
      visit.state = 'mirroring';
      visit.timer = mirrorSeconds;
      emit({ type: 'bubble', visit });
      return true;
    },
    // The customer is back in the chair after the mirror.
    backSeated(id) {
      const visit = find(id);
      if (visit?.state !== 'back') return false;
      visit.state = 'finish';
      visit.timer = finishSeconds;
      emit({ type: 'bubble', visit });
      return true;
    },
    // The visit stops needing its place (finished, or its seat or chair was moved away).
    leave(id) {
      const visit = find(id);
      if (!visit || visit.state === 'leaving') return false;
      visit.state = 'leaving';
      emit({ type: 'bubble', visit });
      return true;
    },
    // The people have vanished outside.
    gone(id) {
      const visit = find(id);
      if (!visit) return false;
      visits.delete(id);
      if (visit.chair && visit.style) completed++;
      emit({ type: 'gone', visit });
      return true;
    },
    // The customer is back on the swivel chair after the wash (or the wash was given up).
    returning(id) {
      const visit = find(id);
      if (!visit || !washing.has(visit.state)) return false;
      visit.state = 'returning';
      emit({ type: 'bubble', visit });
      return true;
    },
    update(dt) {
      countdown -= dt;
      for (const visit of visits.values()) {
        if (!timed.has(visit.state)) continue;
        visit.timer -= dt;
        if (visit.timer > 0) continue;
        if (visit.state === 'foam') { visit.state = 'rinse'; visit.timer = rinseSeconds; emit({ type: 'rinse', visit }); }
        else if (visit.state === 'rinse') { visit.state = 'returning'; emit({ type: 'washed', visit }); }
        else if (visit.state === 'combing') { setState(visit, 'choose'); emit({ type: 'comb-end', visit }); }
        else if (visit.state === 'styling') { setState(visit, 'turn'); emit({ type: 'style-end', visit }); }
        else if (visit.state === 'mirroring') { visit.state = 'back'; emit({ type: 'bubble', visit }); emit({ type: 'mirror-end', visit }); }
        else { visit.state = 'lowering'; emit({ type: 'lower', visit }); }
      }
    },
    reset() { visits.clear(); countdown = between(random, firstGap); },
  };
  return api;
}
