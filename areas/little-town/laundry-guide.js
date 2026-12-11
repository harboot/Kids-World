import { attachTapGuide } from '../../core/hand-guide.js';
import { laundryConfig } from './laundry-config.js';
import { ironTableId } from './laundry-flow.js';

// Hand guide of the Laundry (core/hand-guide.js). The game is tap-only. The hand taps the next target, the same thing the
// picture bubble marks (gameplay targets only):
//   a seated customer, once a washer is free -> that customer      clothes in a washer or a dryer -> that machine
//   clothes on the iron table -> the iron table
// At most two hands at once. It only marks targets (guideRepeat); it never changes gameplay.
export function attachLaundryGuide(room) {
  const visits = room.residents?.visits;
  if (!visits) return room;
  const { flow, guestTargets, guests, ready } = visits;
  const tap = id => room.tapTargets.find(target => target.id === id);
  const shown = target => { for (let node = target.pickObject ?? target.object; node; node = node.parent) if (!node.visible) return false; return true; };

  function sources() {
    const found = [];
    const add = target => { if (target && shown(target) && !found.some(item => item.target === target)) found.push({ target }); };
    const live = flow.visits.filter(entry => !entry.aborted && entry.busy === 0 && ready(entry.guest));
    for (const entry of live) {
      if (entry.state === 'wash-ready') add(tap(entry.washer));
      else if (entry.state === 'dry-ready') add(tap(entry.dryer));
      else if (entry.state === 'iron-ready') add(tap(ironTableId));
    }
    for (const entry of live) if (entry.state === 'queue' && flow.hasFreeWasher) add(guestTargets[guests.indexOf(entry.guest)]);
    return found.slice(0, 2);
  }

  const machineIds = ['washer-a', 'washer-b', 'dryer-a', 'dryer-b', ironTableId];
  const marked = [...guestTargets, ...machineIds.map(tap)].filter(Boolean);
  attachTapGuide(room, { sources, max: 2, delay: laundryConfig.handGuideDelay, targets: marked, exclusive: true });
  return room;
}
