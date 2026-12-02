// Scene-local, render-only visibility for explicitly enclosed exhibits.
const rooms = new WeakMap();

export function registerRoomOcclusion(THREE, scene, room, objects, portals, bounds) {
  room.updateWorldMatrix(true, false);
  const matrix = room.matrixWorld.clone();
  const inverse = matrix.clone().invert();
  const boxes = portals.map(p => new THREE.Box3(
    new THREE.Vector3(...p.min), new THREE.Vector3(...p.max)).applyMatrix4(matrix));
  if (!rooms.has(scene)) rooms.set(scene, { entries: [], frustum: new THREE.Frustum(),
    projection: new THREE.Matrix4(), eye: new THREE.Vector3(), local: new THREE.Vector3() });
  rooms.get(scene).entries.push({objects, boxes, inverse, bounds});
}

export function roomMayBeVisible(entry, local, frustum) {
  const {bounds, boxes} = entry;
  // Keep interior near the whole footprint and when above walls (open roofs).
  if (local.y >= bounds.height - 1 ||
      (Math.abs(local.x) <= bounds.width/2+2 && Math.abs(local.z) <= bounds.depth/2+2)) return true;
  return boxes.some(box => frustum.intersectsBox(box));
}

export function withRoomOcclusion(scene, camera, render, stats) {
  const state=rooms.get(scene);
  if (stats) { stats.total=state?.entries.length ?? 0; stats.culled=0; }
  if (!state || !camera?.isPerspectiveCamera) return render();
  camera.updateWorldMatrix(true,false);
  state.eye.setFromMatrixPosition(camera.matrixWorld);
  state.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  state.frustum.setFromProjectionMatrix(state.projection);
  const hidden=[];
  try {
    for (const entry of state.entries) {
      state.local.copy(state.eye).applyMatrix4(entry.inverse);
      if (roomMayBeVisible(entry,state.local,state.frustum)) continue;
      for (const object of entry.objects) {
        if (!object.visible) continue;
        hidden.push(object); object.visible=false;
      }
      if(stats) stats.culled++;
    }
    return render();
  } finally {
    for(const object of hidden) object.visible=true;
  }
}
