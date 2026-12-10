// Last-resort walking for every NPC in the project. Normal navigation (route grids, collision-aware moves) always
// goes first; only when an NPC has no route, or the gap is too narrow, or it stays blocked, it walks straight to its
// goal and may pass through objects so that nobody ever stays jammed. THREE-free except `placement`, which only
// needs register/unregister (core/object-placement.js).

// The nearest of `spots` ({x, z, y?}) as a one-point straight route `{points, index}`, or null when there is none.
export function straightRoute(from, spots) {
  let index = -1, best = Infinity;
  spots.forEach((spot, i) => {
    const d = Math.hypot(spot.x - from.x, spot.z - from.z);
    if (Number.isFinite(d) && d < best) { best = d; index = i; }
  });
  return index < 0 ? null : { points: [{ x: spots[index].x, y: spots[index].y ?? 0, z: spots[index].z }], index };
}

// Moves `position` straight toward `target` by at most `step`; returns the yaw it faces, or null when already there.
export function stepStraight(position, target, step) {
  const dx = target.x - position.x, dz = target.z - position.z, distance = Math.hypot(dx, dz);
  if (distance <= 1e-6) return null;
  const move = Math.min(distance, step);
  position.x += dx / distance * move;
  position.z += dz / distance * move;
  return Math.atan2(dx, dz);
}

// Pass-through walks for actors driven by an engine (Home Decor residents and any other room NPC).
// `begin(actor, goal)` takes the actor out of the collision registry and `step(actor, dt)` walks it straight;
// it returns true on the frame the goal is reached (the actor is registered again). `failLimit` consecutive failed
// plans (see `planFailed`) are the signal for an actor that is boxed in.
export function createPassThrough({ placement, failLimit = 3 }) {
  return {
    active: actor => !!actor.passThrough,
    begin(actor, goal) {
      placement?.unregister(actor.root);
      actor.passThrough = { x: goal.x, z: goal.z };
      actor.path = [];
      actor.blocked = 0;
      actor.moving = true;
    },
    step(actor, dt) {
      const yaw = stepStraight(actor.root.position, actor.passThrough, actor.speed * dt);
      if (yaw !== null) actor.root.rotation.y = yaw;
      if (Math.hypot(actor.passThrough.x - actor.root.position.x, actor.passThrough.z - actor.root.position.z) > 1e-4) return false;
      this.end(actor);
      return true;
    },
    end(actor) {
      if (!actor.passThrough) return;
      actor.passThrough = null;
      actor.moving = false;
      placement?.register(actor.root, actor.radius);
    },
    // Counts failed plans of an idle actor; true once it should walk through instead of waiting again.
    planFailed(actor) { actor.planFails = (actor.planFails ?? 0) + 1; return actor.planFails >= failLimit; },
    planWorked(actor) { actor.planFails = 0; },
  };
}
