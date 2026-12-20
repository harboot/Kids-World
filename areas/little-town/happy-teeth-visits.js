import { pickInteractionSide } from '../../core/shop/access.js';
import { createFloorSpill } from '../../core/room/floor-spill.js';
import { createServiceProps } from './burger-shop-service-props.js';
import { createShopWalker } from '../../core/shop/walker.js';
import { createCarry } from '../../core/shop/carry.js';
import { createBubblePool, chooseWishes } from '../../core/shop/speech-bubbles.js';
import { createCounterPayment } from '../../core/shop/payment.js';
import { chooseArrival } from '../../core/shop/arrivals.js';
import { createClinicFlow } from './happy-teeth-flow.js';
import { createStickerModel, createHandMirrorModel, createToothBrushModel } from './happy-teeth-items.js';
import { teethBubblePictures } from './happy-teeth-bubbles.js';
import { teethLayout } from './happy-teeth-layout.js';
import { happyTeethConfig as config } from './happy-teeth-config.js';
import { createSceneKit } from '../../core/scene-kit.js';

// The patient half of Happy Teeth. Ten people form a pool; children can arrive with a parent.
// In normal play the coordinator advances every check-up, including payment and cleanup.
// The manual tap sequence is kept only for the layout/authoring option. Bubbles indicate
// waiting patients; optional tap surprises never decide whether a patient receives care.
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

export function createHappyTeethVisits(THREE, { scene, sceneId, engine, template, placement, stations, furniture, actors, staff = [], doorPoint, random, reducedMotion = () => false, name = 'Happy Teeth', audio = null, automatic = false }) {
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
  const { accessMap, reached, routeTo, walkPath, walkTo, stepWalk } = walker;
  const membersOf = visit => [visit.patient, visit.escort].filter(Boolean);
  const world = new THREE.Vector3();

  const seatSpots = seat => seat.approaches.map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(seat.object.quaternion).add(seat.object.position));

  // Entering -----------------------------------------------------------------------------------------
  function startWalking(visitor) {
    const { actor } = visitor;
    actor.root.position.copy(outside);
    actor.root.rotation.y = Math.PI / 2;
    actor.root.visible = true;
    audio?.play('door', doorPoint);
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
  // Paying at the reception desk (core/shop/payment.js): the bill travels to the register at the desk's left end.
  const deskOffsets = ({ halfZ }) => { const z = halfZ + .55; return [[-.6, z], [-.15, z], [.35, z], [-.6, z + .5], [.1, z + .5]]; };
  const payment = createCounterPayment(THREE, scene, {
    engine, walker, counter: desk, seconds: config.paySeconds, offsets: deskOffsets,
    bill: out => out.set(-0.65, .99, 0).applyQuaternion(desk.object.quaternion).add(desk.object.position),
    // The cashier reaches out for the money when the bill arrives.
    onReceive: () => { audio?.play('cash', desk.object); staff.find(person => person.role.job === 'register')?.root.userData.react?.('serve'); },
  });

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
    payment.pay(visitor, {
      give: () => { visit.paid = true; leaveRoom(visitor); },
      retry: seconds => { visitor.pending = true; visitor.retry = seconds; },
    });
  }
  // The other person of a pair stands near the desk until the payment is done.
  function waitAtDesk(visitor) {
    visitor.tries++;
    const route = desk.object.visible && visitor.tries <= 12 ? routeTo(visitor, payment.spots(deskOffsets(desk.footprint).slice(2))) : null;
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
    // Walled in: vanish on the spot (never teleport or walk through furniture).
    if (visitor.tries > 8) { visitor.pending = false; vanish(visitor); }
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

  // Everything that relocates travels slowly (core/shop/carry.js) and never appears somewhere else suddenly: the
  // tooth brush goes from its cart to the big tooth, the mirror to the patient's face, a sticker to the shirt.
  const carry = createCarry(THREE, scene, { reducedMotion, seconds: config.carrySeconds, audio });
  const itemOf = (kind, chair) => furniture.items.find(item => item.kind === kind && item.host === `tool-table-${chair.id.slice(-1)}`);
  const tmpQuat = new THREE.Quaternion(), tmpPoint = new THREE.Vector3();
  const rotX = angle => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle);
  const brushTilt = rotX(-Math.PI / 2), stickerTilt = rotX(Math.PI / 2);
  const worldQuat = (object, out) => object.getWorldQuaternion(out);
  const homeQuat = item => out => worldQuat(item.group, out);
  const homePoint = item => out => item.group.getWorldPosition(out);

  // Stickers on the shirt: about as wide as the chest. The model faces +Y; turned to face forward on the chest socket.
  const stickerModels = {};
  function stickerFor(picture) { return (stickerModels[picture] ??= createStickerModel(THREE, kit, picture)).clone(true); }
  const chestOf = visitor => visitor.actor.rig.sockets.get('chest');
  const stickerScale = visitor => .23 * (visitor.actor.bodyHeight ?? 1.6) / .5;
  function removeSticker(visitor) { visitor.sticker?.removeFromParent(); visitor.sticker = null; }
  // The chosen sticker is copied off the dispenser and flies to the chest, then sticks.
  function sendSticker(visitor, picture) {
    removeSticker(visitor);
    const item = furniture.items.find(entry => entry.kind === 'sticker' && entry.data.picture === picture);
    const sticker = stickerFor(picture), chest = chestOf(visitor), scale = stickerScale(visitor);
    item.group.getWorldPosition(tmpPoint);
    worldQuat(item.group, sticker.quaternion);
    sticker.scale.setScalar(item.scaleNow ?? 1);
    carry.fly(sticker, tmpPoint, out => chest.localToWorld(out.set(0, .01, .04)),
      () => {
        if (!visitor.visit) return;
        audio?.play('sticker', sticker);
        sticker.scale.setScalar(scale);
        sticker.rotation.set(Math.PI / 2, 0, 0);
        sticker.position.set(0, .01, .04);
        chest.add(sticker);
        visitor.sticker = sticker;
      },
      { arc: .5, keep: true, quaternion: out => worldQuat(chest, out).multiply(stickerTilt), scale: () => scale * chest.getWorldScale(tmpPoint).x });
  }

  // The mirror the patient holds up in front of their face.
  const heldMirror = createHandMirrorModel(THREE, kit);
  heldMirror.name = 'Held hand mirror';
  heldMirror.visible = false;
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0));
  const mirrorTilt = new THREE.Quaternion().setFromRotationMatrix(basis), yawQuat = new THREE.Quaternion();
  let mirrorHolder = null;     // the patient who holds the mirror once it arrived
  const mirrorScale = actor => Math.max(.6, (actor.bodyHeight ?? 1.6) / 1.8);
  function mirrorSpot(actor, out) {
    actor.rig.joints.get('head').getWorldPosition(out);
    const yaw = actor.root.rotation.y;
    return out.set(out.x + Math.sin(yaw) * .42, out.y - .02, out.z + Math.cos(yaw) * .42);
  }
  const mirrorPose = (actor, out) => out.copy(yawQuat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, actor.root.rotation.y)).multiply(mirrorTilt);
  function sendMirror(visit, chair) {
    const item = itemOf('mirror', chair), { actor } = visit.patient;
    item.group.visible = false;
    carry.cancel(heldMirror);
    item.group.getWorldPosition(tmpPoint);
    worldQuat(item.group, heldMirror.quaternion);
    heldMirror.scale.setScalar(1);
    heldMirror.visible = true;
    carry.fly(heldMirror, tmpPoint, out => mirrorSpot(actor, out), () => { mirrorHolder = visit.patient; audio?.play('mirror-shine', heldMirror); },
      { arc: .5, keep: true, quaternion: out => mirrorPose(actor, out), scale: () => mirrorScale(actor) });
  }
  function returnMirror(chair) {
    const item = itemOf('mirror', chair);
    mirrorHolder = null;
    carry.cancel(heldMirror);
    carry.fly(heldMirror, heldMirror.position.clone(), homePoint(item), () => { heldMirror.visible = false; item.group.visible = true; },
      { arc: .5, keep: true, quaternion: homeQuat(item), scale: () => 1 });
  }
  function holdMirror() {
    if (!mirrorHolder) return;
    const { actor } = mirrorHolder;
    mirrorSpot(actor, heldMirror.position);
    mirrorPose(actor, heldMirror.quaternion);
  }

  // Exam chair (its lamp is part of the chair) and the one big tooth for both chairs ------------------------------------------------------------------
  const setOn = (station, on) => { if (station && station.on !== undefined && station.on !== on) station.toggle(); };
  function openExam(chair) { setOn(chair.station, true); }
  function closeExam(chair) { setOn(chair.station, false); }

  // The tooth brush of a chair's tool cart travels to the big tooth while the doctor brushes, wiggles there and
  // travels back when the tooth sparkles. Only one chair brushes at a time (the other waits).
  const scrubBrushes = new Map(chairs.map(chair => {
    const brush = createToothBrushModel(THREE, kit);
    brush.name = 'Scrubbing tooth brush ' + chair.id;
    brush.visible = false;
    return [chair, { model: brush, at: false }];
  }));
  function scrubSpot(chair, out) { return chair.tooth.model.localToWorld(out.set(0, .95, .66)); }
  const scrubPose = (chair, out) => worldQuat(chair.tooth.object, out).multiply(brushTilt);
  function sendBrush(chair) {
    const item = itemOf('toothbrush', chair), entry = scrubBrushes.get(chair);
    item.group.visible = false;
    carry.cancel(entry.model);
    item.group.getWorldPosition(tmpPoint);
    worldQuat(item.group, entry.model.quaternion);
    entry.model.scale.setScalar(1);
    entry.model.visible = true;
    carry.fly(entry.model, tmpPoint, out => scrubSpot(chair, out), () => { entry.at = true; },
      { arc: .6, keep: true, quaternion: out => scrubPose(chair, out), scale: () => 1.3 });
  }
  function returnBrush(chair) {
    const item = itemOf('toothbrush', chair), entry = scrubBrushes.get(chair);
    entry.at = false;
    carry.cancel(entry.model);
    carry.fly(entry.model, entry.model.position.clone(), homePoint(item), () => { entry.model.visible = false; item.group.visible = true; },
      { arc: .6, keep: true, quaternion: homeQuat(item), scale: () => 1 });
  }
  // While the doctor brushes the big tooth, a soft scrub stroke sounds a few times a second.
  let scrubClock = 0;
  function updateScrub(dt) {
    scrubClock -= dt;
    if (scrubClock <= 0 && scrubbing()) { scrubClock = .3; const chair = chairs.find(entry => scrubBrushes.get(entry).at); if (chair) audio?.play('scrub', chair.tooth.object); }
    const t = performance.now() / 1000, wiggle = reducedMotion() ? 0 : Math.sin(t * 16);
    for (const chair of chairs) {
      const entry = scrubBrushes.get(chair);
      if (!entry.at) continue;
      scrubSpot(chair, entry.model.position);
      entry.model.position.add(tmpPoint.set(.12 * wiggle, .05 * Math.sin(t * 9), 0).applyQuaternion(chair.tooth.object.quaternion));
      scrubPose(chair, entry.model.quaternion);
      entry.model.rotateZ(.12 * wiggle);
    }
  }
  // A few seconds after the tooth sparkles the plaque comes back, ready for the next patient.
  let dirtyIn = 0;
  function updateDirty(dt) {
    if (dirtyIn <= 0 || scrubbing()) return;
    dirtyIn -= dt;
    if (dirtyIn <= 0) for (const chair of chairs) chair.plaque?.dirty();
  }
  const scrubbing = () => flow.visits.some(visit => visit.state === 'scrubbing');

  flow.subscribe(event => {
    const { visit } = event;
    const chair = visit.chair && chairOf(visit.chair);
    if (event.type === 'call') startToChair(visit);
    else if (event.type === 'exam') openExam(chair);
    else if (event.type === 'brush') { chair.plaque?.dirty(); sendBrush(chair); }
    else if (event.type === 'brush-done') { audio?.play('sparkle', chair.tooth.object); returnBrush(chair); chair.plaque?.set(1); chair.plaque?.sparkle(config.sparkleSeconds); dirtyIn = config.plaqueBackSeconds; }
    else if (event.type === 'mirror') sendMirror(visit, chair);
    else if (event.type === 'mirror-end') returnMirror(chair);
    else if (event.type === 'stick') sendSticker(visit.patient, event.picture);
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
  const freeChair = () => flow.freeChairs(id => { const rec = chairOf(id); return rec.seat.available() && rec.station.object.visible; })[0];
  const reactOf = person => person.actor.root.userData.react?.('no');
  const patientTargets = visitors.map((visitor, i) => {
    const height = visitor.actor.bodyHeight ?? 1.6;
    hit(visitor.actor.root, 'Patient hit area', [.8, height * .95, .8], height * .5);
    return {
      id: `teeth-patient-${i + 1}`, sceneId, object: visitor.actor.root, enabled: () => true,
      onTap() {
        if (automatic) { visitor.actor.root.userData.react?.('wave'); audio?.play('sparkle', visitor.actor.root); return; }
        const visit = visitor.visit;
        if (!visit || visit.patient !== visitor || visit.state !== 'waiting' || visitor.status !== 'sitting') return;
        const chair = freeChair();
        if (!chair || !flow.call(visit.id, chair)) reactOf(visitor);
      },
    };
  });
  const staffTargets = staff.map((person, i) => {
    hit(person.root, 'Staff hit area', [.8, 1.7, .8], .85);
    return {
      id: `teeth-staff-${i + 1}`, sceneId, object: person.root, enabled: () => true,
      onTap() { if (automatic) { person.root.userData.react?.('wave'); audio?.play('sparkle', person.root); return; } if (person.role?.chair) flow.startExam(person.role.chair); else person.root.userData.react?.('serve'); },
    };
  });
  // Tools on the carts and dispenser are tapped only while they are the next step; their hit box is on only then.
  const items = furniture.items;
  const firstIn = state => flow.visits.filter(visit => visit.state === state).sort((a, b) => a.id - b.id)[0];
  const chairOfItem = item => chairs.find(chair => `tool-table-${chair.id.slice(-1)}` === item.host);
  const relevant = {
    mirror: item => flow.onChair(chairs.find(chair => `tool-table-${chair.id.slice(-1)}` === item.host)?.id)?.state === 'mirror',
    sticker: () => !!firstIn('choosing'),
    toothbrush: item => { const chair = chairOfItem(item); return !!chair && !scrubbing() && flow.onChair(chair.id)?.state === 'brush'; },
  };
  for (const item of items) {
    const { target } = item;
    target.enabled = () => relevant[item.kind](item);
    target.onTap = () => {
      if (item.kind === 'mirror') flow.showMirror(flow.onChair(chairs.find(chair => `tool-table-${chair.id.slice(-1)}` === item.host).id).id);
      else if (item.kind === 'toothbrush') { const chair = chairOfItem(item); if (chair && relevant.toothbrush(item)) { chair.plaque?.dirty(); flow.startBrush(chair.id); } }
      else if (item.kind === 'sticker') flow.stick(firstIn('choosing')?.id, item.data.picture);
    };
  }
  // Taps on the big teeth (the doctor brushes) and on the sticker dispenser (the three stickers appear).
  function use(station) {
    if (station.id === 'tooth-model') {
      // The big tooth is not a game step (the tooth brush on the cart is); outside a brushing it only lights up.
      if (!scrubbing() && !chairs.some(entry => flow.onChair(entry.id)?.state === 'brush')) furniture.toggleToothGlow();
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
    const reach = seat => seat.available() && !seat.occupant && seatSpots(seat).some(spot => reached(map, spot.x, spot.z));
    const free = seats.filter(reach);
    const pick = list => pickInteractionSide(list.map(seat => ({ seat, x: seat.object.position.x, z: seat.object.position.z, priority: Math.floor(random() * 3) })), { from: doorPoint }).side?.seat;
    // A child sometimes comes with a parent: they take two neighbouring seats on one bench; adults avoid the child bench.
    const arrival = chooseArrival({
      idle, free, freeSlots: flow.freeSlots, pairChance: config.pairChance, random, pickSeat: pick,
      canSeat: (visitor, seat) => seat.adult || visitor.actor.child,
      pairMembers: list => {
        const kids = list.filter(v => v.actor.child), adults = list.filter(v => !v.actor.child);
        return kids.length && adults.length ? [kids[Math.floor(random() * kids.length)], adults[Math.floor(random() * adults.length)]] : null;
      },
      pairSeats: list => {
        const pairs = list.flatMap(a => list.filter(b => b.bench === a.bench && b.index === a.index + 1).map(b => [a, b]));
        return pairs.length ? pairs[Math.floor(random() * pairs.length)] : null;
      },
    });
    if (arrival) arrive(arrival.members[0], arrival.members[1] ?? null, arrival.seats[0], arrival.seats[1]);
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
  // A picture bubble floats over whatever must be tapped next. A pool of `maxBubbles` is shared (core/shop/
  // speech-bubbles.js); each frame the wishes are ranked: the next step of patients already in the clinic, oldest
  // visit first (doctor, big tooth, mirror, dispenser, then each of the three stickers), then waiting patients.
  // Everything without a bubble stays tappable. `top(out)` fills the world point just above the thing to tap.
  const bubblePool = createBubblePool(THREE, scene, { bubbles: props.bubbles, size: config.maxBubbles + 1, name, only: Object.keys(teethBubblePictures), reducedMotion, audio });
  const headTop = (object, height, out) => { object.getWorldPosition(out); out.y = height; };
  function wishes() {
    // Bubbles belong to patients only (a tooth over each patient who waits on a bench); the next thing to tap is shown by the hand guide.
    const waiting = [];
    for (const visit of [...flow.visits].sort((a, b) => a.id - b.id)) {
      if (visit.state !== 'waiting' || visit.patient.status !== 'sitting') continue;
      const { actor } = visit.patient, visitor = visit.patient;
      waiting.push({ key: `patient:${visit.id}`, kind: 'tooth', top: out => headTop(actor.visual, (visitor.seatTop ?? .5) + (actor.bodyHeight ?? 1.6) * .66 + .12, out) });
    }
    return chooseWishes([{ wishes: waiting }], config.maxBubbles);
  }
  // While the stickers are offered they grow smoothly (and bob) so a child can tap them easily; afterwards they shrink back.
  function updateStickers(dt) {
    const offer = !!firstIn('choosing');
    for (const item of furniture.items) {
      if (item.kind === 'sticker') {
        const goal = offer ? 1.6 + (reducedMotion() ? 0 : .08 * Math.sin(performance.now() / 250)) : 1;
        item.scaleNow = reducedMotion() ? goal : (item.scaleNow ?? 1) + (goal - (item.scaleNow ?? 1)) * Math.min(1, dt * 5);
        item.group.scale.setScalar(item.scaleNow);
      }
      item.proxy.visible = automatic ? item.group.visible : relevant[item.kind](item);
    }
  }

  // The equipment is shared: do not start a new brushing or mirror animation
  // until the previous prop has returned to its cart.
  let autoClock = 0, spillClock = 3, choiceClock = 0;
  function advanceClinic(dt) {
    const choosing = firstIn('choosing');
    choiceClock = choosing ? choiceClock + dt : 0;
    if ((autoClock -= dt) > 0) return;
    autoClock = .4;
    const waiting = firstIn('waiting'), free = freeChair();
    if (waiting && free && waiting.patient.status === 'sitting') flow.call(waiting.id, free);
    const exam = firstIn('chair-wait');
    if (exam) flow.startExam(exam.chair);
    const brush = firstIn('brush');
    if (brush && !scrubbing() && ![...scrubBrushes.values()].some(entry => entry.model.visible)) flow.startBrush(brush.chair);
    const mirror = firstIn('mirror');
    if (mirror && !heldMirror.visible) flow.showMirror(mirror.id);
    if (choosing && choiceClock >= 1.2) {
      const pictures = ['star', 'heart', 'tooth'];
      flow.stick(choosing.id, pictures[(choosing.id - 1) % pictures.length]);
      choiceClock = 0;
    } else if (!choosing) {
      const sticker = firstIn('sticker');
      if (sticker) flow.openStickers(sticker.id);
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
    if (automatic) advanceClinic(dt);
    updateScrub(dt);
    updateDirty(dt);
    const scrubVisit = flow.visits.find(visit => visit.state === 'scrubbing');
    if (scrubVisit) chairOf(scrubVisit.chair)?.plaque?.set(scrubVisit.progress);
    carry.update(dt);
    holdMirror();
    updateStickers(dt);
    bubblePool.update(dt, wishes());
    spill.update(dt);
    if (automatic) {
      if (spill.tapTarget.object.visible && spill.tapTarget.enabled()) {
        if ((spillClock -= dt) <= 0) { spill.tapTarget.onTap(); spillClock = 3; }
      } else spillClock = 3;
    }
  }

  const spill = createFloorSpill(THREE, {
    scene, template, placement, reducedMotion, random, delay: config.stainDelay, inset: config.stainInset, id: 'teeth-floor-stain', audio,
    blocked: spot => Math.hypot(spot.x - doorPoint.x, spot.z - doorPoint.z) < 1.5,
  });

  // A bench or exam chair that is moved or turned gives up its seats.
  function cancel(station) {
    for (const seat of allSeats) if (seat.furniture === station) engine.cancel(seat);
  }
  function reset() {
    flow.reset();
    dirtyIn = 0;
    autoClock = choiceClock = 0; spillClock = 3;
    for (const visitor of visitors) {
      if (visitor.walk) placement.register(visitor.actor.root, visitor.actor.radius);
      removeSticker(visitor);
      Object.assign(visitor, { walk: null, startIn: 0, visit: null, seat: null, status: 'away', shown: 0, cooldown: 0, left: false, pending: false });
      visitor.actor.root.visible = false;
      visitor.actor.root.position.copy(doorPoint);
    }
    for (const seat of allSeats) seat.occupant = null;
    for (const chair of chairs) { chair.plaque?.dirty(); closeExam(chair); }
    payment.reset();
    spill.restoreState(null);
    carry.clear();
    bubblePool.reset();
    mirrorHolder = null;
    heldMirror.visible = false;
    for (const entry of scrubBrushes.values()) { entry.at = false; entry.model.visible = false; }
    for (const item of furniture.items) { item.group.visible = true; if (item.kind === 'sticker') item.scaleNow = 1; }
  }

  return { update, cancel, reset, flow, seats: allSeats, tapTargets: [...patientTargets, ...staffTargets, spill.tapTarget], patientTargets, staffTargets, spill, chairs, staffRoles: staff.map(person => person.role),
    patientIndex: visitor => visitors.indexOf(visitor) };
}
