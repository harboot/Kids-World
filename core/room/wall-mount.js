// Wall placement uses real hit planes and the same queue as floor furniture.
// `thickGuide` draws the placement outline as a double line (dark under bright yellow) of real
// width, readable on any wall color; the default; `thickGuide: false` gives the original one-pixel line.
// `shared` ({width, depth, minY, maxY, doorZ, doorTop, margin, gap}) replaces the per-decoration
// mounting rectangles of movable decor with one large area on the upper part of the left, back and
// right walls: a decoration can be dropped anywhere there and turns to face the room.
export function createWallMount(THREE, { scene, sceneId, planeX = -4.49, planeZ = -2.99, thickGuide = true, shared = null }) {
  const queue = [], tapTargets = [], dragTargets = [], dropZones = [];
  const boxGeometry = new THREE.BoxGeometry();
  const materials = new Map();
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  const decorated = [];
  const markerStyle = new THREE.LineBasicMaterial({ color: 0xe8bc65, depthTest: false, toneMapped: false });
  const stripGeometry = new THREE.BoxGeometry();
  const stripMaterials = thickGuide && {
    dark: new THREE.MeshBasicMaterial({ color: 0x2b1d14, depthTest: false, toneMapped: false }),
    light: new THREE.MeshBasicMaterial({ color: 0xffd23f, depthTest: false, toneMapped: false }),
  };
  function doubleOutline(span, vertical) {
    const group = new THREE.Group();
    for (const [material, width, order] of [[stripMaterials.dark, 0.1, 5], [stripMaterials.light, 0.05, 6]]) {
      for (const [x, y, w, h] of [
        [0, vertical, span * 2 + width, width], [0, -vertical, span * 2 + width, width],
        [-span, 0, width, vertical * 2 + width], [span, 0, width, vertical * 2 + width],
      ]) {
        const strip = new THREE.Mesh(stripGeometry, material);
        strip.position.set(x, y, 0);
        strip.scale.set(w, h, 0.002);
        strip.renderOrder = order;
        group.add(strip);
      }
    }
    return group;
  }
  function block(parent, name, color, position, size) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    const mesh = new THREE.Mesh(boxGeometry, materials.get(color));
    mesh.name = name;
    mesh.position.set(...position);
    mesh.scale.set(...size);
    parent.add(mesh);
    return mesh;
  }

  // Shared wall area: three large hit planes (back, left, right) in one group.
  const sharedItems = [];
  const sharedTargets = new Map();
  let sharedSurface = null, sharedGuide = null, sharedDragging = 0;
  const walls = shared && [
    { name: 'rear', yaw: 0, length: shared.width, fixed: planeZ, axis: 'x' },
    { name: 'left', yaw: Math.PI / 2, length: shared.depth, fixed: planeX, axis: 'z' },
    { name: 'right', yaw: -Math.PI / 2, length: shared.depth, fixed: -planeX, axis: 'z' },
  ];
  if (shared) {
    const { minY, maxY } = shared;
    const height = maxY - minY, centerY = (minY + maxY) / 2;
    sharedSurface = new THREE.Group();
    sharedSurface.name = 'Shared wall decor area';
    sharedSurface.position.set(0, centerY, planeZ);
    sharedGuide = new THREE.Group();
    sharedGuide.name = 'Shared wall placement outline';
    sharedGuide.visible = false;
    for (const wall of walls) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(wall.length, height), hitMaterial);
      plane.name = 'Shared ' + wall.name + ' wall area';
      const local = wall.axis === 'x' ? [0, 0, 0] : [wall.fixed, 0, -planeZ];
      plane.position.set(...local);
      plane.rotation.y = wall.yaw;
      sharedSurface.add(plane);
      const guide = thickGuide
        ? doubleOutline(wall.length / 2, height / 2)
        : new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-wall.length / 2, -height / 2, 0), new THREE.Vector3(wall.length / 2, -height / 2, 0),
          new THREE.Vector3(wall.length / 2, height / 2, 0), new THREE.Vector3(-wall.length / 2, height / 2, 0),
        ]), markerStyle);
      guide.position.set(...(wall.axis === 'x' ? [0, centerY, planeZ + 0.02] : [wall.fixed + Math.sign(-wall.fixed) * 0.02, centerY, 0]));
      guide.rotation.y = wall.yaw;
      sharedGuide.add(guide);
    }
    scene.add(sharedSurface, sharedGuide);
  }
  const clampTo = (value, low, high) => Math.min(high, Math.max(low, value));
  const wallPoint = (wall, along, y) => wall.axis === 'x'
    ? new THREE.Vector3(along, y, wall.fixed) : new THREE.Vector3(wall.fixed, y, along);
  function nearestWall(point) {
    let best = walls[0], distance = Infinity;
    for (const wall of walls) {
      const gap = Math.abs((wall.axis === 'x' ? point.z : point.x) - wall.fixed);
      if (gap < distance) { distance = gap; best = wall; }
    }
    return best;
  }
  function blocked(entry, wall, along, y) {
    const { gap = 0.06, doorZ, doorTop } = shared;
    if (wall.name === 'left' && doorZ !== undefined && Math.abs(along - doorZ) < 0.75 + entry.span &&
        y - entry.vertical < doorTop) return true;
    return sharedItems.some(other => other !== entry && other.object.visible && other.wall === wall &&
      Math.abs(other.along - along) < other.span + entry.span + gap &&
      Math.abs(other.y - y) < other.vertical + entry.vertical + gap);
  }
  function mountShared({ id, name, side = false, wall: wallName, horizontal, height, span, vertical, build }) {
    const margin = shared.margin ?? 0.08;
    const object = new THREE.Group();
    object.name = name;
    const entry = { id, object, span, vertical, wall: walls.find(wall => wall.name === wallName) ?? (side ? walls[1] : walls[0]), along: horizontal, y: height };
    sharedItems.push(entry);
    const face = (wall, along, y) => {
      object.position.copy(wallPoint(wall, along, y));
      object.rotation.y = wall.yaw;
      Object.assign(entry, { wall, along, y });
    };
    face(entry.wall, horizontal, height);
    scene.add(object);
    const onTap = build(object, 0);
    // Returns the snapped point, or null when it is blocked; turns the decoration to the wall under it.
    function constrain(point) {
      const wall = nearestWall(point);
      const along = clampTo(wall.axis === 'x' ? point.x : point.z, -wall.length / 2 + span + margin, wall.length / 2 - span - margin);
      const y = clampTo(point.y, shared.minY + vertical, shared.maxY - vertical);
      if (blocked(entry, wall, along, y)) return null;
      object.rotation.y = wall.yaw;
      return point.copy(wallPoint(wall, along, y));
    }
    function place(point) {
      const snapped = constrain(point.clone());
      if (!snapped) return false;
      const wall = nearestWall(snapped);
      face(wall, wall.axis === 'x' ? snapped.x : snapped.z, snapped.y);
      return true;
    }
    let saved = null;
    const onDragState = dragging => {
      sharedDragging = Math.max(0, sharedDragging + (dragging ? 1 : -1));
      sharedGuide.visible = sharedDragging > 0;
      if (dragging) saved = { yaw: object.rotation.y };
      else if (saved) { object.rotation.y = entry.wall.yaw; saved = null; }
    };
    queue.push({ id, object, surface: sharedSurface, constrainPreview: constrain, place, onDragState, requireSurfaceHit: true, wallMount: true });
    tapTargets.push({ id, sceneId, object, onTap() { if (object.visible) onTap(); } });
    const target = { id, sceneId, object, dragSurface: sharedSurface, constrainPosition: constrain, onDragState };
    dragTargets.push(target);
    sharedTargets.set(target, place);
    if (!dropZones.some(zone => zone.object === sharedSurface)) {
      dropZones.push({
        id: 'shared-wall-decor', sceneId, object: sharedSurface, accepts: candidate => sharedTargets.has(candidate),
        onDrop: (candidate, hit) => sharedTargets.get(candidate)(hit.point),
      });
    }
  }

  function mount({ id, name, side = false, wall, horizontal, height, span, vertical, fixed = false, build }) {
    if (shared && !fixed) return mountShared({ id, name, side, wall, horizontal, height, span, vertical, build });
    const object = new THREE.Group();
    object.name = name;
    const mountPoint = (along, y) => side
      ? new THREE.Vector3(planeX, y, along)
      : new THREE.Vector3(along, y, planeZ);
    object.position.copy(mountPoint(horizontal, height));
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(span * 2, vertical * 2), hitMaterial);
    surface.name = name + ' mounting area';
    surface.position.copy(object.position);
    if (side) surface.rotation.y = Math.PI / 2;
    const outline = thickGuide ? doubleOutline(span, vertical) : new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-span, -vertical, 0), new THREE.Vector3(span, -vertical, 0),
      new THREE.Vector3(span, vertical, 0), new THREE.Vector3(-span, vertical, 0),
    ]), markerStyle);
    outline.name = name + ' placement outline';
    outline.position.copy(surface.position);
    outline.rotation.copy(surface.rotation);
    if (side) outline.position.x += 0.02;
    else outline.position.z += 0.02;
    if (!thickGuide) outline.renderOrder = 5;
    outline.visible = false;
    const onDragState = dragging => { outline.visible = dragging; };
    scene.add(surface, object, outline);
    const onTap = build(object, surface.rotation.y);
    function constrain(point) {
      if (Math.abs((side ? point.x - planeX : point.z - planeZ)) > 0.05 ||
          Math.abs((side ? point.z : point.x) - horizontal) > span + 1e-6 ||
          Math.abs(point.y - height) > vertical + 1e-6) return null;
      return point.copy(fixed ? mountPoint(horizontal, height) : mountPoint(side ? point.z : point.x, point.y));
    }
    function place(point) {
      const position = constrain(point.clone());
      if (!position) return false;
      object.position.copy(position);
      return true;
    }
    queue.push({ id, object, surface, constrainPreview: constrain, place, onDragState, requireSurfaceHit: true, wallMount: true });
    tapTargets.push({ id, sceneId, object, onTap() { if (object.visible) onTap(); } });
    if (!fixed) {
      const target = { id, sceneId, object, dragSurface: surface, constrainPosition: constrain, stableSurfaceDrag: 'wall', onDragState };
      dragTargets.push(target);
      dropZones.push({
        id: id + '-wall', sceneId, object: surface, accepts: candidate => candidate === target,
        onDrop: (_, hit) => place(hit.point),
      });
    }
  }
  function decorate(id, name, options, build) {
    mount({
      id, name, ...options,
      build(root, yaw) {
        const face = new THREE.Group();
        face.rotation.y = yaw;
        root.add(face);
        const change = build(face);
        const state = { id, on: false, set(on) { state.on = on; change(on); } };
        decorated.push(state);
        return () => state.set(!state.on);
      },
    });
  }
  function complete() {
    return {
      queue, tapTargets, dragTargets, dropZones,
      captureState: () => decorated.filter(item => item.on).map(item => item.id),
      restoreState(active = []) {
        for (const item of decorated) item.set(active.includes(item.id));
      },
    };
  }
  return { mount, decorate, block, complete };
}
