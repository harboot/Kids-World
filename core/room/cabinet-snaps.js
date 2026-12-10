const quarterTurn = Math.PI / 2;
const snapDistance = .42;

// A connector lies at the center of a join edge. Its outward normal meets the
// other edge, and the matching front directions keep doors and worktops lined up.
//
// A straight cabinet may also `registerMorph` into a corner piece: dropped near one of the given room
// corners it turns into the corner shape (`shape: 'corner'`, snapped into that corner), and joins
// like any other corner piece until it is moved away again.
export function createKitchenCabinetSnaps(THREE, { roomCorners = [] } = {}) {
  const ports = new Map();
  const morphing = new Map();
  const up = new THREE.Vector3(0, 1, 0);
  function port(x, z, normal, front) {
    return { offset: new THREE.Vector3(x, 0, z), normal, front };
  }
  function registerStraight(object, halfWidth) {
    ports.set(object, [port(-halfWidth, 0, 3, 0), port(halfWidth, 0, 1, 0)]);
  }
  // Arm ends of an L piece: `a` ends the arm along X, `b` the arm along Z (defaults: the Cozy Kitchen's).
  function cornerPorts(a = [.85, -.30], b = [-.30, .85]) {
    return [port(a[0], a[1], 1, 0), port(b[0], b[1], 0, 1)];
  }
  function registerCorner(object, a, b) {
    ports.set(object, cornerPorts(a, b));
  }
  // A straight piece that can become a corner. As a neighbour it offers the ports of its current shape.
  function registerMorph(object, { halfWidth, a, b }) {
    const straight = [port(-halfWidth, 0, 3, 0), port(halfWidth, 0, 1, 0)];
    morphing.set(object, { straight, corner: cornerPorts(a, b) });
    ports.set(object, straight);
  }
  function setShape(object, shape) {
    const forms = morphing.get(object);
    if (forms) ports.set(object, shape === 'corner' ? forms.corner : forms.straight);
  }
  function candidates(object, point, currentTurn) {
    // A morphing piece joins as a straight cabinet unless a room corner claims it below.
    const own = morphing.get(object)?.straight ?? ports.get(object);
    if (!own) return [];
    const matches = [];
    if (morphing.has(object)) {
      for (const { x, z, turn, near = .95 } of roomCorners) {
        const distance = Math.hypot(point.x - x, point.z - z);
        if (distance <= near) matches.push({ position: new THREE.Vector3(x, 0, z), turn, shape: 'corner', score: distance * .5 });
      }
    }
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
  return { candidates, registerStraight, registerCorner, registerMorph, setShape };
}
