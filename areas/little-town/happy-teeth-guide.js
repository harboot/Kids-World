import { attachTapGuide } from '../../core/hand-guide.js';
import { happyTeethConfig } from './happy-teeth-config.js';

// Hand guide of Happy Teeth (core/hand-guide.js). The game is tap-only. After a few idle seconds the hand
// taps the single next target of the longest-waiting patient, the same thing the picture bubble marks:
//   waiting on the bench -> the patient (when an exam chair is free)
//   in the exam chair    -> their doctor
//   tooth brush step     -> the tooth brush on that chair's cart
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

  // Up to two hints, most relevant first (the hand is the only hint: bubbles belong to customers).
  function sources() {
    const found = [];
    const list = flow.visits.filter(visit => !visit.leaving).sort((a, b) => a.id - b.id);
    for (const visit of list) {
      const patient = patientTargets[visits.patientIndex(visit.patient)];
      const chair = chairs.find(entry => entry.id === visit.chair);
      let target = null;
      if (visit.state === 'waiting' && flow.freeChairs(id => chairs.find(c => c.id === id).seat.available()).length) target = patient;
      else if (visit.state === 'chair-wait') target = staffTargets.find((t, i) => visits.staffRoles[i].chair === visit.chair && visits.staffRoles[i].job === 'doctor');
      else if (visit.state === 'brush' && !list.some(other => other.state === 'scrubbing')) target = items('toothbrush').find(t => t.id === `toothbrush-${chair.id.slice(-1) === 'a' ? 1 : 2}`);
      else if (visit.state === 'mirror') target = items('mirror').find(t => t.id === `mirror-${chair.id.slice(-1) === 'a' ? 1 : 2}`);
      else if (visit.state === 'sticker') target = tap('sticker-dispenser');
      else if (visit.state === 'choosing') target = items('sticker').find(t => t.data?.picture === 'star') ?? items('sticker')[0];
      if (target && shown(target) && !found.some(hint => hint.target === target)) found.push({ target });
    }
    // A stain on the floor gets the second hand: tap it to mop it away.
    // The stain always gets a hand when there is one: the second hand, or the only one when nothing else waits.
    const stain = visits.spill.tapTarget;
    if (stain.enabled() && shown(stain)) return [...found.slice(0, 1), { target: stain }];
    return found;
  }

  const marked = [visits.spill.tapTarget, ...patientTargets, ...staffTargets, ...room.tapTargets.filter(t => t.kind || ['tooth-model', 'sticker-dispenser'].includes(t.id))];
  const guide = attachTapGuide(room, { sources, max: 2, delay: happyTeethConfig.handGuideDelay, targets: marked, exclusive: true });
  return room;
}
