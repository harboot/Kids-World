import { attachTapGuide } from '../../core/hand-guide.js';
import { familyMassageConfig } from './family-massage-config.js';

// Hand guide of Family Massage (core/hand-guide.js). The game is tap-only. After a few idle seconds the hand taps the
// single next target, the same thing the picture bubble marks (gameplay targets only):
//   at the door -> the shoe shelf      on the bench -> the first customer waiting      adult on a mat -> the towel shelf
//   child at the foot bath -> the hot stones      standing at the tea table with an empty cup -> the tea table
// At most two hands at once.
// It only marks targets (guideRepeat); it never changes gameplay.
export function attachFamilyMassageGuide(room) {
  const visits = room.residents?.visits;
  if (!visits) return room;
  const { flow, guestTargets, guests, waitingOn } = visits;
  const tap = id => room.tapTargets.find(target => target.id === id);
  const shown = target => { for (let node = target.pickObject ?? target.object; node; node = node.parent) if (!node.visible) return false; return true; };
  const stations = { shoes: 'shoe-shelf', towel: 'towel-shelf', stones: 'hot-stone-tray' };

  // One hand per kind of target; the first customer in each state gets it.
  function sources() {
    const found = [];
    const add = target => { if (target && shown(target) && !found.some(item => item.target === target)) found.push({ target }); };
    const live = flow.visits.filter(entry => !entry.aborted && entry.busy === 0);
    for (const state of ['shoes', 'towel', 'stones']) if (live.some(entry => entry.state === state)) add(tap(stations[state]));
    const waiting = live.find(entry => entry.state === 'waiting' && waitingOn(entry.guest));
    if (waiting) add(guestTargets[guests.indexOf(waiting.guest)]);
    if (live.some(entry => entry.state === 'tea' && entry.guest.holding && !visits.hasTea(entry))) add(tap('tea-table'));
    return found.slice(0, 2);
  }

  const marked = [...guestTargets, ...[...Object.values(stations), 'tea-table'].map(tap)].filter(Boolean);
  attachTapGuide(room, { sources, max: 2, delay: familyMassageConfig.handGuideDelay, targets: marked, exclusive: true });
  return room;
}
