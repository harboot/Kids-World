export const NIGHTSTAND_TOP = 0.8;

export function addBedroomLampPlacement(THREE, scene, bedroom) {
  const lamp = bedroom.dragTargets.find(target => target.id === 'bedside-lamp');
  const queued = bedroom.objectQueue.find(item => item.id === lamp.id);
  const cabinet = bedroom.objectQueue.find(item => item.id === 'nightstand').object;
  const floorZone = bedroom.dropZones.find(zone => zone.id === 'bedroom-floor');
  const lampTap = bedroom.tapTargets.find(target => target.id === lamp.id);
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
  function constrain(point) {
    if (point.y > 0.4 && cabinet.visible) {
      return point.set(cabinet.position.x, NIGHTSTAND_TOP, cabinet.position.z);
    }
    return constrainFloor(point);
  }
  const constrainFloor = lamp.constrainPosition;
  function place(point) {
    if (point.y > 0.4) {
      if (!cabinet.visible) return false;
      lamp.object.position.set(cabinet.position.x, NIGHTSTAND_TOP, cabinet.position.z);
      return true;
    }
    return floorZone.onDrop(lamp, { point });
  }

  lamp.dragSurface = surface;
  lamp.constrainPosition = constrain;
  delete lamp.stableSurfaceDrag;
  queued.surface = surface;
  queued.constrainPreview = constrain;
  queued.place = place;
  const acceptsFloor = floorZone.accepts;
  floorZone.accepts = target => target !== lamp && acceptsFloor(target);
  bedroom.dropZones.push({
    sceneId: lamp.sceneId, id: 'bedside-lamp-surfaces', object: surface,
    accepts: target => target === lamp && lamp.enabled(),
    onDrop: (_, { point }) => place(point),
  });

  const rotate = lampTap.onRotate;
  lampTap.onRotate = () => lamp.object.position.y < NIGHTSTAND_TOP && rotate();
  const dragState = lamp.onDragState;
  let dragging = false;
  lamp.onDragState = active => { dragging = active; dragState(active); };
  const update = bedroom.update;
  bedroom.update = (dt, viewer) => {
    syncTop();
    if (!dragging && cabinet.visible && lamp.object.visible && lamp.object.position.y === NIGHTSTAND_TOP) {
      lamp.object.position.set(cabinet.position.x, NIGHTSTAND_TOP, cabinet.position.z);
    }
    update(dt, viewer);
  };
  syncTop();
  return bedroom;
}
