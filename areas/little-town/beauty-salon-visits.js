import { pickInteractionSide } from '../../core/shop/access.js';
import { createFloorSpill } from '../../core/room/floor-spill.js';
import { createServiceProps } from './burger-shop-service-props.js';
import { createShopWalker } from '../../core/shop/walker.js';
import { createCarry } from '../../core/shop/carry.js';
import { createBubblePool, chooseWishes } from '../../core/shop/speech-bubbles.js';
import { createCounterPayment } from '../../core/shop/payment.js';
import { chooseArrival } from '../../core/shop/arrivals.js';
import { createSalonFlow } from './beauty-salon-flow.js';
import { salonBubblePictures } from './beauty-salon-bubbles.js';
import { hairStyles, hairStyleOrder } from './beauty-salon-items.js';
import { salonLayout } from './beauty-salon-layout.js';
import { beautySalonConfig as config } from './beauty-salon-config.js';
import { createSceneKit } from '../../core/scene-kit.js';

// The customer half of the Beauty Salon. Ten people form a pool; the random arrival clock of beauty-salon-flow.js sends
// them in through the door one by one (a child sometimes with a parent) to a free waiting seat. A picture bubble always
// floats over what must be tapped next (see Bubbles below): tap the customer and they walk to a free swivel chair; tap
// their hairdresser (the customer goes to the wash chair, the hair is lathered and rinsed, and they walk back); tap the
// comb trolley (the hairdresser combs the hair tidy); tap one of the three accessory rows on the rack (the accessory
// flies to the hair and the hairstyle changes); tap the styling mirror (the chair turns to it and the customer smiles).
// Then the customer, or the parent of a child, pays at the reception desk and leaves through the door. Nothing here
// scores, penalises or times the player, and there is no dragging.
const benchSeats = {
  'bench-a': { xs: [-0.667, 0, 0.667], top: 0.545, half: 1.0, adult: true },
  'bench-b': { xs: [-0.667, 0, 0.667], top: 0.545, half: 1.0, adult: true },
  'child-seat': { xs: [-0.25, 0.25], top: 0.385, half: 0.5, adult: false },
};
const swivelIds = ['swivel-chair-a', 'swivel-chair-b'];
const chairSeatTop = 0.6, washSeatTop = 0.6;
const exitDistance = 1.6;
const walkOver = new Set(['floor-mat']);
const washSpots = [[-0.85, -0.2], [0.85, -0.2], [-0.85, 0.35], [0.85, 0.35]];

export function createBeautySalonVisits(THREE, { scene, sceneId, engine, template, placement, stations, furniture, actors, staff = [], doorPoint, random, reducedMotion = () => false, name = 'Beauty Salon', audio = null }) {
  const kit = createSceneKit(THREE, scene, { flatShading: true });
  const props = createServiceProps(THREE, scene, { pictures: salonBubblePictures });
  const byId = new Map(stations.map(station => [station.id, station]));
  const outside = new THREE.Vector3(-salonLayout.width / 2 - exitDistance, 0, doorPoint.z);
  const chairIds = swivelIds.filter(id => byId.has(id));
  const flow = createSalonFlow({
    chairs: chairIds, maxInside: Math.min(config.maxInside, actors.length), gap: config.arrivalGap, firstGap: [config.firstCustomer, config.firstCustomer],
    foamSeconds: config.foamSeconds, rinseSeconds: config.rinseSeconds, combSeconds: config.combSeconds, styleSeconds: config.styleSeconds,
    mirrorSeconds: config.mirrorSeconds, finishSeconds: config.finishSeconds, random,
  });

  // Seats --------------------------------------------------------------------------------------------
  // One virtual station per seat (waiting-seat slot, swivel chair or the wash chair); it follows its furniture.
  // Stations are reserved by the activity engine one person at a time, so a bench takes up to three people.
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
    const seat = {
      id: `${id}:seat`, kind: 'chair', furniture: station, chair: id, object, offset, footprint: station.footprint, occupant: null, top: chairSeatTop, activity: 'salon',
      approaches: [[0, 1.45], [-0.7, 1.4], [0.7, 1.4], [-1.3, 0.5], [1.3, 0.5], [-1.3, -0.3], [1.3, -0.3]],
      action: spot => ({ kind: 'salon', seat: chairSeatTop, seatSide: 0, seatZ: 0.04, approaches: [spot] }),
      available: () => station.object.visible && station.available(),
    };
    return { id, station, seat };
  });
  const chairOf = id => chairs.find(chair => chair.id === id);
  // The wash chair: its seat for the customer, and a post beside the basin for the hairdresser.
  const washStation = byId.get('wash-chair');
  const washSeat = washStation && (() => {
    const { object, offset } = virtual('wash-chair seat', washStation);
    return {
      id: 'wash-chair:seat', kind: 'wash', furniture: washStation, object, offset, footprint: washStation.footprint, occupant: null, top: washSeatTop, activity: 'wash',
      approaches: [[0, 1.55], [-0.8, 1.2], [0.8, 1.2], [-1.0, 0.2], [1.0, 0.2]],
      action: spot => ({ kind: 'wash', seat: washSeatTop, seatSide: 0, seatZ: 0.34, approaches: [spot] }),
      available: () => washStation.object.visible && washStation.available(),
    };
  })();
  const washPost = washStation && virtual('wash-chair post', washStation);
  if (washPost) Object.assign(washPost, { id: 'wash-post', footprint: washStation.footprint, available: () => washStation.object.visible && washStation.available() });
  const allSeats = [...seats, ...chairs.map(chair => chair.seat), ...(washSeat ? [washSeat] : [])];
  function syncSeats() {
    for (const seat of allSeats) {
      const { object, furniture: source, offset } = seat;
      object.position.set(offset[0], 0, offset[1]).applyQuaternion(source.object.quaternion).add(source.object.position);
      object.quaternion.copy(source.object.quaternion);
      object.updateMatrixWorld(true);
    }
    if (washPost) {
      washPost.object.position.copy(washStation.object.position);
      washPost.object.quaternion.copy(washStation.object.quaternion);
      washPost.object.updateMatrixWorld(true);
    }
  }
  syncSeats();
  const desk = byId.get('reception-desk');
  const trolley = byId.get('comb-trolley');
  const rack = byId.get('accessory-rack');

  // Walking ------------------------------------------------------------------------------------------
  const visitors = actors.map(actor => ({
    actor, status: 'away', cooldown: 0, startIn: 0, visit: null, seat: null, tries: 0, walk: null, shown: 0, left: false,
    role: null, retry: 0, failed: new Set(),
  }));
  const allPeople = [...staff, ...actors];
  const solid = () => stations.filter(s => s.object.visible && !walkOver.has(s.id));
  const walker = createShopWalker(THREE, { template, placement, solid, doorPoint, people: () => allPeople });
  const { accessMap, reached, routeTo, walkPath, walkTo, stepWalk } = walker;
  const membersOf = visit => [visit.patient, visit.escort].filter(Boolean);
  const world = new THREE.Vector3();
  const seatSpots = seat => seat.approaches.map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(seat.object.quaternion).add(seat.object.position));

  // Standing up: when a seated person is released the engine puts them back at their approach spot at once; instead the
  // visual body eases back from the seat over `standSeconds`, so nobody jumps out of a chair.
  const standing = new Map();
  function release(visitor) {
    const { actor } = visitor, offset = actor.visual.position;
    const doing = actor.root.userData.activity;
    if (doing && !doing.startsWith('approach') && offset.lengthSq() > 1e-4) standing.set(visitor, { from: offset.clone(), t: 0 });
    engine.cancelActor(actor.name);
  }
  function updateStanding(dt) {
    for (const [visitor, stand] of standing) {
      stand.t = Math.min(1, stand.t + dt / config.standSeconds);
      const e = stand.t * stand.t * (3 - 2 * stand.t);
      if (visitor.actor.root.userData.activity) { standing.delete(visitor); continue; }
      visitor.actor.visual.position.copy(stand.from).multiplyScalar(1 - e);
      if (stand.t >= 1) standing.delete(visitor);
    }
  }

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
      ...seat.action(seat.approaches[spot]), blendSeconds: config.sitSeconds, names: [actor.name], faceStation: false, seconds: Infinity, manual: true,
      onUpdate: activity => {
        if (seat.kind === 'chair') {
          activity.turnYaw = seat.object.rotation.y + furniture.swivelAngle(seat.chair);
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
  const deskOffsets = ({ halfZ }) => { const z = halfZ + .55; return [[-.95, z], [-.45, z], [.1, z], [-.95, z + .5], [-.2, z + .5]]; };
  const payment = createCounterPayment(THREE, scene, {
    engine, walker, counter: desk, seconds: config.paySeconds, offsets: deskOffsets,
    bill: out => out.set(-0.95, 1.12, 0).applyQuaternion(desk.object.quaternion).add(desk.object.position),
    // The cashier reaches out for the money when the bill arrives.
    onReceive: () => { audio?.play('cash', desk.object); staff.find(person => person.role.job === 'register')?.root.userData.react?.('serve'); },
  });

  // Ends the whole visit's stay: everyone stands up, the payer pays, then all walk out.
  function depart(visit, { pay = false } = {}) {
    if (!visit || visit.leaving) return;
    visit.leaving = true;
    flow.leave(visit.id);
    const chair = visit.chair && chairOf(visit.chair);
    if (chair) furniture.setSwivel(chair.id, false);
    stopWash(visit);
    visit.paid = !(pay && desk?.object.visible);
    visit.payer = visit.escort ?? visit.patient;
    for (const member of membersOf(visit)) {
      if (member.preen) endPreen(member);
      member.status = 'leaving'; member.tries = 0; member.retry = 0; member.pending = false;
      if (member.seat) { member.seat.occupant = null; member.seat = null; }
      release(member);
      proceed(member);
    }
  }
  // A single person walks out (their seat was moved while the customer is at the chair).
  function leaveAlone(visitor) {
    const visit = visitor.visit;
    if (visit && visit.escort === visitor) visit.escort = null;
    visitor.left = true;
    visitor.status = 'leaving';
    visitor.tries = 0;
    if (visitor.seat) { visitor.seat.occupant = null; visitor.seat = null; }
    release(visitor);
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
    actor.resetLook?.();
    visitor.visit = visitor.seat = null;
    visitor.status = 'away';
    visitor.left = false;
    visitor.cooldown = config.leaveCooldown[0] + random() * (config.leaveCooldown[1] - config.leaveCooldown[0]);
    if (visit && membersOf(visit).every(member => member.status === 'away' || member.visit !== visit)) flow.gone(visit.id);
  }

  // Props that relocate travel slowly (core/shop/carry.js) and never appear somewhere else suddenly: the comb goes
  // from its trolley to the hair and back, an accessory from the rack to the head.
  const carry = createCarry(THREE, scene, { reducedMotion, seconds: config.carrySeconds, audio });
  const tmpPoint = new THREE.Vector3(), tmpQuat = new THREE.Quaternion(), tmpEuler = new THREE.Euler();
  const yawQuat = new THREE.Quaternion();
  const rotX = angle => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle);
  const combTilt = rotX(Math.PI / 2);
  const headOf = actor => actor.rig.joints.get('head');
  const setOn = (station, on) => { if (station && station.on !== undefined && station.on !== on) station.toggle(); };

  // Wash: the hairdresser of the chair walks to the basin, the customer sits in the wash chair, the hair is lathered
  // (foam grows), then rinsed (the tap runs and the foam shrinks), and both walk back. The wash chair serves one at a time.
  const stylistOf = chairId => staff.find(person => person.role.job === 'stylist' && person.role.chair === chairId);
  const washers = new Map();
  function startWash(visit) {
    const stylist = stylistOf(visit.chair);
    washers.set(visit, stylist);
    if (stylist && washPost) {
      engine.cancelActor(stylist.name);
      engine.requestAction(washPost, {
        kind: 'stylist', names: [stylist.name], approaches: washSpots, preferApproach: true, faceStation: true, seconds: Infinity, manual: true,
        onUpdate: activity => { activity.mode = ['foam', 'rinse'].includes(visit.state) ? 'wash' : ''; },
      }, stylist.name);
    }
    const { patient } = visit;
    if (patient.seat) { patient.seat.occupant = null; patient.seat = null; }
    release(patient);
    patient.status = 'to-seat';
    patient.failed.clear();
    patient.tries = 0;
    furniture.setSwivel(visit.chair, false);
    goSit(patient, washSeat);
  }
  // Everything about the wash ends: the water stops, the foam is gone and the hairdresser goes back to the chair.
  function stopWash(visit) {
    setOn(washStation, false);
    visit.patient.actor.setFoam?.(0);
    const stylist = washers.get(visit);
    washers.delete(visit);
    if (stylist) engine.cancelActor(stylist.name);
  }
  function backToChair(visit) {
    const { patient } = visit;
    if (patient.seat) { patient.seat.occupant = null; patient.seat = null; }
    release(patient);
    patient.status = 'to-seat';
    patient.failed.clear();
    patient.tries = 0;
    goSit(patient, chairOf(visit.chair).seat);
  }
  // The foam grows while the hair is lathered and shrinks while it is rinsed; the tap runs only during the rinse
  // (a tap on the wash chair meanwhile cannot switch it the wrong way for long).
  function updateWash() {
    for (const visit of flow.visits) {
      if (visit.state === 'foam') { visit.patient.actor.setFoam(Math.min(1, 1 - visit.timer / config.foamSeconds)); setOn(washStation, false); }
      else if (visit.state === 'rinse') { visit.patient.actor.setFoam(Math.max(0, visit.timer / config.rinseSeconds)); setOn(washStation, true); }
    }
  }
  const washing = () => flow.visits.some(visit => ['to-wash', 'foam', 'rinse'].includes(visit.state));

  // The comb flies from the trolley to the customer's hair, strokes through it while the hairdresser combs, and flies back.
  const combItem = { model: furniture.makeComb(), at: null, visit: null };
  combItem.model.visible = false;
  const combScale = actor => Math.max(.55, (actor.bodyHeight ?? 1.6) / 1.8) * .7;
  function combSpot(actor, out, wiggle = 0) {
    headOf(actor).getWorldPosition(out);
    const yaw = actor.root.rotation.y, side = .05 * wiggle;
    return out.set(out.x + Math.sin(yaw) * .16 + Math.cos(yaw) * side, out.y + .12 + Math.abs(wiggle) * .02, out.z + Math.cos(yaw) * .16 - Math.sin(yaw) * side);
  }
  const combPose = (actor, out) => out.copy(yawQuat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, actor.root.rotation.y)).multiply(combTilt);
  const trolleyTop = out => trolley.model.localToWorld(out.set(0, .99, 0));
  function sendComb(visit) {
    const { actor } = visit.patient;
    carry.cancel(combItem.model);
    combItem.visit = visit;
    combItem.at = false;
    trolleyTop(tmpPoint);
    combItem.model.quaternion.identity();
    combItem.model.scale.setScalar(1);
    combItem.model.visible = true;
    carry.fly(combItem.model, tmpPoint, out => combSpot(actor, out), () => { combItem.at = true; },
      { arc: .6, keep: true, quaternion: out => combPose(actor, out), scale: () => combScale(actor) });
  }
  function returnComb() {
    combItem.at = false;
    combItem.visit = null;
    carry.cancel(combItem.model);
    carry.fly(combItem.model, combItem.model.position.clone(), trolleyTop, () => { combItem.model.visible = false; },
      { arc: .6, keep: true, quaternion: out => out.identity().multiply(combTilt), scale: () => 1 });
  }
  let combClock = 0;
  function updateComb(dt) {
    const visit = combItem.visit;
    if (!combItem.at || !visit) return;
    const t = performance.now() / 1000, wiggle = reducedMotion() ? 0 : Math.sin(t * 7);
    combClock -= dt;
    if (combClock <= 0 && visit.state === 'combing') { combClock = .45; audio?.play('comb', combItem.model); }
    const { actor } = visit.patient;
    combSpot(actor, combItem.model.position, wiggle);
    combPose(actor, combItem.model.quaternion);
    // The puffed-up hair is smoothed away while the comb goes through it.
    if (visit.state === 'combing') actor.setPuff(Math.max(0, visit.timer / config.combSeconds), config.messyHair);
  }

  // An accessory copy flies from its row on the rack to the head, then sits on the hair; the hairstyle changes as it lands.
  function sendAccessory(visit, style) {
    const { actor } = visit.patient, color = Math.floor(random() * 3);
    const model = furniture.makeAccessory(style, color), head = headOf(actor), place = hairStyles[style].place;
    const rackSpot = furniture.rackSpot(style, color, tmpPoint);
    rack.model.localToWorld(rackSpot);
    model.scale.setScalar(1);
    model.quaternion.copy(rack.object.quaternion);
    const arrive = () => {
      if (visit.patient.visit !== visit) { model.removeFromParent(); return; }
      actor.setHairStyle(hairStyles[style].hair);
      actor.wear(model, style);
      audio?.play('accessory', head);
    };
    tmpEuler.set(...place.rot);
    const local = new THREE.Quaternion().setFromEuler(tmpEuler);
    carry.fly(model, rackSpot, out => head.localToWorld(out.set(...place.pos)), arrive, {
      arc: .7, seconds: config.accessorySeconds, keep: true,
      quaternion: out => head.getWorldQuaternion(out).multiply(local),
      scale: () => place.scale * head.getWorldScale(world).x,
    });
  }

  flow.subscribe(event => {
    const { visit } = event;
    const chair = visit.chair && chairOf(visit.chair);
    if (event.type === 'call') startToChair(visit);
    else if (event.type === 'wash') startWash(visit);
    else if (event.type === 'foam') { audio?.play('splash', washStation.object); audio?.play('foam', washStation.object); }
    else if (event.type === 'rinse') { setOn(washStation, true); audio?.play('rinse', washStation.object); }
    else if (event.type === 'washed') { setOn(washStation, false); visit.patient.actor.setFoam(0); visit.patient.actor.setPuff(1, config.messyHair); stopWash(visit); backToChair(visit); }
    else if (event.type === 'comb') sendComb(visit);
    else if (event.type === 'comb-end') { visit.patient.actor.setPuff(0); returnComb(); }
    else if (event.type === 'style') sendAccessory(visit, event.style);
    else if (event.type === 'mirror') startToMirror(visit);
    else if (event.type === 'mirror-end') { endPreen(visit.patient); backToChair(visit); }
  });
  // The tapped styling mirror: the customer gets up, walks to it, strikes a pose, then walks back and sits again.
  function startToMirror(visit) {
    const { patient } = visit, mirror = byId.get('styling-mirror-' + visit.chair.slice(-1));
    if (patient.seat) { patient.seat.occupant = null; patient.seat = null; }
    release(patient);
    patient.status = 'to-mirror';
    const { halfZ } = mirror.footprint;
    const spots = [[0, halfZ + .5], [-.5, halfZ + .5], [.5, halfZ + .5], [0, halfZ + 1]]
      .map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(mirror.object.quaternion).add(mirror.object.position));
    const route = routeTo(patient, spots);
    const facing = mirror.object.rotation.y + Math.PI;
    const arrive = () => {
      patient.status = 'preening';
      patient.preen = { t: 0, yaw: facing };
      patient.actor.root.rotation.y = facing;
      audio?.play('glint', patient.actor.root);
      flow.atMirror(visit.id);
    };
    if (route) walkPath(patient, route.points, arrive); else arrive();
  }
  function endPreen(visitor) {
    visitor.preen = null;
    visitor.actor.visual.position.y = 0;
    visitor.actor.visual.rotation.z = 0;
  }
  // A little sway and bounce while posing at the mirror.
  function updatePreen(visitor, dt) {
    const preen = visitor.preen;
    preen.t += dt;
    const { root, visual } = visitor.actor;
    root.rotation.y = preen.yaw + .25 * Math.sin(preen.t * 2.2);
    visual.position.y = Math.abs(Math.sin(preen.t * 3.2)) * .035;
    visual.rotation.z = .06 * Math.sin(preen.t * 2.2);
  }
  function startToChair(visit) {
    const { patient } = visit, chair = chairOf(visit.chair);
    if (patient.seat) { patient.seat.occupant = null; patient.seat = null; }
    release(patient);
    patient.status = 'to-seat';
    patient.failed.clear();
    patient.tries = 0;
    furniture.setSwivel(chair.id, false);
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
    hit(visitor.actor.root, 'Customer hit area', [.8, height * .95, .8], height * .5);
    return {
      id: `salon-customer-${i + 1}`, sceneId, object: visitor.actor.root, enabled: () => true,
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
      id: `salon-staff-${i + 1}`, sceneId, object: person.root, enabled: () => true,
      onTap() {
        if (person.role?.chair) { if (!flow.startWash(person.role.chair)) person.root.userData.react?.(flow.onChair(person.role.chair)?.state === 'chair-wait' ? 'no' : 'serve'); }
        else person.root.userData.react?.('serve');
      },
    };
  });
  const firstIn = state => flow.visits.filter(visit => visit.state === state).sort((a, b) => a.id - b.id)[0];
  // The three accessory rows are tapped only while a customer is choosing; their hit box is on only then.
  for (const item of furniture.items) {
    item.target.enabled = () => !!firstIn('choose');
    item.target.onTap = () => { const visit = firstIn('choose'); if (visit) flow.pick(visit.id, item.style); };
  }
  // Taps on the comb trolley (the hairdresser combs) and on the swivel chairs (to the mirror, or free play when empty).
  function use(station) {
    if (station.id === 'comb-trolley') {
      const visit = firstIn('comb');
      if (visit) flow.startComb(visit.chair);
      return true;
    }
    if (chairIds.includes(station.id)) {
      const visit = flow.onChair(station.id);
      if (!visit) {
        const on = !furniture.swivelOn(station.id);
        furniture.setSwivel(station.id, on);
        audio?.play(on ? 'swivel-out' : 'swivel-back', station.object);
      }
      return true;
    }
    // A tap on a styling mirror turns the chair in front of it (mirror a with chair a, b with b) once the hair is done.
    if (station.id.startsWith('styling-mirror-')) {
      const chairId = 'swivel-chair-' + station.id.slice(-1);
      if (flow.onChair(chairId)?.state === 'turn') { flow.startMirror(chairId); return true; }
    }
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
    // A child sometimes comes with a parent: they take two neighbouring seats on one bench; adults avoid the child seat.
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
  // The hairstyle a customer asks for: one that looks different from the hair they came with, when possible.
  function wishFor(actor) {
    const options = hairStyleOrder.filter(style => hairStyles[style].hair !== actor.hairStyleName?.());
    const list = options.length ? options : hairStyleOrder;
    return list[Math.floor(random() * list.length)];
  }
  function arrive(patient, escort, seat, escortSeat) {
    const visit = flow.arrive({ patient, escort, wish: wishFor(patient.actor) });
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
  // speech-bubbles.js); each frame the wishes are ranked: the next step of customers already in the salon, oldest
  // visit first (hairdresser, comb trolley, accessory rack, swivel chair), then waiting customers with their wished style.
  // Everything without a bubble stays tappable. `top(out)` fills the world point just above the thing to tap.
  const bubblePool = createBubblePool(THREE, scene, { bubbles: props.bubbles, size: config.maxBubbles + 1, name, only: Object.keys(salonBubblePictures), reducedMotion, audio });
  const headTop = (object, height, out) => { object.getWorldPosition(out); out.y = height; };
  function wishes() {
    // Bubbles belong to customers only: the hairstyle each one wishes, from the moment they wait until they choose it.
    // The next thing to tap is shown by the hand guide.
    const asking = [];
    for (const visit of [...flow.visits].sort((a, b) => a.id - b.id)) {
      const visitor = visit.patient;
      const shownAt = visit.state === 'waiting' ? visitor.status === 'sitting' : visit.state === 'choose';
      if (!shownAt) continue;
      const { actor } = visitor;
      asking.push({ key: `customer:${visit.id}`, kind: visit.wish, top: out => headTop(actor.visual, (visitor.seatTop ?? .5) + (actor.bodyHeight ?? 1.6) * .66 + .12, out) });
    }
    return chooseWishes([{ wishes: asking }], config.maxBubbles);
  }
  // While a customer chooses the three accessory rows are tappable (and a bit larger hit box is on).
  function updateItems() {
    const choosing = !!firstIn('choose');
    for (const item of furniture.items) item.proxy.visible = choosing;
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
      else if (visitor.status === 'preening' && visitor.preen) updatePreen(visitor, dt);
      else if (visitor.status === 'seat-wait' && (visitor.retry -= dt) <= 0) goSit(visitor, visitor.seat);
      else if (visitor.status === 'leaving' && visitor.pending && !actor.root.userData.activity && (visitor.retry -= dt) <= 0) {
        visitor.pending = false;
        proceed(visitor);
      } else if (visitor.status === 'waiting-pay' && visit?.paid) leaveRoom(visitor);
      else if (visitor.status === 'sitting') {
        const activity = actor.root.userData.activity;
        if (activity === visitor.seat?.activity) {
          if (visit.patient === visitor && visit.state === 'entering') flow.seated(visit.id);
          else if (visit.patient === visitor && visitor.seat.kind === 'chair') {
            if (visit.state === 'to-chair') flow.inChair(visit.id);
            else if (visit.state === 'returning') flow.backInChair(visit.id);
            else if (visit.state === 'back') flow.backSeated(visit.id);
          } else if (visit.patient === visitor && visitor.seat.kind === 'wash' && visit.state === 'to-wash') flow.atWash(visit.id);
        } else if (!activity) giveUp(visitor);   // the seat or chair was moved or turned away
      }
    }
    // A customer whose chair has swiveled back to face the room stands up and leaves.
    for (const visit of flow.visits) {
      if (visit.state === 'lowering') depart(visit, { pay: true });
    }
    updateWash();
    updateComb(dt);
    updateStanding(dt);
    carry.update(dt);
    updateItems();
    bubblePool.update(dt, wishes());
    spill.update(dt);
  }

  const spill = createFloorSpill(THREE, {
    scene, template, placement, reducedMotion, random, delay: config.stainDelay, inset: config.stainInset, id: 'salon-floor-stain', audio,
    blocked: spot => Math.hypot(spot.x - doorPoint.x, spot.z - doorPoint.z) < 1.5,
  });

  // A seat, swivel chair or the wash chair that is moved or turned gives up its seats.
  function cancel(station) {
    // A tap on the wash chair meanwhile only switches its tap; the customer stays seated.
    if (station === washStation && washing()) return;
    for (const seat of allSeats) if (seat.furniture === station) engine.cancel(seat);
    if (washPost && station === washStation) engine.cancel(washPost);
  }
  function reset() {
    flow.reset();
    for (const visitor of visitors) {
      if (visitor.walk) placement.register(visitor.actor.root, visitor.actor.radius);
      visitor.actor.resetLook?.();
      Object.assign(visitor, { walk: null, startIn: 0, visit: null, seat: null, status: 'away', shown: 0, cooldown: 0, left: false, pending: false, preen: null });
      visitor.actor.visual.position.y = 0; visitor.actor.visual.rotation.z = 0;
      visitor.actor.root.visible = false;
      visitor.actor.root.position.copy(doorPoint);
    }
    for (const seat of allSeats) seat.occupant = null;
    for (const chair of chairs) furniture.setSwivel(chair.id, false);
    setOn(washStation, false);
    washers.clear();
    payment.reset();
    spill.restoreState(null);
    carry.clear();
    standing.clear();
    bubblePool.reset();
    combItem.at = false; combItem.visit = null; combItem.model.visible = false;
  }

  return { update, cancel, reset, flow, seats: allSeats, tapTargets: [...patientTargets, ...staffTargets, spill.tapTarget], patientTargets, staffTargets, spill, chairs, staffRoles: staff.map(person => person.role),
    patientIndex: visitor => visitors.indexOf(visitor) };
}
