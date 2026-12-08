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
  const point = new THREE.Vector3(), offset = new THREE.Vector3(), origin = new THREE.Vector3();
  let draggables = [], zones = [], pending = null, drag = null;
  const active = target => target.active !== false && target.enabled?.() !== false;
  const bounds = () => canvas.getBoundingClientRect();
  function prepare(event) {
    cancel();
    const result = pick(draggables, bounds(), event.clientX, event.clientY, event.pointerType === 'touch' ? 8 : 0);
    if (result) pending = { target: result.target, point: result.hit.point.clone() };
  }
  function move(event) {
    if (!drag && pending) {
      const { target, point: grab } = pending;
      pending = null;
      if (!active(target) || !target.object.visible || !target.object.parent) return false;
      if(target.onDragStart?.()===false)return false;
      const object = target.object;
      drag = { target, parent: object.parent, position: object.position.clone() };
      target.dragSurface?.updateWorldMatrix(true, true);
      camera.getWorldDirection(normal);
      plane.setFromNormalAndCoplanarPoint(normal, grab);
      object.getWorldPosition(origin);
      offset.copy(origin).sub(grab);
      target.onDragState?.(true);
    }
    if (!drag) return false;
    const b = bounds();
    if (!b.width || !b.height) return true;
    // Camera-facing world-space plane keeps the object under the finger.
    ndc.set((event.clientX - b.left) / b.width * 2 - 1, 1 - (event.clientY - b.top) / b.height * 2);
    camera.updateWorldMatrix(true, false);
    ray.setFromCamera(ndc, camera);
    const surface = drag.target.dragSurface;
    const surfaceHit = surface ? ray.intersectObject(surface, true)[0] : null;
    if (surfaceHit || (!surface && ray.ray.intersectPlane(plane, point))) {
      if (surfaceHit) point.copy(surfaceHit.point);
      else point.add(offset);
      if(drag.target.constrainPosition?.(point)===null)return true;
      drag.target.object.position.copy(drag.parent.worldToLocal(point));
      drag.target.object.updateMatrixWorld(true);
      drag.target.onDragMove?.();
      invalidate();
    }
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
    const inside = x >= b.left && x <= b.left+b.width && y >= b.top && y <= b.top+b.height;
    // Resolve the destination before restoring the dragged source. Only zones
    // are raycast, so the object being held cannot block its own destination.
    const eligible = zones.filter(zone => zone.accepts(target));
    const destination = inside ? pick(eligible, b, x, y, event.pointerType === 'touch' ? 18 : 8) : null;
    // Axis-constrained free-space targets (e.g. clouds) can commit their preview without a ground zone.
    let freePosition=null;
    if(inside&&!destination&&typeof target.onDropPosition==='function'){move(event);freePosition=target.object.position.clone();}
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

