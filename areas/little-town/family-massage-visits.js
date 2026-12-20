import { createShopWalker } from '../../core/shop/walker.js';
import { createCarry } from '../../core/shop/carry.js';
import { createPictureBubbles, createBubblePool, chooseWishes } from '../../core/shop/speech-bubbles.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { createMassageFlow } from './family-massage-flow.js';
import { createMassageProps, createFloaters } from './family-massage-props.js';
import { massageBubblePictures } from './family-massage-bubbles.js';
import { massageLayout } from './family-massage-layout.js';

// Guests arrive individually, change shoes, wait, receive a massage or foot bath, drink tea,
// and depart. Normal play advances each visit automatically; the former tap sequence is
// retained only for authoring. Cosmetic taps never change a guest's treatment.
const bench = { xs: [-.35, .35], top: .55, ids: ['waiting-bench-a', 'waiting-bench-b'] };
const bathSeatTop = .39;
const regionZ = { shoulder: -.5, back: 0, feet: .6 };         // along the mat (head toward -z)
const regionMode = { shoulder: 'knead', back: 'press', feet: 'knead' };
const regionSteps = ['shoulder', 'back', 'feet'];
const standXs = [-.6, 0, .6];   // three places in front of the long tea table, each with its own cup (table frame)
const cupHeight = .83;
const exitDistance = 1.6;

export function createFamilyMassageVisits(THREE, { scene, sceneId, engine, template, placement, stations, furniture, actors, staff, staffActors, doorPoint, random, reducedMotion = () => false, audio = null, config, name = 'Family Massage', automatic = false }) {
  const kit = createSceneKit(THREE, scene, { flatShading: true });
  const props = createMassageProps(THREE, kit);
  const byId = new Map(stations.map(station => [station.id, station]));
  const shown = id => !!byId.get(id)?.object.visible;
  const outside = new THREE.Vector3(-massageLayout.width / 2 - exitDistance, 0, doorPoint.z);
  const flow = createMassageFlow({
    gap: config.arrivalGap, firstGap: [config.firstFamily, config.firstFamily], shoeSeconds: config.shoeSeconds, maxInside: config.maxInside, random,
    seconds: { towel: config.towelSeconds, shoulder: config.massageSeconds, back: config.massageSeconds, feet: config.massageSeconds,
      stones: config.stoneSeconds, steam: config.steamSeconds, tea: config.teaSeconds },
  });
  const carry = createCarry(THREE, scene, { reducedMotion, seconds: config.carrySeconds, audio });
  const floaters = createFloaters(THREE, scene, props, { reducedMotion });
  const up = THREE.Object3D.DEFAULT_UP;
  const rotY = angle => new THREE.Quaternion().setFromAxisAngle(up, angle);
  const toWorld = (object, x, y, z, out = new THREE.Vector3()) => out.set(x, y, z).applyQuaternion(object.quaternion).add(object.position);
  const point = new THREE.Vector3(), point2 = new THREE.Vector3(), quat = new THREE.Quaternion(), tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const factor = g => (g.actor.bodyHeight ?? 1.6) / 1.68;

  // Timers (`later`) and virtual stations ---------------------------------------------------------------------
  let timers = [];
  const later = (seconds, fn) => timers.push({ seconds, fn });
  const virtuals = [];
  // A virtual station follows a piece of furniture (offset in its frame, turned by `yaw`), so a seat keeps working when the piece is moved.
  function virtual(label, source, offset, yaw = 0, extra = {}) {
    const object = new THREE.Group();
    object.name = `${name} ${label}`;
    scene.add(object);
    const station = { object, source, offset, yaw, footprint: { halfX: .2, halfZ: .3 }, occupant: null,
      available: () => source.object.visible && source.available(), ...extra };
    virtuals.push(station);
    return station;
  }
  function syncVirtuals() {
    for (const station of virtuals) {
      const { object, source, offset } = station;
      object.position.set(offset[0], 0, offset[1]).applyQuaternion(source.object.quaternion).add(source.object.position);
      object.rotation.set(0, source.object.rotation.y + station.yaw, 0);   // the activity engine reads rotation.y
      object.updateMatrixWorld(true);
    }
  }
  const benchSeats = bench.ids.flatMap(id => bench.xs.map((x, i) => virtual(`${id} seat ${i + 1}`, byId.get(id), [x, 0], 0, {
    approaches: [[0, -.85], [-.4, -.9], [.4, -.9], [0, .85], [-.4, .9], [.4, .9], [-1.2, 0], [1.2, 0]] })));
  const mats = ['massage-mat-a', 'massage-mat-b'].map(id => virtual(id + ' lying', byId.get(id), [0, 0], Math.PI));
  const bath = virtual('foot bath seat', byId.get('foot-bath'), [0, .5], Math.PI, { approaches: [[0, -.75], [-.5, -.7], [.5, -.7]] });
  const teaTable = byId.get('tea-table');
  // A guest stands in front of the long tea table at one of three places (a station at its middle).
  const teaStands = standXs.map((x, i) => virtual(`tea stand ${i + 1}`, teaTable, [x, 0], 0, { approaches: [[0, 1.0]] }));
  const shelf = byId.get('shoe-shelf');
  const shelfLocal = [[-.5, .85], [0, .85], [.5, .85], [-.25, 1.4]];
  syncVirtuals();

  // Guests ----------------------------------------------------------------------------------------------------
  const guests = actors.map((actor, i) => ({
    actor, index: i, status: 'away', cooldown: 0, startIn: 0, visit: null, walk: null, seat: null, place: null, expect: null, holding: false,
    action: null, tries: 0, retry: 0, towel: null, slot: 0, stand: null, leaving: false,
  }));
  const allPeople = [...staffActors, ...actors];
  const solid = () => stations.filter(station => station.object.visible);
  const walker = createShopWalker(THREE, { template, placement, solid, doorPoint, people: () => allPeople });
  const { accessMap, reached, routeTo, walkPath, walkTo, stepWalk } = walker;
  const therapists = staff.filter(entry => entry.def.job === 'therapist');
  const server = staff.find(entry => entry.def.job === 'server');
  const therapistOf = matStation => therapists.find(entry => entry.def.furniture === matStation.source.id);
  const setMode = (entry, mode) => { if (entry) entry.state.mode = mode; };
  const activityOf = guest => guest.actor.root.userData.activity;

  const spotsOf = (station, list) => list.map(([x, z]) => toWorld(station.object, x, 0, z));
  // Walk by the shortest route to one of the spots, then call `then(index)`.
  function goTo(guest, spots, then) {
    const route = routeTo(guest, spots);
    guest.status = 'walking';
    walkPath(guest, route.points, () => { guest.status = 'standing'; then(route.index); });
  }
  // An action that needs the engine is tried again a few times; a visit whose place cannot be used is given up.
  function act(guest, run) { guest.action = run; guest.tries = 0; guest.retry = 0; }
  function release(guest) {
    if (guest.seat && guest.seat.occupant === guest) guest.seat.occupant = null;
    guest.seat = null; guest.expect = null; guest.holding = false; guest.action = null;
    if (guest.walk) { guest.walk = null; placement.register(guest.actor.root, guest.actor.radius); }
    engine.cancelActor(guest.actor.name);
  }

  // Entering and the genkan -------------------------------------------------------------------------------------
  function startWalking(guest) {
    const { actor } = guest;
    actor.root.position.copy(outside);
    actor.root.rotation.y = Math.PI / 2;
    actor.root.visible = true;
    actor.setFootwear('shoes');
    guest.status = 'walking';
    audio?.play('door', doorPoint);
    walkTo(guest, doorPoint, () => goTo(guest, spotsOf(shelf, [shelfLocal[guest.slot]]), () => atShelf(guest)));
  }
  function atShelf(guest) {
    guest.actor.root.rotation.y = shelf.object.rotation.y + Math.PI;
    guest.status = 'shelf';
    flow.atShelf(guest.visit.id);
  }
  // Street shoes fly between the feet and a slot of the shelf; the feet are bare while the shoes are away.
  function shoesToShelf(guest) {
    const { actor } = guest;
    actor.setFootwear('bare');
    const model = props.shoes(guest.slot % 2 ? 0xc2382d : 0x3a2d2f);
    point.copy(actor.root.position).setY(.06);
    const slot = toWorld(shelf.object, shelfLocal[guest.slot][0] * .8, .5 + (guest.slot % 2) * .4, 0, new THREE.Vector3());
    carry.fly(model, point, out => out.copy(slot), () => audio?.play('shoes', shelf.object), { arc: .5, seconds: config.shoeSeconds * .8, quaternion: out => out.copy(shelf.object.quaternion) });
  }
  function shoesToFeet(guest, then) {
    const { actor } = guest;
    const model = props.shoes(guest.slot % 2 ? 0xc2382d : 0x3a2d2f);
    toWorld(shelf.object, shelfLocal[guest.slot][0] * .8, .5 + (guest.slot % 2) * .4, 0, point);
    actor.setFootwear('bare');
    carry.fly(model, point, out => out.copy(actor.root.position).setY(.06), () => { actor.setFootwear('shoes'); audio?.play('shoes', actor.root); then(); }, { arc: .5, seconds: config.shoeSeconds * .8 });
  }

  // Sitting (waiting benches) -------------------------------------------------------------------------------------
  function sitDown(guest, seat, top, spot) {
    const { actor } = guest;
    const started = seat.available() && engine.requestAction(seat, {
      kind: 'sit', seat: top, seatSide: 0, seatZ: .03, approaches: [seat.approaches[spot]], names: [actor.name], faceStation: false, seconds: Infinity, manual: true,
    }, actor.name);
    if (started) { guest.expect = 'sit'; guest.holding = false; }
    return started;
  }
  // The bench seat was reserved when the customer arrived.
  function toBench(visit) {
    const guest = visit.guest, seat = guest.seat;
    if (!seat) { guest.status = 'stay'; return; }
    goTo(guest, spotsOf(seat, seat.approaches), index => act(guest, () => sitDown(guest, seat, bench.top, index)));
  }

  // Places: a mat (prone) for an adult, the foot bath for a child -------------------------------------------------
  const freeMat = () => mats.find(mat => mat.available() && !mat.occupant);
  const bathFree = () => shown('foot-bath') && bath.available() && !bath.occupant;
  // Where this customer goes, or null when no place is free.
  function placeFor(guest) {
    const mat = freeMat();
    if (guest.actor.child) return bathFree() ? { kind: 'bath' } : !automatic && mat ? { kind: 'mat', mat } : null;
    return mat ? { kind: 'mat', mat } : null;
  }
  const relaxed = visit => regionSteps.includes(visit?.state) && visit.busy > 0;
  function lie(guest, mat) {
    const { actor } = guest, f = factor(guest);
    const height = actor.bodyHeight ?? 1.6;
    const seatZ = .72 - .92 * height;
    guest.place = { kind: 'mat', station: mat };
    mat.occupant = guest;
    guest.seat = mat;
    goTo(guest, spotsOf(mat, [[.9, seatZ], [-.9, seatZ]]), index => act(guest, () => {
      const started = mat.available() && engine.requestAction(mat, {
        kind: 'prone', seat: .27 + .11 * f, seatZ, approaches: [[index ? -.9 : .9, seatZ]], names: [actor.name], faceStation: false, seconds: Infinity, manual: true, blendSeconds: config.lieSeconds,
        onUpdate: activity => { activity.mode = relaxed(guest.visit) ? 'relax' : ''; },
      }, actor.name);
      if (started) { guest.expect = 'prone'; guest.holding = false; }
      return started;
    }));
  }
  function soak(guest) {
    const { actor } = guest;
    guest.place = { kind: 'bath', station: bath };
    guest.seat = bath;
    bath.occupant = guest;
    goTo(guest, spotsOf(bath, bath.approaches), index => act(guest, () => {
      const started = bath.available() && engine.requestAction(bath, {
        kind: 'sit', seat: bathSeatTop, seatSide: 0, seatZ: .03, approaches: [bath.approaches[index]], names: [actor.name], faceStation: false, seconds: Infinity, manual: true,
      }, actor.name);
      if (started) { guest.expect = 'sit'; guest.holding = false; }
      return started;
    }));
  }
  // The tapped customer gets up from the bench (which is free again) and goes to the place.
  function settle(visit) {
    const guest = visit.guest, item = visit.plan;
    release(guest);
    if (item.kind === 'mat') lie(guest, item.mat);
    else soak(guest);
  }
  const therapistFor = guest => guest.place?.kind === 'mat' ? therapistOf(guest.place.station) : null;

  // The steps ----------------------------------------------------------------------------------------------------
  const chestOf = guest => guest.actor.rig.joints.get('chest');
  const headTop = (guest, out, extra = .32) => { guest.actor.rig.joints.get('head').getWorldPosition(out); out.y += extra * Math.max(.8, factor(guest)); return out; };
  // Where a towel sits on a back: just behind the chest joint (the body is tipped face down on the mat).
  function backPoint(guest, out, lift = .13) {
    const chest = chestOf(guest);
    chest.getWorldPosition(out);
    chest.getWorldQuaternion(quat);
    return out.add(point2.set(0, 0, -lift * factor(guest)).applyQuaternion(quat));
  }
  function backPose(guest, out) { return chestOf(guest).getWorldQuaternion(out).multiply(tilt); }
  const towelHome = out => toWorld(byId.get('towel-shelf').object, 0, 1.0, 0, out);
  function sendTowel(visit) {
    const guest = visit.guest;
    const towel = props.towel();
    carry.fly(towel, towelHome(new THREE.Vector3()), out => backPoint(guest, out, .15), () => { audio?.play('towel', towel); guest.towel = towel; },
      { arc: .6, keep: true, seconds: 1.4, quaternion: out => backPose(guest, out), scale: () => factor(guest) });
  }
  function takeTowel(guest) {
    const towel = guest.towel;
    guest.towel = null;
    if (!towel) return;
    carry.cancel(towel);
    carry.fly(towel, towel.position.clone(), towelHome, () => {}, { arc: .5, seconds: 1, scale: () => 1 });
  }
  // The therapist of this customer's mat walks to the body part that is massaged now.
  function aim(visit, step) {
    const entry = therapistFor(visit.guest);
    if (!entry || entry.region === step) return;
    entry.region = step;
    const sx = entry.def.sides[0] === 'x-' ? -1 : 1, z = regionZ[step] ?? 0;
    entry.job.approaches = [[sx, z], [-sx, z]].map(([s, zz]) => [s * 1.0, zz]);
    engine.cancelActor(entry.def.name);
  }
  const heal = entry => { if (!entry) return; if (entry.region) { entry.region = null; entry.job.approaches = entry.home; engine.cancelActor(entry.def.name); } setMode(entry, ''); };
  let emitClock = 0;
  function emitEffects(dt) {
    emitClock -= dt;
    if (emitClock > 0) return;
    emitClock = .45;
    for (const visit of flow.visits) {
      const guest = visit.guest;
      if (visit.state === 'steam' && visit.busy > 0) floaters.emit('steam', toWorld(byId.get('foot-bath').object, (random() - .5) * .5, .5, -.05 + (random() - .5) * .4), { scale: .5, span: 1.6, speed: .35 });
      if (relaxed(visit) && guest.place?.kind === 'mat') floaters.emit('heart', headTop(guest, new THREE.Vector3(), .15).add({ x: (random() - .5) * .3, y: 0, z: (random() - .5) * .3 }), { scale: .8, span: 1.5, speed: .35 });
    }
  }
  const tray = byId.get('hot-stone-tray');
  const setOn = (station, on) => { if (station && station.on !== undefined && station.on !== on) station.toggle(); };
  // Two hot stones fly from the tray into the foot bath and stay in the water.
  let bathStones = [];
  const trayPoint = out => toWorld(tray.object, -.12, .85, 0, out);
  function sendStones() {
    audio?.play('steam', tray.object);
    [-1, 1].forEach((side, k) => {
      const stone = props.stone();
      bathStones.push(stone);
      carry.fly(stone, trayPoint(new THREE.Vector3()), out => toWorld(byId.get('foot-bath').object, side * .15, .4, -.05, out), () => audio?.play('stone', stone),
        { arc: .6, keep: true, seconds: 1.3 + k * .2, scale: () => 1 });
    });
  }
  function returnStones() {
    for (const stone of bathStones.splice(0)) {
      carry.cancel(stone);
      carry.fly(stone, stone.position.clone(), trayPoint, () => {}, { arc: .6, seconds: 1.1, scale: () => 1 });
    }
    setOn(tray, false);
  }

  // The long tea table: three cups, a tap on the table makes the server fill the empty ones --------------------------
  const cups = standXs.map((x, i) => {
    const model = props.cup();
    model.name = `Table cup ${i + 1}`;
    scene.add(model);
    return { model, full: true, spot: [x, .12] };
  });
  function syncCups() {
    for (const cup of cups) {
      toWorld(teaTable.object, cup.spot[0], cupHeight, cup.spot[1], cup.model.position);
      cup.model.quaternion.copy(teaTable.object.quaternion);
      cup.model.visible = teaTable.object.visible;
      cup.model.userData.tea.visible = cup.full;
    }
  }
  const cupOf = guest => (guest.stand ? cups[teaStands.indexOf(guest.stand)] : null);
  const hasTea = visit => !!cupOf(visit.guest)?.full;
  let refilling = false;
  function refill() {
    if (refilling || cups.every(cup => cup.full) || !teaTable.object.visible) return false;
    refilling = true;
    audio?.play('pour', teaTable.object);
    setMode(server, 'pour');
    later(config.refillSeconds, () => {
      for (const cup of cups) cup.full = true;
      audio?.play('gong', teaTable.object);
      refilling = false;
    });
    later(config.refillSeconds + .5, () => setMode(server, ''));
    return true;
  }
  // The customer's cup flies to the chest, then sits in the right hand while the drinking pose runs.
  const held = new Map();
  function drink(visit) {
    const guest = visit.guest, cup = cupOf(guest);
    if (!cup) return;
    cup.full = false;
    audio?.play('pop', cup.model);
    const model = props.cup();
    carry.fly(model, cup.model.position.clone(), out => { guest.actor.rig.joints.get('head').getWorldPosition(out); const yaw = guest.actor.root.rotation.y; return out.add(point2.set(Math.sin(yaw) * .25, -.45 * factor(guest), Math.cos(yaw) * .25)); },
      () => {
        const activity = guest.actor.activity;
        if (!activity || guest.leaving) return;
        activity.kind = 'drink';
        activity.drinkStart = activity.time;
        const hand = guest.actor.rig.sockets.get('rightHand'), mug = props.cup();
        mug.scale.setScalar(.8 * factor(guest));
        mug.position.set(0, .04, .06);
        hand.add(mug);
        held.set(guest, mug);
        audio?.play('pop', guest.actor.root);
      }, { arc: .5, seconds: config.cupSeconds });
  }
  function putCup(guest) {
    const mug = held.get(guest);
    if (mug) { mug.removeFromParent(); held.delete(guest); }
    const activity = guest.actor.activity;
    if (activity?.kind === 'drink') activity.kind = 'stand';
  }

  // Rising and the tea table ---------------------------------------------------------------------------------------
  function rise(visit) {
    const guest = visit.guest;
    if (guest.place?.kind === 'bath') returnStones();
    heal(therapistFor(guest));
    takeTowel(guest);
    release(guest);
    guest.place = null;
    guest.standTry = 0;
  }
  // A customer who has risen takes a free place at the tea table, or waits for one.
  function toTea(visit) {
    const guest = visit.guest;
    if (guest.stand || guest.walk || guest.action) return;
    const stand = teaStands.find(item => !item.occupant && item.available());
    if (!stand) return;
    guest.stand = stand;
    guest.seat = stand;
    stand.occupant = guest;
    goTo(guest, spotsOf(stand, stand.approaches), index => act(guest, () => {
      const started = stand.available() && engine.requestAction(stand, {
        kind: 'stand', approaches: [stand.approaches[index]], names: [guest.actor.name], faceStation: true, seconds: Infinity, manual: true,
      }, guest.actor.name);
      if (started) { guest.expect = 'stand'; guest.holding = false; }
      return started;
    }));
  }

  // Leaving ------------------------------------------------------------------------------------------------------
  // The shoes fly back to the feet, a wave and out of the door.
  function depart(guest, aborted = false) {
    if (guest.leaving) return;
    guest.leaving = true;
    putCup(guest);
    takeTowel(guest);
    release(guest);
    guest.place = null;
    guest.stand = null;
    if (aborted || guest.actor.footwear() === 'shoes') { guest.actor.setFootwear('shoes'); leaveRoom(guest); return; }
    goTo(guest, spotsOf(shelf, [shelfLocal[guest.slot]]), () => {
      guest.actor.root.rotation.y = shelf.object.rotation.y + Math.PI;
      shoesToFeet(guest, () => { guest.actor.root.userData.react?.('serve'); later(.5, () => leaveRoom(guest)); });
    });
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
    actor.setFootwear('shoes');
    Object.assign(guest, { visit: null, status: 'away', place: null, seat: null, stand: null, expect: null, holding: false, action: null, walk: null, leaving: false,
      cooldown: config.leaveCooldown[0] + random() * (config.leaveCooldown[1] - config.leaveCooldown[0]) });
    if (visit) flow.gone(visit.id);
  }
  // A seat, mat or table that was moved away ends that visit politely: the customer walks out.
  function abort(visit) {
    if (!visit || visit.aborted) return;
    visit.aborted = true;
    if (visit.guest.place?.kind === 'bath') returnStones();
    heal(therapistFor(visit.guest));
    flow.leave(visit.id);
  }

  flow.subscribe(event => {
    const { visit, type, step } = event;
    const guest = visit.guest;
    if (type === 'shoes') shoesToShelf(guest);
    else if (type === 'bench') toBench(visit);
    else if (type === 'call') settle(visit);
    else if (type === 'start') {
      if (step === 'towel') sendTowel(visit);
      else if (step === 'stones') { setOn(tray, true); sendStones(); }
      else if (step === 'steam') audio?.play('steam', byId.get('foot-bath').object);
      else if (regionSteps.includes(step)) {
        aim(visit, step);
        audio?.play('knead', guest.place?.station.object ?? byId.get('massage-mat-a').object);
        setMode(therapistFor(guest), regionMode[step]);
      } else if (step === 'tea') drink(visit);
    } else if (type === 'end') {
      if (regionSteps.includes(step)) setMode(therapistFor(guest), '');
      else if (step === 'tea') putCup(guest);
    } else if (type === 'rise') rise(visit);
    else if (type === 'leave') depart(guest, !!visit.aborted);
    else if (type === 'bubble') {
      if (visit.state === 'stones' && visit.busy === 0) setOn(tray, false);   // the next tap must switch it on, not off
    }
  });
  // A tap on the shoe shelf, towel shelf or hot stones serves everybody who waits for it.
  const everyone = (state, run) => { let any = false; for (const visit of flow.visits) if (visit.state === state && run(visit)) any = true; return any; };
  function use(station) {
    if (station.id === 'shoe-shelf') { everyone('shoes', visit => flow.shoes(visit.id)); return true; }
    if (station.id === 'towel-shelf') return everyone('towel', visit => flow.tap(visit.id, 'towel')) || true;
    if (station.id === 'hot-stone-tray') { everyone('stones', visit => flow.tap(visit.id, 'stones')); return false; }
    if (station.id === 'tea-table') return refill() || true;
    return false;
  }
  furniture.setUseHandler?.(use);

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
  // A customer who sits on a bench and waits to be taken.
  const waitingOn = guest => guest.visit?.state === 'waiting' && !guest.leaving && guest.expect === 'sit' && guest.holding && bench.ids.includes(guest.seat?.source?.id);
  function callGuest(guest) {
    const visit = guest.visit;
    if (!waitingOn(guest)) return false;
    const plan = placeFor(guest);
    if (!plan) return false;
    visit.plan = plan;
    const prep = plan.kind === 'mat' ? shown('towel-shelf') : shown('hot-stone-tray');
    return flow.call(visit.id, plan.kind, prep);
  }
  const guestTargets = guests.map((guest, i) => {
    const height = guest.actor.bodyHeight ?? 1.6;
    hit(guest.actor.root, 'Guest hit area', [.8, height * .95, .8], height * .5);
    return { id: `massage-guest-${i + 1}`, sceneId, object: guest.actor.root, enabled: () => true,
      onTap() {
        if (automatic) {
          if (guest.actor.root.visible) {
            if (!['prone','drink'].includes(activityOf(guest)) && guest.actor.activity?.kind !== 'drink') react(guest.actor, 'wave');
            floaters.emit('heart', headTop(guest, new THREE.Vector3()), {scale:1.5,span:1.4});
            audio?.play('gong', guest.actor.root);
          }
        } else if (guest.visit?.state === 'waiting' && !callGuest(guest)) react(guest.actor);
      } };
  });
  const staffTargets = staff.map((entry, i) => {
    hit(entry.person.root, 'Staff hit area', [.8, 1.7, .8], .85);
    return { id: `massage-staff-${i + 1}`, sceneId, object: entry.person.root, enabled: () => true,
      onTap() {
        if (automatic) {
          if (!entry.state.mode) react(entry.person, 'wave');
          const top = entry.person.rig.joints.get('head').getWorldPosition(new THREE.Vector3()); top.y += .32;
          floaters.emit('heart', top, {scale:1.5,span:1.4});
          audio?.play('gong', entry.person.root);
        } else react(entry.person, 'serve');
      } };
  });

  // Arrivals -----------------------------------------------------------------------------------------------------
  let retry = 0;
  const placesReady = () => shown('shoe-shelf') && bench.ids.some(shown) && (shown('massage-mat-a') || shown('massage-mat-b') || shown('foot-bath'));
  function tryArrival() {
    if (!placesReady()) return;
    const map = accessMap();
    if (!map.doorOpen) return;
    const idle = guests.filter(guest => guest.status === 'away' && guest.cooldown <= 0);
    if (!idle.length) return;
    const guest = idle[Math.floor(random() * idle.length)];
    const seat = benchSeats.find(item => item.available() && !item.occupant && spotsOf(item, item.approaches).some(spot => reached(map, spot.x, spot.z)));
    const slot = [0, 1, 2, 3].find(index => !guests.some(other => other.visit && other.slot === index));
    if (!seat || slot === undefined) return;
    const visit = flow.arrive({ guest });
    if (!visit) return;
    Object.assign(visit, { aborted: false, plan: null });
    // The bench seat is kept for this customer from the start.
    seat.occupant = guest;
    Object.assign(guest, { visit, status: 'entering', slot, place: null, seat, stand: null, expect: null, holding: false, action: null, leaving: false });
    startWalking(guest);
  }

  // Bubbles --------------------------------------------------------------------------------------------------------
  const bubbles = createPictureBubbles(THREE, kit, { pictures: massageBubblePictures });
  const bubblePool = createBubblePool(THREE, scene, { bubbles, size: config.maxBubbles + 1, name, only: Object.keys(massageBubblePictures), reducedMotion, audio });
  // A bubble floats over what must be tapped: the furniture (a point above it) or the waiting customer.
  const above = (id, y) => out => toWorld(byId.get(id).object, 0, y, 0, out);
  function wishes() {
    const shared = [], waiting = [];
    const states = new Set();
    for (const visit of flow.visits) {
      if (visit.aborted || visit.busy > 0) continue;
      const { state, guest } = visit;
      if (state === 'shoes' && guest.status === 'shelf' && !states.has(state)) shared.push({ key: 'shoes', kind: 'shoes', top: above('shoe-shelf', 1.15) });
      else if (state === 'towel' && !states.has(state)) shared.push({ key: 'towel', kind: 'towel', top: above('towel-shelf', 2.0) });
      else if (state === 'stones' && !states.has(state)) shared.push({ key: 'stones', kind: 'stones', top: above('hot-stone-tray', 1.2) });
      else if (state === 'tea' && guest.holding && !hasTea(visit) && !states.has(state)) shared.push({ key: 'tea', kind: 'tea', top: above('tea-table', 1.2) });
      else if (state === 'waiting' && waitingOn(guest)) waiting.push({ key: `visit:${visit.id}`, kind: 'massage', top: out => headTop(guest, out) });
      states.add(state);
    }
    return [{ wishes: shared }, { wishes: waiting }];
  }

  // Frame update ----------------------------------------------------------------------------------------------------
  let autoClock = 0;
  function advanceSpa(dt) {
    if ((autoClock -= dt) > 0) return;
    autoClock = .4;
    for (const visit of flow.visits) {
      if (visit.aborted || visit.busy > 0) continue;
      if (visit.state === 'shoes') flow.shoes(visit.id);
      else if (visit.state === 'waiting') callGuest(visit.guest);
      else if (visit.state === 'towel') flow.tap(visit.id, 'towel');
      else if (visit.state === 'stones' && !bathStones.length && !carry.flights.some(f => f.model.name === 'Hot stone')) flow.tap(visit.id, 'stones');
      else if (visit.state === 'tea' && !hasTea(visit)) refill();
    }
  }

  function update(dt) {
    syncVirtuals();
    syncCups();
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
      if (visit.state === 'to-bench' && (guest.holding || guest.status === 'stay')) flow.seated(visit.id);
      else if (visit.state === 'settling' && guest.holding) flow.placed(visit.id);
      else if (visit.state === 'rising') { if (guest.holding && guest.stand) flow.risen(visit.id); else toTea(visit); }
      else if (visit.state === 'tea' && visit.busy === 0 && guest.holding) {
        if (!guest.stand?.available()) flow.skipTea(visit.id);
        else if (hasTea(visit)) flow.sip(visit.id);
      }
    }
    if (automatic) advanceSpa(dt);
    emitEffects(dt);
    followProps();
    carry.update(dt);
    floaters.update(dt);
    bubblePool.update(dt, automatic ? [] : chooseWishes(wishes(), config.maxBubbles));
  }
  // The towel follows the body while it lies on it.
  function followProps() {
    for (const guest of guests) {
      if (!guest.towel || carry.flights.some(flight => flight.model === guest.towel)) continue;
      backPoint(guest, guest.towel.position, .15);
      backPose(guest, guest.towel.quaternion);
      guest.towel.scale.setScalar(factor(guest));
    }
  }

  // A seat, mat or table that is moved or turned gives up its guest.
  function cancel(station) {
    for (const virtualStation of virtuals) if (virtualStation.source === station) engine.cancel(virtualStation);
  }
  function reset() {
    flow.reset();
    autoClock = retry = emitClock = 0;
    timers = [];
    for (const guest of guests) {
      if (guest.walk) placement.register(guest.actor.root, guest.actor.radius);
      if (guest.towel) guest.towel.removeFromParent();
      putCup(guest);
      Object.assign(guest, { walk: null, visit: null, seat: null, stand: null, place: null, expect: null, holding: false, action: null, status: 'away', towel: null, leaving: false, cooldown: 0 });
      guest.actor.setFootwear('shoes');
      guest.actor.root.visible = false;
      guest.actor.root.position.copy(doorPoint);
    }
    for (const station of virtuals) station.occupant = null;
    carry.clear();
    floaters.clear();
    bubblePool.reset();
    for (const stone of bathStones.splice(0)) stone.removeFromParent();
    for (const cup of cups) cup.full = true;
    refilling = false;
    setOn(tray, false);
    for (const entry of therapists) heal(entry);
    setMode(server, '');
  }
  for (const entry of therapists) entry.home = entry.job.approaches;

  return { update, cancel, reset, flow, tapTargets: [...guestTargets, ...staffTargets],
    guestTargets, staffTargets, staffIndex: entry => staff.indexOf(entry), therapists, server, guests, guestIndex: guest => guests.indexOf(guest), bubblePool, waitingOn, hasTea };
}
