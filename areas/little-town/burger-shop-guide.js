import { attachTapGuide } from '../../core/hand-guide.js';
import { burgerShopConfig } from './burger-shop-config.js';

// Hand guide of the Burger Shop (core/hand-guide.js). The game is tap-only. After a few idle seconds the
// hand taps the single next useful target, the same thing a picture bubble marks:
//   1. trash on a table      -> tap it (it is carried into the bin)
//   2. a customer's request  -> tap the ready burger, drink or fries that answers it
//   3. no such item yet      -> tap the grill, drink machine or fries station
// It only marks targets (guideRepeat); it never changes gameplay.
const makers = { burger: 'grill-prep', drink: 'drink-machine', fries: 'fries-station' };

export function attachBurgerShopGuide(room) {
  const visits = room.residents?.visits;
  const service = visits?.floor;
  if (!service) return room;
  const tap = id => room.tapTargets.find(target => target.id === id);
  const items = kind => room.tapTargets.filter(target => target.kind === kind && target.enabled?.());
  const shown = target => { for (let node = target.pickObject ?? target.object; node; node = node.parent) if (!node.visible) return false; return true; };

  // Up to two hints, most relevant first (the hand is the only hint: bubbles belong to customers).
  function sources() {
    const found = [];
    const add = target => { if (target && !found.some(hint => hint.target === target)) found.push({ target }); };
    for (const dish of service.trash) {
      const target = visits.trashTargets.get(dish.id);
      if (target && shown(target)) add(target);
    }
    const waiting = service.customers.filter(c => c.state === 'waiting' && !c.reserved).sort((a, b) => b.waited - a.waited);
    for (const customer of waiting) {
      const item = items(customer.want)[0];
      if (item) add(item);
    }
    for (const customer of waiting) {
      const maker = tap(makers[customer.want]);
      if (maker && shown(maker) && !items(customer.want).length) add(maker);
    }
    // A stain on the floor gets the second hand: tap it to mop it away.
    const stain = visits.spill?.tapTarget;
    if (stain && stain.enabled() && shown(stain)) return [...found.slice(0, 1), { target: stain }];
    return found;
  }

  const marked = [...room.tapTargets.filter(t => t.kind), visits.spill.tapTarget, ...Object.values(makers).map(tap).filter(Boolean)];
  const guide = attachTapGuide(room, { sources, max: 2, delay: burgerShopConfig.handGuideDelay, targets: marked, exclusive: true });
  return room;
}
