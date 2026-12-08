const quarterTurn = Math.PI / 2;
const snapDistance = .42;

// A connector lies at the center of a join edge. Its outward normal meets the
// other edge, and the matching front directions keep doors and worktops lined up.
export function createKitchenCabinetSnaps(THREE) {
  const ports = new Map();
  const up = new THREE.Vector3(0, 1, 0);
  function port(x, z, normal, front) {
    return { offset: new THREE.Vector3(x, 0, z), normal, front };
  }
  function registerStraight(object, halfWidth) {
    ports.set(object, [port(-halfWidth, 0, 3, 0), port(halfWidth, 0, 1, 0)]);
  }
  function registerCorner(object) {
    ports.set(object, [port(.85, -.30, 1, 0), port(-.30, .85, 0, 1)]);
  }
  function candidates(object, point, currentTurn) {
    const own = ports.get(object);
    if (!own) return [];
    const matches = [];
    for (const [neighbor, edges] of ports) {
      if (object === neighbor || !neighbor.visible) continue;
      const neighborTurn = Math.round(neighbor.rotation.y / quarterTurn);
      for (const edge of edges) {
        const worldEdge = edge.offset.clone().applyAxisAngle(up, neighborTurn * quarterTurn).add(neighbor.position);
        for (const ownEdge of own) {
          const turn = THREE.MathUtils.euclideanModulo(neighborTurn + edge.normal + 2 - ownEdge.normal, 4);
          if ((turn + ownEdge.front - neighborTurn - edge.front) % 4 !== 0) continue;
          const offset = ownEdge.offset.clone().applyAxisAngle(up, turn * quarterTurn);
          const position = worldEdge.clone().sub(offset);
          const distance = position.distanceTo(point);
          if (distance > snapDistance) continue;
          matches.push({ position, turn, score: distance + (turn === currentTurn ? 0 : .12) });
        }
      }
    }
    return matches.sort((a, b) => a.score - b.score);
  }
  return { candidates, registerStraight, registerCorner };
}
