import { pickInteractionSide } from '../../core/shop/access.js';
import { createFloorSpill } from '../../core/room/floor-spill.js';
import { createServiceProps } from './burger-shop-service-props.js';
import { createShopWalker } from './shop-walker.js';
import { createClinicFlow } from './happy-teeth-flow.js';
import { createStickerModel, createHandMirrorModel, createToothBrushModel } from './happy-teeth-items.js';
import { teethBubblePictures } from './happy-teeth-bubbles.js';
import { teethLayout } from './happy-teeth-layout.js';
import { happyTeethConfig as config } from './happy-teeth-config.js';
import { createSceneKit } from '../../core/scene-kit.js';

// The patient half of Happy Teeth. Ten people form a pool; the random arrival clock of happy-teeth-flow.js
// sends them in through the door one by one (a child sometimes with a parent), to a free seat on a
// waiting bench. A picture bubble always floats over what must be tapped next (see Bubbles below): tap the
// patient and they walk to a free exam chair; tap their doctor (chair rises, lamp on, the doctor looks); tap
// the big tooth (the doctor brushes until it sparkles); tap the hand mirror (the patient holds it up and
// smiles); tap the sticker dispenser and then one of the three big stickers (it sticks on the shirt front);
// the patient pays at the reception desk and leaves through the door. Nothing here scores, penalises or
// times the player, and there is no dragging.
const benchSeats = {
  'bench-a': { xs: [-0.667, 0, 0.667], top: 0.545, half: 1.0, adult: true },
  'bench-b': { xs: [-0.667, 0, 0.667], top: 0.545, half: 1.0, adult: true },
  'child-bench': { xs: [-0.25, 0.25], top: 0.385, half: 0.5, adult: false },
};
const chairSeatTop = 0.6;
const chairLinks = {
  'exam-chair-a': { tooth: 'tooth-model' },
  'exam-chair-b': { tooth: 'tooth-model' },
};
const exitDistance = 1.6;
const walkOver = new Set(['floor-mat']);

export function createHappyTeethVisits(THREE, { scene, sceneId, engine, template, placement, stations, furniture, actors, staff = [], doorPoint, random, reducedMotion = () => false, name = 'Happy Teeth' }) {
  const kit = createSceneKit(THREE, scene, { flatShading: true });
  const props = createServiceProps(THREE, scene, { pictures: teethBubblePictures });
  const byId = new Map(stations.map(station => [station.id, station]));
  const outside = new THREE.Vector3(-teethLayout.width / 2 - exitDistance, 0, doorPoint.z);
  const chairIds = Object.keys(chairLinks).filter(id => byId.has(id));
  const flow = createClinicFlow({
    chairs: chairIds, maxInside: Math.min(config.maxInside, actors.length), gap: config.arrivalGap, firstGap: [config.firstPatient, config.firstPatient],
    examSeconds: config.examSeconds, brushSeconds: config.brushSeconds, mirrorSeconds: config.mirrorSeconds, finishSeconds: config.finishSeconds, random,
  });

  // Seats --------------------------------------------------------------------------------------------
  // One virtual station per seat (bench slot or exam chair); it follows its furniture. Stations are
  // reserved by the activity engine one person at a time, so a bench takes up to three people.
  const virtual = (id, source, offset = [0, 0]) => {
    const object = new THREE.Group();
    object.name = `${name} ${id}`;
    scene.add(object);
    return { object, source, offset };
  };
  const seats = [];
  for (const [id, def] of Object.entries(benchSeats)) {
    const bench = byId.get(id);
    if (!bench) continue;
    def.xs.forEach((x, i) => {
      const { object, offset } = virtual(`${id} seat ${i + 1}`, bench, [x, 0]);
      const end = side => side * (def.half + 0.5) - x;
      seats.push({
        id: `${id}:${i}`, kind: 'bench', furniture: bench, bench: id, index: i, adult: def.adult, object, offset, footprint: { halfX: 0.2, halfZ: 0.3 },
        occupant: null, top: def.top, activity: 'sit',
        approaches: [[0, 0.85], [-0.4, 0.9], [0.4, 0.9], [0, 1.3], [0, -0.85], [-0.4, -0.9], [0.4, -0.9], [end(-1), 0], [end(1), 0]],
        action: spot => ({ kind: 'sit', seat: def.top, seatSide: 0, seatZ: 0.03, approaches: [spot] }),
        available: () => bench.object.visible && bench.available(),
      });
    });
  }
  const chairs = chairIds.map(id => {
    const station = byId.get(id);
    const { object, offset } = virtual(`${id} seat`, station);
    const links = chairLinks[id];
    const seat = {
      id: `${id}:seat`, kind: 'chair', furniture: station, chair: id, object, offset, footprint: station.footprint, occupant: null, top: chairSeatTop, activity: 'exam',
      approaches: [[0, 1.45], [-0.5, 1.45], [0.5, 1.45], [-1.1, 0.5], [1.1, 0.5], [-1.1, -0.3], [1.1, -0.3]],
      action: spot => ({ kind: 'exam', seat: chairSeatTop, seatSide: 0, seatZ: 0.1, approaches: [spot] }),
      available: () => station.object.visible && station.available(),
    };
    return { id, station, seat, plaque: furniture.plaques?.get(links.tooth), tooth: byId.get(links.tooth) };
  });
  const chairOf = id => chairs.find(chair => chair.id === id);
  const allSeats = [...seats, ...chairs.map(chair => chair.seat)];
  function syncSeats() {
    for (const seat of allSeats) {
      const { object, furniture: source, offset } = seat;
      object.position.set(offset[0], 0, offset[1]).applyQuaternion(source.object.quaternion).add(source.object.position);
      object.quaternion.copy(source.object.quaternion);
      object.updateMatrixWorld(true);
    }
  }
  syncSeats();
  const desk = byId.get('reception-desk');

  // Walking ------------------------------------------------------------------------------------------
  const visitors = actors.map(actor => {
    return {
      actor, status: 'away', cooldown: 0, startIn: 0, visit: null, seat: null, tries: 0, walk: null, shown: 0, left: false,
      role: null, retry: 0, failed: new Set(), sticker: null,
    };
  });
  const allPeople = [...staff, ...actors];
  const solid = () => stations.filter(s => s.object.visible && !walkOver.has(s.id));
  const walker = createShopWalker(THREE, { template, placement, solid, doorPoint, people: () => allPeople });
  const { accessMap, routeTo, walkPath, walkTo, stepWalk } = walker;
  const membersOf = visit => [visit.patient, visit.escort].filter(Boolean);
  const world = new THREE.Vector3();

  const seatSpots = seat => seat.approaches.map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(seat.object.quaternion).add(seat.object.position));

  // Entering -----------------------------------------------------------------------------------------
  function startWalking(visitor) {
    const { actor } = visitor;
    actor.root.position.copy(outside);
    actor.root.rotation.y = Math.PI / 2;
    actor.root.visible = true;
    walkTo(visitor, doorPoint, () => goSit(visitor, visitor.seat));
  }
  // Walks to a seat by the shortest route to any spot around it, then sits. A seat that cannot be reached
  // after a few tries is given up (the whole visit leaves, or the person walks out alone).
  function goSit(visitor, seat) {
    visitor.seat = seat;
    seat.occupant = visitor;
    const open = seatSpots(seat).map((point, index) => ({ point, index })).filter(({ index }) => !visitor.failed.has(index));
    const route = seat.available() && open.length ? routeTo(visitor, open.map(({ point }) => point)) : null;
    if (!route) {
      if (++visitor.tries > 6) { visitor.failed.clear(); visitor.tries = 0; giveUp(visitor); return; }
      visitor.failed.clear();
      visitor.status = 'seat-wait';
      visitor.retry = .6;
      return;
    }
    visitor.status = 'to-seat';
    const chosen = open[route.index].index;
    walkPath(visitor, route.points, () => sitDown(visitor, seat, chosen));
  }
  function sitDown(visitor, seat, spot) {
    const { actor } = visitor;
    const started = seat.available() && engine.requestAction(seat, {
      ...seat.action(seat.approaches[spot]), names: [actor.name], faceStation: false, seconds: Infinity, manual: true,
      onUpdate: activity => {
        if (seat.kind === 'chair') {
          activity.seat = chairSeatTop + furniture.chairLift(seat.chair);
          activity.mode = visitor.visit?.state === 'mirroring' ? 'mirror' : '';
        }
        visitor.seatTop = activity.seat;
      },
    }, actor.name);
    if (started) { visitor.status = 'sitting'; return; }
    visitor.failed.add(spot);
    visitor.status = 'seat-wait';
    visitor.retry = .2;
  }
  function giveUp(visitor) {
    const visit = visitor.visit;
    visitor.seat = null;
    if (visit && visit.patient === visitor) depart(visit);
    else leaveAlone(visitor);
  }

  // Leaving ------------------------------------------------------------------------------------------
  const bill = new THREE.Mesh(new THREE.BoxGeometry(.16, .012, .09), new THREE.MeshStandardMaterial({ color: 0x76a85a, flatShading: true }));
  bill.name = 'Payment bill';
  bill.visible = false;
  scene.add(bill);
  const hand = new THREE.Vector3(), billTo = new THREE.Vector3();
  function showBill(visitor, activity) {
    const t = activity.time / activity.seconds;
    bill.visible = t > .25 && t < .8;
    if (!bill.visible) return;
    const { root } = visitor.actor;
    hand.set(0, 1.05, .32).applyAxisAngle(THREE.Object3D.DEFAULT_UP, root.rotation.y).add(root.position);
    billTo.set(-0.65, .99, 0).applyQuaternion(desk.object.quaternion).add(desk.object.position);
    bill.position.lerpVectors(hand, billTo, Math.min(1, (t - .25) / .35));
    bill.rotation.y = root.rotation.y;
  }
  const payOffsets = () => { const z = desk.footprint.halfZ + .55; return [[-.6, z], [-.15, z], [.35, z], [-.6, z + .5], [.1, z + .5]]; };
  const paySpots = (list = payOffsets()) => list.map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(desk.object.quaternion).add(desk.object.position));

  // Ends the whole visit's stay: everyone stands up, the payer pays, then all walk out.
  function depart(visit, { pay = false } = {}) {
    if (!visit || visit.leaving) return;
    visit.leaving = true;
    flow.leave(visit.id);
    const chair = visit.chair && chairOf(visit.chair);
    if (chair) closeExam(chair);
    visit.paid = !(pay && desk?.object.visible);
    visit.payer = visit.escort ?? visit.patient;
    for (const member of membersOf(visit)) {
      member.status = 'leaving'; member.tries = 0; member.retry = 0; member.pending = false;
      if (member.seat) { member.seat.occupant = null; member.seat = null; }
      engine.cancelActor(member.actor.name);
      proceed(member);
    }
  }
  // A single person walks out (their bench was moved while the patient is at the chair).
  function leaveAlone(visitor) {
    const visit = visitor.visit;
    if (visit && visit.escort === visitor) visit.escort = null;
    visitor.left = true;
    visitor.status = 'leaving';
    visitor.tries = 0;
    if (visitor.seat) { visitor.seat.occupant = null; visitor.seat = null; }
    engine.cancelActor(visitor.actor.name);
    leaveRoom(visitor);
  }
  function proceed(member) {
    const visit = member.visit;
    if (visit.paid) leaveRoom(member);
    else if (member === visit.payer) payAtDesk(member);
    else waitAtDesk(member);
  }
  function payAtDesk(visitor) {
    const visit = visitor.visit;
    visitor.tries++;
    const give = () => { visit.paid = true; leaveRoom(visitor); };
    const route = desk.object.visible && visitor.tries <= 12 ? routeTo(visitor, paySpots()) : null;
    if (!route) return give();
    const offset = payOffsets()[route.index];
    walkPath(visitor, route.points, () => {
      const started = engine.requestAction(desk, {
        kind: 'pay', names: [visitor.actor.name], approaches: [offset], faceStation: true, seconds: config.paySeconds, manual: true,
        onUpdate: activity => showBill(visitor, activity),
        onFinish: () => { bill.visible = false; give(); },
      }, visitor.actor.name);
      if (!started) { visitor.pending = true; visitor.retry = .6; }
    });
  }
  // The other person of a pair stands near the desk until the payment is done.
  function waitAtDesk(visitor) {
    visitor.tries++;
    const route = desk.object.visible && visitor.tries <= 12 ? routeTo(visitor, paySpots(payOffsets().slice(2))) : null;
    if (!route) { visitor.visit.paid = visitor.visit.paid || visitor.visit.payer === visitor; return leaveRoom(visitor); }
    walkPath(visitor, route.points, () => { visitor.status = 'waiting-pay'; });
  }
  function leaveRoom(visitor) {
    const { actor } = visitor;
    const near = Math.hypot(actor.root.position.x - doorPoint.x, actor.root.position.z - doorPoint.z) < .35;
    if (near) return walkOut(visitor);
    const route = routeTo(visitor, [doorPoint]);
    visitor.tries++;
    if (route) return walkPath(visitor, route.points, () => walkOut(visitor));
    visitor.retry = .5;
    visitor.pending = true;
    if (visitor.tries > 8) { actor.root.position.copy(doorPoint); visitor.pending = false; walkOut(visitor); }
  }
  function walkOut(visitor) {
    visitor.status = 'walking-out';
    walkTo(visitor, outside, () => vanish(visitor));
  }
  function vanish(visitor) {
    const { actor, visit } = visitor;
    actor.root.visible = false;
    actor.root.position.copy(doorPoint);
    removeSticker(visitor);
    visitor.visit = visitor.seat = null;
    visitor.status = 'away';
    visitor.left = false;
    visitor.cooldown = config.leaveCooldown[0] + random() * (config.leaveCooldown[1] - config.leaveCooldown[0]);
    if (visit && membersOf(visit).every(member => member.status === 'away' || member.visit !== visit)) flow.gone(visit.id);
  }

  // Stickers on the shirt ------------------------------------------------------------------------------
  const stickerModels = {};
  function stickerFor(picture) { return (stickerModels[picture] ??= createStickerModel(THREE, kit, picture)).clone(true); }
  function addSticker(visitor, picture) {
    removeSticker(visitor);
    const sticker = stickerFor(picture);
    const height = visitor.actor.bodyHeight ?? 1.6;
    // Big: about as wide as the chest. The model faces +Y; turned to face forward on the chest socket.
    const scale = .23 * height / .5;
    sticker.scale.setScalar(scale);
    sticker.rotation.x = Math.PI / 2;
    sticker.position.set(0, .01, .04);
    visitor.actor.rig.sockets.get('chest').add(sticker);
    visitor.sticker = sticker;
  }
  function removeSticker(visitor) { visitor.sticker?.removeFromParent(); visitor.sticker = null; }

  // The mirror the patient holds up in front of their face.
  const heldMirror = createHandMirrorModel(THREE, kit);
  heldMirror.name = 'Held hand mirror';
  heldMirror.visible = false;
  scene.add(heldMirror);
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0));
  const mirrorTilt = new THREE.Quaternion().setFromRotationMatrix(basis), yawQuat = new THREE.Quaternion();
  function updateMirror() {
    const visit = flow.visits.find(entry => entry.state === 'mirroring');
    heldMirror.visible = !!visit;
    if (!visit) return;
    const { actor } = visit.patient;
    actor.rig.joints.get('head').getWorldPosition(world);
    const yaw = actor.root.rotation.y;
    heldMirror.position.set(world.x + Math.sin(yaw) * .42, world.y - .02, world.z + Math.cos(yaw) * .42);
    heldMirror.quaternion.copy(yawQuat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw)).multiply(mirrorTilt);
    heldMirror.scale.setScalar(Math.max(.6, (actor.bodyHeight ?? 1.6) / 1.8));
  }

  // Exam chair (its lamp is part of the chair) and the one big tooth for both chairs ------------------------------------------------------------------
  const setOn = (station, on) => { if (station && station.on !== undefined && station.on !== on) station.toggle(); };
  function openExam(chair) { setOn(chair.station, true); }
  function closeExam(chair) { setOn(chair.station, false); }

  // The tooth brush of a chair's tool cart goes to work on the big tooth while the doctor brushes.
  // Each chair has its own scrubbing brush; both can be in use on the single tooth, but only one chair scrubs at a time.
  const scrubBrushes = new Map(chairs.map(chair => {
    const brush = createToothBrushModel(THREE, kit);
    brush.name = 'Scrubbing tooth brush ' + chair.id;
    brush.scale.setScalar(1.3);
    brush.visible = false;
    return [chair, brush];
  }));
  const itemOf = (kind, chair) => furniture.items.find(item => item.kind === kind && item.host === `tool-table-${chair.id.slice(-1)}`);
  function showScrub(chair, on) {
    const item = chair && itemOf('toothbrush', chair);
    if (item) item.group.visible = !on;
    const scrubBrush = scrubBrushes.get(chair);
    scrubBrush.visible = on;
    if (on) chair.tooth.model.add(scrubBrush);
  }
  function updateScrub() {
    const t = performance.now() / 1000, wiggle = reducedMotion() ? 0 : Math.sin(t * 16);
    // Two chairs may both have a brush on the tooth while one waits for the other: they sit side by side.
    const shown = chairs.filter(chair => scrubBrushes.get(chair).visible);
    for (const chair of shown) {
      const brush = scrubBrushes.get(chair), shift = shown.length > 1 ? (chairs.indexOf(chair) ? .22 : -.22) : 0;
      brush.position.set(shift + .12 * wiggle, .95 + .05 * Math.sin(t * 9), .66);
      brush.rotation.set(-Math.PI / 2, 0, .12 * wiggle);
    }
  }
  const scrubbing = () => flow.visits.some(visit => visit.state === 'scrubbing');
  function showMirrorItem(chair, on) { const item = itemOf('mirror', chair); if (item) item.group.visible = !on; }

  flow.subscribe(event => {
    const { visit } = event;
    const chair = visit.chair && chairOf(visit.chair);
    if (event.type === 'call') startToChair(visit);
    else if (event.type === 'exam') openExam(chair);
    else if (event.type === 'brush') { if (!scrubbing()) chair.plaque?.dirty(); showScrub(chair, true); }
    else if (event.type === 'brush-done') { showScrub(chair, false); chair.plaque?.set(1); chair.plaque?.sparkle(config.sparkleSeconds); }
    else if (event.type === 'mirror') showMirrorItem(chair, true);
    else if (event.type === 'mirror-end') showMirrorItem(chair, false);
    else if (event.type === 'stick') addSticker(visit.patient, event.picture);
    else if (event.type === 'lower') { if (chair) closeExam(chair); }
  });
  function startToChair(visit) {
    const { patient } = visit, chair = chairOf(visit.chair);
    if (patient.seat) { patient.seat.occupant = null; patient.seat = null; }
    engine.cancelActor(patient.actor.name);
    patient.status = 'to-seat';
    patient.failed.clear();
    patient.tries = 0;
    goSit(patient, chair.seat);
  }

  // Taps ------------------------------------------------------------------------------------------------------
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const hitBox = new THREE.BoxGeometry(1, 1, 1);
  const hit = (root, name, size, y) => {
    const proxy = new THREE.Mesh(hitBox, hitMaterial);
    proxy.name = name;
    proxy.scale.set(...size);
    proxy.position.y = y;
    root.add(proxy);
  };
  const reactOf = person => person.actor.root.userData.react?.('no');
  const patientTargets = visitors.map((visitor, i) => {
    const height = visitor.actor.bodyHeight ?? 1.6;
    hit(visitor.actor.root, 'Patient hit area', [.8, height * .95, .8], height * .5);
    return {
      id: `teeth-patient-${i + 1}`, sceneId, object: visitor.actor.root, enabled: () => true,
      onTap() {
        const visit = visitor.visit;
        if (!visit || visit.patient !== visitor || visit.state !== 'waiting' || visitor.status !== 'sitting') return;
        const chair = flow.freeChairs(id => { const rec = chairOf(id); return rec.seat.available() && rec.station.object.visible; })[0];
        if (!chair || !flow.call(visit.id, chair)) reactOf(visitor);
      },
    };
  });
  const staffTargets = staff.map((person, i) => {
    hit(person.root, 'Staff hit area', [.8, 1.7, .8], .85);
    return {
      id: `teeth-staff-${i + 1}`, sceneId, object: person.root, enabled: () => true,
      onTap() { if (person.role?.chair) flow.startExam(person.role.chair); },
    };
  });
  // Tools on the carts and dispenser are tapped only while they are the next step; their hit box is on only then.
  const items = furniture.items;
  const firstIn = state => flow.visits.filter(visit => visit.state === state).sort((a, b) => a.id - b.id)[0];
  const relevant = {
    mirror: item => flow.onChair(chairs.find(chair => `tool-table-${chair.id.slice(-1)}` === item.host)?.id)?.state === 'mirror',
    sticker: () => !!firstIn('choosing'),
    toothbrush: () => false,
  };
  for (const item of items) {
    const { target } = item;
    target.enabled = () => relevant[item.kind](item);
    target.onTap = () => {
      if (item.kind === 'mirror') flow.showMirror(flow.onChair(chairs.find(chair => `tool-table-${chair.id.slice(-1)}` === item.host).id).id);
      else if (item.kind === 'sticker') flow.stick(firstIn('choosing')?.id, item.data.picture);
    };
  }
  // Taps on the big teeth (the doctor brushes) and on the sticker dispenser (the three stickers appear).
  function use(station) {
    if (station.id === 'tooth-model') {
      // One tooth for both chairs: the first waiting patient is brushed; if one is being brushed, wait for them.
      const next = scrubbing() ? null : chairs.find(entry => flow.onChair(entry.id)?.state === 'brush');
      if (next) { next.plaque?.dirty(); flow.startBrush(next.id); }
      else if (!scrubbing() && !chairs.some(entry => flow.onChair(entry.id)?.state === 'brush')) furniture.toggleToothGlow();
      return true;
    }
    if (station.id === 'sticker-dispenser') { const visit = firstIn('sticker'); if (visit) flow.openStickers(visit.id); return true; }
    return false;
  }
  furniture.setUseHandler?.(use);


  // Arrivals ---------------------------------------------------------------------------------------------
  let retry = 0;
  const benchesReady = () => seats.some(seat => seat.available());
  function tryArrival() {
    const idle = visitors.filter(v => v.status === 'away' && v.cooldown <= 0);
    if (!idle.length) return;
    const map = accessMap();
    if (!map.doorOpen) return;
    const reach = seat => seat.available() && !seat.occupant && seatSpots(seat).some(spot => map.reached(spot.x, spot.z));
    const free = seats.filter(reach);
    const pick = list => pickInteractionSide(list.map(seat => ({ seat, x: seat.object.position.x, z: seat.object.position.z, priority: Math.floor(random() * 3) })), { from: doorPoint }).side?.seat;
    const childPool = idle.filter(v => v.actor.child), adultPool = idle.filter(v => !v.actor.child);
    if (flow.freeSlots >= 2 && childPool.length && adultPool.length && random() < config.pairChance) {
      const pairs = free.flatMap(a => free.filter(b => b.bench === a.bench && b.index === a.index + 1).map(b => [a, b]));
      if (pairs.length) {
        const [first, second] = pairs[Math.floor(random() * pairs.length)];
        const child = childPool[Math.floor(random() * childPool.length)], parent = adultPool[Math.floor(random() * adultPool.length)];
        arrive(child, parent, first, second);
        return;
      }
    }
    const visitor = idle[Math.floor(random() * idle.length)];
    const seat = pick(free.filter(s => s.adult || visitor.actor.child));
    if (seat) arrive(visitor, null, seat);
  }
  function arrive(patient, escort, seat, escortSeat) {
    const visit = flow.arrive({ patient, escort });
    if (!visit) return;
    visit.leaving = false; visit.chair = null; visit.paid = false;
    for (const [member, place, delay] of [[patient, seat, 0], [escort, escortSeat, config.pairDelay]]) {
      if (!member) continue;
      Object.assign(member, { visit, seat: place, status: 'entering', tries: 0, left: false, startIn: delay, role: member === patient ? 'patient' : 'escort' });
      member.failed.clear();
      place.occupant = member;
      if (delay <= 0) startWalking(member);
    }
  }

  // Bubbles -----------------------------------------------------------------------------------------------
  // A picture bubble floats over whatever must be tapped next: the waiting patient, then their doctor, the big
  // tooth, the hand mirror, the sticker dispenser and finally each of the three stickers. One marker per
  // possible place; `want()` says which picture it shows now (null hides it) and `top()` fills the world point
  // just above the thing to tap.
  const panelHeight = props.panel.height;
  const markers = [];
  const addMarker = (name, kinds, want, top) => {
    const bubble = props.bubble(`${name} bubble`, kinds);
    scene.add(bubble);
    markers.push({ bubble, want, top, shown: 0, phase: markers.length });
  };
  const headTop = (object, height, out) => { object.getWorldPosition(out); out.y = height; };
  visitors.forEach(visitor => addMarker(`${name} ${visitor.actor.name}`, ['tooth'],
    () => (visitor.visit?.patient === visitor && visitor.status === 'sitting' && visitor.visit.state === 'waiting' ? 'tooth' : null),
    out => headTop(visitor.actor.visual, (visitor.seatTop ?? .5) + (visitor.actor.bodyHeight ?? 1.6) * .66 + .12, out)));
  staff.forEach((person, i) => addMarker(`${name} ${person.name}`, ['tooth'],
    () => (person.role.job === 'doctor' && flow.onChair(person.role.chair)?.state === 'chair-wait' ? 'tooth' : null),
    out => headTop(person.root, (person.bodyHeight ?? 1.75) + .1, out)));
  chairs.forEach(chair => addMarker(`${name} tooth ${chair.id}`, ['tooth'],
    () => (flow.onChair(chair.id)?.state === 'brush' && !scrubbing() && chairs.find(entry => flow.onChair(entry.id)?.state === 'brush') === chair ? 'tooth' : null),
    out => headTop(chair.tooth.object, 1.35, out)));
  chairs.forEach(chair => addMarker(`${name} mirror ${chair.id}`, ['mirror'],
    () => (flow.onChair(chair.id)?.state === 'mirror' ? 'mirror' : null),
    out => { const item = itemOf('mirror', chair); item.group.getWorldPosition(out); out.y += .3; }));
  addMarker(`${name} dispenser`, ['stickers'], () => (firstIn('sticker') ? 'stickers' : null),
    out => headTop(byId.get('sticker-dispenser').object, 1.7, out));
  furniture.items.filter(item => item.kind === 'sticker').forEach(item => addMarker(`${name} ${item.id}`, [`sticker-${item.data.picture}`],
    () => (firstIn('choosing') ? `sticker-${item.data.picture}` : null),
    out => { item.group.getWorldPosition(out); out.y += .75; }));
  const topPoint = new THREE.Vector3();
  function updateMarkers(dt) {
    const time = performance.now() / 400;
    for (const marker of markers) {
      const kind = marker.want();
      if (kind) marker.bubble.userData.setKind(kind);
      const target = kind ? 1 : 0;
      marker.shown += Math.max(-dt * 6, Math.min(dt * 6, target - marker.shown));
      if (reducedMotion()) marker.shown = target;
      marker.bubble.visible = marker.shown > .01;
      if (!marker.bubble.visible) continue;
      marker.top(topPoint);
      const bob = reducedMotion() ? 0 : Math.sin(time + marker.phase) * .03;
      marker.bubble.position.set(topPoint.x, topPoint.y + panelHeight / 2 + .17 + bob, topPoint.z);
      marker.bubble.rotation.x = -.5;
      marker.bubble.scale.setScalar(.001 + marker.shown);
    }
  }
  // While the stickers are offered they grow and bob so a child can tap them easily.
  function updateStickers() {
    const offer = !!firstIn('choosing');
    for (const item of furniture.items) {
      if (item.kind === 'sticker') item.group.scale.setScalar(offer ? 1.6 + (reducedMotion() ? 0 : .08 * Math.sin(performance.now() / 250)) : 1);
      item.proxy.visible = item.kind !== 'toothbrush' && relevant[item.kind](item);
    }
  }

  function update(dt, viewer) {
    syncSeats();
    if (!flow.inside && !flow.completedCount && !(benchesReady() && chairs.some(chair => chair.seat.available()))) flow.restart();
    flow.update(dt);
    retry -= dt;
    if (flow.arrivalDue && retry <= 0) { retry = .8; tryArrival(); }
    for (const visitor of visitors) {
      const { actor, visit } = visitor;
      if (visitor.status === 'away') visitor.cooldown -= dt;
      if (visitor.status === 'entering' && visitor.startIn > 0 && (visitor.startIn -= dt) <= 0) startWalking(visitor);
      if (visitor.walk) stepWalk(visitor, dt);
      else if (visitor.status === 'seat-wait' && (visitor.retry -= dt) <= 0) goSit(visitor, visitor.seat);
      else if (visitor.status === 'leaving' && visitor.pending && !actor.root.userData.activity && (visitor.retry -= dt) <= 0) {
        visitor.pending = false;
        proceed(visitor);
      } else if (visitor.status === 'waiting-pay' && visit?.paid) leaveRoom(visitor);
      else if (visitor.status === 'sitting') {
        const activity = actor.root.userData.activity;
        if (activity === visitor.seat?.activity) {
          if (visit.patient === visitor && visit.state === 'entering') flow.seated(visit.id);
          else if (visit.patient === visitor && visit.state === 'to-chair' && visitor.seat.kind === 'chair') flow.inChair(visit.id);
        } else if (!activity) giveUp(visitor);   // the bench or chair was moved or turned away
      }
    }
    // A patient whose chair has gone down stands up and leaves.
    for (const visit of flow.visits) {
      if (visit.state === 'lowering' && furniture.chairLift(visit.chair) < .02) depart(visit, { pay: true });
    }
    updateScrub();
    const scrubVisit = flow.visits.find(visit => visit.state === 'scrubbing');
    if (scrubVisit) chairOf(scrubVisit.chair)?.plaque?.set(scrubVisit.progress);
    updateStickers();
    updateMarkers(dt);
    updateMirror();
    spill.update(dt);
  }

  const spill = createFloorSpill(THREE, {
    scene, template, placement, reducedMotion, random, delay: config.stainDelay, id: 'teeth-floor-stain',
    blocked: spot => Math.hypot(spot.x - doorPoint.x, spot.z - doorPoint.z) < 1.5,
  });

  // A bench or exam chair that is moved or turned gives up its seats.
  function cancel(station) {
    for (const seat of allSeats) if (seat.furniture === station) engine.cancel(seat);
  }
  function reset() {
    flow.reset();
    for (const visitor of visitors) {
      if (visitor.walk) placement.register(visitor.actor.root, visitor.actor.radius);
      removeSticker(visitor);
      Object.assign(visitor, { walk: null, startIn: 0, visit: null, seat: null, status: 'away', shown: 0, cooldown: 0, left: false, pending: false });
      visitor.actor.root.visible = false;
      visitor.actor.root.position.copy(doorPoint);
    }
    for (const seat of allSeats) seat.occupant = null;
    for (const chair of chairs) { chair.plaque?.dirty(); closeExam(chair); }
    heldMirror.visible = false;
    bill.visible = false;
    spill.restoreState(null);
    showScrub(null, false);
    for (const chair of chairs) { showMirrorItem(chair, false); const brush = itemOf('toothbrush', chair); if (brush) brush.group.visible = true; }
  }

  return { update, cancel, reset, flow, seats: allSeats, tapTargets: [...patientTargets, ...staffTargets, spill.tapTarget], patientTargets, staffTargets, spill, chairs, staffRoles: staff.map(person => person.role),
    patientIndex: visitor => visitors.indexOf(visitor) };
}
