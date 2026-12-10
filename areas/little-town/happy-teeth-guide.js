import { createHandGuide } from '../../core/shop/hand-guide.js';
import { happyTeethConfig } from './happy-teeth-config.js';

// Hand guide of Happy Teeth (core/shop/hand-guide.js). After a few idle seconds it points at the single next
// useful step of the longest-waiting patient and the shared tap guide draws the hand:
//   waiting on the bench -> tap the patient (when an exam chair is free)
//   in the exam chair    -> tap their doctor
//   tooth brush step     -> drag a tooth brush onto the big tooth of that chair
//   mirror step          -> drag a hand mirror onto the patient
//   sticker step         -> drag the star sticker onto the patient
// It only marks targets (guideRepeat / guideGesture / guideDestination); it never changes gameplay.
export function attachHappyTeethGuide(room) {
  const visits = room.residents?.visits;
  if (!visits) return room;
  const { flow, patientTargets, staffTargets, chairs } = visits;
  const patientTarget = visit => patientTargets[visits.patientIndex(visit.patient)];
  const items = kind => room.dragTargets.filter(target => target.kind === kind && target.enabled?.());
  const shown = target => { for (let node = target.object; node; node = node.parent) if (!node.visible) return false; return true; };

  function source() {
    const list = flow.visits.filter(visit => !visit.leaving).sort((a, b) => a.id - b.id);
    for (const visit of list) {
      const target = patientTarget(visit);
      if (visit.state === 'waiting' && flow.freeChairs(id => visits.chairs.find(c => c.id === id).seat.available()).length && shown(target)) return { target };
      if (visit.state === 'chair-wait') {
        const doctor = staffTargets.find((t, i) => visits.staffRoles[i].chair === visit.chair && visits.staffRoles[i].job === 'doctor');
        if (doctor && shown(doctor)) return { target: doctor };
      }
      if (visit.state === 'brush') {
        const item = items('toothbrush').find(shown);
        const tooth = chairs.find(c => c.id === visit.chair)?.tooth;
        if (item && tooth) return { target: item, destination: tooth.object };
      }
      if (visit.state === 'mirror' || visit.state === 'sticker') {
        const kind = visit.state === 'mirror' ? 'mirror' : 'sticker';
        const item = items(kind).find(entry => kind === 'mirror' || entry.data?.picture === 'star') ?? items(kind)[0];
        if (item && shown(item)) return { target: item, destination: visit.patient.actor.root };
      }
    }
    return null;
  }

  const guide = createHandGuide({ source, delay: happyTeethConfig.handGuideDelay });
  const hint = () => guide.hint;
  const wrap = (target, name) => {
    const original = target[name];
    target[name] = (...args) => { guide.notify(); return original?.apply(target, args); };
  };
  for (const target of room.dragTargets.filter(t => t.kind)) {
    target.guideGesture = 'drag';
    target.guideRepeat = () => hint()?.target === target;
    Object.defineProperty(target, 'guideDestination', { get: () => (hint()?.target === target ? hint().destination : undefined), configurable: true });
    wrap(target, 'onDragState');
  }
  for (const target of [...patientTargets, ...staffTargets]) {
    target.guideRepeat = () => hint()?.target === target;
    wrap(target, 'onTap');
  }
  flow.subscribe(event => { if (event.type === 'bubble') guide.notify(); });

  const update = room.update;
  room.update = (dt, viewer) => { update?.(dt, viewer); guide.update(dt); };
  const reset = room.reset;
  room.reset = (...args) => { guide.reset(); return reset?.(...args); };
  room.handGuide = guide;
  return room;
}
