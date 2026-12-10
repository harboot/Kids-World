import { createServiceFloor } from '../../core/shop/service-floor.js';
import { pickInteractionSide } from '../../core/shop/access.js';
import { createShopWalker } from '../../core/shop/walker.js';
import { createCarry } from '../../core/shop/carry.js';
import { createBubblePool, chooseWishes } from '../../core/shop/speech-bubbles.js';
import { createCounterPayment } from '../../core/shop/payment.js';
import { chooseArrival } from '../../core/shop/arrivals.js';
import { createServiceProps } from './burger-shop-service-props.js';
import { burgerLayout } from './burger-shop-layout.js';
import { burgerShopConfig as config } from './burger-shop-config.js';
import { burgerShopMenu as menu, burgerShopPlans } from './burger-shop-menu.js';
import { createFloorSpill } from '../../core/room/floor-spill.js';

// The visitor half of the Burger Shop game, tap only. Ten visitors form a pool; the random arrival clock
// of core/shop/service-floor.js sends them in through the door to a free chair at a clean table. The visitor
// sits and a picture bubble shows what they want (burger, drink or fries). Ready items on the counter and racks
// are tapped: the item is carried slowly to the table of the customer who waited longest for it (a tap on an
// item nobody wants only wiggles it). The visitor eats, trash appears on the table, and once everything is
// eaten the visitor pays at the cashier, walks out of the door to the edge of the floor and vanishes. Tapping
// trash carries it slowly into the bin (the lid opens on the way and closes a second after it drops in).
//
// At most `maxBubbles` picture bubbles show at once: customer requests first, then the ready item that
// answers a request, then trash. Everything without a bubble stays tappable. Nothing here scores,
// penalises or times the player, and there is no dragging.
const walkOver = new Set(['floor-mat']);
const sitAction = { seat: .43, seatSide: .78, seatZ: 0 };
const tableTop = .72;
const slotX = .2;                                  // distance from the table center toward the customer
const lidOpenSeconds = 1;                          // the lid stays open this long after the trash dropped in
const lidOpenAngle = 1.9;
const exitDistance = 1.6;                          // how far past the door wall visitors walk before they vanish

// Local approach spots (x, z) for a chair at the table's `sign` side: behind it, around it, and by the table.
function approachOffsets(sign, { halfX }) {
  const chair = sign * (halfX - .21), behind = sign * (halfX + .4);
  return [[behind, 0], [behind, .55], [behind, -.55], [chair, .8], [chair, -.8], [sign * (halfX + .1), 1.05], [sign * (halfX + .1), -1.05],
    [sign * .45, .95], [sign * .45, -.95], [sign * .45, 0]];
}

export function createBurgerShopVisitors(THREE, { scene, sceneId, engine, template, placement, stations, actors, staff = [], doorPoint, random, reducedMotion = () => false, name = 'Burger Shop', audio = null }) {
  const props = createServiceProps(THREE, scene);
  const byId = new Map(stations.map(station => [station.id, station]));
  const tables = stations.filter(station => station.id.startsWith('table-set'));
  const bin = byId.get('trash-bin');
  const lid = bin?.object.getObjectByName('Trash lid');
  const halfWidth = burgerLayout.width / 2;
  const outside = new THREE.Vector3(-halfWidth - exitDistance, 0, doorPoint.z);

  const floor = createServiceFloor({
    random, maxInside: Math.min(config.maxInside, actors.length), gap: config.arrivalGap, firstGap: [config.firstVisitor, config.firstVisitor],
    plans: burgerShopPlans,
    consume: config.consume,
    kinds: Object.fromEntries(Object.entries(menu).map(([kind, { trash }]) => [kind, { trash, eat: config.consume }])),
  });

  // Seats: one virtual station per chair so two visitors can share a table. It follows its table.
  const seats = tables.flatMap(table => [['left', -1], ['right', 1]].map(([side, sign]) => {
    const object = new THREE.Group();
    object.name = `${name} seat ${table.id}:${side}`;
    scene.add(object);
    const seat = {
      // Spots to walk to before sitting: behind the chair, beside it, and in front of it by the table,
      // all on the chair's side of the table so the seat is the same wherever the visitor comes from.
      approaches: approachOffsets(sign, table.footprint),
      id: `${table.id}:${side}`, table, side, sign, object, footprint: table.footprint,
      local: sign * (table.footprint.halfX + .4), available: () => table.object.visible && table.available(),
    };
    return seat;
  }));
  const seatById = new Map(seats.map(seat => [seat.id, seat]));
  function syncSeats() {
    for (const { object, table } of seats) {
      object.position.copy(table.object.position);
      object.quaternion.copy(table.object.quaternion);
      object.updateMatrixWorld(true);
    }
  }
  // The cashier counter is always reserved by the cashier, so customers pay at a virtual spot that follows it.
  const counter = byId.get('cashier');
  const cashier = counter && { id: 'cashier-pay-spot', object: new THREE.Group(), footprint: counter.footprint, available: () => counter.object.visible && counter.available() };
  if (cashier) scene.add(cashier.object);
  function syncCashier() {
    if (!cashier) return;
    cashier.object.position.copy(counter.object.position);
    cashier.object.quaternion.copy(counter.object.quaternion);
    cashier.object.visible = counter.object.visible;
    cashier.object.updateMatrixWorld(true);
  }
  syncSeats();
  syncCashier();

  // Things on the tables (children of the table, so they move and turn with it).
  const served = new Map();   // seat id -> {kind: model}
  const trashTargets = new Map(); // `${table}:${side}:${trashKind}` -> tap target
  const trashTaps = [];
  const trashSlots = Object.fromEntries(Object.values(menu).map(({ trash, slotZ }) => [trash, slotZ]));
  let lidOpen = 0, lidHold = 0, lidSounded = false;
  for (const seat of seats) {
    const foods = {};
    for (const [kind, { slotZ }] of Object.entries(menu)) {
      const model = props.served(kind);
      model.position.set(seat.sign * slotX, tableTop, slotZ);
      model.visible = false;
      seat.table.object.add(model);
      foods[kind] = model;
    }
    served.set(seat.id, foods);
    for (const [kind, slotZ] of Object.entries(trashSlots)) {
      const object = props.trash(kind);
      object.position.set(seat.sign * slotX, tableTop, slotZ);
      object.visible = false;
      seat.table.object.add(object);
      const key = `${seat.table.id}:${seat.side}:${kind}`;
      const target = {
        id: `burger-trash-${seat.table.id}-${seat.side}-${kind}`, sceneId, object, kind: 'trash', trashId: key, silent: true,
        enabled: () => object.visible,
        onTap() { tapTrash(target); },
      };
      trashTargets.set(key, target);
      trashTaps.push(target);
    }
  }

  // Slow carrying (core/shop/carry.js): an item or trash flies along a smooth arc to where it belongs, never jumping.
  const carry = createCarry(THREE, scene, { reducedMotion, seconds: config.carrySeconds, audio });
  const fly = (...args) => carry.fly(...args);
  const slotWorld = (seat, kind, out) => out.set(seat.sign * slotX, tableTop, menu[kind].slotZ).applyQuaternion(seat.table.object.quaternion).add(seat.table.object.position);

  // Tap on a ready item: it goes to the customer who has waited longest for that kind.
  function tapItem(target) {
    const customer = floor.askersAnywhere(target.kind)[0];
    if (!customer) { target.shake?.(); return; }
    const seat = seatById.get(`${customer.table}:${customer.side}`);
    floor.reserve(customer.id);
    const from = target.object.getWorldPosition(new THREE.Vector3());
    target.consume();
    const model = props.served(target.kind);
    fly(model, from, out => slotWorld(seat, target.kind, out), () => {
      if (!floor.serve(customer.table, target.kind, customer.id)) floor.reserve(customer.id, false);
    });
  }
  // Tap on trash: it goes into the bin.
  function tapTrash(target) {
    if (!bin || !target.object.visible) return;
    const kind = target.trashId.split(':')[2];
    const from = target.object.getWorldPosition(new THREE.Vector3());
    target.object.visible = false;
    const model = props.trash(kind);
    model.getObjectByName('Trash pick area')?.removeFromParent();
    fly(model, from, out => out.copy(bin.object.position).setY(.95), () => {
      audio?.play('trash-drop', bin.object);
      floor.clearTrash(target.trashId);
      lidHold = lidOpenSeconds;
    }, { arc: .8, seconds: config.carrySeconds, onProgress: e => { if (e > .3) lidHold = lidOpenSeconds; } });
  }
  // Items made by the kitchen are bound once the room has built them.
  function bindItems(targets) {
    for (const target of targets) if (menu[target.kind]) { target.onTap = () => tapItem(target); itemTargets.push(target); }
  }

  // Visitors -------------------------------------------------------------------------------------
  const visitors = actors.map((actor, index) => {
    const exit = new THREE.Group();
    exit.name = `${name} door mark ${index + 1}`;
    exit.position.copy(doorPoint);
    exit.updateMatrixWorld(true);
    return {
      actor, status: 'away', cooldown: 0, startIn: 0, customer: null, seat: null, tries: 0, walk: null,
      exit: { id: `burger-door-${index}`, object: exit, footprint: { halfX: .1, halfZ: .1 }, available: () => true },
    };
  });
  const allPeople = [...staff, ...actors];
  const byCustomer = new Map();
  const solid = () => stations.filter(s => s.object.visible && !walkOver.has(s.id));
  function seatSpots(seat) {
    return seat.approaches.map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(seat.table.object.quaternion).add(seat.table.object.position));
  }
  function seatPoint(seat) {
    return new THREE.Vector3(seat.local, 0, 0).applyQuaternion(seat.table.object.quaternion).add(seat.table.object.position);
  }

  // Scripted walking (core/shop/walker.js): through the doorway and along routes found on the fine access grid.
  const walker = createShopWalker(THREE, { template, placement, solid, doorPoint, people: () => allPeople });
  const { accessMap, routeTo, walkPath, walkTo, stepWalk } = walker;

  function arrive(visitor, seat, delay = 0) {
    const customer = floor.arrive(visitor.actor.name, { table: seat.table.id, side: seat.side });
    if (!customer) return false;
    const { actor } = visitor;
    visitor.customer = customer;
    visitor.seat = seat;
    visitor.status = 'entering';
    visitor.tries = 0;
    byCustomer.set(customer.id, visitor);
    // Nobody waits outside in view: a visitor is shown only when it starts walking in.
    visitor.startIn = delay;
    if (delay <= 0) startWalking(visitor);
    return true;
  }
  function startWalking(visitor) {
    const { actor } = visitor;
    actor.root.position.copy(outside);
    actor.root.rotation.y = Math.PI / 2;
    actor.root.visible = true;
    audio?.play('door', doorPoint);
    walkTo(visitor, doorPoint, () => takeSeat(visitor));
  }
  // Walks to the chair by the shortest route to any spot around it (behind, beside, in front), then sits.
  function takeSeat(visitor) {
    const { seat } = visitor;
    visitor.failed ??= new Set();
    const open = seatSpots(seat).map((point, index) => ({ point, index })).filter(({ index }) => !visitor.failed.has(index));
    const route = seat.available() && open.length ? routeTo(visitor, open.map(({ point }) => point)) : null;
    if (!route) {
      if (++visitor.tries > 6) { visitor.failed.clear(); depart(visitor); return; }
      visitor.failed.clear();
      visitor.status = 'door-wait';
      visitor.retry = .6;
      return;
    }
    visitor.status = 'to-seat';
    const chosen = open[route.index].index;
    walkPath(visitor, route.points, () => sit(visitor, chosen));
  }
  function sit(visitor, spot) {
    const { actor, seat, customer } = visitor;
    const started = seat.available() && engine.requestAction(seat, {
      kind: 'sit', names: [actor.name], approaches: [seat.approaches[spot]], ...sitAction, faceStation: true,
      seconds: Infinity, manual: true,
      onUpdate: activity => { activity.eating = customer.state === 'eating'; },
    }, actor.name);
    if (started) return;
    visitor.failed.add(spot);
    visitor.status = 'door-wait';
    visitor.retry = .2;
  }
  // The visitor stops needing the seat: bubble off, leave through the door, vanish outside.
  function depart(visitor, { pay = false } = {}) {
    if (!visitor.customer || visitor.status === 'leaving' || visitor.status === 'walking-out') return;
    const { actor, customer } = visitor;
    floor.leave(customer.id);
    visitor.status = 'leaving';
    visitor.tries = 0;
    visitor.retry = 0;
    const pair = served.get(visitor.seat.id);
    for (const model of Object.values(pair)) model.visible = false;
    engine.cancelActor(actor.name);
    // A customer who finished walks to the cashier and pays first.
    visitor.pay = pay && !!cashier;
    if (visitor.pay) payAtCashier(visitor); else leaveRoom(visitor);
  }
  // Paying at the cashier (core/shop/payment.js); a busy cashier makes the visitor wait a moment.
  const payment = createCounterPayment(THREE, scene, { engine, walker, counter: cashier, seconds: 1.8, onReceive: () => audio?.play('cash', counter.object) });
  const payAtCashier = visitor => payment.pay(visitor, {
    give: () => { visitor.pay = false; leaveRoom(visitor); },
    retry: seconds => { visitor.retry = seconds; },
  });
  function leaveRoom(visitor) {
    const { actor } = visitor;
    const near = Math.hypot(actor.root.position.x - doorPoint.x, actor.root.position.z - doorPoint.z) < .35;
    if (near) return walkOut(visitor);
    const route = routeTo(visitor, [doorPoint]);
    visitor.tries++;
    if (route) return walkPath(visitor, route.points, () => walkOut(visitor));
    visitor.retry = .5;
    if (visitor.tries > 8) {
      // Walled in: step out at the door rather than stay forever.
      actor.root.position.copy(doorPoint);
      walkOut(visitor);
    }
  }
  function walkOut(visitor) {
    visitor.status = 'walking-out';
    audio?.play('door-out', doorPoint);
    walkTo(visitor, outside, () => vanish(visitor));
  }
  function vanish(visitor) {
    const { actor, customer } = visitor;
    actor.root.visible = false;
    actor.root.position.copy(doorPoint);
    if (customer) { floor.gone(customer.id); byCustomer.delete(customer.id); }
    visitor.customer = visitor.seat = null;
    visitor.status = 'away';
    visitor.cooldown = config.leaveCooldown[0] + random() * (config.leaveCooldown[1] - config.leaveCooldown[0]);
  }

  floor.subscribe(event => {
    const visitor = event.customer && byCustomer.get(event.customer.id);
    if (event.type === 'serve' && visitor) {
      served.get(visitor.seat.id)[event.kind].visible = true;
      audio?.play('success', visitor.actor.root);
    } else if (event.type === 'eating-end' && visitor) {
      served.get(visitor.seat.id)[event.kind].visible = false;
    } else if (event.type === 'trash') {
      const target = trashTargets.get(event.trash.id);
      if (target) target.object.visible = true;
    } else if (event.type === 'trash-cleared') {
      const target = trashTargets.get(event.trash.id);
      if (target) target.object.visible = false;
    } else if (event.type === 'done' && visitor) {
      depart(visitor, { pay: true });
    }
  });

  // Arrivals ---------------------------------------------------------------------------------------
  let retry = 0;
  const anySeat = () => seats.some(seat => seat.available());
  function tryArrival() {
    const idle = visitors.filter(v => v.status === 'away' && v.cooldown <= 0);
    if (!idle.length) return;
    const map = accessMap();
    if (!map.doorOpen) return;
    const free = seats.flatMap(seat => {
      if (!seat.available() || floor.dirty(seat.table.id) || floor.occupied(seat.table.id, seat.side)) return [];
      const spot = seatSpots(seat).find(point => map.reached(point.x, point.z));
      return spot ? [{ x: spot.x, z: spot.z, id: seat.id, seat, priority: Math.floor(random() * 3) }] : [];
    });
    const pick = list => pickInteractionSide(list, { from: doorPoint }).side;
    // A pair needs two free places and two free chairs, at the same table when possible.
    const arrival = chooseArrival({
      idle, free, freeSlots: floor.freeSlots, pairChance: config.pairChance, random,
      pickSeat: list => pick(list)?.seat,
      pairSeats: list => {
        const sameTable = list.filter(s => list.some(o => o !== s && o.seat.table === s.seat.table));
        const first = pick(sameTable.length ? sameTable : list);
        const second = pick(list.filter(s => s !== first && (!sameTable.length || s.seat.table === first.seat.table)));
        return first && second ? [first.seat, second.seat] : null;
      },
    });
    if (!arrival) return;
    arrival.members.forEach((visitor, i) => arrive(visitor, arrival.seats[i], i ? config.pairDelay : 0));
  }

  // Picture bubbles ---------------------------------------------------------------------------------
  // A small pool of bubbles is shared by everything that wants one. Each frame the wishes are ranked
  // (customer requests first, up to maxRequestBubbles, then the ready item that answers a request, then
  // trash) and only the best `maxBubbles` are shown, so the shop never gets crowded.
  const itemTargets = [];
  const world = new THREE.Vector3();
  const bubblePool = createBubblePool(THREE, scene, { bubbles: props.bubbles, size: config.maxBubbles + 2, name, reducedMotion, audio });
  const readyItem = kind => itemTargets.find(target => target.kind === kind && target.enabled());
  function wishes() {
    const asking = [], tapping = [];
    for (const visitor of visitors) {
      const { customer, actor } = visitor;
      if (!customer || customer.state !== 'waiting' || customer.reserved || visitor.status !== 'to-seat') continue;
      asking.push({ key: `ask:${customer.id}`, kind: customer.want, order: -customer.waited, top: out => {
        actor.visual.getWorldPosition(out);
        out.y = .43 + (actor.bodyHeight ?? 1.6) * .66;
      } });
    }
    asking.sort((a, b) => a.order - b.order);
    for (const kind of Object.keys(menu)) {
      const item = readyItem(kind), askers = floor.askersAnywhere(kind);
      if (item && askers.length) tapping.push({ key: `item:${item.id}`, kind, rank: 1, order: -askers[0].waited, top: out => { item.object.getWorldPosition(out); out.y += .4; } });
    }
    for (const dish of floor.trash) {
      const target = trashTargets.get(dish.id);
      if (target?.object.visible) tapping.push({ key: `trash:${dish.id}`, kind: 'trash', rank: 2, order: 0, top: out => { target.object.getWorldPosition(out); out.y += .3; } });
    }
    tapping.sort((a, b) => a.rank - b.rank || a.order - b.order);
    return chooseWishes([{ wishes: asking, cap: config.maxRequestBubbles }, { wishes: tapping }], config.maxBubbles);
  }

  function update(dt, viewer) {
    syncSeats();
    syncCashier();
    // The first-visitor clock starts when the first table with chairs is placed.
    if (!floor.inside && !floor.servedCount && !anySeat()) floor.restart();
    floor.update(dt);
    retry -= dt;
    if (floor.arrivalDue && retry <= 0) { retry = .8; tryArrival(); }
    for (const visitor of visitors) {
      const { actor } = visitor;
      if (visitor.status === 'away') visitor.cooldown -= dt;
      if (visitor.status === 'entering' && visitor.startIn > 0 && (visitor.startIn -= dt) <= 0) startWalking(visitor);
      if (visitor.walk) stepWalk(visitor, dt);
      else if (visitor.status === 'door-wait' && (visitor.retry -= dt) <= 0) takeSeat(visitor);
      else if (visitor.status === 'leaving' && !actor.root.userData.activity && (visitor.retry -= dt) <= 0) { if (visitor.pay) payAtCashier(visitor); else leaveRoom(visitor); }
      else if (visitor.status === 'to-seat') {
        const activity = actor.root.userData.activity;
        if (activity === 'sit' && visitor.customer.state === 'entering') floor.seated(visitor.customer.id);
        // The chair was moved or turned away: the visitor gives up the seat and leaves.
        else if (!activity) depart(visitor);
      }
    }
    carry.update(dt);
    bubblePool.update(dt, wishes());
    updateLid(dt);
    spill.update(dt);
  }

  // The lid opens while trash flies into the bin and closes one second after it dropped in.
  function updateLid(dt) {
    if (!lid) return;
    lidHold = Math.max(0, lidHold - dt);
    if ((lidHold > 0) !== lidSounded) { lidSounded = lidHold > 0; audio?.play(lidSounded ? 'lid-open' : 'lid-close', bin.object); }
    const target = lidHold > 0 ? 1 : 0;
    lidOpen = reducedMotion() ? target : lidOpen + Math.max(-dt * 6, Math.min(dt * 6, target - lidOpen));
    lid.rotation.x = -lidOpenAngle * lidOpen;
  }

  // Floor stains: now and then one appears; tapping it plays the mop animation (shared with Home Decor).
  const spill = createFloorSpill(THREE, {
    scene, template, placement, reducedMotion, random, delay: config.stainDelay, id: 'burger-floor-stain', audio,
    // Keep the doorway and the entrance clear.
    blocked: point => Math.hypot(point.x - doorPoint.x, point.z - doorPoint.z) < 1.5,
  });

  // A table that is moved or turned gives up its seats.
  function cancel(station) {
    for (const seat of seats) if (seat.table === station) engine.cancel(seat);
  }
  function reset() {
    floor.reset();
    byCustomer.clear();
    for (const visitor of visitors) {
      if (visitor.walk) placement.register(visitor.actor.root, visitor.actor.radius);
      visitor.walk = null; visitor.startIn = 0; visitor.customer = visitor.seat = null; visitor.status = 'away';
      visitor.actor.root.visible = false;
      visitor.actor.root.position.copy(doorPoint);
      visitor.cooldown = 0;
    }
    for (const pair of served.values()) for (const model of Object.values(pair)) model.visible = false;
    for (const target of trashTargets.values()) target.object.visible = false;
    spill.restoreState(null);
    carry.clear();
    bubblePool.reset();
    payment.reset();
    lidOpen = lidHold = 0;
    lidSounded = false;
    if (lid) lid.rotation.x = 0;
  }

  return { update, cancel, reset, floor, seats, bindItems, tapTargets: [...trashTaps, spill.tapTarget], spill, trashTargets, flights: carry.flights };
}
