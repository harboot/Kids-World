import { createHandGuide } from '../../core/shop/hand-guide.js';
import { burgerShopConfig } from './burger-shop-config.js';

// Hand guide of the Burger Shop (core/shop/hand-guide.js). The game is tap-only. After a few idle seconds the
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

  function source() {
    for (const dish of service.trash) {
      const target = visits.trashTargets.get(dish.id);
      if (target && shown(target)) return { target };
    }
    const waiting = service.customers.filter(c => c.state === 'waiting' && !c.reserved).sort((a, b) => b.waited - a.waited);
    for (const customer of waiting) {
      const item = items(customer.want)[0];
      if (item) return { target: item };
    }
    for (const customer of waiting) {
      const maker = tap(makers[customer.want]);
      if (maker && shown(maker) && !items(customer.want).length) return { target: maker };
    }
    return null;
  }

  const guide = createHandGuide({ source, delay: burgerShopConfig.handGuideDelay });
  const hint = () => guide.hint;
  const wrap = (target, name) => {
    const original = target[name];
    target[name] = (...args) => { guide.notify(); return original?.apply(target, args); };
  };
  const marked = [...room.tapTargets.filter(t => t.kind), ...Object.values(makers).map(tap).filter(Boolean)];
  for (const target of marked) {
    target.guideRepeat = () => hint()?.target === target;
    wrap(target, 'onTap');
  }
  // A new request or new trash is something fresh to look at: wait a few seconds before pointing.
  service.subscribe(event => { if (event.type === 'want' || event.type === 'trash') guide.notify(); });

  const update = room.update;
  room.update = (dt, viewer) => { update?.(dt, viewer); guide.update(dt); };
  const reset = room.reset;
  room.reset = (...args) => { guide.reset(); return reset?.(...args); };
  room.handGuide = guide;
  return room;
}
