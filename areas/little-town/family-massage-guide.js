import { attachTapGuide } from '../../core/hand-guide.js';
import { familyMassageConfig } from './family-massage-config.js';

// Hand guide of Family Massage (core/hand-guide.js). The game is tap-only. After a few idle seconds the hand taps the
// single next target of the family inside, the same thing the picture bubble marks:
//   at the genkan        -> the shoe shelf         waiting on the bench -> the first family member
//   towel / steam steps  -> the towel shelf / the foot bath      massage steps -> the therapist of the first mat
//   stones               -> the hot stone tray     tea          -> the tea counter
// A floor stain always gets a hand (the first); a used towel on a mat gets a free hand. It only marks targets (guideRepeat); it never changes gameplay.
export function attachFamilyMassageGuide(room) {
  const visits = room.residents?.visits;
  if (!visits) return room;
  const { flow, guestTargets, staffTargets, towelTargets, therapists } = visits;
  const tap = id => room.tapTargets.find(target => target.id === id);
  const shown = target => { for (let node = target.pickObject ?? target.object; node; node = node.parent) if (!node.visible) return false; return true; };
  const stations = { shoes: 'shoe-shelf', towel: 'towel-shelf', steam: 'foot-bath', stones: 'hot-stone-tray', tea: 'tea-counter' };

  function sources() {
    const found = [];
    const visit = flow.visits.find(entry => !entry.aborted && entry.busy === 0);
    if (visit) {
      let target = null;
      if (stations[visit.state]) target = tap(stations[visit.state]);
      else if (visit.state === 'waiting') target = guestTargets[visits.guestIndex(visit.members[0])];
      else if (['shoulder', 'back', 'feet'].includes(visit.state)) {
        const entry = therapists.find(item => visits.guests.some(guest => guest.visit === visit && guest.place?.station?.source?.id === item.def.furniture));
        target = entry ? staffTargets[visits.staffIndex(entry)] : tap('massage-chair');
      }
      if (target && shown(target)) found.push({ target });
    }
    for (const target of towelTargets) if (target.enabled() && shown(target) && found.length < 2) found.push({ target });
    // A floor stain always gets a hand, and the first one: the visit's next step keeps the other hand.
    const stain = visits.spill.tapTarget;
    return stain.enabled() && shown(stain) ? [{ target: stain }, ...found.slice(0, 1)] : found;
  }

  const marked = [visits.spill.tapTarget, ...guestTargets, ...staffTargets, ...towelTargets,
    ...Object.values(stations).map(tap).filter(Boolean), tap('massage-chair'), tap('massage-mat-a'), tap('massage-mat-b')].filter(Boolean);
  attachTapGuide(room, { sources, max: 2, delay: familyMassageConfig.handGuideDelay, targets: marked, exclusive: true });
  return room;
}
