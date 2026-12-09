import { createTapPicker } from './tap-interactions.js';

// Scene-scoped draggable objects and drop zones. The area owns gameplay effects.
export function validateDragTargets(draggables, zones, scenes) {
  if (!Array.isArray(draggables) || !Array.isArray(zones)) throw new TypeError('Expected drag targets and zones');
  const ids = new Set(), sceneIds = new Set(scenes.map(s => s.id));
  for (const entry of [...draggables, ...zones]) {
    if (!entry || typeof entry.id !== 'string' || !entry.id.trim() || ids.has(entry.id) ||
        !sceneIds.has(entry.sceneId) || !entry.object?.isObject3D || (entry.pickObject!==undefined&&!entry.pickObject?.isObject3D)) throw new TypeError('Invalid drag target');
    ids.add(entry.id);
  }
  for (const zone of zones) if (typeof zone.accepts !== 'function' || typeof zone.onDrop !== 'function')
    throw new TypeError('Invalid drop zone');
}

export function createDragDrop(THREE, { canvas, camera, invalidate = () => {}, onAccepted = () => {} }) {
  const pick = createTapPicker(THREE, camera);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const plane = new THREE.Plane(), normal = new THREE.Vector3();
  const supportRay = new THREE.Raycaster(undefined, undefined, 0, 2);
  const supportDirection = new THREE.Vector3();
  const point = new THREE.Vector3(), offset = new THREE.Vector3(), origin = new THREE.Vector3();
  let draggables = [], zones = [], pending = null, drag = null;
  const active = target => target.active !== false && target.enabled?.() !== false;
  const bounds = () => canvas.getBoundingClientRect();
  function setRay(x, y, b) {
    ndc.set((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2);
    camera.updateWorldMatrix(true, false);
    ray.setFromCamera(ndc, camera);
  }
  function inside(x, y, b) {
    return b.width > 0 && b.height > 0 && x >= b.left && x <= b.left + b.width &&
      y >= b.top && y <= b.top + b.height;
  }
  function prepare(event) {
    cancel();
    const result = pick(draggables, bounds(), event.clientX, event.clientY, event.pointerType === 'touch' ? 8 : 0);
    if (result) pending = { target: result.target, point: result.hit.point.clone(), x: event.clientX, y: event.clientY };
  }
  function move(event) {
    if (!drag && pending) {
      const { target, point: grab, x, y } = pending;
      pending = null;
      if (!active(target) || !target.object.visible || !target.object.parent) return false;
      if(target.onDragStart?.()===false)return false;
      const object = target.object;
      drag = { target, parent: object.parent, position: object.position.clone() };
      target.dragSurface?.updateWorldMatrix(true, true);
      object.getWorldPosition(origin);
      if (target.stableSurfaceDrag && target.dragSurface) {
        if (target.stableSurfaceDrag === 'wall') target.dragSurface.getWorldDirection(normal);
        else normal.set(0, 1, 0);
        // Follow the cursor at the depth of the grabbed part, parallel to the support.
        plane.setFromNormalAndCoplanarPoint(normal, grab);
        setRay(x, y, bounds());
        offset.copy(origin).sub(ray.ray.intersectPlane(plane, point) ?? grab);
        supportDirection.copy(normal).negate();
        drag.stableSurface = true;
      } else {
        camera.getWorldDirection(normal);
        plane.setFromNormalAndCoplanarPoint(normal, grab);
        offset.copy(origin).sub(grab);
      }
      target.onDragState?.(true);
      invalidate();
    }
    if (!drag) return false;
    const b = bounds();
    if (!b.width || !b.height) return true;
    if(drag.stableSurface&&!inside(event.clientX,event.clientY,b))return true;
    setRay(event.clientX, event.clientY, b);
    const { target } = drag;
    const surface = target.dragSurface;
    if (drag.stableSurface) {
      const floor = target.floorDragSurface;
      const raisedHit = floor ? ray.intersectObject(surface, true)[0] : null;
      if (raisedHit?.point.y > .1) {
        point.copy(raisedHit.point);
      } else {
        if (!ray.ray.intersectPlane(plane, point)) return true;
        point.add(offset);
        if (floor) point.y = 0;
        // Test the object's adjusted anchor, since a high grabbed point can
        // project onto the wall while the furniture still stands on the floor.
        supportRay.ray.origin.copy(point).add(normal);
        supportRay.ray.direction.copy(supportDirection);
        if (!supportRay.intersectObject(floor ?? surface, true).length) return true;
      }
      if (target.constrainPosition?.(point) === null || target.acceptDragPosition?.(point) === false) {
        if (raisedHit?.point.y > .1) drag.lastValid = null;
        return true;
      }
      if (!drag.lastValid) drag.lastValid = new THREE.Vector3();
      drag.lastValid.copy(point);
    } else if (surface) {
      const hit = ray.intersectObject(surface, true)[0];
      if (!hit) return true;
      point.copy(hit.point);
      if (target.constrainPosition?.(point) === null) return true;
    } else {
      if (!ray.ray.intersectPlane(plane, point)) return true;
      point.add(offset);
      if (target.constrainPosition?.(point) === null) return true;
    }
    target.object.position.copy(drag.parent.worldToLocal(point));
    target.object.updateMatrixWorld(true);
    target.onDragMove?.();
    invalidate();
    return true;
  }
  function restore() {
    pending = null;
    if (!drag) return null;
    const current = drag;
    drag = null;
    current.target.object.position.copy(current.position);
    current.target.object.updateMatrixWorld(true);
    current.target.onDragState?.(false);
    invalidate();
    return current.target;
  }
  function finish(event) {
    if (!drag) { pending = null; return false; }
    const target = drag.target;
    const b = bounds(), x = event.clientX, y = event.clientY;
    const inCanvas = inside(x, y, b);
    if (drag.stableSurface) {
      if (inCanvas) move(event);
      const lastValid = drag.lastValid;
      const zone = zones.find(entry => entry.object === target.dragSurface && entry.accepts(target));
      restore();
      if (lastValid && zone && active(target) && zone.onDrop(target, { point: lastValid, stable: true }) !== false) {
        onAccepted(target, zone);
      }
      return true;
    }
    // Resolve the destination before restoring the dragged source. Only zones
    // are raycast, so the object being held cannot block its own destination.
    const eligible = zones.filter(zone => zone.accepts(target));
    const destination = inCanvas ? pick(eligible, b, x, y, event.pointerType === 'touch' ? 18 : 8) : null;
    // Axis-constrained free-space targets (e.g. clouds) can commit their preview without a ground zone.
    let freePosition=null;
    if(inCanvas&&!destination&&typeof target.onDropPosition==='function'){move(event);freePosition=target.object.position.clone();}
    restore();
    if(freePosition&&active(target)&&target.onDropPosition(freePosition)!==false){invalidate();onAccepted(target,null);return true;}
    if (destination && active(target) && destination.target.onDrop(target, destination.hit) !== false) onAccepted(target, destination.target);
    return true;
  }
  function cancel() { restore(); }
  return {
    get active() { return Boolean(drag); },
    prepare, move, finish, cancel,
    setScene(id, allDraggables = [], allZones = []) {
      cancel();
      draggables = allDraggables.filter(t => t.sceneId === id);
      zones = allZones.filter(t => t.sceneId === id);
    },
    clear() { cancel(); draggables = []; zones = []; },
  };
}

