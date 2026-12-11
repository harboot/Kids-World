import { createAccessMap } from './access.js';
import { straightRoute, stepStraight } from '../npc/pass-through.js';

// Scripted walking shared by the Little Town shops: through the
// doorway and along routes found on the fine access grid (core/shop/access.js), so an NPC can use any gap
// the grid says is wide enough. While an NPC walks by script it takes no space in the collision registry, so
// it can neither bump a seated NPC out of the chair nor be pushed; it takes its space back when the walk ends.
// `people()` returns every NPC (they count as obstacles for routes); `solid()` the furniture stations that block.
export function createShopWalker(THREE, { template, placement, solid, doorPoint, people }) {
  function accessMap(extra = [], actorRadius = .26, keep = []) {
    const { minZ, maxZ, maxHalfWidth } = template.arena;
    return createAccessMap({
      bounds: { minX: -maxHalfWidth, maxX: maxHalfWidth, minZ, maxZ }, cell: .1, actorRadius,
      doors: [{ x: doorPoint.x, z: doorPoint.z }],
      obstacles: () => [...solid().map(({ id, object, footprint }) =>
        ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y })), ...extra],
    }).analyze(undefined, keep);
  }
  // Shortest route from where `walker.actor` stands to the nearest of `spots` ({x, z} world points).
  function routeTo(walker, spots) {
    const others = people().filter(person => person !== walker.actor && person.root.visible)
      .map((person, i) => ({ id: 'person-' + i, x: person.root.position.x, z: person.root.position.z, radius: (person.radius ?? .26) + .2 }));
    // Prefer a route that keeps clear of people; walkers take no collision space, so passing close is a fallback.
    const from = walker.actor.root.position;
    // Roomy bodies first (a girl with a laundry basket is wider than a slim body), so nobody brushes along shelves.
    const keep = [from, ...spots];
    for (const radius of [.4, .33]) {
      const roomy = accessMap(others, radius, keep).route(from, spots) ?? accessMap([], radius, keep).route(from, spots);
      if (roomy) return roomy;
    }
    const route = accessMap(others).route(from, spots) ?? accessMap().route(from, spots);
    if (route) return route;
    // No way through at full width: squeeze through narrow gaps (walkers take no collision space while scripted).
    // Never narrower than a slim body (.17).
    for (const radius of [.21, .17]) { const squeezed = accessMap([], radius).route(from, spots); if (squeezed) return squeezed; }
    // Last resort so a visit never jams: walk straight to the nearest spot, through furniture if it must.
    return straightRoute(from, spots);
  }
  function walkPath(walker, points, then) {
    placement.unregister(walker.actor.root);
    walker.walk = { points: [...points], then };
  }
  const walkTo = (walker, point, then) => walkPath(walker, [point], then);
  function stepWalk(walker, dt) {
    const { actor, walk } = walker;
    const p = actor.root.position;
    let budget = actor.speed * 1.15 * dt;
    while (walk.points.length && budget > 1e-9) {
      const target = walk.points[0];
      const beforeX = p.x, beforeZ = p.z;
      const yaw = stepStraight(p, target, budget);
      const step = Math.hypot(p.x - beforeX, p.z - beforeZ);
      if (yaw !== null) {
        actor.root.rotation.y = yaw;
        actor.extraTravel = (actor.extraTravel || 0) + step;
      }
      budget -= step;
      if (Math.hypot(target.x - p.x, target.z - p.z) < 1e-6) walk.points.shift();
    }
    if (!walk.points.length) { walker.walk = null; placement.register(actor.root, actor.radius); walk.then(); }
  }
  // Reachability with a slimmer body, for deciding whether a place can be reached at all.
  const reached = (map, x, z) => map.reached(x, z) || accessMap([], .21).reached(x, z) || accessMap([], .17).reached(x, z);
  return { accessMap, reached, routeTo, walkPath, walkTo, stepWalk };
}
