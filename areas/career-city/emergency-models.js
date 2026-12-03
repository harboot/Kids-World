export function createEmergencyModels(THREE) {
  const shapes = {
    box: new THREE.BoxGeometry(),
    wheel: new THREE.CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2),
    disc: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    gem: new THREE.OctahedronGeometry(0.5),
    ring: new THREE.TorusGeometry(0.5, 0.045, 6, 22).rotateX(-Math.PI / 2),
  };
  const materials = new Map();
  const material = (color, bright) => {
    const key = color + (bright ? ':bright' : '');
    if (!materials.has(key)) materials.set(key, bright ?
      new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color, flatShading: true }));
    return materials.get(key);
  };
  function part(parent, shape, color, x, y, z, width, height, depth, bright = false) {
    const mesh = new THREE.Mesh(shapes[shape], material(color, bright));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    parent.add(mesh);
    return mesh;
  }
  function batchParts(parent, keep = []) {
    const groups = new Map();
    for (const mesh of [...parent.children]) {
      if (!mesh.isMesh || keep.includes(mesh)) continue;
      const bright = mesh.material.isMeshBasicMaterial;
      const key = mesh.geometry.uuid + ':' + bright;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(mesh);
    }
    for (const meshes of groups.values()) {
      if (meshes.length < 2) continue;
      const [first] = meshes;
      const batch = new THREE.InstancedMesh(first.geometry, material(0xffffff, first.material.isMeshBasicMaterial), meshes.length);
      meshes.forEach((mesh, index) => {
        mesh.updateMatrix();
        batch.setMatrixAt(index, mesh.matrix);
        batch.setColorAt(index, mesh.material.color);
        mesh.removeFromParent();
      });
      batch.instanceMatrix.needsUpdate = true;
      batch.instanceColor.needsUpdate = true;
      batch.computeBoundingSphere();
      parent.add(batch);
    }
  }
  function particles(parent, colors) {
    const batch = new THREE.InstancedMesh(shapes.gem, material(0xffffff, true), colors.length);
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.frustumCulled = false;
    const color = new THREE.Color();
    const transform = new THREE.Object3D();
    colors.forEach((tint, index) => batch.setColorAt(index, color.setHex(tint)));
    parent.add(batch);
    return {
      pose(index, x, y, z, width, height, depth) {
        transform.position.set(x, y, z);
        transform.scale.set(width, height, depth);
        transform.updateMatrix();
        batch.setMatrixAt(index, transform.matrix);
      },
      refresh() {
        batch.instanceMatrix.needsUpdate = true;
        batch.computeBoundingSphere();
        batch.frustumCulled = true;
      },
    };
  }
  const characterMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.84 });
  return { part, batchParts, particles, characterMaterial };
}
