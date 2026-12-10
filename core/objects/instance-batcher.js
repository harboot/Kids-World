// Merges repeated solid-colour Lambert meshes of a parent into InstancedMesh batches (per-instance colour).
// Post-processes meshes already built; static-batch.js instead collects declarative parts before meshes exist,
// so the two are kept separate (different inputs, culling and collision hooks).
export function createInstanceBatcher(THREE) {
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const doubleSided = new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide,flatShading:true});

  // The solid-colour Lambert props keep their own colours and move with their parent.
  return function batchParts(parent) {
    const batches = new Map();
    for (const mesh of parent.children) {
      if (!mesh.isMesh || !mesh.material.isMeshLambertMaterial || !mesh.visible) continue;
      const key = [mesh.geometry.id, mesh.material.side, mesh.castShadow, mesh.receiveShadow].join('/');
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(mesh);
    }
    for (const meshes of batches.values()) {
      if (meshes.length < 2) continue;
      const first = meshes[0];
      const batch = new THREE.InstancedMesh(first.geometry, first.material.side===THREE.DoubleSide?doubleSided:material, meshes.length);
      batch.castShadow = first.castShadow;
      batch.receiveShadow = first.receiveShadow;
      meshes.forEach((mesh, i) => {
        mesh.updateMatrix();
        batch.setMatrixAt(i, mesh.matrix);
        batch.setColorAt(i, mesh.material.color);
      });
      batch.computeBoundingSphere();
      parent.remove(...meshes);
      parent.add(batch);
    }
  };
}
