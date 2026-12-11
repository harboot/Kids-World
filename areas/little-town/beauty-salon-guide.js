import { attachTapGuide } from '../../core/hand-guide.js';
import { beautySalonConfig } from './beauty-salon-config.js';

// Hand guide of the Beauty Salon (core/hand-guide.js). The game is tap-only. After a few idle seconds the hand
// taps the single next target of the longest-waiting customer, the same thing the picture bubble marks:
//   waiting on a seat   -> the customer (when a swivel chair is free)
//   in the swivel chair -> their hairdresser (when the wash chair is free)
//   comb step           -> the comb trolley
//   choose step         -> the accessory row of the wished style
//   mirror step         -> the styling mirror behind that chair
// It only marks targets (guideRepeat); it never changes gameplay.
export function attachBeautySalonGuide(room) {
  const visits = room.residents?.visits;
  if (!visits) return room;
  const { flow, patientTargets, staffTargets, chairs } = visits;
  const tap = id => room.tapTargets.find(target => target.id === id);
  const shown = target => { for (let node = target.pickObject ?? target.object; node; node = node.parent) if (!node.visible) return false; return true; };

  // Up to two hints, most relevant first (the hand is the only hint: bubbles belong to customers).
  function sources() {
    const found = [];
    const list = flow.visits.filter(visit => !visit.leaving).sort((a, b) => a.id - b.id);
    for (const visit of list) {
      const customer = patientTargets[visits.patientIndex(visit.patient)];
      let target = null;
      if (visit.state === 'waiting' && flow.freeChairs(id => chairs.find(c => c.id === id).seat.available()).length) target = customer;
      else if (visit.state === 'chair-wait' && flow.washFree) target = staffTargets.find((t, i) => visits.staffRoles[i].chair === visit.chair && visits.staffRoles[i].job === 'stylist');
      else if (visit.state === 'comb') target = tap('comb-trolley');
      else if (visit.state === 'choose') target = tap(`accessory-${visit.wish}`);
      else if (visit.state === 'turn') target = tap('styling-mirror-' + visit.chair.slice(-1));
      if (target && shown(target) && !found.some(hint => hint.target === target)) found.push({ target });
    }
    // A stain on the floor gets the second hand: tap it to mop it away.
    // The stain always gets a hand when there is one: the second hand, or the only one when nothing else waits.
    const stain = visits.spill.tapTarget;
    if (stain.enabled() && shown(stain)) return [...found.slice(0, 1), { target: stain }];
    return found;
  }

  const marked = [visits.spill.tapTarget, ...patientTargets, ...staffTargets, ...room.tapTargets.filter(t => t.kind === 'accessory' || ['comb-trolley', 'styling-mirror-a', 'styling-mirror-b'].includes(t.id))];
  const guide = attachTapGuide(room, { sources, max: 2, delay: beautySalonConfig.handGuideDelay, targets: marked, exclusive: true });
  return room;
}
