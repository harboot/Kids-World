// Scene-scoped direct 3D picking. Only registered roots are raycast, on release.
export function validateTapTargets(targets, scenes) {
  if (!Array.isArray(targets)) throw new TypeError('Expected tap targets');
  const ids = new Set(), sceneIds = new Set(scenes.map(scene => scene.id));
  for (const target of targets) {
    if (!target || typeof target.id !== 'string' || !target.id.trim() || ids.has(target.id) ||
        !sceneIds.has(target.sceneId) || !target.object?.isObject3D || typeof target.onTap !== 'function') {
      throw new TypeError('Invalid tap target');
    }
    ids.add(target.id);
  }
  return targets;
}

export function tapDistance(x, y, startX, startY) {
  return Math.hypot(x - startX, y - startY);
}

function visibleInCamera(object, camera) {
  if (!object.layers.test(camera.layers)) return false;
  for (let node = object; node; node = node.parent) if (!node.visible) return false;
  return true;
}

export function createTapPicker(THREE, camera) {
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hits = [];
  return function pick(targets, bounds, x, y, tolerance = 0) {
    if (!bounds.width || !bounds.height) return null;
    const roots = new Map(targets.filter(t => visibleInCamera(t.object, camera)&&visibleInCamera(t.pickObject??t.object,camera)).map(t => [t.pickObject??t.object, t]));
    if (!roots.size) return null;
    const objects = [...roots.keys()];
    for (const root of objects) root.updateWorldMatrix(true, true);
    camera.updateWorldMatrix(true, false);
    ray.layers.mask = camera.layers.mask;
    const offsets = [[0, 0]];
    if (tolerance > 0) offsets.push([tolerance, 0], [-tolerance, 0], [0, tolerance], [0, -tolerance]);
    for (const [dx, dy] of offsets) {
      const px = x + dx - bounds.left, py = y + dy - bounds.top;
      if (px < 0 || py < 0 || px > bounds.width || py > bounds.height) continue;
      ndc.set(px / bounds.width * 2 - 1, 1 - py / bounds.height * 2);
      ray.setFromCamera(ndc, camera);
      hits.length = 0;
      ray.intersectObjects(objects, true, hits);
      for (const hit of hits) {
        if (!visibleInCamera(hit.object, camera)) continue;
        let root = hit.object;
        while (root && !roots.has(root)) root = root.parent;
        if (!root) continue;
        const target = roots.get(root);
        // A disabled foreground target must not activate one behind it.
        if (target.active === false || target.enabled?.() === false) break;
        return { target, hit };
      }
      // A real direct hit on a disabled target is not a near miss.
      if (dx === 0 && dy === 0 && hits.some(hit => visibleInCamera(hit.object, camera))) return null;
    }
    return null;
  };
}

export function createTapInteractions(THREE, { canvas, camera, enabled, runAction, dragDrop, onPan, onMiss, observationMode = () => false, threshold = 12 }) {
  const pick = createTapPicker(THREE, camera);
  let targets = [], sceneId = null, press = null;
  const listeners = new AbortController();
  const { signal } = listeners;
  function cancel() {
    dragDrop?.cancel();
    releasePress();
  }
  function releasePress() {
    const pointerId = press?.id;
    press = null;
    if (pointerId !== undefined && canvas.hasPointerCapture?.(pointerId)) {
      try { canvas.releasePointerCapture(pointerId); } catch { /* already released */ }
    }
  }
  canvas.addEventListener('pointerdown', event => {
    if (!enabled() || !sceneId || event.button !== 0 || event.isPrimary === false) {
      if (press && event.pointerId !== press.id) cancel();
      return;
    }
    if (press) { cancel(); return; }
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, sceneId, lastX: event.clientX, lastY: event.clientY, mode: null };
    if(observationMode()) { dragDrop?.cancel(); press.mode='pan'; }
    else dragDrop?.prepare(event);
    canvas.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }, { signal });
  canvas.addEventListener('pointermove', event => {
    if (press?.id !== event.pointerId) return;
    if (!enabled()) { cancel(); return; }
    press.moved ||= tapDistance(event.clientX, event.clientY, press.x, press.y) > threshold;
    if (press.moved) {
      if (press.mode === null) press.mode = dragDrop?.move(event) ? 'object' : 'pan';
      else if (press.mode === 'object') dragDrop?.move(event);
      if (press.mode === 'pan') onPan?.(event.clientX-press.lastX,event.clientY-press.lastY);
      press.lastX=event.clientX;press.lastY=event.clientY;
    }
  }, { signal });
  canvas.addEventListener('pointerup', event => {
    if (press?.id !== event.pointerId) return;
    const start = press;
    if (!enabled() || start.sceneId !== sceneId) { cancel(); return; }
    const moved = start.moved || tapDistance(event.clientX, event.clientY, start.x, start.y) > threshold;
    if (moved) {
      try { if(!observationMode()) dragDrop?.finish(event); }
      finally { cancel(); }
      return;
    }
    dragDrop?.cancel();releasePress();
    const b=canvas.getBoundingClientRect();
    const result = observationMode() ? null : pick(targets,b,event.clientX,event.clientY,event.pointerType === 'touch' ? 8 : 0);
    if(result) runAction(result.target,result.hit);
    else if (!observationMode()) onMiss?.();
  }, { signal });
  for (const name of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(name, event => {
    if (press?.id === event.pointerId) cancel();
  }, { signal });
  return {
    setScene(id, all = []) { cancel(); sceneId = id; targets = all.filter(t => t.sceneId === id); },
    cancel,
    get pressing(){return press!==null;},
    clear() { cancel(); sceneId = null; targets = []; },
    dispose() { this.clear(); listeners.abort(); },
  };
}
