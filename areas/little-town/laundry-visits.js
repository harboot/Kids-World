import { createShopWalker } from '../../core/shop/walker.js';
import { createCarry } from '../../core/shop/carry.js';
import { createPictureBubbles, createBubblePool, chooseWishes } from '../../core/shop/speech-bubbles.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { createLaundryFlow, ironTableId } from './laundry-flow.js';
import { createLaundryProps } from './laundry-props.js';
import { createFloaters } from './family-massage-props.js';
import { laundryBubblePictures } from './laundry-bubbles.js';
import { laundryLayout } from './laundry-layout.js';

// The customer half of the Laundry. Eight customers (the people of laundry-people.js) come ONE BY ONE through the glass
// door, at most four inside, each with one basket of dirty clothes. Customers stand by their machine.
// Normal play automatically advances each step; the optional arrange mode retains picture requests. Neither mode
// times or scores the child:
//   the seated customer (tap, a washer must be free) walks to it and the clothes fly into the washer -> the washer (tap) starts, foam
//   -> the clothes fly to a free dryer and the customer follows -> the dryer (tap) starts, warm tumble
//   -> the clothes fly to the iron table and the customer follows -> the iron table (tap) -> the customer irons, then holds
//   the clean clothes up with hearts and leaves. Everybody first waits on a bench (four seats).
const bench = { xs: [-.35, .35], top: .55, ids: ['waiting-bench-a', 'waiting-bench-b'] };
const washers = ['washer-a', 'washer-b'], dryers = ['dryer-a', 'dryer-b'];
const exitDistance = 1.6;
const machineApproach = [[0, .95], [-.55, .95], [.55, .95]];
const ironApproach = [[0, .95], [-.55, .95], [.55, .95]];

export function createLaundryVisits(THREE, { scene, sceneId, engine, template, placement, stations, furniture, actors, staff, staffActors, doorPoint, random, reducedMotion = () => false, audio = null, config, automatic = false, name = 'Laundry' }) {
  const kit = createSceneKit(THREE, scene, { flatShading: true });
  const props = createLaundryProps(THREE, kit);
  const byId = new Map(stations.map(station => [station.id, station]));
  const shown = id => !!byId.get(id)?.object.visible;
  const usable = id => shown(id) && byId.get(id).available();
  const outside = new THREE.Vector3(-laundryLayout.width / 2 - exitDistance, 0, doorPoint.z);
  const flow = createLaundryFlow({
    maxInside: config.maxInside, gap: config.arrivalGap, firstGap: [config.firstArrival, config.firstArrival], random,
    seconds: { load: config.loadSeconds, washing: config.washSeconds, drying: config.drySeconds, ironing: config.ironSeconds, show: config.showSeconds },
  });
  const carry = createCarry(THREE, scene, { reducedMotion, seconds: config.carrySeconds, audio });
  const floaters = createFloaters(THREE, scene, props, { reducedMotion });
  const toWorld = (object, x, y, z, out = new THREE.Vector3()) => out.set(x, y, z).applyQuaternion(object.quaternion).add(object.position);
  const point = new THREE.Vector3();
  const factor = g => (g.actor.bodyHeight ?? 1.6) / 1.68;

  // Timers (`later`) and virtual stations ---------------------------------------------------------------------
  let timers = [];
  const later = (seconds, fn) => timers.push({ seconds, fn });
  const virtuals = [];
  // A virtual station follows a piece of furniture (offset in its frame), so a seat keeps working when the piece is moved.
  function virtual(label, source, offset, extra = {}) {
    const object = new THREE.Group();
    object.name = `${name} ${label}`;
    scene.add(object);
    const station = { object, source, offset, footprint: { halfX: .2, halfZ: .3 }, occupant: null,
      available: () => source.object.visible && source.available(), ...extra };
    virtuals.push(station);
    return station;
  }
  function syncVirtuals() {
    for (const station of virtuals) {
      const { object, source, offset } = station;
      object.position.set(offset[0], 0, offset[1]).applyQuaternion(source.object.quaternion).add(source.object.position);
      object.rotation.set(0, source.object.rotation.y, 0);   // the activity engine reads rotation.y
      object.updateMatrixWorld(true);
    }
  }
  const benchSeats = bench.ids.flatMap(id => bench.xs.map((x, i) => virtual(`${id} seat ${i + 1}`, byId.get(id), [x, 0], {
    approaches: [[0, -.85], [-.4, -.9], [.4, -.9], [0, .85], [-.4, .9], [.4, .9], [-1.2, 0], [1.2, 0]] })));
  // A customer stands in front of a machine (or the iron table) at a station in its middle.
  const placeAt = new Map([...washers, ...dryers].map(id => [id, virtual(`${id} front`, byId.get(id), [0, 0], { approaches: machineApproach })]));
  placeAt.set(ironTableId, virtual('iron table front', byId.get(ironTableId), [.5, 0], { approaches: ironApproach }));
  syncVirtuals();

  // Customers ------------------------------------------------------------------------------------------------
  const guests = actors.map((actor, i) => ({
    actor, index: i, status: 'away', cooldown: 0, visit: null, walk: null, seat: null, place: null, expect: null, holding: false,
    action: null, tries: 0, retry: 0, leaving: false, basket: null, flying: 0, stack: null,
  }));
  const allPeople = [...staffActors, ...actors];
  const solid = () => stations.filter(station => station.object.visible && station.id !== 'floor-mat');   // the mat is flat: people walk over it
  const walker = createShopWalker(THREE, { template, placement, solid, doorPoint, people: () => allPeople });
  const { accessMap, reached, routeTo, walkPath, walkTo, stepWalk } = walker;
  const activityOf = guest => guest.actor.root.userData.activity;
  const spotsOf = (station, list) => list.map(([x, z]) => toWorld(station.object, x, 0, z));
  function goTo(guest, spots, then) {
    const route = routeTo(guest, spots);
    guest.status = 'walking';
    walkPath(guest, route.points, () => { guest.status = 'standing'; then(route.index); });
  }
  // An action that needs the engine is tried again a few times; a visit whose place cannot be used is given up.
  function act(guest, run) { guest.action = run; guest.tries = 0; guest.retry = 0; }
  function release(guest) {
    if (guest.seat && guest.seat.occupant === guest) guest.seat.occupant = null;
    if (guest.place && guest.place.occupant === guest) guest.place.occupant = null;
    guest.seat = null; guest.place = null; guest.expect = null; guest.holding = false; guest.action = null;
    if (guest.walk) { guest.walk = null; placement.register(guest.actor.root, guest.actor.radius); }
    engine.cancelActor(guest.actor.name);
  }

  // The basket: carried in front of the body, dirty clothes inside until they go into the washer.
  const basketColors = [0xe36a56, 0xf08aa3, 0x4b6fa5, 0xe8b84a, 0x7c5ba6, 0xf08a3c, 0x597d89, 0x76a85a];
  function takeBasket(guest) {
    if (guest.basket) guest.basket.removeFromParent();
    const basket = props.basket(basketColors[guest.index % basketColors.length]);
    const f = factor(guest);
    basket.scale.setScalar(f);
    basket.position.set(0, .62 * f, .34 * f);
    guest.actor.root.add(basket);
    guest.basket = basket;
  }
  function dropBasket(guest) { guest.basket?.removeFromParent(); guest.basket = null; }
  const basketPoint = (guest, out) => guest.basket ? guest.basket.getWorldPosition(out) : out.copy(guest.actor.root.position).setY(.8);

  // Standing at a place: the engine keeps them there (kind 'carry' with the basket, later mutated to 'stand', 'iron', 'show').
  function standAt(guest, station, kind, then = () => {}) {
    const { actor } = guest;
    guest.place = station;
    station.occupant = guest;
    goTo(guest, spotsOf(station, station.approaches), index => act(guest, () => {
      const started = station.available() && engine.requestAction(station, {
        kind, approaches: [station.approaches[index]], names: [actor.name], faceStation: true, seconds: Infinity, manual: true,
      }, actor.name);
      if (started) { guest.expect = kind; guest.holding = false; then(); }
      return started;
    }));
  }
  const setKind = (guest, kind) => { const activity = guest.actor.activity; if (activity && !guest.leaving) activity.kind = kind; };

  // Entering ---------------------------------------------------------------------------------------------------
  function startWalking(guest) {
    const { actor } = guest;
    actor.root.position.copy(outside);
    actor.root.rotation.y = Math.PI / 2;
    actor.root.visible = true;
    takeBasket(guest);
    guest.status = 'walking';
    audio?.play('door', doorPoint);
    walkTo(guest, doorPoint, () => {
      if (guest.visit) toBench(guest);
    });
  }
  function toBench(guest) {
    const seat = guest.seat;
    if (!seat) { guest.status = 'stay'; return; }
    goTo(guest, spotsOf(seat, seat.approaches), index => act(guest, () => {
      const started = seat.available() && engine.requestAction(seat, {
        kind: 'sit', seat: bench.top, seatSide: 0, seatZ: .03, approaches: [seat.approaches[index]], names: [guest.actor.name], faceStation: false, seconds: Infinity, manual: true,
      }, guest.actor.name);
      if (started) { guest.expect = 'sit'; guest.holding = false; }
      return started;
    }));
  }
  // A tapped customer stands up from the bench and walks to the washer given to them.
  function callFromBench(visit) {
    const guest = visit.guest;
    release(guest);
    standAt(guest, placeAt.get(visit.washer), 'carry');
  }

  // The steps --------------------------------------------------------------------------------------------------
  const door = (id, out = new THREE.Vector3()) => toWorld(byId.get(id).object, 0, .6, .55, out);
  const running = new Map();   // machine id -> {kind: 'wash' | 'dry' | 'iron'}
  // The dirty clothes fly from the basket into the washer.
  function load(visit) {
    const guest = visit.guest, washer = visit.washer;
    guest.flying++;
    basketPoint(guest, point);
    const model = props.bundle(basketColors[guest.index % basketColors.length]);
    carry.fly(model, point.clone(), out => door(washer, out), () => { guest.flying--; audio?.play('load', byId.get(washer).object); guest.basket?.userData.dirty && (guest.basket.userData.dirty.visible = false); },
      { arc: .6, seconds: config.flySeconds, scale: () => 1 });
    setKind(guest, 'stand');
  }
  // After the wash or the dry the clothes fly on and the customer walks after them.
  function move(visit, kind) {
    const guest = visit.guest;
    const from = visit.from;
    const target = kind === 'dryer' ? visit.dryer : ironTableId;
    const station = placeAt.get(target);
    guest.flying++;
    const model = props.bundle(kind === 'dryer' ? 0x8fd0f0 : 0xffd9a0);
    const end = out => kind === 'dryer' ? door(target, out) : toWorld(byId.get(ironTableId).object, .55, 1.0, 0, out);
    carry.fly(model, door(from, new THREE.Vector3()), end, () => { guest.flying--; audio?.play('load', station.source.object); },
      { arc: .6, seconds: config.flySeconds, scale: () => 1, keep: kind === 'iron' });
    if (kind === 'iron') guest.ironBundle = model;
    release(guest);
    standAt(guest, station, 'stand');
  }

  function startMachine(visit, step) {
    const id = step === 'washing' ? visit.washer : step === 'drying' ? visit.dryer : ironTableId;
    running.set(id, { kind: step, elapsed: 0 });
    audio?.play(step === 'washing' ? 'wash' : step === 'drying' ? 'dry' : 'iron', byId.get(id).object);
    if (step === 'ironing') setKind(visit.guest, 'iron');
  }
  function endMachine(visit, step) {
    const id = step === 'washing' ? visit.washer : step === 'drying' ? visit.dryer : ironTableId;
    stopMachine(id);
    const station = byId.get(id);
    audio?.play('ding', station.object);
  }
  function stopMachine(id) {
    if (!id) return;
    running.delete(id);
    const { glass, drum, iron } = byId.get(id).model.userData;
    if (glass) glass.material.color.setHex(0xcfeaf5);
    if (drum) drum.rotation.z = 0;
    if (iron) iron.position.z = .05;
  }
  function clearBundle(guest) {
    const model = guest.ironBundle;
    if (model) { carry.cancel(model); model.removeFromParent(); }
    guest.ironBundle = null;
  }
  function show(visit) {
    const guest = visit.guest;
    setKind(guest, 'show');
    audio?.play('cheer', guest.actor.root);
    clearBundle(guest);
    const stack = props.stack();
    stack.scale.setScalar(.9 * factor(guest));
    stack.position.set(0, .08, .06);
    guest.actor.rig.sockets.get('rightHand')?.add(stack);
    guest.stack = stack;
    guest.heartClock = 0;
  }

  // Leaving ------------------------------------------------------------------------------------------------------
  function depart(guest) {
    if (guest.leaving) return;
    guest.leaving = true;
    clearBundle(guest);
    guest.stack?.removeFromParent();
    guest.stack = null;
    if (guest.basket) { guest.basket.userData.dirty.visible = false; guest.basket.userData.clean.visible = !guest.visit?.aborted; }
    release(guest);
    leaveRoom(guest);
  }
  function leaveRoom(guest) {
    const { actor } = guest;
    if (Math.hypot(actor.root.position.x - doorPoint.x, actor.root.position.z - doorPoint.z) < .35) return walkOut(guest);
    goTo(guest, [doorPoint], () => walkOut(guest));
  }
  function walkOut(guest) {
    guest.status = 'walking';
    walkTo(guest, outside, () => vanish(guest));
  }
  function vanish(guest) {
    const { actor, visit } = guest;
    actor.root.visible = false;
    actor.root.position.copy(doorPoint);
    dropBasket(guest);
    guest.stack?.removeFromParent();
    Object.assign(guest, { visit: null, status: 'away', place: null, seat: null, expect: null, holding: false, action: null, walk: null, leaving: false, stack: null, flying: 0,
      cooldown: config.leaveCooldown[0] + random() * (config.leaveCooldown[1] - config.leaveCooldown[0]) });
    if (visit) flow.gone(visit.id);
  }
  // A machine, seat or table that was moved away ends that visit politely: the customer walks out.
  function abort(visit) {
    if (!visit || visit.aborted) return;
    visit.aborted = true;
    for (const id of [visit.washer, visit.dryer, visit.iron ? ironTableId : null]) stopMachine(id);
    flow.leave(visit.id);
  }

  flow.subscribe(event => {
    const { visit, type, step, kind } = event;
    if (type === 'call') callFromBench(visit);
    else if (type === 'load') load(visit);
    else if (type === 'move') {
      // Remember which machine the clothes come from (the flow has already handed it on).
      move(visit, kind);
    } else if (type === 'start') startMachine(visit, step);
    else if (type === 'end') endMachine(visit, step);
    else if (type === 'show') show(visit);
    else if (type === 'leave') depart(visit.guest);
  });
  // Taps on machines and on the iron table.
  furniture.setUseHandler?.(station => {
    if (automatic) return false;
    if ([...washers, ...dryers, ironTableId].includes(station.id)) { flow.tapMachine(station.id); return true; }
    return false;
  });

  // Taps on people ---------------------------------------------------------------------------------------------
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const hitBox = new THREE.BoxGeometry(1, 1, 1);
  const hit = (root, label, size, y) => {
    const proxy = new THREE.Mesh(hitBox, hitMaterial);
    proxy.name = label;
    proxy.scale.set(...size);
    proxy.position.y = y;
    root.add(proxy);
  };
  const react = (person, kind = 'no') => person.root.userData.react?.(kind);
  // A seated customer can be sent to a washer once one is free.
  const dirtyOn = guest => guest.visit?.state === 'queue' && !guest.leaving && guest.holding && guest.visit.busy === 0 && flow.hasFreeWasher;
  function happy(person, wave = true) {
    if (!person.root.visible) return;
    if (wave) react(person, 'wave');
    person.rig.joints.get('head').getWorldPosition(point);
    point.y += .32;
    floaters.emit('heart', point, { scale: .9, span: 1.5, speed: .4 });
    audio?.play('ding', person.root);
  }
  const guestTargets = guests.map((guest, i) => {
    const height = guest.actor.bodyHeight ?? 1.6;
    hit(guest.actor.root, 'Customer hit area', [.8, height * .95, .8], height * .5);
    return { id: `laundry-customer-${i + 1}`, sceneId, object: guest.actor.root, enabled: () => true,
      onTap() {
        if (automatic) {
          happy(guest.actor, !guest.walk && !['carry', 'iron', 'show'].includes(guest.actor.activity?.kind) && !guest.basket?.userData.dirty.visible);
          return;
        }
        if (dirtyOn(guest) && flow.tapCustomer(guest.visit.id)) return;
        // Standing in front of the machine they wait for: a tap on them counts as a tap on that machine.
        const visit = guest.visit, machine = visit?.state === 'wash-ready' ? visit.washer : visit?.state === 'dry-ready' ? visit.dryer : visit?.state === 'iron-ready' ? ironTableId : null;
        if (machine && flow.tapMachine(machine)) return;
        react(guest.actor);
      } };
  });
  const staffTargets = staff.map((entry, i) => {
    hit(entry.person.root, 'Staff hit area', [.8, 1.7, .8], .85);
    return { id: `laundry-staff-${i + 1}`, sceneId, object: entry.person.root, enabled: () => true,
      onTap() { if (automatic) happy(entry.person); else react(entry.person, 'serve'); } };
  });

  // Arrivals -----------------------------------------------------------------------------------------------------
  let retry = 0;
  const placesReady = () => washers.some(usable) && dryers.some(usable) && usable(ironTableId);
  function tryArrival() {
    if (!placesReady()) return;
    const map = accessMap();
    if (!map.doorOpen) return;
    const idle = guests.filter(guest => guest.status === 'away' && guest.cooldown <= 0);
    if (!idle.length) return;
    const guest = idle[Math.floor(random() * idle.length)];
    // Everybody sits on a bench first: a reachable seat is needed before they come in.
    const seat = benchSeats.find(item => item.available() && !item.occupant && spotsOf(item, item.approaches).some(spot => reached(map, spot.x, spot.z)));
    if (!seat) return;
    const visit = flow.arrive({ guest });
    if (!visit) return;
    seat.occupant = guest;
    Object.assign(visit, { aborted: false });
    Object.assign(guest, { visit, status: 'entering', place: null, seat, expect: null, holding: false, action: null, leaving: false, flying: 0, stack: null });
    startWalking(guest);
  }

  // Bubbles --------------------------------------------------------------------------------------------------------
  const bubbles = createPictureBubbles(THREE, kit, { pictures: laundryBubblePictures });
  const bubblePool = createBubblePool(THREE, scene, { bubbles, size: config.maxBubbles + 1, name, only: Object.keys(laundryBubblePictures), reducedMotion, audio });
  const headTop = (guest, out, extra = .32) => { guest.actor.rig.joints.get('head').getWorldPosition(out); out.y += extra * Math.max(.8, factor(guest)); return out; };
  const above = (id, y) => out => toWorld(byId.get(id).object, 0, y, 0, out);
  const ready = guest => guest.holding && !guest.flying && !guest.leaving;
  function wishes() {
    const customers = [], machines = [];
    for (const visit of flow.visits) {
      if (visit.aborted || visit.busy > 0) continue;
      const { state, guest } = visit;
      if (state === 'queue' && ready(guest) && flow.hasFreeWasher) customers.push({ key: `visit:${visit.id}`, kind: 'dirty', top: out => headTop(guest, out) });
      else if (state === 'wash-ready' && ready(guest)) machines.push({ key: `wash:${visit.washer}`, kind: 'wash', top: above(visit.washer, 1.55) });
      else if (state === 'dry-ready' && ready(guest)) machines.push({ key: `dry:${visit.dryer}`, kind: 'dry', top: above(visit.dryer, 1.55) });
      else if (state === 'iron-ready' && ready(guest)) machines.push({ key: 'iron', kind: 'iron', top: above(ironTableId, 1.3) });
    }
    return [{ wishes: machines }, { wishes: customers }];
  }

  // Frame update ----------------------------------------------------------------------------------------------------
  const free = list => list.filter(usable);
  let effectClock = 0, autoClock = 0;
  function animateMachines(dt) {
    effectClock -= dt;
    const puff = effectClock <= 0;
    if (puff) effectClock = .4;
    for (const [id, run] of running) {
      const { kind } = run;
      run.elapsed += dt;
      const station = byId.get(id);
      if (!station?.object.visible) continue;
      const drum = station.model.userData?.drum, glass = station.model.userData?.glass;
      if (kind === 'ironing') {
        const iron = station.model.userData.iron;
        if (iron && !reducedMotion()) iron.position.z = .05 + .13 * Math.sin(run.elapsed * 5);
        if (puff) floaters.emit('steam', toWorld(station.object, .45 + (random() - .5) * .3, 1.15, 0, new THREE.Vector3()), { scale: .5, span: 1.4, speed: .4 });
        continue;
      }
      if (drum && !reducedMotion()) drum.rotation.z += dt * (kind === 'washing' ? 6 : 4);
      if (glass) glass.material.color.setHex(kind === 'washing' ? 0x8fd0f0 : 0xffc58a);
      if (puff) floaters.emit('steam', toWorld(station.object, (random() - .5) * .5, 1.3, .1, new THREE.Vector3()), { scale: kind === 'drying' ? .35 : .5, span: 1.5, speed: .35 });
    }
  }
  function emitHearts(dt) {
    for (const guest of guests) {
      if (guest.visit?.state !== 'show') continue;
      guest.heartClock = (guest.heartClock ?? 0) - dt;
      if (guest.heartClock > 0) continue;
      guest.heartClock = .35;
      floaters.emit('heart', headTop(guest, new THREE.Vector3(), .2).add({ x: (random() - .5) * .4, y: 0, z: (random() - .5) * .4 }), { scale: .9, span: 1.5, speed: .4 });
    }
  }
  function update(dt) {
    syncVirtuals();
    flow.setMachines({ washers: free(washers), dryers: free(dryers), iron: usable(ironTableId), seats: benchSeats.filter(seat => seat.available() && !seat.occupant).length });
    if (!flow.inside && !flow.completedCount && !placesReady()) flow.restart();
    flow.update(dt);
    retry -= dt;
    if (flow.arrivalDue && retry <= 0) { retry = .8; tryArrival(); }
    timers = timers.filter(timer => { timer.seconds -= dt; if (timer.seconds > 0) return true; timer.fn(); return false; });
    for (const guest of guests) {
      const { visit } = guest;
      if (guest.cooldown > 0) guest.cooldown -= dt;
      if (guest.walk) stepWalk(guest, dt);
      if (guest.action && !guest.walk && (guest.retry -= dt) <= 0) {
        if (guest.action()) guest.action = null;
        else if (++guest.tries > 10) { guest.action = null; abort(visit); } else guest.retry = .3;
      }
      if (guest.expect) {
        if (activityOf(guest) === guest.expect) guest.holding = true;
        else if (guest.holding && !guest.action) { guest.holding = false; guest.expect = null; abort(visit); }
      }
    }
    for (const visit of flow.visits) {
      const guest = visit.guest;
      if ((visit.state === 'entering' || visit.state === 'to-washer' || visit.state === 'to-dryer' || visit.state === 'to-iron') && guest.holding && !guest.flying) flow.arrived(visit.id);
      else if (visit.state === 'entering' && guest.status === 'stay') flow.arrived(visit.id);
    }
    autoClock -= dt;
    if (automatic && autoClock <= 0) {
      autoClock = .4;
      for (const visit of flow.visits) {
        const { guest, state } = visit;
        if (visit.aborted || !ready(guest)) continue;
        if (dirtyOn(guest)) flow.tapCustomer(visit.id);
        else {
          const id = state === 'wash-ready' ? visit.washer : state === 'dry-ready' ? visit.dryer : state === 'iron-ready' ? ironTableId : null;
          if (id) flow.tapMachine(id);
        }
      }
    }
    animateMachines(dt);
    emitHearts(dt);
    carry.update(dt);
    floaters.update(dt);
    bubblePool.update(dt, automatic ? [] : chooseWishes(wishes(), config.maxBubbles));
  }

  // A machine, seat or table that is moved or turned gives up its customer.
  function cancel(station) {
    for (const virtualStation of virtuals) if (virtualStation.source === station) engine.cancel(virtualStation);
  }
  function reset() {
    flow.reset();
    timers = [];
    for (const id of [...washers, ...dryers, ironTableId]) stopMachine(id);
    autoClock = retry = effectClock = 0;
    for (const guest of guests) {
      if (guest.walk) placement.register(guest.actor.root, guest.actor.radius);
      dropBasket(guest);
      clearBundle(guest);
      guest.stack?.removeFromParent();
      Object.assign(guest, { walk: null, visit: null, seat: null, place: null, expect: null, holding: false, action: null, status: 'away', leaving: false, cooldown: 0, flying: 0, stack: null });
      guest.actor.root.visible = false;
      guest.actor.root.position.copy(doorPoint);
    }
    for (const station of virtuals) station.occupant = null;
    carry.clear();
    floaters.clear();
    bubblePool.reset();
  }

  return { update, cancel, reset, flow, tapTargets: [...guestTargets, ...staffTargets],
    guestTargets, staffTargets, guests, guestIndex: guest => guests.indexOf(guest), bubblePool, dirtyOn, ready };
}
