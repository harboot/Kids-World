import { createProductionLine } from '../../core/shop/production.js';
import { seededRandom } from '../../core/random.js';
import { burgerShopConfig } from './burger-shop-config.js';
import { createBurgerModel, createBurgerReveal, createCupModel, createFriesModel } from './burger-shop-food.js';

// Food production of the Burger Shop. Burgers, cups and fries appear by themselves, one at a time
// every 7-15 seconds (burgerShopConfig.autoMake), on the serving counter (3 plates), the top of
// Kitchen Cabinet B beside the drink machine (3 coasters) and the long fries cabinet next to the counter
// (3 plates), up to 3 each. The staff
// member of the kind (Grill Cook, Drinks Server, Fries Cook) reaches out when an item appears.
// Tapping the grill, drink machine or fries station still makes one right away; a full place
// only gets a small "no" from the staff member.
//
// Every produced item is a tap target {id, sceneId, object, pickObject, kind: 'burger' | 'drink' |
// 'fries', consume(), shake(), onTap}. The item is a child of its furniture, so it moves with it.
// Taps reveal the burger layers or wiggle other food. The waiter consumes ready slots automatically.
// An active reveal delays pickup until the food has returned to its original shape.
const kinds = {
  burger: { host: 'serving-counter', maker: 'grill-prep', sound: 'sizzle', staff: 'Grill Cook', max: 3, model: createBurgerModel, label: 'Burger',
    slots: () => [[-0.8, 1.012, 0.04], [0, 1.012, 0.04], [0.8, 1.012, 0.04]] },
  drink: { host: 'kitchen-cabinet-b', maker: 'drink-machine', sound: 'pour', staff: 'Drinks Server', max: 3, model: createCupModel, label: 'Cup',
    slots: shape => shape === 'corner'
      ? [[-0.5, 1.0, -0.35], [0, 1.0, -0.35], [0.5, 1.0, -0.35]]
      : [[-0.4, 1.0, 0.04], [0, 1.0, 0.04], [0.4, 1.0, 0.04]] },
  fries: { host: 'fries-cabinet', maker: 'fries-station', sound: 'fryer', staff: 'Fries Cook', max: 3, model: createFriesModel, label: 'Fries',
    slots: () => [[-0.8, 1.012, 0.04], [0, 1.012, 0.04], [0.8, 1.012, 0.04]] },
};
const popSeconds = 0.75;
const shakeSeconds = 0.45;
const token = (kind, slot) => `food:${kind}:${slot}`;

export function createBurgerShopProduction(THREE, { scene, kit, stations, template, reducedMotion = () => false, audio = null }) {
  const byId = new Map(stations.map(station => [station.id, station]));
  const line = createProductionLine({ kinds: Object.fromEntries(Object.entries(kinds).map(([kind, { max }]) =>
    [kind, { slots: max, seconds: reducedMotion() ? 0 : burgerShopConfig.autoMake.seconds }])) });
  const rand = seededRandom(41);
  const between = ([min, max]) => min + (max - min) * rand();
  const timers = {};
  const resetTimers = () => { for (const kind of Object.keys(kinds)) timers[kind] = between(burgerShopConfig.autoMake.first); };
  resetTimers();
  const items = [];
  const hitBox = new THREE.BoxGeometry(1, 1, 1);
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const itemAt = (kind, slot) => items.find(item => item.kind === kind && item.slot === slot);

  for (const [kind, definition] of Object.entries(kinds)) {
    const host = byId.get(definition.host);
    definition.slots(host.shape).forEach((position, slot) => {
      const group = new THREE.Group();
      group.name = `${definition.label} ${slot + 1}`;
      group.position.set(...position);
      group.visible = false;
      const model = definition.model(THREE, kit);
      group.add(model);
      const reveal = kind === 'burger' ? createBurgerReveal(model, reducedMotion) : null;
      // Invisible, larger pick area so an item is easy to tap with a finger.
      const proxy = new THREE.Mesh(hitBox, hitMaterial);
      proxy.name = `${group.name} hit area`;
      proxy.scale.set(0.5, 0.45, 0.5);
      proxy.position.y = 0.14;
      group.add(proxy);
      host.model.add(group);
      const item = { kind, slot, group, home: group.position.clone(), pop: 1, shake: 0, shape: host.shape, reveal, from: group.position.clone() };
      item.target = {
        id: `${kind}-item-${slot}`, sceneId: template.config.id, object: group, pickObject: proxy, kind, silent: true,
        enabled: () => line.isReady(kind, slot) && item.pop >= 1,
        host,
        canDeliver: () => group.visible && host.object.visible && line.isReady(kind, slot) && !reveal?.active && item.pop >= 1,
        consume: () => line.consume(kind, slot),
        shake: () => { item.shake = shakeSeconds; },
        onTap() {
          if (!item.target.enabled()) return;
          if (reveal) { if (reveal.start()) audio?.play('burger-reveal', group); }
          else item.target.shake();
        },
      };
      items.push(item);
    });
  }

  line.subscribe(({ type, kind, slot }) => {
    const item = itemAt(kind, slot);
    if (!item) return;
    // Cooking sounds while an item is being made, a soft pop when it is ready.
    if (type === 'start') audio?.play(kinds[kind].sound, byId.get(kinds[kind].maker)?.object);
    if (type === 'ready') audio?.play('ready', item.group);
    if (type === 'ready') {
      item.group.position.copy(item.home);
      item.group.visible = true;
      item.pop = reducedMotion() ? 1 : 0;
      item.group.scale.setScalar(1);
      if (!item.pop) {
        // The cook's reach finishes with the food visibly moving from the cooking
        // surface to its cabinet slot, rather than appearing out of thin air.
        const maker = byId.get(kinds[kind].maker).object;
        const cook = scene.getObjectByName(kinds[kind].staff);
        item.from.set(0, 1.12, .36);
        (cook?.visible ? cook : maker).localToWorld(item.from);
        item.group.parent.worldToLocal(item.from);
        item.group.position.copy(item.from);
      }
    } else if (type === 'consume') {
      item.reveal?.reset();
      item.shake = 0;
      item.group.visible = false;
      item.group.position.copy(item.home);
      item.pop = 1;
      item.group.scale.setScalar(1);
      item.group.rotation.z = 0;
    }
  });

  // Starts one item if its place is visible and has room; the staff member reaches out.
  function make(kind) {
    const { host, staff } = kinds[kind];
    if (!byId.get(host).object.visible || line.isFull(kind)) return false;
    if (!line.request(kind).ok) return false;
    staffReact(staff, 'serve');
    return true;
  }
  const staffReact = (role, kind) => scene.getObjectByName(role)?.userData.react?.(kind);
  return {
    line,
    items,
    tapTargets: items.map(item => item.target),
    // Called when the player taps a station; true when the tap was a production tap.
    use(station) {
      const kind = Object.keys(kinds).find(name => kinds[name].maker === station.id);
      if (!kind) return false;
      if (!make(kind)) staffReact(kinds[kind].staff, 'no');
      return true;
    },
    update(dt) {
      line.update(dt);
      for (const [kind, { host, slots }] of Object.entries(kinds)) {
        const station = byId.get(host);
        // A cabinet that turned into a corner piece (or back) moves its spots with it.
        for (const item of items.filter(entry => entry.kind === kind && entry.shape !== station.shape)) {
          item.shape = station.shape;
          item.home.set(...slots(station.shape)[item.slot]);
          item.group.position.copy(item.home);
        }
        if (!burgerShopConfig.autoMake.enabled || line.isFull(kind) || !station.object.visible) continue;
        timers[kind] -= dt;
        if (timers[kind] > 0) continue;
        timers[kind] = between(burgerShopConfig.autoMake.every);
        make(kind);
      }
      for (const item of items) {
        item.reveal?.update(dt);
        if (item.shake > 0) {
          // A short "no": the item wiggles from side to side and settles.
          item.shake = Math.max(0, item.shake - dt);
          item.group.rotation.z = reducedMotion() ? 0 : Math.sin(item.shake * 40) * 0.28 * (item.shake / shakeSeconds);
        }
        if (item.pop >= 1 || !item.group.visible) continue;
        item.pop = Math.min(1, item.pop + dt / popSeconds);
        const t = item.pop * item.pop * (3 - 2 * item.pop);
        item.group.position.lerpVectors(item.from, item.home, t);
        item.group.position.y += .24 * Math.sin(Math.PI * t);
      }
    },
    captureState: () => items.filter(item => line.isReady(item.kind, item.slot)).map(item => token(item.kind, item.slot)),
    restoreState(active = []) {
      const saved = Object.fromEntries(Object.keys(kinds).map(kind => [kind, []]));
      for (const text of active) {
        const [prefix, kind, slot] = String(text).split(':');
        if (prefix === 'food' && saved[kind]) saved[kind].push(Number(slot));
      }
      for (const item of items) { item.reveal?.reset(); item.shake = 0; item.pop = 1; item.group.visible = false; item.group.position.copy(item.home); item.group.scale.setScalar(1); item.group.rotation.z = 0; }
      line.restoreState(saved);
      resetTimers();
      for (const item of items) {
        if (!line.isReady(item.kind, item.slot)) continue;
        item.group.visible = true;
        item.pop = 1;
      }
    },
  };
}
