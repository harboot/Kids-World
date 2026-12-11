const quarterTurn = Math.PI / 2;

// End-to-end snapping for straight fence pieces, like the kitchen cabinet snaps.
// A piece runs along its local X axis; its two ends sit at x = +-halfLength.
// Dropped near the end of a registered neighbour it joins in line (same or
// opposite way round) or at a right angle (a corner), turned in quarter turns.
export function createFenceSnaps(THREE, { halfLength = .75, snapDistance = .6 } = {}) {
  const pieces = new Set();
  const up = new THREE.Vector3(0, 1, 0);
  const ends = [-halfLength, halfLength];
  const turnOf = object => Math.round(object.rotation.y / quarterTurn);
  const end = (object, sign) => new THREE.Vector3(sign * halfLength, 0, 0).applyAxisAngle(up, turnOf(object) * quarterTurn).add(object.position);

  function register(object) { pieces.add(object); }

  // Candidate placements for `object` dropped at `point`, best first.
  function candidates(object, point) {
    const current = turnOf(object), matches = [];
    for (const neighbor of pieces) {
      if (neighbor === object || !neighbor.visible) continue;
      for (const sign of [-1, 1]) {
        const target = end(neighbor, sign);
        for (let turn = 0; turn < 4; turn++) for (const own of ends) {
          const offset = new THREE.Vector3(own, 0, 0).applyAxisAngle(up, turn * quarterTurn);
          const position = target.clone().sub(offset);
          position.y = point.y;
          const distance = position.distanceTo(point);
          if (distance > snapDistance) continue;
          matches.push({ position, turn, score: distance + (turn === current ? 0 : .1) });
        }
      }
    }
    return matches.sort((a, b) => a.score - b.score);
  }

  // Inventory `snap` hook: turns the object and returns the snapped position, or null.
  function snap(object, point) {
    const best = candidates(object, point)[0];
    if (!best) return null;
    object.rotation.y = best.turn * quarterTurn;
    return best.position;
  }
  return { register, candidates, snap };
}
