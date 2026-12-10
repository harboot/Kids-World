import { createHandGuide } from '../../core/shop/hand-guide.js';
import { happyTeethConfig } from './happy-teeth-config.js';

// Hand guide of Happy Teeth (core/shop/hand-guide.js). The game is tap-only. After a few idle seconds the hand
// taps the single next target of the longest-waiting patient, the same thing the picture bubble marks:
//   waiting on the bench -> the patient (when an exam chair is free)
//   in the exam chair    -> their doctor
//   tooth brush step     -> the big tooth of that chair
//   mirror step          -> the hand mirror of that chair's cart
//   sticker step         -> the sticker dispenser, then the star sticker
// It only marks targets (guideRepeat); it never changes gameplay.
export function attachHappyTeethGuide(room) {
  const visits = room.residents?.visits;
  if (!visits) return room;
  const { flow, patientTargets, staffTargets, chairs } = visits;
  const tap = id => room.tapTargets.find(target => target.id === id);
  const shown = target => { for (let node = target.pickObject ?? target.object; node; node = node.parent) if (!node.visible) return false; return true; };
  const items = kind => room.tapTargets.filter(target => target.kind === kind && target.enabled?.());

  function source() {
    const list = flow.visits.filter(visit => !visit.leaving).sort((a, b) => a.id - b.id);
    for (const visit of list) {
      const patient = patientTargets[visits.patientIndex(visit.patient)];
      const chair = chairs.find(entry => entry.id === visit.chair);
      let target = null;
      if (visit.state === 'waiting' && flow.freeChairs(id => chairs.find(c => c.id === id).seat.available()).length) target = patient;
      else if (visit.state === 'chair-wait') target = staffTargets.find((t, i) => visits.staffRoles[i].chair === visit.chair && visits.staffRoles[i].job === 'doctor');
      else if (visit.state === 'brush') target = tap(chair.tooth.id);
      else if (visit.state === 'mirror') target = items('mirror').find(t => t.id === `mirror-${chair.id.slice(-1) === 'a' ? 1 : 2}`);
      else if (visit.state === 'sticker') target = tap('sticker-dispenser');
      else if (visit.state === 'choosing') target = items('sticker').find(t => t.data?.picture === 'star') ?? items('sticker')[0];
      if (target && shown(target)) return { target };
    }
    return null;
  }

  const guide = createHandGuide({ source, delay: happyTeethConfig.handGuideDelay });
  const hint = () => guide.hint;
  const wrap = (target, name) => {
    const original = target[name];
    target[name] = (...args) => { guide.notify(); return original?.apply(target, args); };
  };
  const marked = [...patientTargets, ...staffTargets, ...room.tapTargets.filter(t => t.kind || ['tooth-model-a', 'tooth-model-b', 'sticker-dispenser'].includes(t.id))];
  for (const target of marked) {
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
