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
  function analyze(shapes = obstacles()) {
    const pass = new Uint8Array(cols * rows);
    for (let i = 0; i < pass.length; i++) pass[i] = free(shapes, cx(i), cz(i)) ? 1 : 0;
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
    return {
      doorOpen,
      passable: (x, z) => !!pass[nearest(x, z)] && free(shapes, x, z),
      reached: (x, z) => inside(x, z) && !!seen[nearest(x, z)] && free(shapes, x, z),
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
