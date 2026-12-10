import { createProductionLine } from '../../core/shop/production.js';
import { burgerShopConfig } from './burger-shop-config.js';
import { createBurgerModel, createCupModel } from './burger-shop-food.js';

// Food and drink production of the Burger Shop. Tapping the grill (kompor) makes the Grill Cook put
// a burger on the serving counter (up to 3); tapping the drink machine makes the Drinks Server put a
// cup on the red rack (up to 3). A full table or rack just gets a small "no" from the staff member.
//
// Every produced item is a normal drag target {id, sceneId, object, kind: 'burger' | 'drink',
// consume()}. The item is a child of its furniture, so it moves with it. Releasing it anywhere that
// accepts nothing puts it back in its slot (drag-drop does that); a zone that accepts it calls
// consume(), which hides the item and frees the slot. Items are a fixed pool, built once.
const kinds = {
  burger: { host: 'serving-counter', maker: 'grill-prep', staff: 'Grill Cook', max: 3, seconds: burgerShopConfig.make.burger, model: createBurgerModel,
    slots: [[-0.8, 1.012, 0.04], [0, 1.012, 0.04], [0.8, 1.012, 0.04]] },
  drink: { host: 'tray-return', maker: 'drink-machine', staff: 'Drinks Server', max: 3, seconds: burgerShopConfig.make.drink, model: createCupModel,
    slots: [0.35, 0.7, 1.05].map(y => [0.05, y + 0.05, 0.02]) },
};
const popSeconds = 0.28;
const token = (kind, slot) => `food:${kind}:${slot}`;

export function createBurgerShopProduction(THREE, { scene, kit, stations, template, reducedMotion = () => false }) {
  const byId = new Map(stations.map(station => [station.id, station]));
  const line = createProductionLine({ kinds: Object.fromEntries(Object.entries(kinds).map(([kind, { max, seconds }]) =>
    [kind, { slots: max, seconds: reducedMotion() ? 0 : seconds }])) });
  const items = [];
  const itemAt = (kind, slot) => items.find(item => item.kind === kind && item.slot === slot);

  for (const [kind, definition] of Object.entries(kinds)) {
    const host = byId.get(definition.host);
    definition.slots.forEach((position, slot) => {
      const group = new THREE.Group();
      group.name = `${kind === 'burger' ? 'Burger' : 'Cup'} ${slot + 1}`;
      group.position.set(...position);
      group.visible = false;
      group.add(definition.model(THREE, kit));
      host.model.add(group);
      const item = { kind, slot, group, home: group.position.clone(), pop: 1, held: false };
      item.target = {
        id: `${kind}-item-${slot}`, sceneId: template.config.id, object: group, kind,
        enabled: () => line.isReady(kind, slot),
        consume: () => line.consume(kind, slot),
        onDragState(dragging) {
          item.held = dragging;
          group.scale.setScalar(dragging ? 1.15 : 1);
        },
      };
      items.push(item);
    });
  }

  line.subscribe(({ type, kind, slot }) => {
    const item = itemAt(kind, slot);
    if (!item) return;
    if (type === 'ready') {
      item.group.position.copy(item.home);
      item.group.visible = true;
      item.pop = reducedMotion() ? 1 : 0;
      item.group.scale.setScalar(item.pop ? 1 : 0.01);
    } else if (type === 'consume') {
      item.group.visible = false;
      item.group.scale.setScalar(1);
    }
  });

  const staffReact = (role, kind) => scene.getObjectByName(role)?.userData.react?.(kind);
  return {
    line,
    items,
    dragTargets: items.map(item => item.target),
    // Called when the player taps a station; true when the tap was a production tap.
    use(station) {
      const kind = Object.keys(kinds).find(name => kinds[name].maker === station.id);
      if (!kind) return false;
      const { host, staff } = kinds[kind];
      if (!byId.get(host).object.visible || line.isFull(kind)) staffReact(staff, 'no');
      else if (line.request(kind).ok) staffReact(staff, 'serve');
      return true;
    },
    update(dt) {
      line.update(dt);
      for (const item of items) {
        if (item.pop >= 1 || !item.group.visible) continue;
        item.pop = Math.min(1, item.pop + dt / popSeconds);
        if (!item.held) {
          const t = item.pop - 1;
          // Small overshoot, then settles at 1.
          item.group.scale.setScalar(Math.max(0.01, 1 + 2.7 * t ** 3 + 1.7 * t ** 2));
        }
      }
    },
    captureState: () => items.filter(item => line.isReady(item.kind, item.slot)).map(item => token(item.kind, item.slot)),
    restoreState(active = []) {
      const saved = { burger: [], drink: [] };
      for (const text of active) {
        const [prefix, kind, slot] = String(text).split(':');
        if (prefix === 'food' && saved[kind]) saved[kind].push(Number(slot));
      }
      for (const item of items) { item.group.visible = false; item.group.position.copy(item.home); item.group.scale.setScalar(1); }
      line.restoreState(saved);
      for (const item of items) {
        if (!line.isReady(item.kind, item.slot)) continue;
        item.group.visible = true;
        item.pop = 1;
      }
    },
  };
}
