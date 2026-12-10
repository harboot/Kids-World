import { createServiceFloor } from '../../core/shop/service-floor.js';
import { createAccessMap, pickInteractionSide } from '../../core/shop/access.js';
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

export function createBurgerShopVisitors(THREE, { scene, sceneId, engine, template, placement, stations, actors, staff = [], doorPoint, random, reducedMotion = () => false, name = 'Burger Shop' }) {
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
  let lidOpen = 0, lidHold = 0;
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

  // Slow carrying: an item or trash flies along a smooth arc to where it belongs, never jumping.
  const flights = [];
  const flightPoint = new THREE.Vector3(), flightEnd = new THREE.Vector3();
  function fly(model, from, to, onArrive, { arc = .55, seconds = config.carrySeconds } = {}) {
    scene.add(model);
    model.position.copy(from);
    flights.push({ model, from: from.clone(), to, onArrive, arc, seconds: reducedMotion() ? .0001 : seconds, t: 0 });
  }
  function updateFlights(dt) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const flight = flights[i];
      flight.t = Math.min(1, flight.t + dt / flight.seconds);
      const e = flight.t * flight.t * (3 - 2 * flight.t);
      flight.to(flightEnd);
      flight.model.position.lerpVectors(flight.from, flightEnd, e);
      flight.model.position.y += flight.arc * Math.sin(Math.PI * e);
      flight.progress = e;
      if (flight.flyingTrash && e > .3) lidHold = lidOpenSeconds;
      if (flight.t >= 1) {
        flights.splice(i, 1);
        scene.remove(flight.model);
        flight.onArrive();
      }
    }
  }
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
      floor.clearTrash(target.trashId);
      lidHold = lidOpenSeconds;
    }, { arc: .8, seconds: config.carrySeconds });
    flights.at(-1).flyingTrash = true;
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
  function accessMap(people = []) {
    const { minZ, maxZ, maxHalfWidth } = template.arena;
    return createAccessMap({
      bounds: { minX: -maxHalfWidth, maxX: maxHalfWidth, minZ, maxZ }, cell: .1, actorRadius: .26,
      doors: [{ x: doorPoint.x, z: doorPoint.z }],
      obstacles: () => [...solid().map(({ id, object, footprint }) =>
        ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y })), ...people],
    }).analyze();
  }
  function seatSpots(seat) {
    return seat.approaches.map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(seat.table.object.quaternion).add(seat.table.object.position));
  }
  function seatPoint(seat) {
    return new THREE.Vector3(seat.local, 0, 0).applyQuaternion(seat.table.object.quaternion).add(seat.table.object.position);
  }

  // Scripted walking: through the doorway and along routes found on the fine access grid, so a visitor
  // can use any gap the grid says is wide enough (the room navigator needs wider lanes). `points` are walked in order.
  // While a visitor walks by script it takes no space in the collision registry, so it can neither bump a
  // seated visitor out of the chair nor be pushed around; it takes its space back when the walk ends.
  function walkPath(visitor, points, then) {
    placement.unregister(visitor.actor.root);
    visitor.walk = { points: [...points], then };
  }
  function walkTo(visitor, point, then) { walkPath(visitor, [point], then); }
  function stepWalk(visitor, dt) {
    const { actor, walk } = visitor;
    const p = actor.root.position;
    let budget = actor.speed * 1.15 * dt;
    while (walk.points.length && budget > 1e-9) {
      const target = walk.points[0];
      const dx = target.x - p.x, dz = target.z - p.z, distance = Math.hypot(dx, dz);
      const step = Math.min(distance, budget);
      if (distance > 1e-6) {
        p.x += dx / distance * step;
        p.z += dz / distance * step;
        actor.root.rotation.y = Math.atan2(dx, dz);
        actor.extraTravel = (actor.extraTravel || 0) + step;
      }
      budget -= step;
      if (step >= distance - 1e-6) walk.points.shift();
    }
    if (!walk.points.length) { visitor.walk = null; placement.register(actor.root, actor.radius); walk.then(); }
  }
  // Shortest route from where the visitor stands to the nearest of `spots` ({x, z} world points).
  // Other people standing in the room count as obstacles, so nobody walks through (and bumps) a seated visitor.
  function routeTo(visitor, spots) {
    const people = allPeople.filter(person => person !== visitor.actor && person.root.visible)
      .map((person, i) => ({ id: 'person-' + i, x: person.root.position.x, z: person.root.position.z, radius: (person.radius ?? .26) + .2 }));
    // Prefer a route that keeps clear of people; walkers take no collision space, so passing close is a fallback.
    return accessMap(people).route(visitor.actor.root.position, spots) ?? accessMap().route(visitor.actor.root.position, spots);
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
  const bill = new THREE.Mesh(new THREE.BoxGeometry(.16, .012, .09), new THREE.MeshStandardMaterial({ color: 0x76a85a, flatShading: true }));
  bill.name = 'Payment bill';
  bill.visible = false;
  scene.add(bill);
  const hand = new THREE.Vector3(), billTo = new THREE.Vector3();
  // The visitor holds a bill out to the cashier: it travels from the hand to the counter top.
  function showBill(visitor, activity) {
    const t = activity.time / activity.seconds;
    bill.visible = t > .25 && t < .8;
    if (!bill.visible) return;
    const { root } = visitor.actor;
    hand.set(0, 1.05, .32).applyAxisAngle(THREE.Object3D.DEFAULT_UP, root.rotation.y).add(root.position);
    billTo.copy(cashier.object.position).setY(.99);
    bill.position.lerpVectors(hand, billTo, Math.min(1, (t - .25) / .35));
    bill.rotation.y = root.rotation.y;
  }
  const payOffsets = () => { const z = cashier.footprint.halfZ + .55; return [[0, z], [-.45, z], [.45, z], [0, z + .5]]; };
  function paySpots() {
    return payOffsets().map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(cashier.object.quaternion).add(cashier.object.position));
  }
  // Walks to the front of the counter and pays; a busy cashier makes the visitor wait a moment.
  function payAtCashier(visitor) {
    visitor.tries++;
    const give = () => { visitor.pay = false; leaveRoom(visitor); };
    const route = cashier.object.visible && visitor.tries <= 12 ? routeTo(visitor, paySpots()) : null;
    if (!route) return give();
    const offset = payOffsets()[route.index];
    walkPath(visitor, route.points, () => {
      const started = engine.requestAction(cashier, {
        kind: 'pay', names: [visitor.actor.name], approaches: [offset], faceStation: true, seconds: 1.8, manual: true,
        onUpdate: activity => showBill(visitor, activity),
        onFinish: () => { bill.visible = false; give(); },
      }, visitor.actor.name);
      if (!started) visitor.retry = .6;
    });
  }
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
    if (floor.freeSlots >= 2 && idle.length >= 2 && free.length >= 2 && random() < config.pairChance) {
      const sameTable = free.filter(s => free.some(o => o !== s && o.seat.table === s.seat.table));
      const first = pick(sameTable.length ? sameTable : free);
      const second = pick(free.filter(s => s !== first && (!sameTable.length || s.seat.table === first.seat.table)));
      if (first && second) {
        arrive(idle[0], first.seat);
        arrive(idle[1], second.seat, config.pairDelay);
        return;
      }
    }
    const side = pick(free);
    if (side) arrive(idle[Math.floor(random() * idle.length)], side.seat);
  }

  // Picture bubbles ---------------------------------------------------------------------------------
  // A small pool of bubbles is shared by everything that wants one. Each frame the wishes are ranked
  // (customer requests first, up to maxRequestBubbles, then the ready item that answers a request, then
  // trash) and only the best `maxBubbles` are shown, so the shop never gets crowded.
  const itemTargets = [];
  const world = new THREE.Vector3();
  const pool = Array.from({ length: config.maxBubbles + 2 }, (_, i) => {
    const bubble = props.bubble(`${name} bubble ${i + 1}`);
    scene.add(bubble);
    return { bubble, key: null, kind: null, shown: 0, top: new THREE.Vector3() };
  });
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
    const chosen = asking.slice(0, config.maxRequestBubbles);
    for (const wish of tapping) if (chosen.length < config.maxBubbles) chosen.push(wish);
    return chosen;
  }
  function updateBubbles(dt) {
    const chosen = wishes();
    for (const entry of pool) if (entry.key && !chosen.some(wish => wish.key === entry.key) && entry.shown <= .01) entry.key = null;
    for (const wish of chosen) {
      if (pool.some(entry => entry.key === wish.key)) continue;
      const free = pool.find(entry => !entry.key);
      if (free) { free.key = wish.key; free.kind = null; }
    }
    const time = performance.now() / 400;
    pool.forEach((entry, index) => {
      const wish = chosen.find(candidate => candidate.key === entry.key);
      if (wish) {
        if (entry.kind !== wish.kind) { entry.kind = wish.kind; entry.bubble.userData.setKind(wish.kind); }
        wish.top(entry.top);
      }
      const target = wish ? 1 : 0;
      entry.shown += Math.max(-dt * 6, Math.min(dt * 6, target - entry.shown));
      if (reducedMotion()) entry.shown = target;
      entry.bubble.visible = entry.shown > .01;
      if (!entry.bubble.visible) return;
      const bob = reducedMotion() ? 0 : Math.sin(time + index) * .03;
      entry.bubble.position.set(entry.top.x, entry.top.y + props.panel.height / 2 + .17 + bob, entry.top.z);
      entry.bubble.rotation.x = -.5;
      entry.bubble.scale.setScalar(.001 + entry.shown);
    });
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
    updateFlights(dt);
    updateBubbles(dt);
    updateLid(dt);
    spill.update(dt);
  }

  // The lid opens while trash flies into the bin and closes one second after it dropped in.
  function updateLid(dt) {
    if (!lid) return;
    lidHold = Math.max(0, lidHold - dt);
    const target = lidHold > 0 ? 1 : 0;
    lidOpen = reducedMotion() ? target : lidOpen + Math.max(-dt * 6, Math.min(dt * 6, target - lidOpen));
    lid.rotation.x = -lidOpenAngle * lidOpen;
  }

  // Floor stains: now and then one appears; tapping it plays the mop animation (shared with Home Decor).
  const spill = createFloorSpill(THREE, {
    scene, template, placement, reducedMotion, random, delay: config.stainDelay, id: 'burger-floor-stain',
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
    for (const flight of flights.splice(0)) scene.remove(flight.model);
    for (const entry of pool) { entry.key = null; entry.shown = 0; entry.bubble.visible = false; }
    lidOpen = lidHold = 0;
    if (lid) lid.rotation.x = 0;
  }

  return { update, cancel, reset, floor, seats, bindItems, tapTargets: [...trashTaps, spill.tapTarget], spill, trashTargets, flights };
}
