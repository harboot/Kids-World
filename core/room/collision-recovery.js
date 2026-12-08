export function createCollisionRecovery(THREE, { placement, navigator, motion, arena, endActivity, stop }) {
  const { minZ, maxZ, maxHalfWidth: halfX } = arena;
  return function recover(actor, dt) {
    const p = actor.root.position;
    const blockers = placement.blockers(actor.root, p, actor.radius, placement.residents);
    if (!blockers.length) { actor.escape = null; return false; }
    if (actor.activity) endActivity(actor);
    stop(actor, 0);
    const ignored = [...placement.residents, ...blockers];
    const clear = q => Math.abs(q.x) + actor.radius <= halfX &&
      q.z - actor.radius >= minZ && q.z + actor.radius <= maxZ &&
      placement.free(actor.root, q, actor.radius, ignored);
    const reachable = q => {
      const n = Math.max(1, Math.ceil(p.distanceTo(q) / 0.1));
      for (let i = 1; i <= n; i++) if (!clear(p.clone().lerp(q, i / n))) return false;
      return true;
    };
    if (!actor.escape || !navigator.clear(actor, actor.escape.x, actor.escape.z) || !reachable(actor.escape)) {
      actor.escape = null;
      for (let d = 0.1; d <= 10 && !actor.escape; d += 0.1) {
        for (let i = 0; i < 32; i++) {
          const a = i * Math.PI / 16;
          const q = new THREE.Vector3(p.x + Math.cos(a)*d, 0, p.z + Math.sin(a)*d);
          if (navigator.clear(actor, q.x, q.z) && reachable(q)) { actor.escape = q; break; }
        }
      }
    }
    if (actor.escape) {
      const delta = actor.escape.clone().sub(p);
      motion.turn(actor, Math.atan2(delta.x, delta.z), dt);
      p.addScaledVector(delta, Math.min(1, actor.speed * dt / Math.max(delta.length(), 1e-6)));
    }
    return true;
  }
}
