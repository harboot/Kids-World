import { createHandGuide } from '../../core/shop/hand-guide.js';
import { burgerShopConfig } from './burger-shop-config.js';

// Hand guide of the Burger Shop (core/shop/hand-guide.js). After a few idle seconds it points at the
// single next useful step, and the shared tap guide draws the hand:
//   1. trash on a table      -> drag it to the trash bin
//   2. a customer's request  -> drag the ready burger or cup to that customer's table
//   3. no item of that kind  -> tap the grill or the drink machine
// It only marks targets (guideRepeat / guideGesture / guideDestination); it never changes gameplay.
const makers = { burger: 'grill-prep', drink: 'drink-machine', fries: 'fries-station' };

export function attachBurgerShopGuide(room) {
  const service = room.residents?.service;
  if (!service) return room;
  const byId = id => room.dragTargets.find(target => target.id === id);
  const makerTap = kind => room.tapTargets.find(target => target.id === makers[kind]);
  const bin = room.dropZones.find(zone => zone.id === 'burger-trash-bin-zone');
  const items = kind => room.dragTargets.filter(target => target.kind === kind);
  const shown = target => { for (let node = target.object; node; node = node.parent) if (!node.visible) return false; return true; };

  function source() {
    const dish = service.trash.find(entry => {
      const target = room.dragTargets.find(t => t.trashId === entry.id);
      return target && shown(target);
    });
    if (dish && bin) return { kind: 'trash', target: room.dragTargets.find(t => t.trashId === dish.id), destination: bin.object };
    const waiting = service.customers.filter(c => c.state === 'waiting').sort((a, b) => b.waited - a.waited);
    for (const customer of waiting) {
      const table = byId(customer.table);
      const item = items(customer.want).find(entry => entry.enabled?.());
      if (item && table) return { kind: 'serve', target: item, destination: table.object };
    }
    for (const customer of waiting) {
      const tap = makerTap(customer.want);
      if (tap && shown(tap) && !items(customer.want).some(entry => entry.enabled?.())) return { kind: 'make', target: tap };
    }
    return null;
  }

  const guide = createHandGuide({ source, delay: burgerShopConfig.handGuideDelay });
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
  for (const kind of Object.keys(makers)) {
    const tap = makerTap(kind);
    if (!tap) continue;
    tap.guideRepeat = () => hint()?.target === tap;
    wrap(tap, 'onTap');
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
