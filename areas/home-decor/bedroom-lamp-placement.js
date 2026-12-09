export const NIGHTSTAND_TOP = 0.8;

export function addBedroomLampPlacement(THREE, scene, bedroom) {
  const supportedIds = new Set(['bedside-lamp', 'music-box', 'wobble-penguin', 'space-rocket']);
  const supported = bedroom.dragTargets.filter(target => supportedIds.has(target.id));
  const dragging = new Set();
  const cabinet = bedroom.objectQueue.find(item => item.id === 'nightstand').object;
  const floorZone = bedroom.dropZones.find(zone => zone.id === 'bedroom-floor');
  const surface = new THREE.Group();
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const ground = bedroom.floor.clone(false);
  ground.material = hitMaterial;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.65), hitMaterial);
  top.rotation.x = -Math.PI / 2;
  const raycastTop = top.raycast.bind(top);
  top.raycast = (ray, hits) => {
    if (cabinet.visible) raycastTop(ray, hits);
  };
  surface.add(ground, top);
  scene.add(surface);

  function syncTop() {
    top.position.set(cabinet.position.x, NIGHTSTAND_TOP, cabinet.position.z);
    top.rotation.z = cabinet.rotation.y;
  }
  const onTop = target => target.object.visible && target.object.position.y === NIGHTSTAND_TOP;
  const available = target => cabinet.visible && !supported.some(other => other !== target && onTop(other));
  const center = point => point.set(cabinet.position.x, NIGHTSTAND_TOP, cabinet.position.z);

  function place(target, point) {
    if (point.y > 0.4) {
      if (!available(target)) return false;
      center(target.object.position);
      return true;
    }
    return floorZone.onDrop(target, { point });
  }

  for (const target of supported) {
    const queued = bedroom.objectQueue.find(item => item.id === target.id);
    const tap = bedroom.tapTargets.find(item => item.id === target.id);
    const constrainFloor = target.constrainPosition;
    const constrain = point => point.y > 0.4
      ? available(target) ? center(point) : null
      : constrainFloor(point);
    target.dragSurface = surface;
    target.constrainPosition = constrain;
    target.floorDragSurface = bedroom.floor;
    queued.surface = surface;
    queued.constrainPreview = constrain;
    queued.place = point => place(target, point);
    const rotate = tap.onRotate;
    tap.onRotate = () => !onTop(target) && rotate();
    const dragState = target.onDragState;
    target.onDragState = active => {
      if (active) dragging.add(target);
      else dragging.delete(target);
      dragState(active);
    };
  }
  const acceptsFloor = floorZone.accepts;
  floorZone.accepts = target => !supported.includes(target) && acceptsFloor(target);
  bedroom.dropZones.push({
    sceneId: supported[0].sceneId, id: 'bedside-lamp-surfaces', object: surface,
    accepts: target => supported.includes(target) && target.enabled(),
    onDrop: (target, { point }) => place(target, point),
  });

  const update = bedroom.update;
  bedroom.update = (dt, viewer) => {
    syncTop();
    for (const target of supported) {
      if (!dragging.has(target) && cabinet.visible && onTop(target)) center(target.object.position);
    }
    update(dt, viewer);
  };
  syncTop();
  return bedroom;
}
