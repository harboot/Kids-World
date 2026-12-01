const hiddenCounts = new WeakMap();
export function hide(mesh) {
  const existing = hiddenCounts.get(mesh);
  if (existing) existing.count++;
  else hiddenCounts.set(mesh, { count: 1, visible: mesh.visible });
  mesh.visible = false;
}
export function reveal(mesh) {
  const entry = hiddenCounts.get(mesh);
  if (entry && --entry.count === 0) {
    mesh.visible = entry.visible;
    hiddenCounts.delete(mesh);
  }
}
