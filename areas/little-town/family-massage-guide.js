import { attachTapGuide } from '../../core/hand-guide.js';
import { familyMassageConfig } from './family-massage-config.js';

// Hand guide of Family Massage (core/hand-guide.js). The game is tap-only. After a few idle seconds the hand taps the
// single next target, the same thing the picture bubble marks (gameplay targets only):
//   at the door -> the shoe shelf      on the bench -> the first person waiting      adult on a mat -> the towel shelf
//   child at the foot bath -> the hot stones      standing at the tea table with empty cups -> the tea table
// It only marks targets (guideRepeat); it never changes gameplay.
export function attachFamilyMassageGuide(room) {
  const visits = room.residents?.visits;
  if (!visits) return room;
  const { flow, guestTargets, guests, waitingOn } = visits;
  const tap = id => room.tapTargets.find(target => target.id === id);
  const shown = target => { for (let node = target.pickObject ?? target.object; node; node = node.parent) if (!node.visible) return false; return true; };
  const stations = { shoes: 'shoe-shelf', towel: 'towel-shelf', stones: 'hot-stone-tray' };

  function sources() {
    const visit = flow.visits.find(entry => !entry.aborted && entry.busy === 0);
    if (!visit) return [];
    let target = null;
    if (stations[visit.state]) target = tap(stations[visit.state]);
    else if (visit.state === 'waiting') target = guestTargets[guests.indexOf(visit.members.find(waitingOn))];
    else if (visit.state === 'tea' && visit.current?.holding && visits.cupsEmpty()) target = tap('tea-table');
    return target && shown(target) ? [{ target }] : [];
  }

  const marked = [...guestTargets, ...[...Object.values(stations), 'tea-table'].map(tap)].filter(Boolean);
  attachTapGuide(room, { sources, max: 1, delay: familyMassageConfig.handGuideDelay, targets: marked, exclusive: true });
  return room;
}
