// Rules of the Happy Teeth clinic, independent of THREE and of any scene: who is inside, which exam
// chair each patient uses and which step of the check-up comes next. The scene drives people, props
// and bubbles from the events below (the same split as core/shop/service-floor.js and the Burger
// Shop visitors).
//
// Made for ages 3-4: no score, money or penalty. The only clocks are the random gap between
// arrivals and the short exam and mirror animations; every request waits as long as needed.
//
// One visit (a "patient" and, for a child, sometimes a parent who just sits next to them):
//   arrive() 'entering' -> seated() 'waiting' on the bench (bubble: tooth)
//   -> call(id, chair)  'to-chair' (the patient walks to the exam chair)
//   -> inChair(id)      'chair-wait' (bubble: tooth, tap the doctor)
//   -> startExam(chair) 'exam' for `examSeconds` (chair up, lamp on, doctor looks)
//   -> 'brush' (tap the tooth brush on the cart) -> startBrush(chair) 'scrubbing' for `brushSeconds`, `progress` fills 0..1
//   -> 'mirror' (tap the hand mirror) -> showMirror(id) 'mirroring' for `mirrorSeconds`
//   -> 'sticker' (tap the sticker dispenser) -> openStickers(id) 'choosing' (tap one of 3 stickers)
//   -> stick(id, picture) 'done' for `finishSeconds`
//   -> event 'lower' (the chair goes down) -> leave(id) 'leaving' -> gone(id).
// Events (subscribe): {type: 'bubble' | 'exam' | 'brush-done' | 'mirror' | 'mirror-end' | 'stick' | 'lower' | 'gone', visit, ...}
export const bubbleOf = { waiting: 'tooth', 'chair-wait': 'tooth', brush: 'tooth', mirror: 'mirror', sticker: 'stickers', choosing: 'stickers' };

const between = (random, [min, max]) => min + (max - min) * random();

export function createClinicFlow({
  chairs, maxInside = 3, gap = [8, 16], firstGap = [3, 3], examSeconds = 4.5, brushSeconds = 3.5, mirrorSeconds = 2.6, finishSeconds = 1.6,
  random = Math.random,
} = {}) {
  if (!Array.isArray(chairs) || !chairs.length) throw new TypeError('A clinic needs exam chairs');
  const visits = new Map();
  const listeners = new Set();
  const emit = event => { for (const fn of listeners) fn(event); };
  let countdown = between(random, firstGap), serial = 0, completed = 0;

  const find = id => visits.get(id) ?? null;
  const onChair = chair => [...visits.values()].find(v => v.chair === chair) ?? null;
  const setState = (visit, state) => { visit.state = state; emit({ type: 'bubble', visit, kind: bubbleOf[state] ?? null }); };

  const api = {
    get visits() { return [...visits.values()]; },
    get inside() { let n = 0; for (const v of visits.values()) n += v.escort ? 2 : 1; return n; },
    get freeSlots() { return maxInside - api.inside; },
    get completedCount() { return completed; },
    get arrivalDue() { return countdown <= 0 && api.freeSlots >= 1; },
    find, onChair,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    restart() { countdown = between(random, firstGap); },

    // A visit is on the way in. `escort` is true when a second person comes with the patient.
    arrive({ patient, escort = null }) {
      const need = escort ? 2 : 1;
      if (api.freeSlots < need) return null;
      const visit = { id: ++serial, patient, escort, state: 'entering', chair: null, progress: 0, timer: 0, picture: null };
      visits.set(visit.id, visit);
      countdown = between(random, gap);
      return visit;
    },
    // The patient reached the bench seat.
    seated(id) {
      const visit = find(id);
      if (visit?.state !== 'entering') return false;
      setState(visit, 'waiting');
      return true;
    },
    freeChairs: ok => chairs.filter(chair => !onChair(chair) && ok(chair)),
    // Tap on a waiting patient: they walk to this exam chair.
    call(id, chair) {
      const visit = find(id);
      if (visit?.state !== 'waiting' || !chairs.includes(chair) || onChair(chair)) return false;
      visit.chair = chair;
      visit.state = 'to-chair';
      emit({ type: 'bubble', visit, kind: null });
      emit({ type: 'call', visit });
      return true;
    },
    inChair(id) {
      const visit = find(id);
      if (visit?.state !== 'to-chair') return false;
      setState(visit, 'chair-wait');
      return true;
    },
    // Tap on the doctor (or the assistant) of a chair whose patient is waiting.
    startExam(chair) {
      const visit = onChair(chair);
      if (visit?.state !== 'chair-wait') return false;
      visit.state = 'exam';
      visit.timer = examSeconds;
      emit({ type: 'bubble', visit, kind: null });
      emit({ type: 'exam', visit });
      return true;
    },
    // Tap on the tooth brush of a chair whose patient is ready: the doctor brushes until it sparkles.
    startBrush(chair) {
      const visit = onChair(chair);
      if (visit?.state !== 'brush') return false;
      visit.state = 'scrubbing';
      visit.timer = brushSeconds;
      visit.progress = 0;
      emit({ type: 'bubble', visit, kind: null });
      emit({ type: 'brush', visit });
      return true;
    },
    canMirror: id => find(id)?.state === 'mirror',
    showMirror(id) {
      const visit = find(id);
      if (visit?.state !== 'mirror') return false;
      visit.state = 'mirroring';
      visit.timer = mirrorSeconds;
      emit({ type: 'bubble', visit, kind: null });
      emit({ type: 'mirror', visit });
      return true;
    },
    canStick: id => find(id)?.state === 'choosing',
    // Tap on the sticker dispenser: the three stickers are offered.
    openStickers(id) {
      const visit = find(id);
      if (visit?.state !== 'sticker') return false;
      setState(visit, 'choosing');
      emit({ type: 'choose', visit });
      return true;
    },
    stick(id, picture) {
      const visit = find(id);
      if (visit?.state !== 'choosing') return false;
      visit.state = 'done';
      emit({ type: 'choose-end', visit });
      visit.picture = picture;
      visit.timer = finishSeconds;
      emit({ type: 'bubble', visit, kind: null });
      emit({ type: 'stick', visit, picture });
      return true;
    },
    // The visit stops needing its place (finished, or its bench or chair was moved away).
    leave(id) {
      const visit = find(id);
      if (!visit || visit.state === 'leaving') return false;
      visit.state = 'leaving';
      emit({ type: 'bubble', visit, kind: null });
      return true;
    },
    // The people have vanished outside.
    gone(id) {
      const visit = find(id);
      if (!visit) return false;
      visits.delete(id);
      if (visit.chair && visit.picture) completed++;
      emit({ type: 'gone', visit });
      return true;
    },
    update(dt) {
      countdown -= dt;
      for (const visit of visits.values()) {
        if (visit.state === 'scrubbing') visit.progress = Math.min(1, 1 - (visit.timer - dt) / brushSeconds);
        if (visit.state === 'exam' || visit.state === 'scrubbing' || visit.state === 'mirroring' || visit.state === 'done') {
          visit.timer -= dt;
          if (visit.timer > 0) continue;
          if (visit.state === 'exam') { setState(visit, 'brush'); emit({ type: 'exam-end', visit }); }
          else if (visit.state === 'scrubbing') { visit.progress = 1; setState(visit, 'mirror'); emit({ type: 'brush-done', visit }); }
          else if (visit.state === 'mirroring') { setState(visit, 'sticker'); emit({ type: 'mirror-end', visit }); }
          else { visit.state = 'lowering'; emit({ type: 'lower', visit }); }
        }
      }
    },
    reset() { visits.clear(); countdown = between(random, firstGap); },
  };
  return api;
}
