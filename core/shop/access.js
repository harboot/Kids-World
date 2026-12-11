// Shop access rules, independent of any scene and of THREE: which side of a piece of
// furniture an NPC should use, and whether a placement keeps the door and every required
// furniture reachable. Shapes are floor footprints in room coordinates (x, z):
//   {x, z, radius}                     circle
//   {x, z, halfX, halfZ, angle = 0}    rectangle rotated by `angle` radians around Y
const finite = (...v) => v.every(Number.isFinite);

// Distance from a point to the shape's edge; negative when the point is inside.
export function distanceToShape(shape, x, z) {
  const dx = x - shape.x, dz = z - shape.z;
  if (shape.radius !== undefined) return Math.hypot(dx, dz) - shape.radius;
  const a = shape.angle ?? 0, c = Math.cos(a), s = Math.sin(a);
  const lx = Math.abs(dx * c - dz * s), lz = Math.abs(dx * s + dz * c);
  const ox = lx - shape.halfX, oz = lz - shape.halfZ;
  const outside = Math.hypot(Math.max(ox, 0), Math.max(oz, 0));
  return outside > 0 ? outside : Math.max(ox, oz);
}

// Half-size of the shape's axis-aligned bounding box.
export function extents(shape) {
  if (shape.radius !== undefined) return { x: shape.radius, z: shape.radius };
  const c = Math.abs(Math.cos(shape.angle ?? 0)), s = Math.abs(Math.sin(shape.angle ?? 0));
  return { x: c * shape.halfX + s * shape.halfZ, z: s * shape.halfX + c * shape.halfZ };
}

// Chooses the interaction side an NPC will walk to. `sides` is [{id?, x, z, priority = 0}],
// lower priority first, then nearest to `from`. A side is skipped when `isBlocked(side)`
// is true or `reachable(side)` is false. Returns {side, tried} (tried = skipped sides, in
// order) or {side: null, tried} when every side is closed, so the caller can refuse the move.
export function pickInteractionSide(sides, { from, isBlocked = () => false, reachable = () => true } = {}) {
  const distance = s => (from ? Math.hypot(s.x - from.x, s.z - from.z) : 0);
  const ordered = sides.map((side, index) => ({ side, index }))
    .sort((a, b) => (a.side.priority ?? 0) - (b.side.priority ?? 0) || distance(a.side) - distance(b.side) || a.index - b.index)
    .map(e => e.side);
  const tried = [];
  for (const side of ordered) {
    if (isBlocked(side) || !reachable(side)) tried.push(side);
    else return { side, tried };
  }
  return { side: null, tried };
}

// Grid reachability for one actor size. `obstacles()` returns the current solid shapes
// [{id, ...shape}]; `doors` are floor points where visitors enter (the first is primary);
// `targets` are [{id, sides: [{x, z}]}] that must keep at least one reachable side.
export function createAccessMap({ bounds, cell = .2, actorRadius = .25, doors, targets = [], obstacles = () => [] }) {
  const { minX, maxX, minZ, maxZ } = bounds ?? {};
  if (!finite(minX, maxX, minZ, maxZ) || maxX <= minX || maxZ <= minZ) throw new TypeError('Invalid room bounds');
  if (!(cell > 0) || !(actorRadius >= 0)) throw new TypeError('Invalid access grid');
  if (!Array.isArray(doors) || !doors.length || !doors.every(d => finite(d.x, d.z))) throw new TypeError('A door is required');
  const cols = Math.ceil((maxX - minX) / cell) + 1, rows = Math.ceil((maxZ - minZ) / cell) + 1;
  if (cols * rows > 40000) throw new RangeError('Access grid exceeds capacity');
  const cx = i => minX + (i % cols) * cell, cz = i => minZ + Math.floor(i / cols) * cell;
  const inside = (x, z) => x >= minX - 1e-9 && x <= maxX + 1e-9 && z >= minZ - 1e-9 && z <= maxZ + 1e-9;
  const nearest = (x, z) => {
    const i = Math.round((x - minX) / cell), j = Math.round((z - minZ) / cell);
    return Math.min(rows - 1, Math.max(0, j)) * cols + Math.min(cols - 1, Math.max(0, i));
  };
  const free = (shapes, x, z) => inside(x, z) && !shapes.some(s => distanceToShape(s, x, z) < actorRadius - 1e-9);

  // Returns {pass(x, z), reached(x, z)} for the given obstacle list.
  // `keep` ([{x, z}]) are spots (start, goals) that stay usable even when a roomy `actorRadius` would close them, so
  // a route can keep a wide berth from furniture along the way and still end right next to it.
  function analyze(shapes = obstacles(), keep = []) {
    const pass = new Uint8Array(cols * rows);
    for (let i = 0; i < pass.length; i++) pass[i] = free(shapes, cx(i), cz(i)) ? 1 : 0;
    for (const spot of keep) {
      if (!finite(spot?.x, spot?.z)) continue;
      const reach = Math.ceil(.35 / cell);
      for (let dj = -reach; dj <= reach; dj++) for (let di = -reach; di <= reach; di++) {
        const n = nearest(spot.x + di * cell, spot.z + dj * cell), x = cx(n), z = cz(n);
        if (Math.hypot(x - spot.x, z - spot.z) <= .35 && inside(x, z) && !shapes.some(s => distanceToShape(s, x, z) < .17)) pass[n] = 1;
      }
    }
    const seen = new Uint8Array(pass.length), queue = [];
    const door = doors[0], start = nearest(door.x, door.z);
    const doorOpen = !!pass[start];
    if (doorOpen) { seen[start] = 1; queue.push(start); }
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head], x = i % cols, y = Math.floor(i / cols);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const n = ny * cols + nx;
        if (pass[n] && !seen[n]) { seen[n] = 1; queue.push(n); }
      }
    }
    const passable = (x, z) => !!pass[nearest(x, z)] && free(shapes, x, z);
    // Shortest walkable route from `from` to the nearest of `goals` ([{x, z}]), even through gaps
    // narrower than a navigation grid would find. Returns {index, points} (points end at the goal,
    // smoothed by line of sight) or null. The start may stand in a tight spot; goals must be free.
    function route(from, goals) {
      if (!finite(from?.x, from?.z) || !goals?.length) return null;
      const start = nearest(from.x, from.z);
      const goalCells = new Map();
      goals.forEach((goal, index) => {
        const cell = nearest(goal.x, goal.z);
        if (finite(goal.x, goal.z) && pass[cell] && !goalCells.has(cell)) goalCells.set(cell, index);
      });
      if (!goalCells.size) return null;
      const prev = new Int32Array(pass.length).fill(-1);
      const queue = [start];
      prev[start] = start;
      let end = -1;
      for (let head = 0; head < queue.length && end < 0; head++) {
        const i = queue[head], x = i % cols, y = Math.floor(i / cols);
        if (goalCells.has(i)) { end = i; break; }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const n = ny * cols + nx;
          if (prev[n] >= 0 || !pass[n]) continue;
          if (dx && dy && (!pass[y * cols + nx] || !pass[ny * cols + x])) continue;
          prev[n] = i; queue.push(n);
        }
      }
      if (end < 0) return null;
      const cells = [];
      for (let i = end; i !== start; i = prev[i]) cells.push(i);
      cells.reverse();
      const goal = goals[goalCells.get(end)];
      const points = cells.map(i => ({ x: cx(i), z: cz(i) }));
      if (points.length) points[points.length - 1] = { x: goal.x, z: goal.z };
      else points.push({ x: goal.x, z: goal.z });
      // Line-of-sight smoothing; samples close to the start are ignored so a tight start still works.
      const clear = (a, b) => {
        const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (cell / 2)));
        for (let k = 1; k <= steps; k++) {
          const x = a.x + (b.x - a.x) * k / steps, z = a.z + (b.z - a.z) * k / steps;
          if (Math.hypot(x - from.x, z - from.z) < .3) continue;
          if (!passable(x, z)) return false;
        }
        return true;
      };
      const out = [];
      let anchor = { x: from.x, z: from.z }, i = 0;
      while (i < points.length) {
        let j = points.length - 1;
        while (j > i && !clear(anchor, points[j])) j--;
        out.push(points[j]);
        anchor = points[j];
        i = j + 1;
      }
      return { index: goalCells.get(end), points: out };
    }
    return {
      doorOpen,
      passable,
      reached: (x, z) => inside(x, z) && !!seen[nearest(x, z)] && free(shapes, x, z),
      route,
    };
  }

  // Ids of required targets that no longer have any reachable side.
  function blockedTargets(shapes = obstacles()) {
    const map = analyze(shapes);
    if (!map.doorOpen) return { doorOpen: false, blocked: targets.map(t => t.id), map };
    return { doorOpen: true, blocked: targets.filter(t => !t.sides.some(s => map.reached(s.x, s.z))).map(t => t.id), map };
  }

  // Would the room still be playable if `change` {id, shape | null} were applied?
  // `shape: null` removes the item. Returns {valid, reason, ids}; reason is one of
  // 'bounds' (outside the room), 'door' (door closed off) or 'target' (ids lists the
  // furniture that would become unreachable). A move that does not worsen an already
  // broken room is allowed, so a bad starting layout can still be repaired.
  function check(change) {
    const current = obstacles();
    const apply = list => {
      const rest = list.filter(s => s.id !== change?.id);
      return change?.shape ? [...rest, { ...change.shape, id: change.id }] : rest;
    };
    if (change?.shape) {
      const e = extents(change.shape);
      if (change.shape.x - e.x < minX - 1e-9 || change.shape.x + e.x > maxX + 1e-9 || change.shape.z - e.z < minZ - 1e-9 || change.shape.z + e.z > maxZ + 1e-9)
        return { valid: false, reason: 'bounds', ids: [] };
    }
    const before = blockedTargets(current), after = blockedTargets(apply(current));
    if (!after.doorOpen && before.doorOpen) return { valid: false, reason: 'door', ids: [] };
    const worse = after.blocked.filter(id => !before.blocked.includes(id));
    if (worse.length) return { valid: false, reason: 'target', ids: worse };
    return { valid: true, reason: null, ids: [] };
  }

  return { analyze, blockedTargets, check, nearestCell: nearest };
}
