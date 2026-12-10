import { createServiceFloor } from '../../core/shop/service-floor.js';
import { createAccessMap, pickInteractionSide } from '../../core/shop/access.js';
import { createServiceProps } from './burger-shop-service-props.js';
import { burgerLayout } from './burger-shop-layout.js';
import { burgerShopConfig as config } from './burger-shop-config.js';

// The visitor half of the Burger Shop game. Ten visitors form a pool; the random arrival clock
// of core/shop/service-floor.js sends one at a time in through the door, to a free chair at a
// clean table. The visitor sits, a picture bubble shows what they want (burger or drink), the
// player drags the matching item onto that table, the visitor eats, trash appears on the table
// and, once everything is eaten, the visitor stands, walks out of the door to the edge of the
// floor and vanishes. The player drags the trash into the existing bin (its lid opens).
//
// Nothing here scores, penalises or times the player. A wrong delivery is refused and the item
// goes back to where it came from (drag-drop restores a refused drop).
//
// Produced items come from the production side as normal drag targets with
// {kind: 'burger' | 'drink', consume()}; this module only owns the table drop zones.
const walkOver = new Set(['floor-mat']);
const sit = { seat: .43, seatSide: .78, seatZ: 0 };
const tableTop = .72;
const slots = { burger: .2, drink: .2 };          // x distance from the table center toward the customer
const slotZ = { wrapper: -.1, cup: .17, burger: -.1, drink: .17 };
const lidOpenAngle = 1.9;
const exitDistance = 1.6;                          // how far past the door wall visitors walk before they vanish

export function createBurgerShopVisitors(THREE, { scene, sceneId, engine, template, stations, actors, doorPoint, random, reducedMotion = () => false, name = 'Burger Shop' }) {
  const props = createServiceProps(THREE, scene);
  const byId = new Map(stations.map(station => [station.id, station]));
  const tables = stations.filter(station => station.id.startsWith('table-set'));
  const bin = byId.get('trash-bin');
  const lid = bin?.object.getObjectByName('Trash lid');
  const halfWidth = burgerLayout.width / 2;
  const outside = new THREE.Vector3(-halfWidth - exitDistance, 0, doorPoint.z);

  const floor = createServiceFloor({
    random, maxInside: Math.min(config.maxInside, actors.length), gap: config.arrivalGap, firstGap: [config.firstVisitor, config.firstVisitor],
    kinds: { burger: { trash: 'wrapper', eat: [config.eat.burger, config.eat.burger] }, drink: { trash: 'cup', eat: [config.eat.drink, config.eat.drink] } },
  });

  // Seats: one virtual station per chair so two visitors can share a table. It follows its table.
  const seats = tables.flatMap(table => [['left', -1], ['right', 1]].map(([side, sign]) => {
    const object = new THREE.Group();
    object.name = `${name} seat ${table.id}:${side}`;
    scene.add(object);
    const seat = {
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
  syncSeats();

  // Things on the tables (children of the table, so they move and turn with it).
  const served = new Map();   // seat id -> {burger, drink}
  const trashTargets = new Map(); // `${table}:${side}:${trashKind}` -> drag target
  const dragTargets = [];
  let dragged = null, lidOpen = 0, lidHold = 0;
  for (const seat of seats) {
    const pair = { burger: props.burger(), drink: props.cup() };
    for (const [kind, model] of Object.entries(pair)) {
      model.position.set(seat.sign * slots[kind], tableTop, slotZ[kind]);
      model.visible = false;
      seat.table.object.add(model);
    }
    served.set(seat.id, pair);
    for (const kind of ['wrapper', 'cup']) {
      const object = props.trash(kind);
      object.position.set(seat.sign * slots.burger, tableTop, slotZ[kind]);
      object.visible = false;
      seat.table.object.add(object);
      const key = `${seat.table.id}:${seat.side}:${kind}`;
      const target = {
        id: `burger-trash-${seat.table.id}-${seat.side}-${kind}`, sceneId, object, kind: 'trash', trashId: key,
        enabled: () => object.visible,
        onDragState(on) { dragged = on ? target : (dragged === target ? null : dragged); if (!on && lidOpen > 0) lidHold = .45; },
      };
      trashTargets.set(key, target);
      dragTargets.push(target);
    }
  }

  // Drop zones: every table takes burgers and drinks that a customer there asked for; the bin takes trash.
  const dropZones = tables.map(table => ({
    id: `burger-serve-${table.id}`, sceneId, object: table.object,
    accepts: target => (target.kind === 'burger' || target.kind === 'drink') && table.available() && floor.canServe(table.id, target.kind),
    onDrop(target) {
      const customer = floor.serve(table.id, target.kind);
      if (!customer) return false;
      target.consume?.();
      return true;
    },
  }));
  if (bin) dropZones.push({
    id: 'burger-trash-bin-zone', sceneId, object: bin.object,
    accepts: target => target.kind === 'trash' && target.object.visible,
    onDrop(target) {
      if (!floor.clearTrash(target.trashId)) return false;
      lidHold = .5;
      return true;
    },
  });

  // Visitors -------------------------------------------------------------------------------------
  const visitors = actors.map((actor, index) => {
    const bubble = props.bubble(`${name} bubble ${index + 1}`);
    scene.add(bubble);
    const exit = new THREE.Group();
    exit.name = `${name} door mark ${index + 1}`;
    exit.position.copy(doorPoint);
    exit.updateMatrixWorld(true);
    return {
      actor, bubble, status: 'away', cooldown: 0, startIn: 0, customer: null, seat: null, tries: 0, walk: null, shown: 0,
      exit: { id: `burger-door-${index}`, object: exit, footprint: { halfX: .1, halfZ: .1 }, available: () => true },
    };
  });
  const byCustomer = new Map();
  const solid = () => stations.filter(s => s.object.visible && !walkOver.has(s.id));
  function accessMap() {
    const { minZ, maxZ, maxHalfWidth } = template.arena;
    return createAccessMap({
      bounds: { minX: -maxHalfWidth, maxX: maxHalfWidth, minZ, maxZ }, cell: .1, actorRadius: .26,
      doors: [{ x: doorPoint.x, z: doorPoint.z }],
      obstacles: () => solid().map(({ id, object, footprint }) =>
        ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y })),
    }).analyze();
  }
  function seatPoint(seat) {
    return new THREE.Vector3(seat.local, 0, 0).applyQuaternion(seat.table.object.quaternion).add(seat.table.object.position);
  }

  // Scripted walking for the stretch outside the room (the room navigator stays inside the walls).
  function walkTo(visitor, point, then) { visitor.walk = { point, then }; }
  function stepWalk(visitor, dt) {
    const { actor, walk } = visitor;
    const p = actor.root.position;
    const dx = walk.point.x - p.x, dz = walk.point.z - p.z, distance = Math.hypot(dx, dz);
    const step = Math.min(distance, actor.speed * 1.15 * dt);
    if (distance > 1e-6) {
      p.x += dx / distance * step;
      p.z += dz / distance * step;
      actor.root.rotation.y = Math.atan2(dx, dz);
      actor.extraTravel = (actor.extraTravel || 0) + step;
    }
    if (step >= distance - 1e-6) { visitor.walk = null; walk.then(); }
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
  function takeSeat(visitor) {
    const { actor, seat, customer } = visitor;
    const started = seat.available() && engine.requestAction(seat, {
      kind: 'sit', names: [actor.name], approaches: [[seat.local, 0]], ...sit, faceStation: true,
      seconds: Infinity, manual: true,
      onUpdate: activity => { activity.eating = customer.state === 'eating'; },
    }, actor.name);
    if (started) { visitor.status = 'to-seat'; return; }
    if (++visitor.tries > 6) { depart(visitor); return; }
    visitor.status = 'door-wait';
    visitor.retry = .6;
  }
  // The visitor stops needing the seat: bubble off, leave through the door, vanish outside.
  function depart(visitor) {
    if (!visitor.customer || visitor.status === 'leaving' || visitor.status === 'walking-out') return;
    const { actor, customer } = visitor;
    floor.leave(customer.id);
    visitor.status = 'leaving';
    visitor.tries = 0;
    visitor.retry = 0;
    const pair = served.get(visitor.seat.id);
    pair.burger.visible = false;
    pair.drink.visible = false;
    engine.cancelActor(actor.name);
    leaveRoom(visitor);
  }
  function leaveRoom(visitor) {
    const { actor } = visitor;
    const near = Math.hypot(actor.root.position.x - doorPoint.x, actor.root.position.z - doorPoint.z) < .35;
    if (near) return walkOut(visitor);
    const started = engine.requestAction(visitor.exit, {
      kind: 'leave', names: [actor.name], approaches: [[0, 0]], seconds: .05, manual: true,
      onFinish: () => walkOut(visitor),
    }, actor.name);
    visitor.tries++;
    if (!started) visitor.retry = .5;
    if (!started && visitor.tries > 5) {
      // Stuck: go straight to the door.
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
      depart(visitor);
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
    const free = seats.flatMap(seat => seat.available() && !floor.dirty(seat.table.id) && !floor.occupied(seat.table.id, seat.side)
      ? [{ ...seatPoint(seat), id: seat.id, seat, priority: Math.floor(random() * 3) }] : [])
      .filter(s => map.reached(s.x, s.z));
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

  const bubbleHeight = actor => .43 + (actor.bodyHeight ?? 1.6) * .6 + .45;
  const world = new THREE.Vector3();
  function updateBubble(visitor, dt) {
    const { bubble, customer, actor } = visitor;
    const want = customer?.state === 'waiting' && visitor.status === 'to-seat' ? customer.want : null;
    if (want) bubble.userData.setKind(want);
    const target = want ? 1 : 0;
    visitor.shown += Math.max(-dt * 6, Math.min(dt * 6, target - visitor.shown));
    if (reducedMotion()) visitor.shown = target;
    bubble.visible = visitor.shown > .01;
    if (!bubble.visible) return;
    actor.visual.getWorldPosition(world);
    const bob = reducedMotion() ? 0 : Math.sin(performance.now() / 400 + visitor.cooldown) * .03;
    bubble.position.set(world.x, bubbleHeight(actor) + bob, world.z);
    bubble.rotation.x = -.5;
    bubble.scale.setScalar(.001 + visitor.shown);
  }

  function update(dt) {
    syncSeats();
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
      else if (visitor.status === 'leaving' && !actor.root.userData.activity && (visitor.retry -= dt) <= 0) leaveRoom(visitor);
      else if (visitor.status === 'to-seat') {
        const activity = actor.root.userData.activity;
        if (activity === 'sit' && visitor.customer.state === 'entering') floor.seated(visitor.customer.id);
        // The chair was moved or turned away: the visitor gives up the seat and leaves.
        else if (!activity) depart(visitor);
      }
      updateBubble(visitor, dt);
    }
    updateLid(dt);
  }

  function updateLid(dt) {
    if (!lid) return;
    let near = false;
    if (dragged && bin.object.visible) {
      dragged.object.getWorldPosition(world);
      near = Math.hypot(world.x - bin.object.position.x, world.z - bin.object.position.z) < 1.35;
    }
    lidHold = Math.max(0, lidHold - dt);
    const target = near || lidHold > 0 ? 1 : 0;
    lidOpen = reducedMotion() ? target : lidOpen + Math.max(-dt * 6, Math.min(dt * 6, target - lidOpen));
    lid.rotation.x = -lidOpenAngle * lidOpen;
  }

  // A table that is moved or turned gives up its seats.
  function cancel(station) {
    for (const seat of seats) if (seat.table === station) engine.cancel(seat);
  }
  function reset() {
    floor.reset();
    byCustomer.clear();
    for (const visitor of visitors) {
      visitor.walk = null; visitor.startIn = 0; visitor.customer = visitor.seat = null; visitor.status = 'away'; visitor.shown = 0;
      visitor.bubble.visible = false;
      visitor.actor.root.visible = false;
      visitor.actor.root.position.copy(doorPoint);
      visitor.cooldown = 0;
    }
    for (const pair of served.values()) { pair.burger.visible = false; pair.drink.visible = false; }
    for (const target of trashTargets.values()) target.object.visible = false;
    lidOpen = lidHold = 0;
    dragged = null;
    if (lid) lid.rotation.x = 0;
  }

  return { update, cancel, reset, floor, dragTargets, dropZones, seats };
}
