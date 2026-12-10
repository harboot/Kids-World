// Shared vertex-coloured ground for outdoor scenes.
// size and segments are [width, depth] pairs for a PlaneGeometry laid flat on XZ.
// offsetZ shifts the plane toward -Z so the playable front sits near z = 0.
// height(x, z) returns the ground Y at the shifted coordinates and tint(x, z, color)
// writes the vertex colour into the reusable `color` (or returns a Color).
export function createGroundMesh(THREE, { size, segments, height = () => 0, tint, offsetZ = 0, flatShading = true, name } = {}) {
  if (!Array.isArray(size) || !Array.isArray(segments)) throw new TypeError('createGroundMesh needs size and segments pairs');
  if (![...size, ...segments].every(Number.isFinite) || size.some(v => v <= 0) || segments.some(v => v < 1)) throw new RangeError('Invalid ground size or segments');
  const geometry = new THREE.PlaneGeometry(size[0], size[1], segments[0], segments[1]).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position, colors = new Float32Array(position.count * 3), color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i) - offsetZ;
    position.setZ(i, z);
    position.setY(i, height(x, z));
    const c = (tint && tint(x, z, color)) || color;
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading }));
  if (name) mesh.name = name;
  return mesh;
}
