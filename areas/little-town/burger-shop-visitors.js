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
import { createFoodPlay } from './burger-shop-food.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { createFloorSpill } from '../../core/room/floor-spill.js';

// Autonomous restaurant loop: visitors arrive, order, eat, pay and leave. A waiter
// walks to a stocked cabinet, carries food to the table and serves it. Taps are
// playful reactions only; trash and spills also disappear automatically.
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

export function createBurgerShopVisitors(THREE, { scene, sceneId, engine, template, placement, stations, actors, staff = [], waiter, doorPoint, random, reducedMotion = () => false, name = 'Burger Shop', audio = null }) {
  const props = createServiceProps(THREE, scene);
  const foodKit = createSceneKit(THREE, scene, { flatShading: true });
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
  const tableReveals = new Map();
  const foodTaps = [];
  const tablePicks = new Map();
  const hitBox = new THREE.BoxGeometry(1, 1, 1);
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const trashTargets = new Map(); // `${table}:${side}:${trashKind}` -> tap target
  const trashTaps = [];
  const trashSlots = Object.fromEntries(Object.values(menu).map(({ trash, slotZ }) => [trash, slotZ]));
  let lidOpen = 0, lidHold = 0, lidSounded = false, lidLaugh = 0;
  for (const seat of seats) {
    const foods = {};
    for (const [kind, { slotZ }] of Object.entries(menu)) {
      const model = props.served(kind);
      model.position.set(seat.sign * slotX, tableTop, slotZ);
      model.visible = false;
      seat.table.object.add(model);
      foods[kind] = model;
      {
        const key = seat.id + ':' + kind;
        const reveal = createFoodPlay(THREE, foodKit, kind, model, reducedMotion);
        tableReveals.set(key, reveal);
        const proxy = new THREE.Mesh(hitBox, hitMaterial);
        proxy.scale.set(.48, .45, .48);
        proxy.position.y = .16;
        // The hit area sits beside the moving model, so it never changes the layers.
        const pick = new THREE.Group();
        pick.position.copy(model.position);
        pick.visible = false;
        tablePicks.set(key, pick);
        pick.add(proxy);
        seat.table.object.add(pick);
        foodTaps.push({
          id: (kind === 'burger' ? 'burger-table-food-' : 'burger-table-' + kind + '-') + seat.id, sceneId, object: model, pickObject: proxy, silent: true,
          enabled: () => model.visible,
          onTap() {
            if (!model.visible || !reveal.start()) return;
            audio?.play(kind === 'burger' ? 'burger-reveal' : 'food-play', model);
            const customer = floor.customers.find(c => c.table === seat.table.id && c.side === seat.side && c.eatingKind === kind);
            // Leave time to finish watching the reveal; repeated taps never restart an active one.
            if (customer) customer.eatLeft = Math.max(customer.eatLeft, kind === 'burger' ? 4.1 : 2.8);
          },
        });
      }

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

  // Tap on trash: it goes into the bin.
  function tapTrash(target) {
    if (!bin?.object.visible || !target.object.visible) return;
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
    for (const target of targets) if (menu[target.kind] && target.canDeliver) itemTargets.push(target);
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
  const allPeople = [...staff, ...actors, waiter];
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

  // One waiter and a fixed pool of hand-held food, shared across all deliveries.
  const server = { actor: waiter, walk: null };
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .035, 16), new THREE.MeshLambertMaterial({ color: 0x776653 }));
  tray.name = 'Waiter tray'; tray.position.set(0, 1.06, .43); tray.visible = false; waiter.visual.add(tray);
  const carried = Object.fromEntries(Object.keys(menu).map(kind => {
    const model = props.served(kind);
    model.name = 'Waiter carrying ' + kind;
    model.position.set(0, 1.08, .43);
    model.visible = false;
    waiter.visual.add(model);
    return [kind, model];
  }));
  const plating = Object.fromEntries(Object.keys(menu).map(kind => [kind, props.served(kind)]));
  let delivery = null, deliveryRetry = 0;
  function finishDelivery() {
    if (delivery) {
      floor.reserve(delivery.customer.id, false);
      carried[delivery.target.kind].visible = false;
    }
    waiter.root.userData.carrying = false;
    tray.visible = false;
    delivery = null;
    deliveryRetry = .4;
  }
  function approach(station) {
    const { object, footprint: { halfX, halfZ } } = station;
    return [[0, halfZ + .52], [0, -halfZ - .52], [-halfX - .48, 0], [halfX + .48, 0]]
      .map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(object.quaternion).add(object.position));
  }
  function face(point) {
    waiter.root.rotation.y = Math.atan2(point.x - waiter.root.position.x, point.z - waiter.root.position.z);
  }
  function pickup() {
    const { target, customer, seat } = delivery;
    if (customer.state !== 'waiting' || !seat.available() || !target.enabled() || !target.host.object.visible) return finishDelivery();
    // Let a child finish exploring the ingredients before the waiter takes this burger.
    if (!target.canDeliver()) { delivery.phase = 'pickup'; return; }
    face(target.host.object.position);
    if (!target.consume()) return finishDelivery();
    carried[target.kind].visible = true;
    waiter.root.userData.carrying = true;
    tray.visible = true;
    delivery.phase = 'to-table';
    const route = routeTo(server, approach(seat.table));
    if (!route) return finishDelivery();
    walkPath(server, route.points, () => {
      if (!delivery) return;
      face(seat.table.object.position);
      if (!seat.available() || customer.state !== 'waiting') return finishDelivery();
      waiter.root.userData.react?.('serve');
      const held = carried[target.kind];
      const from = held.getWorldPosition(new THREE.Vector3());
      held.visible = false;
      delivery.phase = 'placing';
      fly(plating[target.kind], from, out => slotWorld(seat, target.kind, out), () => {
        if (seat.available() && customer.state === 'waiting') floor.serve(customer.table, target.kind, customer.id);
        finishDelivery();
      }, { arc: .12, seconds: .45 });
    });
  }
  function updateDelivery(dt) {
    if (server.walk) { stepWalk(server, dt); return; }
    if (delivery) { if (delivery.phase === 'pickup') pickup(); return; }
    if ((deliveryRetry -= dt) > 0) return;
    const waiting = floor.customers.filter(c => c.state === 'waiting' && !c.reserved).sort((a, b) => b.waited - a.waited || a.id - b.id);
    for (const customer of waiting) {
      const target = itemTargets.find(t => t.kind === customer.want && t.canDeliver());
      const seat = seatById.get(seatKeyFor(customer));
      if (!target || !seat?.available()) continue;
      const route = routeTo(server, approach(target.host));
      if (!route) continue;
      floor.reserve(customer.id);
      delivery = { target, customer, seat, phase: 'to-cabinet' };
      walkPath(server, route.points, pickup);
      return;
    }
    deliveryRetry = .5;
  }
  const seatKeyFor = customer => `${customer.table}:${customer.side}`;
  let tidyDelay = 2.5, spillDelay = 4;
  function tidy(dt) {
    if ((tidyDelay -= dt) <= 0) {
      const target = [...trashTargets.values()].find(t => t.object.visible);
      if (target) tapTrash(target);
      tidyDelay = 2.5;
    }
    const stain = spill.tapTarget;
    if (stain.object.visible && stain.enabled()) {
      if ((spillDelay -= dt) <= 0) { stain.onTap(); spillDelay = 4; }
    } else spillDelay = 4;
  }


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
    for (const kind of Object.keys(menu)) {
      const key = visitor.seat.id + ':' + kind;
      tableReveals.get(key)?.reset(); tablePicks.get(key).visible = false;
    }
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
      // Walled in: vanish on the spot rather than stay forever (never teleport or walk through furniture).
      visitor.pending = false;
      vanish(visitor);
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
      tablePicks.get(visitor.seat.id + ':' + event.kind).visible = true;
      audio?.play('success', visitor.actor.root);
    } else if (event.type === 'eating-end' && visitor) {
      served.get(visitor.seat.id)[event.kind].visible = false;
      const key = visitor.seat.id + ':' + event.kind;
      tableReveals.get(key)?.reset(); tablePicks.get(key).visible = false;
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
  // Only customer requests show bubbles; they are descriptive, not player objectives.
  const itemTargets = [];
  const bubblePool = createBubblePool(THREE, scene, { bubbles: props.bubbles, size: config.maxBubbles + 2, name, reducedMotion, audio });
  function wishes() {
    const asking = [];
    for (const visitor of visitors) {
      const { customer, actor } = visitor;
      if (!customer || customer.state !== 'waiting' || customer.reserved || visitor.status !== 'to-seat') continue;
      asking.push({ key: `ask:${customer.id}`, kind: customer.want, order: -customer.waited, top: out => {
        actor.visual.getWorldPosition(out);
        out.y = .43 + (actor.bodyHeight ?? 1.6) * .66;
      } });
    }
    asking.sort((a, b) => a.order - b.order);
    return chooseWishes([{ wishes: asking, cap: config.maxRequestBubbles }], config.maxBubbles);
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
    updateDelivery(dt);
    for (const reveal of tableReveals.values()) reveal.update(dt);
    tidy(dt);
    carry.update(dt);
    bubblePool.update(dt, wishes());
    updateLid(dt);
    spill.update(dt);
  }

  // The lid opens while trash flies into the bin and closes one second after it dropped in.
  function updateLid(dt) {
    if (!lid) return;
    lidHold = Math.max(0, lidHold - dt);
    lidLaugh = Math.max(0, lidLaugh - dt);
    if ((lidHold > 0) !== lidSounded) { lidSounded = lidHold > 0; audio?.play(lidSounded ? 'lid-open' : 'lid-close', bin.object); }
    const target = lidHold > 0 ? 1 : lidLaugh > 0 ? (reducedMotion() ? 1 : .5 + .5 * Math.sin(lidLaugh * 14)) : 0;
    lidOpen = reducedMotion() ? target : lidOpen + Math.max(-dt * 6, Math.min(dt * 6, target - lidOpen));
    lid.rotation.x = -lidOpenAngle * lidOpen;
  }

  // Floor stains are mopped automatically, or by tapping before the automatic clean.
  const spill = createFloorSpill(THREE, {
    scene, template, placement, reducedMotion, random, delay: config.stainDelay, inset: config.stainInset, id: 'burger-floor-stain', audio,
    // Keep the doorway and the entrance clear.
    blocked: point => Math.hypot(point.x - doorPoint.x, point.z - doorPoint.z) < 1.5,
  });

  // A table that is moved or turned gives up its seats.
  function cancel(station) {
    for (const seat of seats) if (seat.table === station) engine.cancel(seat);
  }
  function reset() {
    if (server.walk) placement.register(waiter.root, waiter.radius);
    server.walk = null;
    finishDelivery();
    waiter.root.position.set(waiter.home[0], 0, waiter.home[1]);
    waiter.root.rotation.y = waiter.yaw;
    tableReveals.forEach(reveal => reveal.reset());
    tablePicks.forEach(pick => { pick.visible = false; });
    tidyDelay = 2.5; spillDelay = 4;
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
    lidOpen = lidHold = lidLaugh = 0;
    lidSounded = false;
    if (lid) lid.rotation.x = 0;
  }

  return { update, cancel, reset, floor, seats, bindItems, laughBin() { if (lidLaugh <= 0) { lidLaugh = 1.8; audio?.play('food-play', bin?.object); } }, tapTargets: [...trashTaps, ...foodTaps, spill.tapTarget], spill, trashTargets, flights: carry.flights };
}
