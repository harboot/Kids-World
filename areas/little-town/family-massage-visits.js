import { createFloorSpill } from '../../core/room/floor-spill.js';
import { createShopWalker } from '../../core/shop/walker.js';
import { createCarry } from '../../core/shop/carry.js';
import { createPictureBubbles, createBubblePool, chooseWishes } from '../../core/shop/speech-bubbles.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { createMassageFlow } from './family-massage-flow.js';
import { createMassageProps, createFloaters } from './family-massage-props.js';
import { massageBubblePictures } from './family-massage-bubbles.js';
import { massageLayout } from './family-massage-layout.js';

// The guest half of Family Massage. Ten family members form four families; the random arrival clock of
// family-massage-flow.js sends ONE family at a time in through the noren door. A picture bubble floats over what
// must be tapped next, the hand guide points at the same thing, and nothing times or scores the child:
//   shoe shelf  -> the shoes fly onto the shelf and slippers go on     -> the family sits on the waiting bench
//   family member or a therapist -> adults lie face down on the mats; a child soaks the feet in the foot bath and
//                  then sits in the massage chair (a second child lies on a free mat)
//   towel shelf -> warm towels fly onto the backs      foot bath -> steam, then the child moves to the chair
//   therapist   -> shoulder, back and feet in turn (hands move, hearts rise)    hot stone tray -> stones on adult backs
//   everybody gets up (used towels stay on the mats: tap one and it flies back to the shelf) and kneels at the tea table
//   tea counter -> the cups fly to each guest and they drink: the tea is the final reward. No cashier, no payment.
//   then the shoes fly back to the feet, a wave, and out of the door.
const bench = { xs: [-.65, 0, .65], top: .55 };
const teeSeatTop = .13, chairSeatTop = .6, bathSeatTop = .39;
const regionZ = { shoulder: -.5, back: 0, feet: .6 };         // along the mat (head toward -z)
const regionMode = { shoulder: 'knead', back: 'press', feet: 'knead' };
const regionSteps = ['shoulder', 'back', 'feet'];
const exitDistance = 1.6;

export function createFamilyMassageVisits(THREE, { scene, sceneId, engine, template, placement, stations, furniture, actors, families, staff, staffActors, doorPoint, random, reducedMotion = () => false, audio = null, config, name = 'Family Massage' }) {
  const kit = createSceneKit(THREE, scene, { flatShading: true });
  const props = createMassageProps(THREE, kit);
  const byId = new Map(stations.map(station => [station.id, station]));
  const shown = id => !!byId.get(id)?.object.visible;
  const outside = new THREE.Vector3(-massageLayout.width / 2 - exitDistance, 0, doorPoint.z);
  const flow = createMassageFlow({
    gap: config.arrivalGap, firstGap: [config.firstFamily, config.firstFamily], shoeSeconds: config.shoeSeconds, random,
    seconds: { towel: config.towelSeconds, steam: config.steamSeconds, shoulder: config.massageSeconds, back: config.massageSeconds, feet: config.massageSeconds,
      stones: config.stoneSeconds, tea: config.teaSeconds },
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
  const benchSeats = bench.xs.map((x, i) => virtual(`bench seat ${i + 1}`, byId.get('waiting-bench'), [x, 0], 0, {
    approaches: [[0, -.85], [-.4, -.9], [.4, -.9], [0, .85], [-.4, .9], [.4, .9], [-1.5, 0], [1.5, 0]] }));
  const mats = ['massage-mat-a', 'massage-mat-b'].map(id => virtual(id + ' lying', byId.get(id), [0, 0], Math.PI));
  const bath = virtual('foot bath seat', byId.get('foot-bath'), [0, .5], Math.PI, { approaches: [[0, -.75], [-.5, -.7], [.5, -.7]] });
  const chair = byId.get('massage-chair');
  const chairApproaches = [[0, 1.25], [-.55, 1.25], [.55, 1.25]];
  const teaSeats = [[.72, 0], [-.72, 0], [0, .72], [0, -.72]].map(([x, z], i) =>
    virtual(`tea seat ${i + 1}`, byId.get('tea-table'), [x, z], Math.atan2(-x, -z), { approaches: [[0, -.85], [-.55, -.8], [.55, -.8], [-1.3, -.1], [1.3, -.1]] }));
  const shelf = byId.get('shoe-shelf');
  const shelfLocal = [[-.5, .85], [0, .85], [.5, .85]];
  syncVirtuals();

  // Guests ----------------------------------------------------------------------------------------------------
  const guests = actors.map((actor, i) => ({
    actor, index: i, status: 'away', cooldown: 0, startIn: 0, visit: null, walk: null, seat: null, place: null, expect: null, holding: false,
    action: null, tries: 0, retry: 0, towel: null, stones: [], slot: 0, side: 1, shoes: null,
  }));
  const guestOf = actor => guests[actors.indexOf(actor)];
  const familyGuests = families.map(list => list.map(guestOf));
  const familyCooldown = families.map(() => 0);
  const allPeople = [...staffActors, ...actors];
  const solid = () => stations.filter(station => station.object.visible && station.id !== 'genkan-mat');
  const walker = createShopWalker(THREE, { template, placement, solid, doorPoint, people: () => allPeople });
  const { accessMap, reached, routeTo, walkPath, walkTo, stepWalk } = walker;
  const therapists = staff.filter(entry => entry.def.job === 'therapist');
  const server = staff.find(entry => entry.def.job === 'server');
  const greeter = staff.find(entry => entry.def.job === 'greeter');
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
    if (guest.slot === 0) { setMode(greeter, 'bow'); later(2.2, () => setMode(greeter, '')); }
    walkTo(guest, doorPoint, () => goTo(guest, spotsOf(shelf, [shelfLocal[guest.slot % 3]]), () => atShelf(guest)));
  }
  function atShelf(guest) {
    guest.actor.root.rotation.y = shelf.object.rotation.y + Math.PI;
    guest.status = 'shelf';
    const { visit } = guest;
    if (visit.members.every(member => member.status === 'shelf')) flow.atShelf(visit.id);
  }
  // Street shoes fly between the feet and a slot of the shelf; the slippers show while the shoes are away.
  function shoesToShelf(guest) {
    const { actor } = guest;
    actor.setFootwear('bare');
    const model = props.shoes(guest.slot % 2 ? 0xc2382d : 0x3a2d2f);
    point.copy(actor.root.position).setY(.06);
    const slot = toWorld(shelf.object, shelfLocal[guest.slot % 3][0] * .8, .5 + (guest.slot % 2) * .4, 0, new THREE.Vector3());
    carry.fly(model, point, out => out.copy(slot), () => { actor.setFootwear('slippers'); audio?.play('shoes', shelf.object); }, { arc: .5, seconds: config.shoeSeconds * .8, quaternion: out => out.copy(shelf.object.quaternion) });
  }
  function shoesToFeet(guest, then) {
    const { actor } = guest;
    const model = props.shoes(guest.slot % 2 ? 0xc2382d : 0x3a2d2f);
    toWorld(shelf.object, shelfLocal[guest.slot % 3][0] * .8, .5 + (guest.slot % 2) * .4, 0, point);
    actor.setFootwear('bare');
    carry.fly(model, point, out => out.copy(actor.root.position).setY(.06), () => { actor.setFootwear('shoes'); audio?.play('shoes', actor.root); then(); }, { arc: .5, seconds: config.shoeSeconds * .8 });
  }

  // Sitting (bench and tea table) --------------------------------------------------------------------------------
  function sitDown(guest, seat, top, spot) {
    const { actor } = guest;
    const started = seat.available() && engine.requestAction(seat, {
      kind: 'sit', seat: top, seatSide: 0, seatZ: .03, approaches: [seat.approaches[spot]], names: [actor.name], faceStation: false, seconds: Infinity, manual: true,
    }, actor.name);
    if (started) { guest.expect = 'sit'; guest.holding = false; }
    return started;
  }
  function goSit(guest, seat, top) {
    guest.seat = seat;
    seat.occupant = guest;
    goTo(guest, spotsOf(seat, seat.approaches), index => act(guest, () => sitDown(guest, seat, top, index)));
  }
  function toBench(visit) {
    visit.members.forEach((guest, i) => {
      const seat = benchSeats.find((s, k) => k >= i && s.available() && !s.occupant) ?? benchSeats.find(s => s.available() && !s.occupant);
      if (seat) goSit(guest, seat, bench.top);
      else guest.status = 'stay';
    });
  }

  // Places: mats (prone), foot bath, massage chair ---------------------------------------------------------------
  // Adults take the mats first; the first child soaks the feet and then sits in the chair (or lies on a free mat).
  function plan(visit) {
    const free = mats.filter(mat => mat.available() && !mat.occupant);
    const chairFree = chair?.object.visible && chair.available();
    const adults = visit.members.filter(guest => !guest.actor.child), kids = visit.members.filter(guest => guest.actor.child);
    const result = [];
    for (const guest of adults) { const mat = free.shift(); if (mat) result.push({ guest, kind: 'mat', mat }); }
    kids.forEach((guest, i) => {
      if (i === 0 && chairFree) result.push({ guest, kind: shown('foot-bath') && bath.available() ? 'bath' : 'chair' });
      else { const mat = free.shift(); if (mat) result.push({ guest, kind: 'mat', mat }); }
    });
    return result;
  }
  const needsOf = list => ({
    towel: shown('towel-shelf') && list.some(item => item.kind === 'mat'),
    steam: list.some(item => item.kind === 'bath'),
    stones: shown('hot-stone-tray') && list.some(item => item.kind === 'mat' && !item.guest.actor.child),
  });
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
  function sitChair(guest) {
    const { actor } = guest;
    guest.place = { kind: 'chair', station: chair };
    guest.seat = chair;
    goTo(guest, spotsOf(chair, chairApproaches), index => act(guest, () => {
      const started = chair.available() && engine.requestAction(chair, {
        kind: 'massage', seat: chairSeatTop, seatSide: 0, seatZ: .08, approaches: [chairApproaches[index]], names: [actor.name], faceStation: false, seconds: Infinity, manual: true,
        blendSeconds: config.sitSeconds, onUpdate: activity => { activity.mode = relaxed(guest.visit) ? 'relax' : ''; },
      }, actor.name);
      if (started) { guest.expect = 'massage'; guest.holding = false; }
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
  function settle(visit) {
    for (const item of visit.plan) {
      const { guest } = item;
      release(guest);
      if (item.kind === 'mat') lie(guest, item.mat);
      else if (item.kind === 'bath') soak(guest);
      else sitChair(guest);
    }
    for (const guest of visit.members) if (!visit.plan.some(item => item.guest === guest)) { guest.place = null; }
  }

  // The steps ----------------------------------------------------------------------------------------------------
  const lying = visit => visit.members.filter(guest => guest.place?.kind === 'mat');
  const chestOf = guest => guest.actor.rig.joints.get('chest');
  const headTop = (guest, out, extra = .32) => { guest.actor.rig.joints.get('head').getWorldPosition(out); out.y += extra * Math.max(.8, factor(guest)); return out; };
  // Where a towel or stone sits on a back: just behind the chest joint (the body is tipped face down on the mat).
  function backPoint(guest, out, lift = .13) {
    const chest = chestOf(guest);
    chest.getWorldPosition(out);
    chest.getWorldQuaternion(quat);
    return out.add(point2.set(0, 0, -lift * factor(guest)).applyQuaternion(quat));
  }
  function backPose(guest, out) { return chestOf(guest).getWorldQuaternion(out).multiply(tilt); }
  function sendTowels(visit) {
    const shelfSpot = toWorld(byId.get('towel-shelf').object, 0, 1.0, 0);
    lying(visit).forEach((guest, i) => later(i * .5, () => {
      if (guest.visit !== visit) return;
      const towel = props.towel();
      carry.fly(towel, shelfSpot, out => backPoint(guest, out, .15), () => { audio?.play('towel', towel); guest.towel = towel; },
        { arc: .6, keep: true, seconds: 1.4, quaternion: out => backPose(guest, out), scale: () => factor(guest) });
    }));
  }
  function aim(visit, step) {
    for (const mat of mats) {
      const guest = mat.occupant;
      const entry = guest && guest.visit === visit && therapistOf(mat);
      if (!entry || entry.region === step) continue;
      entry.region = step;
      const sx = entry.def.sides[0] === 'x-' ? -1 : 1, z = regionZ[step] ?? 0;
      entry.job.approaches = [[sx, z], [-sx, z]].map(([s, zz]) => [s * 1.0, zz]);
      engine.cancelActor(entry.def.name);
    }
  }
  const heal = entry => { if (entry.region) { entry.region = null; entry.job.approaches = entry.home; engine.cancelActor(entry.def.name); } setMode(entry, ''); };
  let emitClock = 0;
  function emitEffects(dt) {
    emitClock -= dt;
    if (emitClock > 0) return;
    emitClock = .45;
    const visit = flow.visits[0];
    if (!visit) return;
    if (visit.state === 'steam' && visit.busy > 0) floaters.emit('steam', toWorld(byId.get('foot-bath').object, (random() - .5) * .5, .5, -.05 + (random() - .5) * .4), { scale: .5, span: 1.6, speed: .3 });
    if (relaxed(visit)) for (const guest of visit.members) if (guest.place && guest.place.kind !== 'bath') floaters.emit('heart', headTop(guest, new THREE.Vector3(), .15).add({ x: (random() - .5) * .3, y: 0, z: (random() - .5) * .3 }), { scale: .8, span: 1.5, speed: .35 });
    if (visit.state === 'stones' && visit.busy > 0) for (const guest of lying(visit)) if (!guest.actor.child) floaters.emit('steam', backPoint(guest, new THREE.Vector3(), .25), { scale: .4, span: 1.2, speed: .3 });
  }
  const tray = byId.get('hot-stone-tray');
  const setOn = (station, on) => { if (station && station.on !== undefined && station.on !== on) station.toggle(); };
  function sendStones(visit) {
    setOn(tray, true);
    audio?.play('steam', tray.object);
    const from = toWorld(tray.object, -.12, .85, 0);
    lying(visit).filter(guest => !guest.actor.child).forEach((guest, i) => later(i * .6, () => {
      if (guest.visit !== visit) return;
      [0, 1].forEach(k => {
        const stone = props.stone();
        carry.fly(stone, from, out => backPoint(guest, out, .13).add(point2.set(k ? .08 : -.08, 0, 0).applyQuaternion(quat.copy(guest.actor.root.quaternion))), () => audio?.play('stone', stone),
          { arc: .6, keep: true, seconds: 1.3, scale: () => factor(guest) });
        guest.stones.push(stone);
      });
    }));
  }
  function returnStones(visit) {
    const from = toWorld(tray.object, -.12, .85, 0);
    for (const guest of visit.members) {
      for (const stone of guest.stones.splice(0)) {
        carry.cancel(stone);
        carry.fly(stone, stone.position.clone(), out => out.copy(from), () => {}, { arc: .6, seconds: 1.1, scale: () => 1 });
      }
    }
    setOn(tray, false);
  }
  // Stones and towels follow the body while they lie on it.
  function followProps() {
    for (const guest of guests) {
      if (guest.towel && !carry.flights.some(flight => flight.model === guest.towel)) {
        backPoint(guest, guest.towel.position, .15);
        backPose(guest, guest.towel.quaternion);
        guest.towel.scale.setScalar(factor(guest));
      }
      guest.stones.forEach((stone, k) => {
        if (carry.flights.some(flight => flight.model === stone)) return;
        backPoint(guest, stone.position, .13);
        stone.position.add(point2.set(k ? .08 : -.08, 0, 0).applyQuaternion(quat.copy(guest.actor.root.quaternion)));
      });
    }
  }
  // Used towels: a towel that lay on a back stays on the mat; a tap flies it back to the shelf.
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const towelSlots = Array.from({ length: 3 }, (_, i) => {
    const group = props.towel();
    group.name = `Used towel ${i + 1}`;
    group.visible = false;
    const proxy = new THREE.Mesh(kit.box, hitMaterial);
    proxy.name = 'Used towel hit area';
    proxy.scale.set(.8, .5, .9);
    proxy.position.y = .12;
    group.add(proxy);
    scene.add(group);
    const slot = { group, busy: false, mat: null };
    slot.target = { id: `massage-towel-${i + 1}`, sceneId, object: group, pickObject: proxy, kind: 'towel', enabled: () => group.visible && !slot.busy,
      onTap() {
        if (!group.visible || slot.busy) return;
        slot.busy = true;
        toWorld(byId.get('towel-shelf').object, 0, 1.0, 0, point);
        const home = point.clone();
        carry.fly(group, group.position.clone(), out => out.copy(home), () => { group.visible = false; slot.busy = false; slot.mat = null; audio?.play('pop', group); },
          { arc: .6, keep: true, seconds: config.carrySeconds });
      } };
    return slot;
  });
  function leaveTowel(guest) {
    const towel = guest.towel;
    guest.towel = null;
    const slot = towelSlots.find(entry => !entry.group.visible && !entry.busy);
    const mat = guest.place?.station;
    if (!towel) return;
    if (!slot || !mat) { towel.removeFromParent(); return; }
    slot.busy = true;
    const spot = new THREE.Vector3();
    carry.cancel(towel);
    carry.fly(towel, towel.position.clone(), out => toWorld(mat.object, 0, .3, .1, out).setY(.29), () => {
      towel.removeFromParent();
      slot.busy = false;
      slot.mat = mat;
      slot.group.visible = true;
      slot.group.scale.setScalar(1);
      slot.group.position.copy(spot);
      slot.group.quaternion.copy(mat.object.quaternion);
    }, { arc: .4, keep: true, seconds: .9, quaternion: out => out.copy(mat.object.quaternion), scale: () => 1, onProgress: () => toWorld(mat.object, 0, .3, .1, spot).setY(.29) });
  }
  const clearTowels = () => { for (const slot of towelSlots) { slot.group.visible = false; slot.busy = false; slot.mat = null; } };

  // Rising and the tea table ---------------------------------------------------------------------------------------
  function rise(visit) {
    returnStones(visit);
    setOn(byId.get('towel-warmer'), false);
    for (const entry of therapists) heal(entry);
    visit.members.forEach((guest, i) => {
      leaveTowel(guest);
      release(guest);
      guest.place = null;
      const seat = teaSeats[[0, 1, 3, 2][i]];
      later(.2 + i * .4, () => {
        if (guest.visit !== visit) return;
        seat.occupant = guest;
        goSit(guest, seat, teeSeatTop);
      });
    });
  }
  function serveTea(visit) {
    audio?.play('pour', server?.person.root);
    setMode(server, 'pour');
    later(1.6, () => setMode(server, 'carry'));
    const counter = byId.get('tea-counter');
    visit.members.forEach((guest, i) => later(.4 + i * .4, () => {
      if (guest.visit !== visit) return;
      const cup = props.cup();
      toWorld(counter.object, .3, .88, .18, point);
      carry.fly(cup, point, out => { guest.actor.rig.joints.get('head').getWorldPosition(out); const yaw = guest.actor.root.rotation.y; return out.add(point2.set(Math.sin(yaw) * .22, -.42 * factor(guest), Math.cos(yaw) * .22)); },
        () => { const activity = guest.actor.activity; if (activity) activity.kind = 'tea'; audio?.play('pop', guest.actor.root); },
        { arc: .5, seconds: config.cupSeconds });
    }));
  }

  // Leaving ------------------------------------------------------------------------------------------------------
  function depart(visit) {
    setMode(server, '');
    setMode(greeter, 'wave');
    later(2.8, () => setMode(greeter, ''));
    for (const guest of visit.members) {
      release(guest);
      guest.place = null;
      if (guest.towel) { guest.towel.removeFromParent(); guest.towel = null; }
      for (const stone of guest.stones.splice(0)) stone.removeFromParent();
      if (visit.aborted || guest.actor.footwear() === 'shoes') { guest.actor.setFootwear('shoes'); leaveRoom(guest); continue; }
      const slot = guest.slot;
      goTo(guest, spotsOf(shelf, [shelfLocal[slot % 3]]), () => {
        guest.actor.root.rotation.y = shelf.object.rotation.y + Math.PI;
        shoesToFeet(guest, () => { guest.actor.root.userData.react?.('serve'); later(.5, () => leaveRoom(guest)); });
      });
    }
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
    Object.assign(guest, { visit: null, status: 'away', place: null, seat: null, expect: null, holding: false, action: null, walk: null });
    familyCooldown[actor.family - 1] = config.leaveCooldown[0] + random() * (config.leaveCooldown[1] - config.leaveCooldown[0]);
    if (visit && visit.members.every(member => member.visit !== visit)) { flow.gone(visit.id); for (const entry of therapists) heal(entry); }
  }
  // A seat, mat or chair that was moved away ends the visit politely: everybody walks out.
  function abort(visit) {
    if (!visit || visit.aborted) return;
    visit.aborted = true;
    returnStones(visit);
    flow.leave(visit.id);
  }

  flow.subscribe(event => {
    const { visit, type, step } = event;
    if (type === 'shoes') visit.members.forEach(shoesToShelf);
    else if (type === 'bench') toBench(visit);
    else if (type === 'call') settle(visit);
    else if (type === 'start') {
      if (step === 'towel') { setOn(byId.get('towel-warmer'), true); sendTowels(visit); }
      else if (step === 'steam') audio?.play('steam', byId.get('foot-bath').object);
      else if (regionSteps.includes(step)) {
        audio?.play('knead', byId.get('massage-chair').object);
        for (const mat of mats) if (mat.occupant?.visit === visit) setMode(therapistOf(mat), regionMode[step]);
      } else if (step === 'stones') sendStones(visit);
      else if (step === 'tea') serveTea(visit);
    } else if (type === 'end') {
      if (step === 'towel') setOn(byId.get('towel-warmer'), false);
      else if (step === 'steam') { const kid = visit.members.find(guest => guest.place?.kind === 'bath'); if (kid) { release(kid); bath.occupant = null; later(.3, () => sitChair(kid)); } }
      else if (regionSteps.includes(step)) for (const entry of therapists) setMode(entry, '');
      else if (step === 'tea') audio?.play('gong', server?.person.root);
    } else if (type === 'rise') rise(visit);
    else if (type === 'leave') depart(visit);
    else if (type === 'bubble') {
      if (regionSteps.includes(visit.state) && visit.busy === 0) aim(visit, visit.state);
    }
  });
  // The steps ask for their furniture only while they are the current step.
  function stepTap(step) {
    const visit = flow.visits[0];
    return !!visit && visit.state === step && flow.tap(visit.id, step);
  }
  const regionTap = () => { const visit = flow.visits[0]; return !!visit && regionSteps.includes(visit.state) && flow.tap(visit.id, visit.state); };
  function use(station) {
    const visit = flow.visits[0];
    if (station.id === 'shoe-shelf') { if (visit?.state === 'shoes') flow.shoes(visit.id); return true; }
    if (station.id === 'towel-shelf') return stepTap('towel') || true;
    if (station.id === 'foot-bath') return stepTap('steam') || true;
    if (station.id === 'hot-stone-tray') { if (visit?.state === 'stones') flow.tap(visit.id, 'stones'); return false; }
    if (station.id === 'tea-counter') return stepTap('tea') || true;
    if (['massage-mat-a', 'massage-mat-b', 'massage-chair'].includes(station.id)) return regionTap();
    return false;
  }
  furniture.setUseHandler?.(use);

  // Taps on people ---------------------------------------------------------------------------------------------
  const hitBox = new THREE.BoxGeometry(1, 1, 1);
  const hit = (root, label, size, y) => {
    const proxy = new THREE.Mesh(hitBox, hitMaterial);
    proxy.name = label;
    proxy.scale.set(...size);
    proxy.position.y = y;
    root.add(proxy);
  };
  const react = (person, kind = 'no') => person.root.userData.react?.(kind);
  function callFamily(visit) {
    if (!visit || visit.state !== 'waiting' || !visit.members.every(guest => guest.expect === 'sit' && guest.holding)) return false;
    visit.plan = plan(visit);
    if (!visit.plan.length) return false;
    return flow.call(visit.id, needsOf(visit.plan));
  }
  const guestTargets = guests.map((guest, i) => {
    const height = guest.actor.bodyHeight ?? 1.6;
    hit(guest.actor.root, 'Guest hit area', [.8, height * .95, .8], height * .5);
    return { id: `massage-guest-${i + 1}`, sceneId, object: guest.actor.root, enabled: () => true,
      onTap() {
        const visit = guest.visit;
        if (visit?.state === 'waiting' && !callFamily(visit)) react(guest.actor);
        else if (regionSteps.includes(visit?.state) && regionTap()) return;
      } };
  });
  const staffTargets = staff.map((entry, i) => {
    hit(entry.person.root, 'Staff hit area', [.8, 1.7, .8], .85);
    return { id: `massage-staff-${i + 1}`, sceneId, object: entry.person.root, enabled: () => true,
      onTap() {
        const visit = flow.visits[0];
        if (entry.def.job === 'therapist') {
          if (visit?.state === 'waiting') { if (!callFamily(visit)) react(entry.person); }
          else if (!regionTap()) react(entry.person, 'serve');
        } else if (entry.def.job === 'server') { if (!stepTap('tea')) react(entry.person, 'serve'); }
        else { setMode(greeter, 'bow'); later(2.2, () => setMode(greeter, '')); }
      } };
  });

  // Arrivals -----------------------------------------------------------------------------------------------------
  let retry = 0;
  const placesReady = () => shown('shoe-shelf') && shown('waiting-bench') && (shown('massage-mat-a') || shown('massage-mat-b') || shown('massage-chair'));
  function tryArrival() {
    if (!placesReady()) return;
    const map = accessMap();
    if (!map.doorOpen) return;
    const idle = familyGuests.map((members, i) => ({ members, i })).filter(({ members, i }) => familyCooldown[i] <= 0 && members.every(guest => guest.status === 'away'));
    if (!idle.length) return;
    const { members } = idle[Math.floor(random() * idle.length)];
    const free = benchSeats.filter(seat => seat.available() && !seat.occupant && spotsOf(seat, seat.approaches).some(spot => reached(map, spot.x, spot.z)));
    if (free.length < members.length) return;
    const visit = flow.arrive({ family: members });
    if (!visit) return;
    Object.assign(visit, { members, aborted: false, plan: [] });
    members.forEach((guest, k) => {
      Object.assign(guest, { visit, status: 'entering', slot: k, startIn: k * config.familyDelay, place: null, seat: null, expect: null, holding: false, action: null });
      if (k === 0) startWalking(guest);
    });
  }

  // Bubbles --------------------------------------------------------------------------------------------------------
  const bubbles = createPictureBubbles(THREE, kit, { pictures: massageBubblePictures });
  const bubblePool = createBubblePool(THREE, scene, { bubbles, size: config.maxBubbles + 1, name, only: Object.keys(massageBubblePictures), reducedMotion, audio });
  function leadFor(visit) {
    const { state, members } = visit;
    if (state === 'steam') return members.find(guest => guest.place?.kind === 'bath');
    if (state === 'towel' || state === 'stones') return lying(visit).find(guest => state === 'towel' || !guest.actor.child);
    if (regionSteps.includes(state)) return lying(visit)[0] ?? members.find(guest => guest.place?.kind === 'chair');
    return members[0];
  }
  function wishes() {
    const asks = [];
    const visit = flow.visits[0];
    const kind = visit && !visit.aborted && visit.busy === 0 && ({ shoes: 'shoes', waiting: 'massage', tea: 'tea' }[visit.state] ?? (massageBubblePictures[visit.state] ? visit.state : null));
    const lead = kind && leadFor(visit);
    if (lead && (visit.state === 'shoes' ? lead.status === 'shelf' : (visit.state === 'waiting' || visit.state === 'tea') ? lead.holding : true)) {
      asks.push({ key: `visit:${visit.id}`, kind, top: out => headTop(lead, out) });
    }
    const towels = towelSlots.filter(slot => slot.group.visible && !slot.busy).map(slot => ({ key: `towel:${slot.target.id}`, kind: 'towel', top: out => out.copy(slot.group.position).setY(.7) }));
    return chooseWishes([{ wishes: asks }, { wishes: towels, cap: 2 }], config.maxBubbles);
  }

  // Frame update ----------------------------------------------------------------------------------------------------
  function update(dt) {
    syncVirtuals();
    if (!flow.inside && !flow.completedCount && !placesReady()) flow.restart();
    flow.update(dt);
    retry -= dt;
    if (flow.arrivalDue && retry <= 0) { retry = .8; tryArrival(); }
    for (let i = familyCooldown.length - 1; i >= 0; i--) familyCooldown[i] -= dt;
    timers = timers.filter(timer => { timer.seconds -= dt; if (timer.seconds > 0) return true; timer.fn(); return false; });
    for (const guest of guests) {
      const { actor, visit } = guest;
      if (guest.status === 'entering' && guest.startIn > 0 && (guest.startIn -= dt) <= 0) startWalking(guest);
      if (guest.walk) stepWalk(guest, dt);
      if (guest.action && !guest.walk && (guest.retry -= dt) <= 0) {
        if (guest.action()) guest.action = null;
        else if (++guest.tries > 10) { guest.action = null; abort(visit); } else guest.retry = .3;
      }
      if (guest.expect) {
        if (activityOf(guest) === guest.expect || (guest.expect === 'sit' && activityOf(guest) === 'tea')) guest.holding = true;
        else if (guest.holding && !guest.action) { guest.holding = false; guest.expect = null; abort(visit); }
      }
    }
    for (const visit of flow.visits) {
      const inPlace = list => list.every(guest => guest.holding);
      if (visit.state === 'to-bench' && visit.members.every(guest => guest.holding || guest.status === 'stay')) flow.seated(visit.id);
      else if (visit.state === 'settling' && inPlace(visit.members.filter(guest => guest.place))) flow.placed(visit.id);
      else if (visit.state === 'rising' && inPlace(visit.members)) flow.risen(visit.id);
      else if (visit.state === 'stones' && visit.busy === 0 && tray.on) setOn(tray, false);
    }
    emitEffects(dt);
    followProps();
    carry.update(dt);
    floaters.update(dt);
    bubblePool.update(dt, wishes());
    spill.update(dt);
  }
  const spill = createFloorSpill(THREE, {
    scene, template, placement, reducedMotion, random, delay: config.stainDelay, inset: config.stainInset, id: 'massage-floor-stain', audio,
    blocked: spot => Math.hypot(spot.x - doorPoint.x, spot.z - doorPoint.z) < 1.5,
  });

  // A seat, mat or chair that is moved or turned gives up its guest.
  function cancel(station) {
    for (const virtualStation of virtuals) if (virtualStation.source === station) engine.cancel(virtualStation);
    if (station === chair) engine.cancel(chair);
  }
  function reset() {
    flow.reset();
    timers = [];
    for (const guest of guests) {
      if (guest.walk) placement.register(guest.actor.root, guest.actor.radius);
      if (guest.towel) guest.towel.removeFromParent();
      for (const stone of guest.stones) stone.removeFromParent();
      Object.assign(guest, { walk: null, startIn: 0, visit: null, seat: null, place: null, expect: null, holding: false, action: null, status: 'away', towel: null, stones: [] });
      guest.actor.setFootwear('shoes');
      guest.actor.root.visible = false;
      guest.actor.root.position.copy(doorPoint);
    }
    for (const station of virtuals) station.occupant = null;
    familyCooldown.fill(0);
    carry.clear();
    floaters.clear();
    bubblePool.reset();
    clearTowels();
    spill.restoreState(null);
    setOn(tray, false);
    for (const entry of therapists) heal(entry);
    setMode(server, ''); setMode(greeter, '');
  }
  for (const entry of therapists) entry.home = entry.job.approaches;

  return { update, cancel, reset, flow, tapTargets: [...guestTargets, ...staffTargets, spill.tapTarget, ...towelSlots.map(slot => slot.target)],
    guestTargets, staffTargets, staffIndex: entry => staff.indexOf(entry), towelTargets: towelSlots.map(slot => slot.target), spill, therapists, server, guests, guestIndex: guest => guests.indexOf(guest), bubblePool };
}
