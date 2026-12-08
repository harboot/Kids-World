// Project the visible model parts, so the control follows the actual silhouette
// while the piece rotates and does not include hidden interactive props.
export function createObjectCornerProjector(THREE) {
  const point = new THREE.Vector3();
  const result = new THREE.Vector2();
  function corner(object, camera, width, height) {
    if (!object.visible || !width || !height) return null;
    object.updateWorldMatrix(true, true);
    camera.updateWorldMatrix(true, false);
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    object.traverseVisible(part => {
      if (!part.isMesh || !part.layers.test(camera.layers)) return;
      const geometry = part.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      if (box.isEmpty()) return;
      for (let i = 0; i < 8; i++) {
        point.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
        point.applyMatrix4(part.matrixWorld).project(camera);
        if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || point.z < -1 || point.z > 1) continue;
        left = Math.min(left, point.x);
        right = Math.max(right, point.x);
        top = Math.min(top, -point.y);
        bottom = Math.max(bottom, -point.y);
      }
    });
    if (left > 1 || right < -1 || top > 1 || bottom < -1) return null;
    return result.set((right + 1) * width / 2, (bottom + 1) * height / 2);
  }
  return corner;
}
