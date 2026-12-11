// Local offsets turn with the furniture; the navigator filters walls, props and residents.
function furnitureApproaches({ halfX, halfZ }, clearance, access) {
  const x = halfX + clearance, z = halfZ + clearance;
  const across = halfX * .72, along = halfZ * .72;
  const front = [[0, z], [-across, z], [across, z], [-x, along], [x, along]];
  if (access === 'front') return front;
  return [...front, [0, -z], [-across, -z], [across, -z], [-x, 0], [x, 0], [-x, -along], [x, -along]];
}

export function createActivityEngine(THREE, { actors, activities, navigator, motion, stop, reducedMotion = () => false, onStuck }) {
  const up = new THREE.Vector3(0, 1, 0);
  const visualOffset = new THREE.Vector3();
  const reservations = new Map();
  function endActivity(actor) {
    const activity = actor.activity;
    if (!activity) return;
    reservations.delete(activity.station);
    if (activity.kind === 'rock') activity.station.model.rotation.x = 0;
    actor.activity = null;
    actor.root.userData.activity = '';
    actor.visual.position.set(0, 0, 0);
    actor.visual.rotation.set(0, 0, 0);
    actor.pose(0, 0, actor.poseTime, true);
    actor.autoDelay = 7;
    stop(actor, 0.7);
    activity.onEnd?.(activity);
  }
  function cancel(station) {
    const actor = reservations.get(station);
    if (actor) endActivity(actor);
  }
  function start(actor, station, action) {
    let goal, path, seatX = 0;
    const isRug = action.kind === 'play';
    const clearance = actor.radius + 0.13;
    const front = action.front + (isRug ? 0 : clearance);
    const approaches = Number.isFinite(front) ? [0, ...(action.lateral ?? [])].map(x => [x, front]) : [];
    if (action.side !== undefined) {
      const side = action.side + clearance;
      approaches.push([-side, 0.4], [side, 0.4]);
    }
    const offsets = action.approaches ?? approaches;
    const extra = action.access && station.footprint
      ? furnitureApproaches(station.footprint, clearance, action.access)
      : [];
    const candidates = [...offsets, ...extra].map(([x, z]) => ({
      x, point: new THREE.Vector3(x, 0, z)
        .applyQuaternion(station.object.quaternion).add(station.object.position),
    }));
    if ((action.approaches || action.access === 'around') && !action.preferApproach) {
      candidates.sort((a, b) => a.point.distanceToSquared(actor.root.position) - b.point.distanceToSquared(actor.root.position));
    }
    for (const { x, point: candidate } of candidates) {
      if (action.acceptApproach?.(candidate) === false ||
          !navigator.clear(actor, candidate.x, candidate.z, true)) continue;
      const distance = Math.hypot(candidate.x - actor.root.position.x, candidate.z - actor.root.position.z);
      const route = distance < 0.09 ? [] : navigator.route(actor, candidate, { exact: true, dynamic: true });
      if (distance >= 0.09 && !route.length) continue;
      goal = candidate;
      path = route;
      if (action.kind === 'sit') seatX = action.seatSide === undefined ? x * 0.82 : Math.sign(x) * action.seatSide;
      break;
    }
    if (!goal) return false;

    endActivity(actor);
    stop(actor, 0);
    actor.path = path;
    actor.goal = goal;
    const yaw = station.object.rotation.y;
    const seatZ = action.seatZ ?? (action.kind === 'nap' ? 0.08 : 0.12);
    const seatPoint = new THREE.Vector3(seatX, 0, seatZ)
      .applyQuaternion(station.object.quaternion).add(station.object.position);
    const focus = action.faceOffset
      ? new THREE.Vector3(...action.faceOffset).applyQuaternion(station.object.quaternion).add(station.object.position)
      : station.object.position;
    actor.activity = {
      ...action, station, goal, seatPoint, time: 0, approachTime: 0, blend: 0, arrived: false,
      yaw: action.kind === 'watch' || action.kind === 'read' || action.faceStation
        ? Math.atan2(focus.x - goal.x, focus.z - goal.z)
        : yaw + (action.seat && action.kind !== 'hide' ? 0 : Math.PI),
    };
    actor.root.userData.activity = 'approach:' + action.kind;
    reservations.set(station, actor);
    action.onApproach?.(goal);
    return true;
  }
  function request(station, onlyActor) {
    const configured = activities[station.id];
    const action = typeof configured === 'function' ? configured() : configured;
    if (!action || (onlyActor && action.manual)) return false;
    return requestAction(station, action, onlyActor);
  }
  function requestAction(station, action, onlyActor) {
    if (!station.available() || reservations.has(station) ||
        (action.kind === 'watch' && !station.on)) return false;
    return actors.some(actor => (!onlyActor || actor === onlyActor || actor.name === onlyActor) &&
      action.names.includes(actor.name) && start(actor, station, action));
  }
  function updateActivity(actor, dt) {
    const activity = actor.activity;
    if (!activity.station.available()) {
      endActivity(actor);
      return;
    }
    if (!activity.arrived) {
      activity.approachTime += dt;
      if (!motion.followRoute(actor, dt)) {
        if (activity.approachTime > (activity.approachTimeout ?? (activity.kind === 'hide' ? 25 : 14))) {
          endActivity(actor);
        } else if (actor.blocked > 0.55) {
          // Second blocked replan = gap too narrow: walk straight through instead of steering back and forth.
          activity.replans = (activity.replans ?? 0) + 1;
          const path = activity.replans > 1 ? [] : navigator.route(actor, activity.goal, { exact: true, dynamic: true });
          if (path.length) actor.path = path;
          else onStuck?.(actor, activity.goal);
          actor.blocked = 0;
        }
        return;
      }
      activity.arrived = true;
      actor.root.userData.activity = activity.kind;
      stop(actor, 0);
    }
    activity.time += dt;
    if (activity.time >= activity.seconds) {
      activity.onComplete?.();
      endActivity(actor);
      activity.onFinish?.(actor);
      return;
    }
    activity.blend = Math.min(1, activity.time / (activity.blendSeconds ?? 0.38), (activity.seconds - activity.time) / 0.34);
    activity.onUpdate?.(activity);
    motion.turn(actor, activity.turnYaw ?? activity.yaw, dt);
    if (activity.seat) {
      const { root } = actor;
      visualOffset.copy(activity.seatPoint).sub(root.position);
      visualOffset.applyAxisAngle(up, -root.rotation.y).multiplyScalar(activity.blend);
      if (activity.kind === 'hide' || activity.kind === 'nap' || activity.kind === 'recline' || activity.kind === 'prone') visualOffset.y = activity.seat * activity.blend;
      if (activity.kind === 'recline') actor.visual.rotation.x = -Math.PI / 2 * activity.blend;
      // Face-down on a mat (head toward +Z of the root): the body tips forward instead of backward.
      if (activity.kind === 'prone') actor.visual.rotation.x = Math.PI / 2 * activity.blend;
      actor.visual.position.copy(visualOffset);
    }
    if (activity.kind === 'rock') {
      const rocking = reducedMotion() ? 0 : Math.sin(activity.time * 4) * 0.105 * activity.blend;
      activity.station.model.rotation.x = rocking;
      // Rotate the seated hip around the same pivot as the chair model.
      // Keep the collision root on the floor and move only the visual rig.
      const seatHeight = activity.seat + 0.055;
      const localSeat = new THREE.Vector3(0, seatHeight, 0.12);
      const shiftedSeat = localSeat.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), rocking);
      const shift = shiftedSeat.sub(localSeat).applyQuaternion(activity.station.object.quaternion);
      shift.applyAxisAngle(up, -actor.root.rotation.y);
      actor.visual.position.add(shift);
      actor.visual.rotation.x = rocking * Math.cos(activity.station.object.rotation.y - actor.root.rotation.y);
      actor.visual.rotation.z = -rocking * Math.sin(activity.station.object.rotation.y - actor.root.rotation.y);
      // Compensate for the visual rig rotating around its floor-level origin.
      const hip = new THREE.Vector3(0, seatHeight, 0);
      actor.visual.position.add(hip.clone().sub(hip.applyEuler(actor.visual.rotation)));
    }
  }

  return { endActivity, cancel, request, requestAction, updateActivity };
}
